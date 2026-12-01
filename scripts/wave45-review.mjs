import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { bank } from "../public/core-word-bank.js";
import { placementQuestions } from "../public/placement-data.js";
import { scorePlacement } from "../public/placement-engine.js";
import { readingSets } from "../public/reading-lab.js";
import { panelContrast } from "./browser-contrast.mjs";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { objectiveSubmission } from "./mock-attempt-fixture.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const directory = new URL("../.local/wave45-shots/", import.meta.url);
const output = filename => fileURLToPath(new URL(filename, directory));
const desktop = { width: 1440, height: 960 };
const styles = ["academy", "miku", "miku-night"];
const themes = ["paper", "miku", "miku-night"];
const categories = ["强调与倒装", "从句与精简", "让步与对比", "学术客观表达"];
const sheet = "#grammar-cheatsheet";
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function verifyPngHeader(bytes, width, height) {
  assert.deepEqual(bytes.subarray(0, 8), pngSignature);
  assert.equal(bytes.toString("ascii", 12, 16), "IHDR");
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [width, height]);
}

async function capture(page, name, anchor) {
  await page.mouse.move(0, 0);
  if (anchor) await page.locator(anchor).evaluate(el => {
    const bottom = scrollY + el.getBoundingClientRect().bottom;
    scrollTo({ top: Math.max(0, bottom - innerHeight + 32), behavior: "instant" });
  });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const png = await page.screenshot({ path: output(name), animations: "disabled", caret: "hide" });
  verifyPngHeader(png, desktop.width, desktop.height);
}

// Populate an isolated preview account via its normal persistence API. Calculate
// objective scores from responses to actual papers, exactly as submission does.
async function prepareLearner(page) {
  const answers = Object.fromEntries(placementQuestions.map((q, i) =>
    [q.id, (q.answer + Number(i % 5 === 0)) % q.options.length]));
  const completedAt = new Date(Date.now() - 60000).toISOString();
  const attempts = [
    ["placement:latest", { ...scorePlacement(answers), answers, timestamp: Date.parse(completedAt) }],
    objectiveSubmission("listening", i => i % 7 !== 0),
    objectiveSubmission("reading", i => i % 4 !== 0),
    ["mock:3:academic:writing", { mock: true, round: 3, skill: "writing",
      answers: { 0: { text: "The diagram illustrates the water cycle." }, 1: { text: "Frequent buses shorten waiting times." } } }],
  ];
  for (const set of readingSets.slice(0, 2)) {
    const questions = set.groups.flatMap(group => group.questions);
    const responses = Object.fromEntries(questions.map((q, i) => [i, { text: q.answer, correct: true, submitted: true }]));
    attempts.push(["reading:" + set.id + ":1", { readingSet: set.id, track: set.track, labRoute: "reading/" + set.id,
      answers: responses, correct: questions.length, graded: questions.length, total: questions.length }]);
  }
  const words = bank.slice(0, 12).map(({ reviewKey, term }) => [reviewKey, term]);
  await page.evaluate(async ({ attempts, completedAt, words }) => {
    const { changeAccount, saveAttempt, saveReview, saveFocusSession, flushSync } = await import("/sync.js");
    await changeAccount("profile", { displayName: "林青", avatarColor: "sage" });
    for (const [key, attempt] of attempts) saveAttempt(key, { ...attempt, completed: true, completedAt });
    for (const [i, [key, word]] of words.entries()) {
      saveReview(key, { word, blockId: "vocab", tiers: { 用得出: i < 5 ? "practised" : "learning" },
        corePractice: { total: 2, misses: Number(i >= 5), at: completedAt,
          open: i < 5 ? [] : ["recall"], skills: { recall: { right: Number(i < 5) } } } });
    }
    const day = new Date(completedAt);
    for (let i = 0; i < 4; i++) {
      saveFocusSession(+day, 25);
      day.setDate(day.getDate() - 1);
    }
    if (!await flushSync()) throw Error("Could not persist the isolated review learner");
  }, { attempts, completedAt, words });
}

