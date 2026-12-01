import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { readingSets } from "../public/reading-lab.js";
import { THEME_LABELS } from "../public/theme.js";
import { applyAppearance } from "./wave23-review.mjs";
import { runBrowserVerification } from "./exam-level-browser.mjs";

const shots = new URL("../.local/wave32-shots/", import.meta.url);
const reading = readingSets.find(set => set.id === "ac-01-beyond-the-counter");
const cambridge = JSON.parse(await readFile(new URL("../public/real-exams/cam10-a.json", import.meta.url))).tests[0];
const mark = color => 'mark.exam-highlight[data-color="' + color + '"]';
const split = "[data-exam-split]";
const separator = '.exam-separator[role="separator"]';

async function capture(page, file) {
  await page.evaluate(async () => {
    scrollTo({ top: 0, behavior: "instant" });
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const png = await page.screenshot({ path: fileURLToPath(new URL(file, shots)), animations: "disabled" });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1440, 960]);
  console.log("Captured", file);
}

async function highlight(page, paragraph, phrase, color) {
  // Use Chromium's selection API. Color and erase actions go through real pointer clicks.
  await paragraph.evaluate((el, phrase) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const start = node.data.indexOf(phrase);
      if (start < 0) continue;
      const range = new Range();
      range.setStart(node, start);
      range.setEnd(node, start + phrase.length);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      return;
    }
    throw Error("Missing passage phrase " + phrase);
  }, phrase);
  const palette = page.locator(".exam-palette");
  await palette.waitFor();
  assert.ok(await palette.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
  }), "Palette must fit the viewport");
  await palette.locator('[data-exam-color="' + color + '"]').click();
  assert.equal(await paragraph.locator(mark(color)).textContent(), phrase);
}

async function checkThemeContrast(page) {
  let minimum = Infinity;
  for (const theme of Object.keys(THEME_LABELS)) {
    await applyAppearance(page, { theme });
    const ratios = await page.locator("mark.exam-highlight").evaluateAll(els => {
      function luminance(rgb) {
        const components = rgb.match(/[\d.]+/g).map(n => Number(n) / 255)
          .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
        return .2126 * components[0] + .7152 * components[1] + .0722 * components[2];
      }
      return els.map(el => {
        const style = getComputedStyle(el);
        const fg = luminance(style.color), bg = luminance(style.backgroundColor);
        return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05);
      });
    });
    assert.equal(ratios.length, 3);
    for (const ratio of ratios) assert.ok(ratio >= 4.5, theme + " text contrast " + ratio);
    minimum = Math.min(minimum, ...ratios);
  }
  await applyAppearance(page, { theme: "paper" });
  console.log("All eight themes passed. Lowest highlight contrast", minimum.toFixed(2) + ":1");
}

