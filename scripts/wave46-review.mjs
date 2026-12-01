import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { listeningSets } from "../public/input-listening.js";
import { canonicalInputUnit } from "../public/input-routes.js";
import { tedSentences } from "../public/ted-segments.js";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const output = new URL("../.local/wave46-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 };

// A learner's worked answers, transcribed independently of the production answer
// fields. Use numbers as a learner might type them, and the actual options for MCQs.
const responses = {
  "community-sports": ["30", "Reid", "P then T", "A quarter to seven", "5", "14th",
    "The court hire charge", "wooden", "12", "Her booking email"],
  "harbour-museum": ["east", "10", "The wind makes the door unsafe", "Call the archivist in advance",
    "sail loft", "20", "sand", "In the blue notebook", "To guide the children towards different objects", "red"],
  "river-plastic": ["Whether the two bridges have different fragment counts", "30",
    "Small fragments slipped through the original net", "10", "high tide", "filtered water",
    "Her fleece jacket", "pencil", "appendix", "In the discussion"],
  "dry-stone-walls": ["mortar", "At several places near the bottom of the wall", "Its stones had some freedom to move",
    "through stones", "rock type", "woodlice", "It moved more slowly than in the open field",
    "string", "sorting", "To inspect how the repair has coped with the weather"],
};

async function capture(page, file, theme, visibleEvidence) {
  await applyAppearance(page, { theme });
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    scrollTo({ top: 0, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), desktop.width);
  for (const selector of visibleEvidence) {
    const box = await page.locator(selector).first().boundingBox();
    assert.ok(box && box.width > 0 && box.y >= 0 && box.y + box.height <= desktop.height,
      file + " should visibly include " + selector);
  }
  const png = await page.screenshot({ path: fileURLToPath(new URL(file, output)), animations: "disabled", caret: "hide" });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [desktop.width, desktop.height]);
  console.log("Captured", file);
}

async function catalogue(page, base) {
  await page.goto(base + "/#/listening");
  await page.locator(".il-listening-card").first().waitFor();
  assert.match(await page.locator(".il-header p").innerText(), /20 套 IELTS 练习与 8 场 TED 精听，共 28 段录音/);
  const cards = page.locator(".il-listening-card");
  assert.equal(await cards.count(), 28);
  assert.deepEqual(await cards.locator(".il-tile h2").allTextContents(), listeningSets.map(set => set.title));
  for (const [index] of listeningSets.entries()) {
    const route = "#/transcript/listening/" + canonicalInputUnit("listening", index);
    assert.equal(await cards.nth(index).locator("[data-open-transcript]").getAttribute("href"), route);
    assert.equal(await cards.nth(index).locator("[data-open-blind]").getAttribute("href"), route + "/blind");
  }
  await capture(page, "listening-28-catalogue-paper.png", "paper",
    [".il-header h1", ".il-header p", ".il-daybar", ".il-listening-card"]);
  for (const part of [1, 2, 3, 4, "ted"]) {
    await page.locator('[data-part="' + part + '"]').click();
    const expected = listeningSets.filter(set => set.part === part).map(set => set.title);
    assert.equal(expected.length, part === "ted" ? 8 : 5);
    assert.deepEqual(await cards.locator(".il-tile h2").allTextContents(), expected);
  }
}

async function gradePaper(page, base, set, unit, timing) {
  await page.goto(base + "/#/listening/" + unit);
  await page.getByRole("heading", { level: 1, name: set.title }).waitFor();
  await page.locator("[data-do=start]").click();
  for (const [index, response] of responses[set.id].entries()) {
    const question = page.locator('[data-q="' + index + '"]');
    if (set.questions[index].kind === "gap") await question.getByRole("textbox").fill(response);
    else await question.locator("label").filter({ hasText: response }).getByRole("radio").check();
    if (set.part === 1 && index === 1) {
      await capture(page, "listening-part1-miku.png", "miku",
        [".il-header h1", ".il-audio", "[data-q='0']"]);
    }
  }
  await page.locator("[data-do=listen]").click();
  await page.waitForFunction(() => window.wave46ExamAudio?.currentTime > .10 && !window.wave46ExamAudio.paused);
  // Advance the isolated learner's real media clock and let Chromium emit ended.
  await page.evaluate(() => { const a = window.wave46ExamAudio; a.currentTime = a.duration - .15; });
  await page.getByText("已播放一次", { exact: true }).waitFor();
  await page.locator("[data-do=submit]").click();
  await page.getByText("10 / 10", { exact: true }).waitFor();
  assert.equal(await page.locator(".il-q .il-feedback.il-correct").count(), 10);
  if (set.part === 4) {
    await capture(page, "listening-part4-graded-paper.png", "paper",
      [".il-header h1", ".il-result b", "[data-q='0'] .il-feedback b"]);
  }
  for (const [i, q] of set.questions.entries()) {
    await page.locator('[data-evidence="' + i + '"]').click();
    const excerpt = page.locator('[data-excerpt="' + i + '"] blockquote');
    assert.deepEqual([await excerpt.locator("b").innerText(), await excerpt.locator("p").innerText()], set.turns[q.turn]);
    await page.waitForFunction(start => {
      const a = window.wave46ExamAudio;
      return a && !a.paused && !a.seeking && a.currentTime > start + .015 && a.currentTime < start + .95;
    }, timing.marks[q.turn], { polling: 15 });
  }
}