async function downloadPoster(page, dialog, filename) {
  const pending = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "下载高清 PNG 海报", exact: true }).click();
  const download = await pending;
  assert.match(download.suggestedFilename(), /\.png$/i);
  assert.equal(await download.failure(), null);
  const bytes = await readFile(await download.path());
  verifyPngHeader(bytes, 1080, 1440);

  // Decode the downloaded file independently of the preview. A fixed-size
  // IHDR alone would accept a blank, transparent or stale poster.
  const { deviation, opaque, mismatched } = await dialog.locator("canvas").evaluate(async (preview, encoded) => {
    const raw = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([raw], { type: "image/png" }));
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    const live = preview.getContext("2d").getImageData(0, 0, width, height).data;
    let sum = 0, squared = 0, samples = 0, opaque = 0, mismatched = 0;
    for (let y = 3; y < height; y += 7) {
      for (let x = 3; x < width; x += 7) {
        const i = (y * width + x) * 4;
        const light = .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2];
        sum += light;
        squared += light * light;
        samples++;
        if (data[i + 3] === 255) opaque++;
        if (data[i] !== live[i] || data[i + 1] !== live[i + 1] ||
          data[i + 2] !== live[i + 2] || data[i + 3] !== live[i + 3]) mismatched++;
      }
    }
    return { deviation: Math.sqrt(squared / samples - (sum / samples) ** 2), opaque: opaque / samples, mismatched };
  }, bytes.toString("base64"));
  assert.ok(deviation > 12 && opaque > .97, "Downloaded poster lacks visible tonal variation: " + deviation.toFixed(2));
  assert.equal(mismatched, 0, "Downloaded poster pixels differ from the displayed canvas");
  if (filename) await download.saveAs(output(filename));
  return createHash("sha256").update(bytes).digest("hex");
}

async function checkPosters(page, base, resources) {
  const hashes = new Set();
  for (const route of ["report", "mocks"]) {
    await page.goto(base + "/#/" + route);
    const isStudy = route === "report";
    const surface = isStudy ? page.locator("#main") : page.locator("[data-mock-certificate]");
    const trigger = surface.getByRole("button", { name: isStudy ? "生成学习打卡海报" : "生成模考成绩海报", exact: true });
    const print = surface.getByRole("button", { name: isStudy ? "打印 / 导出 PDF 报告" : "打印 / 导出模考成绩单", exact: true });
    await trigger.waitFor();
    assert.ok(await print.isVisible());
    assert.equal(await print.evaluate(el => el.nextElementSibling?.textContent.trim()), await trigger.textContent(),
      "Poster action should be beside the print action");
    const theme = isStudy ? "miku" : "paper";
    await applyAppearance(page, { theme });
    if (isStudy) assert.ok(!resources.some(name => name.startsWith("share-poster.")), "Poster files loaded before opening");
    await trigger.focus();
    await trigger.press("Enter");
    const dialog = page.getByRole("dialog").filter({ has: page.locator("canvas") });
    await dialog.waitFor();
    const canvas = dialog.locator("canvas");
    assert.deepEqual(await canvas.evaluate(el => [el.width, el.height]), [1080, 1440]);
    const description = await canvas.getAttribute("aria-label");
    assert.match(description, /林青/);
    for (const fact of isStudy
      ? ["掌握核心词 5", "练习核心词 12", "完成阅读 2 篇", "连续 4 天"]
      : ["第 3 轮", "A 类", "写作已交卷", "口语未交卷", "优势", "优先复习"]) {
      assert.ok(description.includes(fact), fact + " missing from accessible poster description: " + description);
    }
    const bounds = await canvas.boundingBox();
    assert.ok(bounds && Math.abs(bounds.width / bounds.height - .75) < .02, "Preview must retain the 3:4 ratio");
    assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)), "Dialog must receive focus");
    const selected = dialog.locator("[data-poster-style][aria-pressed=true]");
    assert.equal(await selected.getAttribute("data-poster-style"), isStudy ? "miku" : "academy");
    for (const style of styles) {
      await dialog.locator('[data-poster-style="' + style + '"]').click();
      assert.equal(await selected.getAttribute("data-poster-style"), style);
      if (isStudy && style === "miku") await capture(page, "poster-modal-miku.png");
      if (!isStudy && style === "academy") await capture(page, "poster-modal-academy.png");
      hashes.add(await downloadPoster(page, dialog, isStudy && style === "miku-night" ? "poster-miku-night-1080x1440.png" : null));
    }
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement), "Escape must restore the original trigger's focus");
    if (isStudy) {
      await applyAppearance(page, { theme: "miku-night" });
      await trigger.click();
      await dialog.waitFor();
      assert.equal(await selected.getAttribute("data-poster-style"), "miku-night");
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
    }
  }
  assert.equal(hashes.size, 6, "Both poster modes and all three styles must produce distinct artwork");
  for (const ext of ["js", "css"]) assert.ok(resources.includes("share-poster." + ext));
}