async function reviewErgonomics(page, passage, question, targetRatio) {
  const size = el => el.evaluate(node => parseFloat(getComputedStyle(node).fontSize));
  const setScale = key => page.locator('[data-exam-font="' + key + '"]').click();
  await setScale("sm");
  const before = [await size(passage), await size(question)];
  await setScale("lg");
  assert.ok(await size(passage) > before[0] && await size(question) > before[1]);
  const divider = page.locator(separator);
  await divider.dblclick();
  assert.equal(await divider.getAttribute("aria-valuenow"), "50");
  await divider.press("ArrowLeft");
  assert.ok(Number(await divider.getAttribute("aria-valuenow")) < 50);
  await divider.press("ArrowRight");
  assert.equal(await divider.getAttribute("aria-valuenow"), "50");
  const grid = await page.locator(split).boundingBox(), grip = await divider.boundingBox();
  const y = Math.min(grip.y + 80, page.viewportSize().height - 15);
  await page.mouse.move(grip.x + grip.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(grid.x + grid.width * targetRatio / 100, y, { steps: 10 });
  await page.mouse.up();
  assert.ok(Math.abs(Number(await divider.getAttribute("aria-valuenow")) - targetRatio) <= 1);
  const left = await page.locator(split + " > :first-child").boundingBox();
  assert.ok(Math.abs(left.width / grid.width * 100 - targetRatio) < 2, "Pane width follows the handle");
}

async function checkReload(page, marks, ratio) {
  await page.reload();
  await page.locator(mark("yellow")).waitFor();
  for (const [color, phrase] of marks) assert.equal(await page.locator(mark(color)).textContent(), phrase);
  assert.equal(await page.locator('[data-exam-font="lg"]').getAttribute("aria-pressed"), "true");
  assert.ok(Math.abs(Number(await page.locator(separator).getAttribute("aria-valuenow")) - ratio) <= 1);
}

async function strikes(correctControl, wrongControl) {
  const entry = control => control.locator("xpath=ancestor::*[@data-exam-option][1]");
  const right = entry(correctControl), wrong = entry(wrongControl);
  await correctControl.click({ button: "right" });
  assert.match(await right.getAttribute("class"), /is-eliminated/);
  await correctControl.click();
  assert.doesNotMatch(await right.getAttribute("class"), /is-eliminated/);
  const strike = wrong.locator("[data-exam-strike]");
  await wrong.hover();
  await strike.click();
  assert.match(await wrong.getAttribute("class"), /is-eliminated/);
  assert.equal(await strike.getAttribute("aria-pressed"), "true");
  await wrongControl.click({ button: "right" });
  assert.doesNotMatch(await wrong.getAttribute("class"), /is-eliminated/);
  await wrongControl.click({ button: "right" });
  assert.match(await wrong.getAttribute("class"), /is-eliminated/);
}

async function setFocus(page, active) {
  const toggle = page.locator("[data-exam-focus]");
  await toggle.click();
  assert.equal(await toggle.getAttribute("aria-pressed"), String(active));
  assert.equal(await page.locator(".sidebar").isVisible(), !active);
  assert.equal(await page.locator(".topbar").isVisible(), !active);
}

async function clearMarks(page) {
  await page.locator(mark("mint")).click();
  await page.locator(".exam-palette [data-exam-remove]").click();
  assert.equal(await page.locator(mark("mint")).count(), 0);
  assert.equal(await page.locator(mark("pink")).count(), 1);
  await page.locator("[data-exam-clear]").click();
  assert.equal(await page.locator("mark.exam-highlight").count(), 0);
  assert.equal(await page.locator("[data-exam-clear]").isVisible(), false);
  await page.reload();
  await page.locator("[data-exam-focus]").waitFor();
  assert.equal(await page.locator("mark.exam-highlight").count(), 0);
}

async function checkLensDrag(page, paragraph) {
  const lens = page.locator("[data-vocab-lens]").first();
  await lens.click();
  await paragraph.scrollIntoViewIfNeeded();
  const points = await paragraph.evaluate(el => [...el.querySelectorAll("[data-lens-word]")].slice(0, 2).map((word, i) => {
    const text = word.firstChild, range = new Range();
    range.setStart(text, i ? text.length - 1 : 0);
    range.setEnd(text, i ? text.length : 1);
    const rect = range.getBoundingClientRect();
    return [i ? rect.right - .4 : rect.left + .4, rect.top + rect.height / 2];
  }));
  assert.equal(points.length, 2);
  await page.mouse.move(...points[0]);
  await page.mouse.down();
  await page.mouse.move(...points[1], { steps: 24 });
  await page.mouse.up();
  const selected = await page.evaluate(() => getSelection().toString());
  assert.ok(selected.length > 0);
  await page.locator(".exam-palette [data-exam-color=mint]").click();
  const painted = paragraph.locator(mark("mint"));
  assert.equal(await painted.textContent(), selected);
  assert.equal(await painted.locator("[data-lens-word]").count(), 2);
  await painted.locator("[data-lens-word]").first().click();
  await page.locator(".lens-card [data-lens-highlight]").click();
  await page.locator(".exam-palette [data-exam-color=pink]").click();
  await lens.click();
  assert.equal(await paragraph.locator(mark("pink")).textContent(), selected);
}

async function reviewReading(page, base) {
  await page.goto(base + "/#/reading/" + reading.id);
  const paragraph = page.locator('[data-par="A"] p');
  const marks = [["yellow", "unfamiliar objects intelligible"], ["mint", "bring neighbours together"], ["pink", "express in a figure"]];
  for (const [color, phrase] of marks) await highlight(page, paragraph, phrase, color);
  await reviewErgonomics(page, paragraph, page.locator(".questionBody h3"), 55);
  await checkReload(page, marks, 55);
  await checkThemeContrast(page);
  const radio = name => page.getByRole("radio", { name, exact: true });
  await strikes(radio("FALSE"), radio("TRUE"));
  assert.equal(await radio("FALSE").isChecked(), true);
  await page.locator('[data-act="next"]').click();
  await page.locator('[data-act="prev"]').click();
  assert.match(await page.locator(".exam-option").filter({ has: radio("TRUE") }).getAttribute("class"), /is-eliminated/);
  await capture(page, "reading-desk-pro-paper.png");
  await applyAppearance(page, { theme: "miku" });
  await page.locator(mark("pink")).click();
  await page.locator(".exam-palette [data-exam-remove]").waitFor();
  await capture(page, "reading-desk-pro-miku.png");
  await page.keyboard.press("Escape");
  await applyAppearance(page, { theme: "miku-night" });
  await setFocus(page, true);
  await capture(page, "reading-desk-immersive-miku-night.png");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".sidebar").isVisible(), true);
  await setFocus(page, true);
  await page.getByRole("link", { name: "← 全部阅读", exact: true }).click();
  await page.locator("[data-reading-cards]").waitFor();
  assert.equal(await page.locator(".topbar").isVisible(), true);
  assert.equal(await page.locator("html.exam-focus").count(), 0);
  await page.locator('a.paperCard[href="#/reading/' + reading.id + '"]').click();
  await clearMarks(page);
  await checkLensDrag(page, paragraph);
  const questions = reading.groups.flatMap(group => group.questions.map(q => ({ ...q, group })));
  for (const [i, q] of questions.entries()) {
    await page.locator('[data-jump="' + i + '"]').click();
    if (q.group.type === "text") await page.locator("[data-fill]").fill(q.answer);
    else await radio(q.answer).check();
  }
  await page.locator('[data-act="submit"]').first().click();
  await page.locator('[data-act="confirm"]').click();
  assert.match(await page.locator(".sheetResult h2").innerText(), /13 \/ 13/);
  assert.equal(await page.locator("#reading-evidence").textContent(), questions[0].evidence);
  await page.locator('[data-act="repeat"]').click();
  assert.equal(await page.locator(".exam-option.is-eliminated").count(), 0);
  assert.equal(await page.locator("[data-count]").textContent(), "0 / 13");
}

