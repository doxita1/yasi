// Run after npm run build. Use real production bundles and an isolated account.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { part1Items } from "../public/part1-drill-data.js";
import { APPEARANCE_KEY, MIKU_THEMES, THEME_LABELS } from "../public/theme.js";
import { panelContrast } from "./browser-contrast.mjs";
import { launchChromium, serveBuiltApp } from "./perf-verify.mjs";

const output = new URL("../.local/wave47-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 };
const calculator = "[data-band-calculator]", arena = ".p1-arena";
const browser = await launchChromium();
const site = await serveBuiltApp(fileURLToPath(new URL("../dist/", import.meta.url)));
const page = await browser.newPage({ viewport: desktop, deviceScaleFactor: 1, reducedMotion: "reduce" });
const errors = [];
page.setDefaultTimeout(10000);
page.on("pageerror", error => errors.push(error.message));
page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
page.on("response", response => { if (response.status() >= 400) errors.push(response.status() + " " + response.url()); });

async function go(route, selector) {
  await page.goto(site.base + "/#/" + route);
  await page.locator('#main[data-route="' + route + '"] ' + selector).first().waitFor();
}
async function appearance(theme) {
  await page.evaluate(({ key, theme, ambient }) => localStorage.setItem(key, JSON.stringify({ theme,
    ...(ambient && { wallpaper: "miku-stage", wallpaperMode: "ambient" }) })), { key: APPEARANCE_KEY, theme, ambient: MIKU_THEMES.has(theme) });
  await page.reload();
  await page.locator('html[data-theme="' + theme + '"] #main h1').first().waitFor();
  if (MIKU_THEMES.has(theme)) assert.equal(await page.locator("html").getAttribute("data-wallpaper-mode"), "ambient");
}
async function readyAudio() {
  await page.waitForFunction(() => {
    const audio = document.querySelector(".p1-arena audio");
    return audio?.readyState >= 2 && audio.duration > 0;
  });
}
async function capture(file, anchor, evidence) {
  await page.locator(anchor).evaluate(el => {
    const top = el.getBoundingClientRect().top + scrollY - 70;
    scrollTo({ top: Math.max(0, top), behavior: "instant" });
  });
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  for (const selector of evidence) {
    const b = await page.locator(selector).first().boundingBox();
    assert.ok(b && b.y >= 0 && b.y + b.height <= desktop.height, file + " should show " + selector);
  }
  const png = await page.screenshot({ path: fileURLToPath(new URL(file, output)), animations: "disabled", caret: "hide" });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [desktop.width, desktop.height]);
}
async function verifyAudioSprites() {
  const report = await page.evaluate(async () => {
    const cues = await (await fetch("/input-audio/part1-drills.json")).json();
    const reports = [];
    for (const file of new Set(cues.map(cue => cue.audio))) {
      const audio = new Audio();
      audio.preload = "auto";
      const ready = new Promise((resolve, reject) => {
        audio.onloadeddata = resolve;
        audio.onerror = () => reject(Error(file));
      });
      audio.src = file;
      await ready;
      const context = new OfflineAudioContext(1, 1, 22050);
      const decoded = await context.decodeAudioData(await (await fetch(file)).arrayBuffer());
      const items = cues.filter(item => item.audio === file);
      if (audio.readyState < 2 || !audio.duration || Math.abs(audio.duration - decoded.duration) > .12 ||
        Math.abs(decoded.duration - items.at(-1).end) > .002) throw Error(file + " duration");
      const pcm = decoded.getChannelData(0);
      for (const cue of items) {
        const first = Math.round(cue.start * decoded.sampleRate), end = Math.round(cue.end * decoded.sampleRate);
        if (first < 0 || first >= end || end > pcm.length + 1 ||
          !pcm.subarray(first, end).some(sample => Math.abs(sample) > .05)) throw Error(cue.id);
      }
      reports.push({ file, cues: items.length, seconds: decoded.duration.toFixed(3), readyState: audio.readyState });
      audio.removeAttribute("src");
      audio.load();
    }
    return reports;
  });
  assert.equal(report.length, 4);
  assert.equal(report.reduce((n, r) => n + r.cues, 0), 48);
  console.table(report);
}

async function verifyCalculator() {
  await go("report", 'a[href="#/plan/calculator"]');
  await page.getByRole("link", { name: /打开四科算分与提分路径/ }).click();
  await page.locator(calculator).waitFor();
  assert.equal(await page.locator("[data-bc-average]").innerText(), "6.625");
  assert.equal(await page.locator("[data-bc-overall]").innerText(), "6.5");
  assert.deepEqual(new Set(await page.locator(calculator + " a").evaluateAll(links => links.map(el => el.hash))),
    new Set(["#/listening", "#/dictation", "#/reading", "#/synonyms", "#/writing", "#/speaking"]));
  await go("plan", calculator);
  await capture("01-band-calc-plan.png", calculator, ["#bc-title", "[data-bc-target-line]", "[data-bc-path] li"]);
  await page.locator("[data-bc-load]").click();
  for (const skill of ["listening", "reading"]) {
    assert.equal(await page.locator('[data-bc-source="' + skill + '"]').innerText(), "真实记录");
    assert.equal(await page.locator('[data-bc-field="' + skill + '"]').inputValue(), "30");
  }
  assert.equal(await page.locator('[data-bc-source="speaking"]').innerText(), "模拟估算");
  await page.locator('[data-bc-mode="reading_g"]').click();
  assert.equal(await page.locator('[data-bc-band="reading"]').innerText(), "Band 6.0");
  assert.equal(await page.locator('[data-bc-source="reading"]').innerText(), "模拟估算");
  await page.locator('[data-bc-field="target"]').selectOption("7.5");
  await page.locator("[data-bc-save]").click();
  await page.reload();
  await page.locator(calculator).waitFor();
  assert.equal(await page.locator('[data-bc-field="target"]').inputValue(), "7.5");
  await go("mocks", 'a[href="#/plan/calculator"]');
  await page.getByRole("link", { name: /打开四科算分与提分路径/ }).click();
  await page.locator(calculator).waitFor();
  assert.equal(new URL(page.url()).hash, "#/plan/calculator");
  await go("guide/scoring", calculator);
  await appearance("miku");
  await page.locator("[data-bc-load]").click();
  await capture("02-band-calc-miku.png", calculator, ["#bc-title", "[data-bc-target-line]", "[data-bc-path] li"]);
}

