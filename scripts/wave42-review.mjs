import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { findTopic, findWordByTerm } from "../public/core-word-bank.js";
import { THEME_LABELS } from "../public/theme.js";
import { panelContrast } from "./browser-contrast.mjs";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const shots = new URL("../.local/wave42-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 };
const note = "adapt to change：想象一株适应新气候的幼苗。";
const columns = ["Word", "PartOfSpeech", "Meaning", "Example", "Collocation", "Note", "Topic"];
const minimums = new Map();

async function capture(page, name, anchor) {
  await page.mouse.move(0, 0);
  await page.locator(anchor).evaluate(async el => {
    await document.fonts.ready;
    window.scrollBy({ top: el.getBoundingClientRect().top - 82, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const png = await page.screenshot({ path: fileURLToPath(new URL(name + ".png", shots)), animations: "disabled", caret: "hide" });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [desktop.width, desktop.height]);
}

async function setTheme(page, theme) {
  await applyAppearance(page, { theme });
  const root = page.locator("html");
  assert.equal(await root.getAttribute("data-theme"), theme);
  if (theme.startsWith("miku")) {
    assert.equal(await root.getAttribute("data-wallpaper-mode"), "ambient");
    assert.equal(await root.getAttribute("data-wallpaper"), "miku-stage");
  }
}

async function contrast(page, theme, selector) {
  const { lowest, tested, label } = await panelContrast(page, selector);
  assert.ok(tested > 0, "Missing contrast samples in " + selector);
  assert.ok(lowest >= 4.5, [theme, selector, label, lowest.toFixed(2) + ":1"].join(" · "));
  minimums.set(theme, Math.min(minimums.get(theme) ?? 21, lowest));
}

// The browser text walker measures text nodes. An input paints its value and
// placeholder internally, against the solid surface behind the editable line.
async function noteContrast(page, theme) {
  const ratios = await page.locator("[data-word-note]").evaluate(input => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    function luminance(color) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const pixel = ctx.getImageData(0, 0, 1, 1).data;
      if (pixel[3] !== 255) throw Error("Expected an opaque note color");
      return [.2126, .7152, .0722].reduce((sum, weight, i) => {
        const channel = pixel[i] / 255;
        return sum + weight * (channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
      }, 0);
    }
    const style = getComputedStyle(input), bg = luminance(style.backgroundColor);
    return [style.color, getComputedStyle(input, "::placeholder").color].map(color => {
      const fg = luminance(color);
      return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05);
    });
  });
  assert.ok(ratios.every(ratio => ratio >= 4.5), theme + " mnemonic input " + ratios);
  minimums.set(theme, Math.min(minimums.get(theme) ?? 21, ...ratios));
}

async function download(page, button, extension) {
  const pending = page.waitForEvent("download");
  await button.click();
  const file = await pending;
  assert.ok(file.suggestedFilename().endsWith(extension), file.suggestedFilename());
  assert.equal(await file.failure(), null);
  return readFile(await file.path());
}

async function csvRows(page, button) {
  const bytes = await download(page, button, ".csv");
  assert.deepEqual([...bytes.subarray(0, 3)], [239, 187, 191]);
  const content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (ch === '"') {
      if (quoted && content[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && ch === ",") { row.push(cell); cell = ""; }
    else if (!quoted && ch === "\r" && content[i + 1] === "\n") {
      rows.push([...row, cell]); i++; row = []; cell = "";
    } else cell += ch;
  }
  assert.equal(quoted, false);
  if (cell || row.length) rows.push([...row, cell]);
  assert.deepEqual(rows.shift(), columns);
  return rows.map(cells => {
    assert.equal(cells.length, columns.length);
    return Object.fromEntries(cells.map((value, index) => [columns[index], value]));
  });
}

async function checkBackup(page) {
  const bytes = await download(page, page.locator("[data-study-backup]"), ".json");
  const text = bytes.toString("utf8"), backup = JSON.parse(text);
  assert.deepEqual(Object.keys(backup).sort(), ["attempts", "drafts", "focusSessions", "profile", "review"]);
  assert.doesNotMatch(text, /wave42-private-|apiKey|accessToken|sessionToken|credentials/iu);
  return backup;
}

async function runFlow(page, base) {
  const card = page.locator("[data-fc-card]"), field = page.locator("[data-word-note]");
  const star = page.locator("[data-word-star]");
  const go = route => page.goto(base + "/#/" + route);
  await go("words/starred/flashcards");
  await page.getByRole("heading", { name: "还没有收藏词" }).waitFor();
  await go("words/starred/train");
  await page.getByText(/还没有收藏|尚未收藏/).first().waitFor();
  await go("words/card/w-adapt/flashcards");
  await card.waitFor();
  await page.keyboard.press("?");
  const help = page.locator("#study-help-panel");
  await help.waitFor();
  assert.match(await help.innerText(), /S\s*收藏当前闪卡词/);
  await page.keyboard.press("s");
  assert.equal(await star.getAttribute("aria-pressed"), "false");
  await help.locator("[data-help-close]").click();
  await page.keyboard.press("s");
  assert.equal(await star.getAttribute("aria-pressed"), "true");
  await star.click();
  assert.equal(await star.getAttribute("aria-pressed"), "false");
  await star.click();
  await card.focus();
  await page.keyboard.press("Space");
  await field.fill(note);
  await field.press("s");
  assert.equal(await star.getAttribute("aria-pressed"), "true", "Typing s into a note must preserve the bookmark");
  await field.fill(note);
  await field.press("Enter");
  assert.equal(await card.getAttribute("data-face"), "back");
  await page.reload();
  await page.locator("[data-fc=flip]").click();
  assert.equal(await field.inputValue(), note);
  assert.equal(await star.getAttribute("aria-pressed"), "true");
  // An untouched field must preserve an edit arriving from another device.
  await field.focus();
  await page.evaluate(async () => (await import("/sync.js")).saveReview("w-adapt", { note: "适应新环境" }));
  await field.blur();
  await page.reload();
  await page.locator("[data-fc=flip]").click();
  assert.equal(await field.inputValue(), "适应新环境");
  await field.fill(note);
  await go("words");
  await page.locator(".cw-starred-shortcut").waitFor();
  await go("words/card/w-adapt/flashcards");
  await page.locator("[data-fc=flip]").click();
  assert.equal(await field.inputValue(), note, "Leaving with a focused note saves the edit");
  const family = page.locator('[data-relation=family][href="#/words/card/w-adaptive"]');
  const pair = page.locator('[data-relation=confusable][href="#/words/card/w-adopt"]');
  await family.waitFor();
  await pair.waitFor();
  for (const theme of Object.keys(THEME_LABELS)) {
    await setTheme(page, theme);
    await contrast(page, theme, "[data-fc-card]");
    await contrast(page, theme, ".fc-grades");
    await noteContrast(page, theme);
    if (theme.startsWith("miku")) await capture(page, "flashcards-relations-" + theme, ".fc-nav");
  }
  await pair.click();
  await page.locator('.cw-question [data-word-star="w-adopt"]').waitFor();
  await page.locator(".cw-choices button").filter({ hasNotText: findWordByTerm("adopt").gloss }).first().click();
  await page.locator(".readFeedback").waitFor();

  await setTheme(page, "paper");
  await page.locator('[data-nav="words"]').click();
  const wordbook = page.locator(".cw-starred-shortcut");
  await wordbook.waitFor();
  assert.match(await wordbook.innerText(), /1\s*词/);
  const starred = await csvRows(page, wordbook.getByRole("button", { name: "导出收藏 CSV" }));
  assert.deepEqual(starred.map(row => [row.Word, row.Note]), [["adapt", note]]);
  await wordbook.getByRole("link", { name: "刷收藏词闪卡" }).click();
  await card.waitFor();
  assert.equal(await card.getAttribute("data-word-id"), "w-adapt");
  await page.locator("[data-fc-practice]").first().click();
  assert.equal(new URL(page.url()).hash, "#/words/starred/train");
  await page.locator('[data-word-star="w-adapt"]').waitFor();
  assert.equal(await field.inputValue(), note);
  await field.fill(note + " 先观察，再调整。");
  await field.blur();
  await page.locator(".cw-choices button").filter({ hasNotText: findWordByTerm("adapt").gloss }).first().click();
  await page.locator(".readFeedback").waitFor();

  await go("words/all");
  const search = page.locator("[data-search]");
  await search.fill("adaptive");
  const result = page.locator('.cw-word-entry[data-word-id="w-adaptive"]');
  await result.waitFor();
  await result.locator("[data-word-star]").click();
  const rows = await csvRows(page, page.getByRole("button", { name: "导出 Anki / CSV" }));
  assert.deepEqual(rows.map(row => row.Word), await page.locator(".cw-word-entry header strong").allTextContents());
  await page.locator('[data-nav="words"]').click();
  assert.match(await wordbook.innerText(), /2\s*词/);
  await capture(page, "words-starred-export-paper", "#main .pageHead");
  for (const theme of ["paper", "miku", "miku-night"]) {
    await setTheme(page, theme);
    await contrast(page, theme, ".cw-starred-shortcut");
  }
  await wordbook.locator('a[href="#/words/starred"]').click();
  const list = await csvRows(page, page.getByRole("button", { name: "导出 Anki / CSV" }));
  assert.deepEqual(list.map(row => row.Word).sort(), ["adapt", "adaptive"]);
  assert.equal(list.find(row => row.Word === "adapt").Note, note + " 先观察，再调整。");
  await go("words/environment/train");
  const topicRows = await csvRows(page, page.getByRole("button", { name: "导出 Anki / CSV" }));
  assert.deepEqual(topicRows.map(row => findWordByTerm(row.Word).id).sort(), [...findTopic("environment").words].sort());

  await go("mistakes");
  const mistakes = page.locator("[data-mistake-key]");
  await mistakes.nth(1).waitFor();
  await page.locator("[data-mistake-search]").fill("adopt");
  const errors = await csvRows(page, page.locator("[data-mistake-export]"));
  assert.deepEqual(errors.map(row => row.Word), ["adopt"]);
  assert.ok(errors[0].Meaning);
  for (const theme of ["paper", "miku", "miku-night"]) {
    await setTheme(page, theme);
    await contrast(page, theme, "[data-mistake-export]");
  }

  await setTheme(page, "paper");
  await page.evaluate(async () => {
    const { updateProfile, saveAttempt, saveFocusSession, saveDraft } = await import("/sync.js");
    updateProfile({ dailyMinutes: 45, apiKey: "wave42-private-profile" });
    saveDraft("writing:wave42", "Learning to adapt takes time.");
    saveFocusSession(1700000000000, 25);
    saveAttempt("wave42-practice", { completed: true, detail: { accessToken: "wave42-private-attempt" } });
    sessionStorage.setItem("sessionToken", "wave42-private-session");
  });
  await go("settings");
  const backup = await checkBackup(page);
  assert.equal(backup.profile.dailyMinutes, 45);
  assert.equal(backup.attempts["wave42-practice"].completed, true);
  assert.equal(backup.review["w-adapt"].bookmarked, true);
  assert.equal(backup.review["w-adapt"].note, note + " 先观察，再调整。");
  assert.equal(backup.focusSessions["1700000000000"].minutes, 25);
  assert.equal(backup.drafts["writing:wave42"].text, "Learning to adapt takes time.");
  await page.goto(base + "/#/settings/accounts");
  await page.locator("[data-study-backup]").waitFor();
  await capture(page, "settings-data-backup-paper", "#main .pageHead");
  for (const theme of ["paper", "miku", "miku-night"]) {
    await setTheme(page, theme);
    await contrast(page, theme, ".panel:has([data-study-backup])");
  }
}

await mkdir(shots, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const ctx = await browser.newContext({ viewport: desktop, deviceScaleFactor: 1, reducedMotion: "reduce" });
  try {
    await ctx.addCookies([{ name: "yasi-preview", value: "signedout", url: base }]);
    const page = await ctx.newPage(), errors = [];
    page.setDefaultTimeout(8000);
    page.on("pageerror", error => errors.push(error.message));
    await runFlow(page, base);
    // Keep the browser storage intact and switch gateway identity. The second
    // download must reflect the signed-in learner, even with the guest cache present.
    await ctx.addCookies([{ name: "yasi-preview", value: "b", url: base }]);
    await page.reload();
    await page.locator("[data-study-backup]").waitFor();
    await page.evaluate(async () => {
      const { getAccountInfo, saveDraft } = await import("/sync.js");
      if (!getAccountInfo().authenticated) throw Error("Expected signed-in learner");
      saveDraft("writing:account", "This draft belongs to the signed-in learner.");
    });
    const account = await checkBackup(page);
    assert.equal(account.drafts["writing:account"].text, "This draft belongs to the signed-in learner.");
    assert.equal(account.drafts["writing:wave42"], undefined);
    assert.equal(account.review["w-adapt"], undefined);
    await page.goto(base + "/#/words/card/w-adopt/flashcards");
    await page.locator("[data-fc=flip]").click();
    await page.locator("[data-word-star]").click();
    const accountNote = "adopt a method：采纳一种方法。";
    await page.locator("[data-word-note]").fill(accountNote);
    await page.locator("[data-word-note]").press("Enter");
    assert.ok(await page.evaluate(async () => (await import("/sync.js")).flushSync()));
    const otherDevice = await browser.newContext();
    try {
      await otherDevice.addCookies([{ name: "yasi-preview", value: "b", url: base }]);
      const restored = await otherDevice.newPage();
      await restored.goto(base + "/#/words/starred/flashcards");
      assert.equal(await restored.locator("[data-fc-card]").getAttribute("data-word-id"), "w-adopt");
      await restored.locator("[data-fc=flip]").click();
      assert.equal(await restored.locator("[data-word-note]").inputValue(), accountNote);
    } finally { await otherDevice.close(); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
console.table(Object.fromEntries([...minimums].map(([theme, ratio]) => [theme, ratio.toFixed(2) + ":1"])));
console.log("PASS · keyboard bookmarks, persistent notes, word relations, scoped CSV downloads, isolated backups, two-device sync and four desktop screenshots");