// Seek the actual transcript transport to every window's midpoint and observe the
// highlighted turn/sentence and a moving media clock. Independently decode the MP3
// so a playable header attached to an empty or silent segment cannot pass.
async function playMidpoints(audio, { timing, rows }) {
  const decoded = await new OfflineAudioContext(1, 1, 16000)
    .decodeAudioData(await (await fetch(audio.currentSrc)).arrayBuffer());
  const check = (ok, label) => { if (!ok) throw Error(label); };
  check(decoded.numberOfChannels === 1 && Math.abs(decoded.duration - timing.duration) < .1, "Decoded mono MP3 duration");
  check(Math.abs(audio.duration - decoded.duration) < .15, "Media and PCM duration");
  const channel = decoded.getChannelData(0);
  const probes = [];
  let index = 0;
  rows.forEach((row, turn) => {
    const turnEnd = timing.marks[turn + 1] ?? timing.duration;
    probes.push({ midpoint: (timing.marks[turn] + turnEnd) / 2, turn });
    for (let i = 0; i < row.length; i++) {
      const start = row[i], end = row[i + 1] ?? turnEnd;
      let peak = 0;
      for (let j = Math.ceil(start * decoded.sampleRate); j < Math.floor(end * decoded.sampleRate); j += 4)
        peak = Math.max(peak, Math.abs(channel[j]));
      check(peak > .02, "Silent sentence " + index);
      probes.push({ midpoint: (start + end) / 2, turn, index: index++ });
    }
  });
  for (const probe of probes) {
    const seek = new Promise(resolve => audio.addEventListener("seeked", resolve, { once: true }));
    audio.currentTime = probe.midpoint;
    await seek;
    check(Math.abs(audio.currentTime - probe.midpoint) < .01, "Midpoint seek drift");
    const turn = document.querySelector("[data-script-turn][data-current]");
    check(Number(turn?.dataset.scriptTurn) === probe.turn, "Wrong active turn at " + probe.midpoint);
    if (probe.index !== undefined) {
      const line = document.querySelector("[data-seek-index][data-current]");
      check(Number(line?.dataset.seekIndex) === probe.index, "Wrong active sentence " + probe.index);
    }
    await audio.play();
    const deadline = performance.now() + 2000;
    while (audio.currentTime <= probe.midpoint + .012 && performance.now() < deadline)
      await new Promise(requestAnimationFrame);
    check(!audio.paused && audio.currentTime > probe.midpoint + .012, "Stalled at " + probe.midpoint);
    audio.pause();
  }
  return { turns: timing.marks.length, sentences: index };
}

async function transcript(page, base, set, unit, timing, rows) {
  const url = new URL(set.audioUrl || "/input-audio/" + set.id + ".mp3", base).href;
  const [response] = await Promise.all([
    page.waitForResponse(response => response.url() === url && response.ok()),
    page.locator("[data-open-transcript]").click(),
  ]);
  assert.match(response.headers()["content-type"], /audio\/mpeg/);
  await page.waitForURL(base + "/#/transcript/listening/" + unit);
  await page.waitForFunction(() => document.querySelector(".ts-transport audio")?.readyState >= 3 &&
    document.querySelector("[data-transcript-cue]")?.disabled === false);
  const lines = set.turns.flatMap(([, line]) => tedSentences(line));
  assert.deepEqual(await page.locator("[data-seek-index]").allTextContents(), lines);
  const report = await page.locator(".ts-transport audio").evaluate(playMidpoints, { timing, rows });
  assert.deepEqual(report, { turns: set.turns.length, sentences: lines.length });
  await page.getByRole("button", { name: "精听盲听模式", exact: true }).click();
  const jump = page.locator("[data-blind-jump]");
  await jump.waitFor();
  assert.equal(new URL(page.url()).hash, "#/transcript/listening/" + unit + "/blind");
  assert.equal(await jump.locator("option").count(), lines.length);
  const index = Math.floor(lines.length / 2), marks = rows.flat();
  await jump.selectOption(String(index));
  await page.locator("[data-blind-play]").click();
  await page.waitForFunction(start => {
    const a = document.querySelector(".ts-transport audio");
    return !a.paused && !a.seeking && a.currentTime > start + .02 && a.currentTime < start + .95;
  }, marks[index], { polling: 15 });
  await page.locator("[data-blind-input]").fill(lines[index]);
  await page.locator("[data-blind-check]").click();
  assert.equal(await page.locator("[data-blind-accuracy]").innerText(), "100%");
  if (set.part === 3) {
    await capture(page, "listening-new-blind-miku-night.png", "miku-night",
      [".ts-head h1", "[data-ts-caption]", "[data-blind-step]", "[data-blind-input]"]);
  }
  console.log("PASS", set.id, "· 10/10, ten evidence replays,", report.turns, "turns and",
    report.sentences, "sentence midpoints, 100% blind dictation");
}

await mkdir(output, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const context = await browser.newContext({ viewport: desktop, deviceScaleFactor: 1, reducedMotion: "reduce" });
  try {
    await context.addCookies([{ name: "yasi-preview", value: "a", url: base }]);
    await context.addInitScript(() => {
      // Exam audio is intentionally detached from the DOM. Retain the real player
      // for observing playback and seeking without replacing its media methods.
      const NativeAudio = window.Audio;
      window.Audio = class extends NativeAudio {
        constructor(...args) { super(...args); window.wave46ExamAudio = this; }
      };
    });
    const page = await context.newPage(), errors = [];
    page.setDefaultTimeout(15000);
    page.on("pageerror", error => errors.push(error.message));
    const [turns, sentences] = await Promise.all(["marks", "sentence-marks"].map(async file => {
      const response = await fetch(base + "/input-audio/" + file + ".json");
      assert.ok(response.ok);
      return response.json();
    }));
    await catalogue(page, base);
    for (const id of Object.keys(responses)) {
      const index = listeningSets.findIndex(set => set.id === id), set = listeningSets[index];
      const unit = canonicalInputUnit("listening", index);
      await gradePaper(page, base, set, unit, turns[id]);
      await transcript(page, base, set, unit, turns[id], sentences[id]);
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
