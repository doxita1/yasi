import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { readingSets } from "../public/reading-lab.js";
import { tedSentences } from "../public/ted-segments.js";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const directory = new URL("../.local/wave43-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 };
// Solutions read from the passages. Numbers are one-based option positions.
const solutions = {
  "ted-r13-procrastination": ["FALSE", "TRUE", "NOT GIVEN", "TRUE", "B", "D", "E", "F", "Friday", "following", "wheels", "snow", "plate"],
  "ted-r14-urban-trees": [3, 1, 2, "TRUE", "FALSE", "NOT GIVEN", 2, 3, 1, "evapotranspiration", "bicycle", "neighbourhood", "register"],
  "ted-r15-gut-microbiome": ["A", "B", "D", "F", "FALSE", "TRUE", "NOT GIVEN", 4, 2, "evenness", "butyrate", "vagus", "diary"],
  "ted-r16-sleep-memory": [1, 3, 4, "NO", "NOT GIVEN", "YES", 4, 1, 3, "procedural memory", "cursor", "alertness", "random"],
};

async function theme(page, name) {
  await applyAppearance(page, { theme: name });
  assert.equal(await page.locator("html").getAttribute("data-theme"), name);
}

async function capture(page, name, anchor, visible) {
  await page.mouse.move(0, 0);
  await page.evaluate(async selector => {
    const top = selector ? scrollY + document.querySelector(selector).getBoundingClientRect().top - 14 : 0;
    scrollTo({ top, behavior: "instant" });
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, anchor);
  for (const selector of visible) {
    const rect = await page.locator(selector).first().boundingBox();
    assert.ok(rect && rect.y >= 0 && rect.y + rect.height <= desktop.height, name + " should show " + selector);
  }
  const png = await page.screenshot({
    path: fileURLToPath(new URL(name + ".png", directory)), animations: "disabled", caret: "hide",
  });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [desktop.width, desktop.height]);
}

async function checkCatalogue(page, base) {
  await page.goto(base + "/#/reading");
  await page.locator("[data-reading-cards] .readingCard").first().waitFor();
  await theme(page, "paper");
  assert.equal(await page.locator("[data-reading-completed]").innerText(), "已完成 0 / 40 篇");
  assert.match(await page.locator(".pageHead").innerText(), /共 520 道题/);
  for (const [label, count] of [
    ["原创深度长文", 18], ["TED 深度精读", 16], ["Academic 全部", 34], ["General G 类", 6], ["全部", 40],
  ]) {
    await page.getByRole("button", { name: label + " · " + count, exact: true }).click();
    assert.equal(await page.locator("[data-reading-cards] .readingCard").count(), count);
  }
  await capture(page, "reading-40-catalogue-paper", null, ["[data-reading-completed]", ".readingBrowse"]);
}

async function checkStudy(page, set) {
  await page.locator("[data-act=study]").click();
  const rows = page.locator("[data-read-par]");
  const audio = page.locator("[data-reading-audio]");
  const translations = rows.locator("[data-read-translation]");
  assert.deepEqual(await translations.allTextContents(), set.ted.zhParagraphs);
  assert.deepEqual(await rows.locator("p[lang=en]").allTextContents(), set.paragraphs.map(p => p.text));
  assert.equal(await translations.count(), 6);
  await page.locator("[data-read-zh]").click();
  assert.equal(await rows.locator("[data-read-translation]:visible").count(), 0);
  assert.equal(await rows.locator("p[lang=en]:visible").count(), 6);
  await page.locator("[data-read-zh]").click();
  assert.equal(await rows.locator("[data-read-translation]:visible").count(), 6);

  const timing = await page.evaluate(async ({ id, url }) => {
    const [marks, mp3] = await Promise.all([fetch("/ted-audio/marks.json"), fetch(url)]);
    if (!marks.ok || !mp3.ok) throw Error("Unable to fetch " + id);
    const timeline = (await marks.json())[id];
    const ctx = new AudioContext({ sampleRate: 22050 });
    try {
      const bytes = await mp3.arrayBuffer();
      const decoded = await ctx.decodeAudioData(bytes);
      if (decoded.numberOfChannels !== 1 || Math.abs(decoded.duration - timeline.duration) > 0.1)
        throw Error("Decoded audio differs from the timeline for " + id);
      const starts = timeline.sentenceMarks.flat(), samples = decoded.getChannelData(0);
      for (const [i, start] of starts.entries()) {
        const end = starts[i + 1] ?? decoded.duration;
        if (!(start < end)) throw Error(id + " invalid cue " + i);
        let peak = 0;
        for (let j = Math.ceil(start * decoded.sampleRate); j < Math.floor(end * decoded.sampleRate); j += 16)
          peak = Math.max(peak, Math.abs(samples[j]));
        if (peak < 0.02) throw Error(id + " silent cue " + i);
      }
      return timeline;
    } finally { await ctx.close(); }
  }, { id: set.id, url: set.ted.audioUrl });
  assert.equal(timing.marks[0], 0);
  assert.deepEqual(timing.sentenceMarks.map(group => group[0]), timing.marks);
  for (const [i, paragraph] of set.paragraphs.entries()) {
    const expected = tedSentences(paragraph.text);
    assert.deepEqual(await rows.nth(i).locator("[data-read-line]").allTextContents(), expected);
    assert.equal(expected.length, timing.sentenceMarks[i].length);
  }
  // Start with a paragraph cue; then select a non-initial sentence in another paragraph.
  await page.locator('[data-read-seek="2"]').click();
  await playingAt(page, timing.marks[2]);
  await rows.nth(2).locator('[data-read-sentence="0"][aria-current=true]').waitFor({ state: "attached" });
  const target = rows.first().locator("[data-read-line]").nth(1);
  const [start, end] = timing.sentenceMarks[0].slice(1, 3);
  await target.click();
  await playingAt(page, start);
  await target.locator("[aria-current=true]").waitFor({ state: "attached" });
  const loop = page.locator("[data-read-loop]");
  await loop.click();
  assert.equal(await loop.getAttribute("aria-pressed"), "true");
  await audio.evaluate((el, end) => { el.currentTime = end - 0.1; }, end);
  await playingAt(page, start);
  assert.equal(await target.locator("button").getAttribute("aria-current"), "true");
  await loop.click();
  await audio.evaluate((el, end) => { el.currentTime = end - 0.1; }, end);
  await rows.first().locator('[data-read-sentence="2"][aria-current=true]').waitFor({ state: "attached" });
  await audio.evaluate(el => el.pause());

  if (set.id === "ted-r15-gut-microbiome") {
    await theme(page, "miku-night");
    await capture(page, "reading-ted-r15-bilingual-miku-night", ".tedReadPlayer", [
      "[data-reading-audio]", ".tedReadArticle h2", '[data-read-par="0"] p[lang=en]', '[data-read-par="0"] [data-read-translation]',
    ]);
    await page.locator("[data-vocab-lens]").click();
    await rows.locator("[data-read-line] [data-lens-word]").first().click();
    await page.locator(".lens-card [data-lens-close]").click();
    assert.equal(await audio.evaluate(el => el.paused), true);
    await page.locator("[data-vocab-lens]").click();
    await rows.nth(1).locator('[data-read-sentence="1"]').press("Enter");
    await playingAt(page, timing.sentenceMarks[1][1]);
  }
  await page.locator("[data-act=exit-study]").click();
}

async function playingAt(page, start) {
  await page.waitForFunction(start => {
    const el = document.querySelector("[data-reading-audio]");
    return !el.paused && !el.seeking && el.currentTime >= start && el.currentTime < start + 0.8;
  }, start, { timeout: 5000 });
}

async function checkGrade(page, set, answers) {
  const card = page.locator(".questionCard");
  const questions = set.groups.flatMap(g => g.questions);
  assert.equal(questions.length, 13);
  assert.equal(answers.length, 13);
  await page.locator("[data-act=start-timed]").click();
  await card.waitFor();
  if (set.id === "ted-r13-procrastination") {
    await theme(page, "miku");
    await capture(page, "reading-ted-r13-miku", null, [".readerHeading h1", ".questionCard h3"]);
  }
  for (const [i, answer] of answers.entries()) {
    assert.equal(await card.locator("h3").textContent(), questions[i].prompt);
    const radios = card.getByRole("radio");
    if (typeof answer === "number") await radios.nth(answer - 1).check();
    else if (await radios.count()) await card.getByRole("radio", { name: answer, exact: true }).check();
    else await card.locator("[data-fill]").fill(answer);
    await card.locator(i === 12 ? "[data-act=submit]" : "[data-act=next]").click();
  }
  await page.locator("[data-act=confirm]").click();
  assert.match(await page.locator(".sheetResult h2").innerText(), /^13 \/ 13\b/, set.id);
  for (const [i, question] of questions.entries()) {
    await page.locator('[data-jump="' + i + '"]').click();
    assert.equal(await card.locator(".readFeedback.correct blockquote").textContent(), question.evidence);
    await card.locator("[data-act=locate]").click();
    const mark = page.locator("#reading-evidence");
    assert.equal(await mark.textContent(), question.evidence);
    assert.equal(await mark.evaluate(el => document.activeElement === el && el.closest("[data-par]").dataset.par), question.paragraph);
    assert.ok(set.paragraphs.find(p => p.label === question.paragraph).text.includes(question.evidence));
  }
  if (set.id === "ted-r16-sleep-memory") {
    await theme(page, "paper");
    await capture(page, "reading-ted-r16-review-paper", ".readerHeading", [
      ".readerHeading h1", ".sheetResult h2", "#reading-evidence", ".readFeedback blockquote",
    ]);
  }
  await page.getByRole("link", { name: "← 全部阅读" }).click();
  assert.match(await page.locator('.readingCard[href="#/reading/' + set.id + '"] .readingScore').innerText(), /13 \/ 13/);
  console.log(set.id + " · 13/13 · 13 evidence jumps · bilingual audio and sentence loop");
}

await mkdir(directory, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const page = await browser.newPage({ viewport: desktop, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await checkCatalogue(page, base);
    const sets = readingSets.filter(s => Object.hasOwn(solutions, s.id));
    for (const set of sets) {
      await page.locator('.readingCard[href="#/reading/' + set.id + '"]').click();
      await checkStudy(page, set);
      await checkGrade(page, set, solutions[set.id]);
    }
    assert.equal(sets.length, 4);
    assert.equal(await page.locator("[data-reading-completed]").innerText(), "已完成 4 / 40 篇");
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
});