async function finishCambridge(page, paper) {
  for (const part of paper.parts) {
    await page.locator('[data-paper-part="' + part.number + '"]').click();
    for (const q of paper.questions.filter(q => q.part === part.number)) {
      const field = page.locator('[data-paper-answer="' + q.number + '"]');
      const value = q.answer.split(" / ")[0];
      const type = await field.evaluate(el => el.type);
      if (type === "text") await field.fill(value);
      else if (type === "select-one") await field.selectOption(value);
      else {
        const group = q.unorderedGroup ? '[data-first="' + q.group + '"]' : "#paper-question-" + q.number;
        const option = page.locator(group + ' [data-re-option="' + value + '"]');
        if (await option.getAttribute("aria-pressed") !== "true") await option.click();
      }
    }
  }
  await page.locator("[data-paper-submit]").first().click();
  assert.match(await page.locator("[data-paper-score]").innerText(), /40\/40/);
}

async function reviewCambridge(page, base) {
  await applyAppearance(page, { theme: "paper" });
  await page.goto(base + "/#/pastpapers");
  await page.locator('a[href="#/pastpapers/cam10-a/1/reading"]').first().click();
  const paragraphs = page.locator("[data-re-passage-text] p");
  const marks = [["yellow", "fundamental to life"], ["mint", "spectacular monuments"], ["pink", "clean, fresh groundwater"]];
  for (const [i, [color, phrase]] of marks.entries()) await highlight(page, paragraphs.nth(i === 2 ? 1 : 0), phrase, color);
  await reviewErgonomics(page, paragraphs.first(), page.locator(".re-question-stem").first(), 53);
  await checkReload(page, marks, 53);
  const option = value => page.locator('#paper-question-1 [data-re-option="' + value + '"]');
  await strikes(option("FALSE"), option("TRUE"));
  assert.equal(await page.locator('[data-paper-answer="1"]').inputValue(), "FALSE");
  await capture(page, "pastpaper-desk-pro-paper.png");
  await setFocus(page, true);
  await setFocus(page, false);
  await setFocus(page, true);
  await page.locator('.re-back[href="#/pastpapers"]').click();
  await page.locator("[data-paper-progress]").waitFor();
  assert.equal(await page.locator(".sidebar").isVisible(), true);
  await page.locator('a[href="#/pastpapers/cam10-a/1/reading"]').first().click();
  await clearMarks(page);
  await finishCambridge(page, cambridge.reading);

  await page.goto(base + "/#/pastpapers/cam10-a/1/listening");
  await page.locator('[data-paper-part="2"]').click();
  const choose = key => page.locator('[data-re-members="11,12"] [data-re-option="' + key + '"]');
  await strikes(choose("A"), choose("B"));
  await choose("C").click();
  assert.deepEqual(await page.locator('[data-paper-answer="11"],[data-paper-answer="12"]').evaluateAll(els => els.map(el => el.value)), ["A", "C"]);
  await finishCambridge(page, cambridge.listening);
}

await mkdir(shots, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
  try {
    await context.addCookies([{ name: "yasi-preview", value: "signedout", url: base }]);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await reviewReading(page, base);
    await reviewCambridge(page, base);
    assert.deepEqual(errors, []);
    console.log("PASS · Reading 13/13 · Cambridge Reading 40/40 · Cambridge Listening 40/40");
  } finally {
    await context.close();
  }
});
