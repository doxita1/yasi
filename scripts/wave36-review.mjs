import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { listeningSets } from "../public/input-listening.js";
import { canonicalInputUnit } from "../public/input-routes.js";
import { THEME_LABELS } from "../public/theme.js";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const shots = new URL("../.local/wave36-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 };
const audioSelector = ".ts-transport audio";
const step = "[data-blind-step]";
const input = "[data-blind-input]";
const jump = "[data-blind-jump]";
const rates = [0.75, 0.9, 1, 1.15, 1.25];
const modes = ["match", "near", "missing", "extra"];
const examples = [
  {
    id: "commuter", account: "a",
    reference: "The passenger count rose the same week that the discount started.",
    typed: "The pasenger count rose the same week that the started early.",
    screenshotDraft: "The passenger count rose the same week",
    near: "passenger", misspelling: "pasenger", missing: "discount", extra: "early",
    matchCount: 9, denominator: 11, shot: "blind-dictation-paper.png",
  },
  {
    id: "ted-conversation", account: "b",
    reference: "Were you nervous?", typed: "Were nervos", screenshotDraft: "Were",
    near: "nervous", misspelling: "nervos", missing: "you", extra: "",
    matchCount: 1, denominator: 3, shot: "ted-blind-dictation-paper.png",
  },
];

async function capture(page, filename, results = false) {
  await page.mouse.move(0, 0);
  await page.evaluate(async results => {
    await document.fonts.ready;
    const header = document.querySelector(".ts-head");
    const bottom = document.querySelector("[data-blind-result]")?.getBoundingClientRect().bottom;
    const offset = results && bottom ? Math.max(0, bottom - innerHeight + 64) : 0;
    const top = header.getBoundingClientRect().top;
    scrollBy({ top: results ? Math.max(offset, top - 80) : top - 94, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, results);
  const png = await page.screenshot({
    path: fileURLToPath(new URL(filename, shots)), animations: "disabled", caret: "hide",
  });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [desktop.width, desktop.height]);
  console.log("Captured", filename);
}

async function readyAudio(page) {
  await page.waitForFunction(sel => {
    const audio = document.querySelector(sel);
    return audio && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA &&
      Number.isFinite(audio.duration) && audio.duration > 0;
  }, audioSelector);
}

async function checkRates(page) {
  const controls = page.locator("[data-ts-rate]");
  assert.deepEqual(await controls.allTextContents(), rates.map(r => (r === 1 ? "1.0" : String(r)) + "×"));
  for (const rate of [...rates, 1]) {
    await controls.filter({ hasText: rate === 1 ? "1.0×" : String(rate) + "×" }).click();
    await page.waitForFunction(expected => {
      const audio = document.querySelector(".ts-transport audio");
      const selected = document.querySelectorAll('[data-ts-rate][aria-pressed="true"]');
      return Math.abs(audio.playbackRate - expected) < .00001 &&
        selected.length === 1 && Number(selected[0].value) === expected;
    }, rate);
  }
}

// Count Chromium's actual listeners on live targets shared by both modes.
// This observes native AbortSignal cleanup without patching EventTarget.
async function listenerInventory(cdp) {
  const result = {};
  const relevant = new Set(["click", "input", "change", "keydown", "keyup", "pagehide",
    "play", "playing", "pause", "timeupdate", "ended", "loadedmetadata", "ratechange", "seeked"]);
  for (const target of ["window", "document", "document.querySelector('.ts-page')",
    "document.querySelector('#ts-blind-lab')", "document.querySelector('.ts-transport audio')"]) {
    const { result: { objectId } } = await cdp.send("Runtime.evaluate", { expression: target });
    const { listeners } = await cdp.send("DOMDebugger.getEventListeners", { objectId });
    result[target] = listeners.filter(row => relevant.has(row.type))
      .map(row => [row.type, row.scriptId, row.lineNumber, row.columnNumber].join("/")).sort();
    await cdp.send("Runtime.releaseObject", { objectId });
  }
  return result;
}

async function verifyModeCleanup(page, requests, marks) {
  const cdp = await page.context().newCDPSession(page);
  const toggle = page.locator("[data-ts-blind]");
  const src = await page.locator(audioSelector).evaluate(audio => {
    audio.dataset.wave36Identity = "transport";
    return audio.currentSrc;
  });
  const downloads = () => requests.filter(p => p.endsWith(".mp3")).length;
  const before = downloads();
  const baseline = await listenerInventory(cdp);
  let mounted;
  try {
    for (let i = 0; i < 3; i++) {
      await toggle.click();
      await page.locator(input).waitFor();
      const active = await listenerInventory(cdp);
      if (!mounted) mounted = active;
      else assert.deepEqual(active, mounted, "Repeated mounting registered duplicate listeners");
      await toggle.click();
      await page.locator(".ts-manuscript").waitFor();
      assert.equal(await page.locator(input).isVisible(), false);
      assert.deepEqual(await listenerInventory(cdp), baseline, "Full transcript retained blind-mode listeners");
      assert.equal(await page.locator(audioSelector).getAttribute("data-wave36-identity"), "transport");
      assert.equal(await page.locator(audioSelector).evaluate(a => a.currentSrc), src);
    }
    assert.equal(downloads(), before, "Mode changes must reuse the loaded MP3");
    await page.locator('[data-seek-index="1"]').click();
    await page.waitForFunction(start => {
      const a = document.querySelector(".ts-transport audio");
      return !a.paused && !a.seeking && a.currentTime > start + .02 && a.currentTime < start + 1;
    }, marks[1]);
    await page.locator(audioSelector).evaluate(a => a.pause());
  } finally {
    await cdp.detach();
  }
}

async function verifyCue(page, cueIndex, marks) {
  const audio = page.locator(audioSelector);
  const start = marks[cueIndex], end = marks[cueIndex + 1] ?? await audio.evaluate(a => a.duration);
  assert.ok(end > start + .1);
  async function playingAtStart() {
    await page.waitForFunction(({ start, end }) => {
      const a = document.querySelector(".ts-transport audio");
      return !a.paused && !a.seeking && a.currentTime > start + .025 &&
        a.currentTime < Math.min(start + 1.2, end);
    }, { start, end }, { polling: 20 });
  }
  await page.locator("[data-blind-play]").click();
  await playingAtStart();
  const pcm = await audio.evaluate(async (a, { start, end }) => {
    const response = await fetch(a.currentSrc);
    const buffer = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await response.arrayBuffer());
    const channel = buffer.getChannelData(0);
    let peak = 0;
    for (let i = Math.floor(start * buffer.sampleRate); i < end * buffer.sampleRate && i < channel.length; i += 7)
      peak = Math.max(peak, Math.abs(channel[i]));
    return { peak, decodedDuration: buffer.duration, duration: a.duration };
  }, { start, end });
  assert.ok(pcm.peak > .01, "The decoded cue must contain audible samples");
  assert.ok(Math.abs(pcm.duration - pcm.decodedDuration) < .25, "The MP3 decoder agrees with the media transport");

  await audio.evaluate((a, end) => { if (!a.paused) a.currentTime = end - .09; }, end);
  await page.waitForFunction(end => {
    const a = document.querySelector(".ts-transport audio");
    return a.paused && Math.abs(a.currentTime - end) < .20;
  }, end);
  await page.locator(input).press("Tab");
  await playingAtStart();
  const loop = page.locator("[data-blind-loop]");
  await loop.click();
  assert.equal(await loop.getAttribute("aria-pressed"), "true");
  await audio.evaluate((a, end) => { a.currentTime = end - .08; }, end);
  await playingAtStart();
  await loop.click();
  assert.equal(await loop.getAttribute("aria-pressed"), "false");
  await audio.evaluate(a => a.pause());
}

async function compareDiff(page, example) {
  const tokens = page.locator("[data-blind-result] [data-blind-type]");
  const counts = await Promise.all(modes.map(type =>
    tokens.and(page.locator('[data-blind-type="' + type + '"]')).count()));
  assert.deepEqual(counts, [example.matchCount, 1, 1, example.extra ? 1 : 0]);
  const token = type => page.locator('[data-blind-result] [data-blind-type="' + type + '"]');
  assert.equal((await token("near").getAttribute("data-reference")).toLowerCase(), example.near);
  assert.equal((await token("near").getAttribute("data-typed")).toLowerCase(), example.misspelling);
  assert.equal((await token("missing").getAttribute("data-reference")).toLowerCase(), example.missing);
  assert.ok((await token("near").innerText()).includes(example.near));
  assert.ok((await token("near").innerText()).includes(example.misspelling));
  if (example.extra) assert.equal(await token("extra").getAttribute("data-typed"), example.extra);
  assert.match(await page.locator("[data-blind-accuracy]").innerText(),
    new RegExp(String(Math.round(100 * example.matchCount / example.denominator)) + "\\s*%"));
}

async function verifyThemes(page) {
  const original = page.viewportSize();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    for (const theme of Object.keys(THEME_LABELS)) {
      await applyAppearance(page, { theme });
      const state = await page.evaluate(() => {
        const html = document.documentElement, area = document.querySelector(".mainarea");
        const selectors = ["[data-blind-input]", "[data-blind-result]", "[data-blind-save]"];
        return { ...html.dataset, width: html.scrollWidth,
          image: getComputedStyle(area, "::before").backgroundImage,
          controlsFit: selectors.every(s => {
            const r = document.querySelector(s).getBoundingClientRect();
            return r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1;
          }) };
      });
      assert.equal(state.theme, theme);
      assert.equal(state.width, width, theme + " layout overflows at " + width);
      assert.ok(state.controlsFit, theme + " has clipped controls at " + width);
      if (theme === "miku" || theme === "miku-night") {
        assert.equal(state.wallpaperMode, "ambient");
        assert.match(state.image, /miku-stage\.webp/);
        if (width === 1440) await capture(page, "blind-dictation-diff-" + theme + ".png", true);
      }
    }
  }
  await page.setViewportSize(original);
  await applyAppearance(page, { theme: "paper" });
}

async function checkSaved(page, example, track, index) {
  const snapshot = await page.evaluate(async ({ term, track }) => {
    const { getState } = await import("/sync.js");
    const { review, attempts } = getState();
    return {
      row: Object.entries(review).find(([, r]) => r.word?.toLowerCase() === term),
      attempt: attempts["blind:" + track],
    };
  }, { term: example.near, track });
  const { row, attempt } = snapshot;
  assert.ok(row, example.near + " missing from review");
  assert.ok(attempt.completedIndices.includes(index));
  assert.equal(attempt.currentIndex, index);
  assert.ok(Number.isFinite(Date.parse(attempt.updatedAt)));
  assert.equal(attempt.accuracy, Math.round(100 * example.matchCount / example.denominator));
  assert.equal(attempt.sentences[index].typed, example.typed);
  assert.equal(row[1].example, example.reference);
  assert.equal(row[1].labRoute, "transcript/" + track + "/blind/cue/" + (index + 1));
  return { key: row[0], route: row[1].labRoute };
}

async function checkReviewRoutes(page, base, example, saved, index) {
  await page.goto(base + "/#/review");
  await page.locator('[data-key="' + saved.key + '"]').click();
  const link = page.locator('a[href="#/' + saved.route + '"]');
  await link.waitFor();
  await page.goto(base + "/#/mistakes");
  await page.locator('[data-mistake-key] a[href="#/' + saved.route + '"]').click();
  await page.locator(step).waitFor();
  assert.equal(await page.locator(jump).inputValue(), String(index));
  await page.goto(base + "/#/words/due/flashcards");
  const cloze = await page.locator("[data-fc-cue]").innerText();
  assert.match(cloze, /_{2,}/);
  assert.ok(!cloze.toLowerCase().includes(example.near), "Flashcard front revealed the missing word");
  await page.locator('[data-fc="flip"]').click();
  assert.equal((await page.locator("[data-fc-term]").innerText()).toLowerCase(), example.near);
  await page.locator("[data-fc-sources]").locator(link).waitFor();
  await page.locator('[data-fc-rating="good"]').click();
  const handoff = page.locator(".fc-summary-actions [data-fc-practice]");
  assert.equal(await handoff.getAttribute("href"), "#/" + saved.route);
  const rating = await page.evaluate(async key =>
    (await import("/sync.js")).getState().review[key]?.flashcard?.rating, saved.key);
  assert.equal(rating, "good");
  await handoff.click();
  await page.locator(step).waitFor();
  assert.equal(await page.locator(jump).inputValue(), String(index));
}

async function trackStudy(browser, base, example, marks) {
  const index = listeningSets.findIndex(x => x.id === example.id), set = listeningSets[index];
  const track = "listening/" + canonicalInputUnit("listening", index);
  const context = await browser.newContext({ viewport: desktop, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const cookie = { name: "yasi-preview", value: example.account, url: base };
  await context.addCookies([cookie]);
  const page = await context.newPage();
  const errors = [], requests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", r => requests.push(new URL(r.url()).pathname));
  page.setDefaultTimeout(9000);
  try {
    await page.goto(base + "/#/transcript/" + track);
    await page.locator(".ts-manuscript").waitFor();
    await readyAudio(page);
    assert.ok(!requests.some(p => /\/(?:listening-blind|dictation-diff)\.(?:js|css)$/.test(p)), "Full transcript eagerly requested blind trainer assets");
    await verifyModeCleanup(page, requests, marks);
    assert.ok(requests.some(p => p.endsWith("/listening-blind.css")));
    assert.ok(requests.some(p => p.endsWith("/dictation-diff.js")));
    const lines = (await page.locator(".ts-manuscript [data-seek-index]").allTextContents()).map(s => s.trim());
    const cueIndex = lines.indexOf(example.reference);
    assert.ok(cueIndex >= 0, example.id + " lacks the reference cue");
    assert.equal(marks.length, lines.length);
    await page.locator("[data-ts-blind]").click();
    await page.locator(input).waitFor();
    assert.equal(await page.locator(".ts-manuscript").isVisible(), false);
    await checkRates(page);
    await page.locator(jump).selectOption(String(cueIndex));
    assert.ok((await page.locator(step).innerText()).includes(String(cueIndex + 1)));
    await page.locator("[data-blind-prev]").click();
    assert.equal(await page.locator(jump).inputValue(), String(cueIndex - 1));
    await page.locator("[data-blind-next]").click();
    assert.equal(await page.locator(jump).inputValue(), String(cueIndex));
    await verifyCue(page, cueIndex, marks);
    const hint = page.locator("[data-blind-hint-text]"), original = page.locator("[data-blind-original-text]");
    assert.equal(await hint.isVisible(), false);
    assert.equal(await original.isVisible(), false);
    await page.locator("[data-blind-hint]").click();
    const hints = (await hint.innerText()).trim().split(/\s+/);
    assert.equal(hints.length, example.denominator);
    assert.ok(hints.every(word => /^[a-z]_*(?:[.,!?])?$/i.test(word)));
    assert.ok(!(await hint.innerText()).toLowerCase().includes(example.near));
    await page.locator(input).fill(example.screenshotDraft);
    await capture(page, example.shot);
    await page.locator("[data-blind-original]").click();
    assert.equal((await original.innerText()).trim(), example.reference);
    await page.locator("[data-blind-original]").click();
    await page.locator("[data-blind-hint]").click();
    await page.locator(input).fill(example.typed);
    await page.locator("[data-blind-check]").click();
    await compareDiff(page, example);
    if (!set.ted) await verifyThemes(page);
    const chip = page.locator('button[data-blind-save="' + example.near + '" i]');
    assert.match(await chip.innerText(), /加入复习/);
    await chip.click();
    assert.match(await chip.innerText(), /已加入复习\s*✓/);
    const saved = await checkSaved(page, example, track, cueIndex);
    await page.reload();
    await page.locator(input).waitFor();
    assert.equal(await page.locator(jump).inputValue(), String(cueIndex));
    assert.equal(await page.locator(input).inputValue(), example.typed);
    await compareDiff(page, example);
    assert.match(await chip.innerText(), /已加入复习\s*✓/);
    await checkSaved(page, example, track, cueIndex);
    assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
    const remote = await browser.newContext({ viewport: desktop });
    try {
      await remote.addCookies([cookie]);
      const second = await remote.newPage();
      await second.goto(base + "/#/transcript/" + track + "/blind");
      await second.locator(input).waitFor();
      await checkSaved(second, example, track, cueIndex);
      assert.equal(await second.locator(input).inputValue(), example.typed);
    } finally { await remote.close(); }

    await page.locator("[data-blind-next]").click();
    await page.locator(input).fill(lines[cueIndex + 1]);
    await page.locator("[data-blind-check]").click();
    const nextLength = lines[cueIndex + 1].match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu).length;
    const weighted = Math.round(100 * (nextLength + example.matchCount) / (nextLength + example.denominator));
    assert.match(await page.locator("[data-blind-track-accuracy]").innerText(), new RegExp(weighted + "\\s*%"));
    await checkReviewRoutes(page, base, example, saved, cueIndex);
    assert.deepEqual(errors, []);
    console.log("PASS", set.title, "· MP3, cue boundaries, rates, shortcuts, diff, notebook, flashcards, sync and cleanup");
  } finally { await context.close(); }
}

await mkdir(shots, { recursive: true });

async function catalogueStudy(browser, base, timings) {
  const context = await browser.newContext({ viewport: desktop, reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    const errors = [], audioFiles = new Set();
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(base + "/#/listening");
    await page.locator("[data-open-blind]").first().waitFor();
    const entries = await page.locator("[data-open-blind]").evaluateAll(links => links.map(link => link.hash));
    assert.equal(listeningSets.filter(set => !set.ted).length, 20, "IELTS sets in catalogue");
    assert.equal(listeningSets.filter(set => set.ted).length, 8, "TED talks in catalogue");
    assert.equal(entries.length, listeningSets.length);
    for (const [i, set] of listeningSets.entries()) {
      const unit = canonicalInputUnit("listening", i);
      const hash = "#/transcript/listening/" + unit + "/blind";
      assert.ok(entries.includes(hash), set.title + " lacks a direct blind-entry link");
      const route = set.audioUrl || set.ted?.audioUrl || "/input-audio/" + set.id + ".mp3";
      const [recording] = await Promise.all([
        page.waitForResponse(r => r.url() === new URL(route, base).href && r.ok()),
        page.locator('[data-open-blind][href="' + hash + '"]').click(),
      ]);
      assert.match(recording.headers()["content-type"], /audio\/mpeg/);
      audioFiles.add(recording.url());
      await page.locator(input).waitFor();
      await readyAudio(page);
      const marks = timings[set.id];
      assert.equal(await page.locator(".ts-head h1").innerText(), set.title);
      const mediaDuration = await page.locator(audioSelector).evaluate(a => a.duration);
      assert.ok(marks.every((time, index) => time >= 0 && time < mediaDuration &&
        (!index || time > marks[index - 1])), set.title + " contains an invalid cue boundary");
      assert.equal(await page.locator(jump + " option").count(), marks.length);
      const cue = Math.floor(marks.length / 2);
      await page.locator(jump).selectOption(String(cue));
      await page.locator("[data-blind-play]").click();
      await page.waitForFunction(start => {
        const a = document.querySelector(".ts-transport audio");
        return !a.paused && a.currentTime > start + .015 && a.currentTime < start + 1;
      }, marks[cue], { polling: 15 });
      const previousAudio = await page.locator(audioSelector).elementHandle();
      await page.goto(base + "/#/listening");
      await page.locator("[data-open-blind]").first().waitFor();
      assert.ok(await previousAudio.evaluate(a => a.paused && !a.isConnected && !a.hasAttribute("src")),
        set.title + " left an active media source after route teardown");
      await previousAudio.dispose();
    }
    assert.equal(audioFiles.size, listeningSets.length, "Every catalogue entry needs its own real MP3");
    assert.deepEqual(errors, []);
    console.log("PASS all IELTS sets and TED talks · unique MP3s, catalogue links, cue boundaries and midpoint playback");
  } finally { await context.close(); }
}

await runBrowserVerification(async (browser, base) => {
  const [turns, sentences] = await Promise.all(["marks", "sentence-marks"].map(async file => {
    const response = await fetch(base + "/input-audio/" + file + ".json");
    assert.ok(response.ok, "Missing " + file + ".json");
    return response.json();
  }));
  const timings = Object.fromEntries(listeningSets.map(set => [set.id,
    (set.ted ? turns[set.id].sentenceMarks : sentences[set.id]).flat()]));
  for (const example of examples) await trackStudy(browser, base, example, timings[example.id]);
  await catalogueStudy(browser, base, timings);
});