async function verifyArena() {
  await go("dictation", 'a[href="#/dictation/part1"]');
  await page.locator('a[href="#/dictation/part1"]').click();
  await appearance("paper");
  await readyAudio();
  await page.locator('[data-p1-rate="0.85"]').click();
  await page.keyboard.press("r");
  await page.waitForFunction(() => {
    const a = document.querySelector(".p1-arena audio");
    return !a.paused && a.playbackRate === .85 && a.currentTime > .05;
  });
  await page.keyboard.press("h");
  assert.match(await page.locator(".p1-transcript").innerText(), /double seven/);
  await page.locator("[data-p1-answer]").fill("07742 881 350");
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("[data-p1-feedback]").getAttribute("data-p1-feedback"), "incorrect");
  assert.equal(await page.locator(".p1-trap").innerText(), part1Items[0].trap);
  await capture("03-part1-drill-desktop.png", arena, [".p1-header", ".p1-feedback", ".p1-trap"]);
  await page.locator("[data-p1-save]").click();
  await go("review", "h1");
  await page.getByText("07742 881 305", { exact: true }).first().waitFor();
  await go("dictation/part1", "[data-p1-feedback]");
  await appearance("miku-night");
  await page.locator('[data-p1-mode="spelling"]').click();
  await readyAudio();
  await page.locator('[data-p1-rate="1.15"]').click();
  await page.locator("[data-p1-play]").click();
  await page.waitForFunction(() => document.querySelector(".p1-arena audio").currentTime > .05);
  await page.locator("[data-p1-answer]").fill("cb21tn");
  await page.keyboard.press("Enter");
  await page.locator('[data-p1-feedback="correct"]').waitFor();
  await capture("04-part1-drill-miku-night.png", arena, [".p1-header", ".p1-feedback", ".p1-trap"]);
  await verifyAudioSprites();
}

async function themesAndMobile() {
  const results = [];
  for (const theme of Object.keys(THEME_LABELS)) {
    await appearance(theme);
    await page.locator("[data-p1-feedback]").waitFor();
    const drill = await panelContrast(page, arena);
    assert.ok(drill.tested > 25 && drill.lowest >= 4.5, theme + " arena " + JSON.stringify(drill));
    if (MIKU_THEMES.has(theme))
      assert.ok(await page.locator(arena + " .p1-card").first().evaluate(el =>
        [el, el.parentElement, el.closest(".p1-arena")].some(e => getComputedStyle(e).backdropFilter !== "none")));
    await go("plan", calculator);
    const band = await panelContrast(page, calculator);
    assert.ok(band.tested > 35 && band.lowest >= 4.5, theme + " calculator " + JSON.stringify(band));
    results.push({ theme, calculator: band.lowest.toFixed(2), drill: drill.lowest.toFixed(2) });
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [route, marker] of [["plan", calculator], ["dictation/part1", "[data-p1-answer]"]]) {
      await go(route, marker);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), theme + " " + route);
    }
    await page.setViewportSize(desktop);
  }
  console.table(results);
}

async function mixedSession() {
  await page.locator('[data-p1-mode="mixed"]').click();
  const seen = new Set(), groups = new Set();
  for (let i = 0; i < 10; i++) {
    const prompt = await page.locator("#p1-prompt").innerText();
    const item = part1Items.find(item => item.prompt === prompt);
    assert.ok(item && !seen.has(item.id), prompt);
    seen.add(item.id);
    groups.add(item.category);
    await page.locator("[data-p1-answer]").fill(item.answer);
    await page.keyboard.press("Enter");
    await page.locator('[data-p1-feedback="correct"]').waitFor();
    await page.keyboard.press("Enter");
    if (i === 3) {
      const before = await page.locator("#p1-prompt").innerText();
      await page.reload();
      assert.equal(await page.locator("#p1-prompt").innerText(), before);
      assert.match(await page.locator(".p1-score-count").innerText(), /4\s*\/\s*4/);
    }
  }
  await page.locator(".p1-summary").waitFor();
  assert.equal(groups.size, 4);
  assert.match(await page.locator(".p1-score").innerText(), /100%/);
  await page.reload();
  await page.locator(".p1-summary").waitFor();
  console.log("Verified saved mixed 10/10, all four categories, keyboard grading, notebook and resume.");
}

try {
  await mkdir(output, { recursive: true });
  await verifyCalculator();
  await verifyArena();
  await themesAndMobile();
  await mixedSession();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await site.close();
}