async function checkGrammar(page, base, resources) {
  await page.goto(base + "/#/accuracy");
  const triggerSelector = "[data-grammar-cheatsheet-toggle]";
  const trigger = page.locator(triggerSelector);
  const panel = page.locator(sheet);
  await trigger.waitFor();
  assert.ok(!await panel.isVisible());
  assert.ok(!resources.some(name => name.startsWith("grammar-cheatsheet.")), "Grammar files loaded before opening");
  await trigger.click();
  await panel.waitFor();
  const tabs = panel.getByRole("tab");
  assert.equal(await tabs.count(), 4);
  for (const theme of themes) {
    await applyAppearance(page, { theme });
    assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
    const seen = new Set();
    const entry = await panelContrast(page, triggerSelector);
    assert.ok(entry.tested && entry.lowest >= 4.5, theme + " grammar trigger contrast " + entry.lowest);
    let lowest = entry.lowest;
    for (const [index, category] of categories.entries()) {
      const tab = panel.getByRole("tab", { name: new RegExp(category) });
      await tab.click();
      assert.equal(await tab.getAttribute("aria-selected"), "true");
      const picks = panel.locator("[data-grammar-pick]");
      assert.ok(await picks.count());
      for (const [position, pick] of (await picks.all()).entries()) {
        const id = await pick.getAttribute("data-grammar-pick");
        assert.ok(!seen.has(id), "Pattern in multiple categories: " + id);
        seen.add(id);
        await pick.click();
        const card = panel.locator('[data-grammar-pattern="' + id + '"]');
        await card.waitFor();
        if (position === 0 && ((theme === "paper" && index === 0) || (theme === "miku-night" && index === 3))) {
          await capture(page, "grammar-cheatsheet-" + theme + ".png", sheet);
        }
        const check = await panelContrast(page, sheet);
        assert.ok(check.tested >= 10, "Too few visible grammar text runs sampled");
        assert.ok(check.lowest >= 4.5, [theme, id, check.label, check.lowest.toFixed(2) + ":1"].join(" · "));
        lowest = Math.min(lowest, check.lowest);
        if (position === 0) {
          const expected = (await card.locator("[data-grammar-formula]").innerText()).trim();
          assert.match(expected, /[a-z]/i);
          await card.getByRole("button", { name: "复制模板句", exact: true }).click();
          await page.waitForFunction(async expected => await navigator.clipboard.readText() === expected, expected);
          const feedback = await panelContrast(page, "[data-grammar-copy-status]");
          assert.ok(feedback.tested && feedback.lowest >= 4.5, theme + " copy feedback contrast " + feedback.lowest);
          lowest = Math.min(lowest, feedback.lowest);
        }
      }
    }
    assert.equal(seen.size, 12);
    console.log(theme + " · 12 grammar patterns · minimum text contrast " + lowest.toFixed(2) + ":1");
  }
  await trigger.click();
  await panel.waitFor({ state: "hidden" });
  for (const ext of ["js", "css"]) assert.ok(resources.includes("grammar-cheatsheet." + ext));
}

async function checkNarrowScreen(page, base) {
  await page.setViewportSize({ width: 390, height: 844 });
  const checkWidth = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await page.goto(base + "/#/report");
  const trigger = page.getByRole("button", { name: "生成学习打卡海报", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog").filter({ has: page.locator("canvas") });
  await dialog.waitFor();
  for (const style of styles) await dialog.locator('[data-poster-style="' + style + '"]').click();
  await dialog.getByRole("button", { name: "下载高清 PNG 海报", exact: true }).click({ trial: true });
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1), "Poster dialog overflows horizontally");
  await checkWidth();
  await page.keyboard.press("Escape");
  await page.goto(base + "/#/accuracy");
  await page.locator("[data-grammar-cheatsheet-toggle]").click();
  const panel = page.locator(sheet);
  const tabs = panel.getByRole("tab");
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
  assert.ok(await tabs.nth(1).evaluate(el => el === document.activeElement));
  await panel.locator("[data-grammar-pick]").last().click();
  await panel.getByRole("button", { name: "复制模板句", exact: true }).click({ trial: true });
  assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), "Grammar panel overflows horizontally");
  await checkWidth();
}

await mkdir(directory, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const context = await browser.newContext({ viewport: desktop, deviceScaleFactor: 1, reducedMotion: "reduce" });
  try {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
    const page = await context.newPage(), errors = [], resources = [];
    page.setDefaultTimeout(9000);
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => resources.push(new URL(request.url()).pathname.split("/").pop()));
    await page.goto(base + "/#/report");
    await page.locator("[data-milestone-shelf]").waitFor();
    await prepareLearner(page);
    await page.goto(base + "/#/mocks");
    await page.locator("[data-mock-certificate]").waitFor();
    await checkGrammar(page, base, resources);
    await checkPosters(page, base, resources);
    await checkNarrowScreen(page, base);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});
console.log("PASS · six downloaded PNGs verified against their previews, four desktop screenshots and one full-size poster saved");
