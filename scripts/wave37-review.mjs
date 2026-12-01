import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { THEME_LABELS } from "../public/theme.js";
import { speakingComparisons } from "../public/speaking-comparison.js";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const shots = new URL("../.local/wave37-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 }, mobile = { width: 390, height: 844 };
const route = "/#/speaking/0/s-quiet-place";
const comp = ".sp-compare", exam = "[data-sp-exam]", meter = "[data-sp-meter]";
const diag = "[data-sp-diagnostics]", record = '[data-ol="record"]';
const sample = "Honestly, the place I go when I need a break is the little greenhouse at the back of our local park. " +
  "I came across it one wet afternoon when I was looking for somewhere to sit. Um, it was actually warmer inside than I expected. " +
  "For instance, there was a bench right under a lemon tree, and I could smell the leaves before I saw the fruit. " +
  "Having said that, you can still hear the buses from the main road. My favourite thing is that people tend to lower their voices as soon as they walk in. " +
  "Looking back, I think that first afternoon was the only time that week I managed to leave my phone in my pocket for a whole hour.";
const words = sample.match(/[A-Za-z]+(?:'[A-Za-z]+)*/g).length;

// Feed the real MediaRecorder and analyser with a Chromium MediaStream. Retain the
// fixture's oscillator separately so the app must close its own context and tracks.
function installAudioProbe() {
  const NativeContext = window.AudioContext;
  const appContexts = [], tracks = [], sources = [], analysers = [], frames = new Set(), clocks = new Set();
  const synth = { said: [], cancelled: 0, speaking: false, getVoices: () => [],
    speak(u) { this.said.push({ text: u.text, lang: u.lang, rate: u.rate }); this.speaking = true; this.current = u; },
    finishSentence() { const done = this.current.onend; this.current = null; this.speaking = false; done?.(); },
    cancel() { this.cancelled++; this.speaking = false; this.current = null; },
  };
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: synth });
  const probe = {
    deny: false, deferMic: false, pending: false, readCount: 0, fixedTime: null, synth,
    release() {}, disableAudio() { window.AudioContext = window.webkitAudioContext = undefined; },
    snapshot() {
      return { contexts: appContexts.map(c => c.state), tracks: tracks.map(t => t.readyState),
        analysers: analysers.length, frames: frames.size, clocks: clocks.size, reads: this.readCount };
    },
    volume(value) { sources.at(-1).gain.gain.value = value; },
    async closeSources() {
      for (const { osc, context } of sources) { osc.stop(); await context.close(); }
      sources.length = 0;
    },
  };
  window.wave37 = probe;
  const realNow = Date.now;
  // Advance only the deadline source. Web Audio, RAF and application timeouts
  // continue to use real time, including when a three-minute interval elapses.
  Date.now = () => probe.fixedTime ?? realNow();
  window.AudioContext = class extends NativeContext {
    constructor(...args) { super(...args); appContexts.push(this); }
    createAnalyser() {
      const node = super.createAnalyser();
      analysers.push(node);
      for (const name of ["getByteTimeDomainData", "getByteFrequencyData", "getFloatTimeDomainData", "getFloatFrequencyData"]) {
        const read = node[name].bind(node);
        node[name] = (...args) => { probe.readCount++; return read(...args); };
      }
      return node;
    }
  };
  Object.defineProperty(navigator.mediaDevices, "getUserMedia", { configurable: true, value: async constraints => {
    if (!constraints.audio) throw new Error("Expected an audio stream request");
    if (probe.deny) throw new DOMException("Microphone denied", "NotAllowedError");
    if (probe.deferMic) {
      probe.pending = true;
      await new Promise(resolve => { probe.release = resolve; });
      probe.pending = false;
    }
    const context = new NativeContext();
    const osc = context.createOscillator(), gain = context.createGain(), out = context.createMediaStreamDestination();
    osc.frequency.value = 330;
    gain.gain.value = .16;
    osc.connect(gain).connect(out);
    osc.start();
    await context.resume();
    tracks.push(...out.stream.getAudioTracks());
    sources.push({ osc, gain, context });
    return out.stream;
  }});
  // Instrument only handles scheduled by the speaking route/engine. Ambient
  // application frames and timers continue to run on other routes.
  const routeCaller = () => /\/(?:output-lab|speaking-pro|speaking-comparison)\.js:\d/.test(new Error().stack);
  const schedule = requestAnimationFrame.bind(window), cancel = cancelAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => {
    if (!routeCaller()) return schedule(cb);
    const id = schedule(t => { frames.delete(id); cb(t); });
    frames.add(id);
    return id;
  };
  window.cancelAnimationFrame = id => { frames.delete(id); cancel(id); };
  const later = setTimeout.bind(window), clear = clearTimeout.bind(window);
  window.setTimeout = (cb, ms, ...args) => {
    if (cb?.name !== "paintTimer" || !routeCaller()) return later(cb, ms, ...args);
    const id = later(() => { clocks.delete(id); cb(...args); }, ms);
    clocks.add(id);
    return id;
  };
  window.clearTimeout = id => { clocks.delete(id); clear(id); };
}

async function capture(page, filename, anchor, offset = 92) {
  await page.mouse.move(0, 0);
  await page.locator(anchor).first().evaluate(async (el, offset) => {
    await document.fonts.ready;
    scrollBy({ top: el.getBoundingClientRect().top - offset, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, offset);
  const png = await page.screenshot({ path: fileURLToPath(new URL(filename, shots)), animations: "disabled", caret: "hide" });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1440, 960]);
  console.log("Captured", filename);
}

async function openPart2(page, base) {
  await page.goto(base + route);
  await page.locator('[data-ol="part:2"]').click();
  await page.locator(exam).waitFor();
}

async function checkDiagnostics(page) {
  const select = page.locator("[data-sp-duration]");
  await page.locator("#ol-transcript").fill(sample);
  for (const seconds of [120, 90, 60]) {
    await select.selectOption(String(seconds));
    const wpm = String(Math.round(words * 60 / seconds));
    await page.waitForFunction(wpm => document.querySelector("[data-sp-wpm]")?.textContent.includes(wpm), wpm);
  }
  assert.equal(await page.locator("[data-sp-pace]").getAttribute("data-pace"), "natural");
  for (const filler of ["um", "actually"]) assert.ok(await page.locator('[data-sp-filler="' + filler + '"]').isVisible());
  assert.equal(await page.locator('[data-sp-marker][data-covered="true"]').count(), 4);
  const chip = page.locator('[data-sp-marker="example"]');
  await chip.click();
  assert.equal(await chip.getAttribute("aria-expanded"), "true");
  assert.match(await page.locator("[data-sp-inspiration]").innerText(), /for instance|as an example/i);
  assert.equal(await page.locator("#ol-transcript").inputValue(), sample);
  await chip.click();
  assert.equal(await page.locator("[data-sp-inspiration]").isVisible(), false);
  if (page.viewportSize().width === desktop.width) {
    await page.locator("#ol-transcript").press("Control+Home");
    await chip.click();
    await capture(page, "speaking-pro-fluency-paper.png", diag, 18);
  }
}

async function awaitMonitor(page) {
  await page.locator('[data-sp-meter][data-active="true"]').waitFor();
  assert.equal(await page.locator(meter + " .sp-bar").count(), 24);
  await page.waitForFunction(() => window.wave37.snapshot().reads >= 2 &&
    [...document.querySelectorAll("[data-sp-meter] .sp-bar")].some(bar => Number(bar.style.transform.match(/scaleY\(([\d.]+)/)?.[1]) > .15));
  const state = await page.evaluate(() => wave37.snapshot());
  assert.ok(state.contexts.includes("running") && state.tracks.includes("live") && state.analysers > 0);
}

async function assertReleased(page) {
  await page.waitForFunction(() => {
    const s = window.wave37.snapshot();
    return s.tracks.length > 0 && s.tracks.every(x => x === "ended") &&
      s.contexts.every(x => x === "closed") && !s.frames && !s.clocks;
  });
  const reads = await page.evaluate(() => wave37.readCount);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await page.evaluate(() => wave37.readCount), reads, "A released analyser received samples");
  await page.evaluate(() => wave37.closeSources());
}

async function examAndRecording(page) {
  const start = Math.ceil(Date.now() / 1000) * 1000;
  const at = seconds => page.evaluate(t => { wave37.fixedTime = t; }, start + 1000 * seconds);
  const phase = value => page.locator(exam + '[data-phase="' + value + '"]').waitFor();
  const cue = page.locator("[data-sp-cue]"), notes = page.locator("#ol-notes");
  const draft = "小公园的温室 · 进门时眼镜上起了雾";
  const details = ["午休时意外发现的温室", "柠檬树下的长椅", "听得见公交车，却不觉得吵", "把手机放在口袋里"];
  await notes.fill(draft);
  assert.equal(await cue.count(), 4);
  for (let i = 0; i < 4; i++) {
    const before = await notes.inputValue();
    await cue.nth(i).click();
    const after = await notes.inputValue();
    assert.ok(after.startsWith(before) && after.length > before.length);
    await page.keyboard.insertText(details[i]);
  }
  await notes.press("Control+Home");
  await at(0);
  await page.locator('[data-ol="prep"]').click();
  await phase("prep");
  await at(12);
  await page.waitForFunction(() => document.querySelector("[data-ol-clock]").textContent.includes("00:48"));
  if (page.viewportSize().width === desktop.width) await capture(page, "speaking-pro-prep-paper.png", ".sp-room", 78);
  await at(60);
  await phase("speak");
  await page.locator(record).click();
  await awaitMonitor(page);
  assert.equal(await page.evaluate(() => wave37.snapshot().clocks), 1);
  await page.evaluate(() => wave37.volume(.46));
  await page.waitForFunction(() => [...document.querySelectorAll(".sp-bar")].every(b => Number(b.style.transform.slice(7, -1)) > .4));
  await page.evaluate(() => wave37.volume(.025));
  await page.waitForFunction(() => [...document.querySelectorAll(".sp-bar")].every(b => Number(b.style.transform.slice(7, -1)) < .22));
  await at(120);
  await page.waitForFunction(() => document.querySelector("[data-sp-prompt]")?.textContent.includes("已过 1 分钟达标线，继续自然展开细节"));
  await at(180);
  await phase("finished");
  await page.waitForFunction(() => document.querySelector("[data-sp-prompt]")?.textContent.includes("已满 2 分钟，可自然收尾并停止录音"));
  await page.locator('[data-ol^="replay:"]').first().waitFor();
  await assertReleased(page);
  assert.match(await page.locator("[data-sp-wpm]").innerText(), new RegExp(String(Math.round(words / 2))));
  assert.ok(await page.locator("[data-sp-duration]").isDisabled());
  assert.ok((await notes.inputValue()).startsWith(draft));

  // Direct recording starts a fresh speech clock. Manual stop must freeze it
  // and retain the duration of this take for diagnostics.
  await page.locator(record).click();
  await phase("speak");
  await awaitMonitor(page);
  await at(210);
  await page.locator(record).click();
  await phase("stopped");
  await assertReleased(page);
  await page.waitForFunction(expected => document.querySelector("[data-sp-wpm]")?.textContent.includes(String(expected)), words * 2);
  await page.locator(record).click();
  await awaitMonitor(page);
  await page.evaluate(() => { location.hash = "#/home"; });
  await page.locator(".deskHeader").waitFor();
  await assertReleased(page);
  await page.evaluate(() => { wave37.fixedTime = null; });
}

async function checkAudioFallbacks(page, base) {
  await openPart2(page, base);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const attemptsBeforeDenial = await page.evaluate(() => wave37.snapshot());
  await page.evaluate(() => { wave37.deny = true; });
  await page.locator(record).click();
  await page.waitForFunction(() => document.querySelector("[data-ol-status]")?.textContent.includes("无法使用麦克风"));
  assert.deepEqual(await page.evaluate(() => wave37.snapshot().contexts), attemptsBeforeDenial.contexts);
  assert.equal(await page.locator(meter).getAttribute("data-active"), "false");

  await page.evaluate(() => { wave37.deny = false; });
  await page.locator(record).click();
  await page.waitForFunction(() => document.querySelector("[data-sp-meter]")?.dataset.reduced === "true" &&
    Number(document.querySelector(".sp-level-fill").style.transform.match(/scaleX\(([\d.]+)/)?.[1]) > .15);
  assert.equal(await page.locator(meter + " .sp-bars").isVisible(), false);
  assert.ok(await page.locator(meter + " .sp-level").isVisible());
  await page.locator(record).click();
  await assertReleased(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });

  // If permission resolves after leaving the route, that new track still belongs
  // to the abandoned request and must never be opened in an analyser.
  await page.evaluate(() => { wave37.deferMic = true; });
  await page.locator(record).click();
  await page.waitForFunction(() => wave37.pending);
  const before = await page.evaluate(() => wave37.snapshot());
  await page.evaluate(() => { location.hash = "#/home"; });
  await page.locator(".deskHeader").waitFor();
  await page.evaluate(() => wave37.release());
  await page.waitForFunction(n => wave37.snapshot().tracks.length === n, before.tracks.length + 1);
  await assertReleased(page);
  assert.equal(await page.evaluate(() => wave37.snapshot().contexts.length), before.contexts.length);

  await openPart2(page, base);
  await page.evaluate(() => { wave37.deferMic = false; wave37.disableAudio(); });
  await page.locator(record).click();
  await page.waitForFunction(() => wave37.snapshot().tracks.includes("live") &&
    document.querySelector('[data-ol="record"]')?.textContent.includes("停止"));
  assert.equal(await page.locator(meter).getAttribute("data-active"), "false");
  const recorded = page.locator('[data-ol^="replay:"]'), takes = await recorded.count();
  // Give the native encoder enough samples to emit a playable audio packet.
  await page.waitForFunction(() => wave37.snapshot().tracks.includes("live"));
  await page.waitForTimeout(180);
  await page.locator(record).click();
  await recorded.nth(takes).waitFor();
  await assertReleased(page);
}

// Measure against the actual painted panel, including gradients, translucent
// cards and Miku wallpaper. Removing text fill leaves the layout and backgrounds
// intact; sampling each text run uses the exact foreground from Chromium.
async function panelContrast(panel) {
  const screenshot = await panel.screenshot({ animations: "disabled", caret: "hide",
    style: ".sp-compare, .sp-compare * { -webkit-text-fill-color: transparent !important; text-shadow: none !important; }",
  });
  return panel.evaluate(async (root, base64) => {
    const image = new Image();
    image.src = "data:image/png;base64," + base64;
    await image.decode();
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true });
    canvas.width = image.width; canvas.height = image.height;
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const color = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const luminance = rgb => rgb.map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
      .reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0);
    let lowest = 21, label = "", tested = 0;
    const panelRect = root.getBoundingClientRect();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const el = node.parentElement;
      if (!node.data.trim() || el.closest("option") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const range = new Range();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter(r => r.width >= 2 && r.height >= 2);
      if (!rects.length) continue;
      const style = getComputedStyle(el);
      color.clearRect(0, 0, 1, 1);
      color.fillStyle = style.webkitTextFillColor;
      color.fillRect(0, 0, 1, 1);
      const rgba = color.getImageData(0, 0, 1, 1).data;
      let alpha = rgba[3] / 255;
      for (let e = el; e; e = e.parentElement) alpha *= Number(getComputedStyle(e).opacity);
      for (const r of rects) {
        for (const fraction of [.2, .5, .8]) {
          const x = Math.floor(r.left - panelRect.left + r.width * fraction);
          const y = Math.floor(r.top - panelRect.top + r.height * .55);
          if (x < 0 || x >= image.width || y < 0 || y >= image.height) continue;
          const i = (y * canvas.width + x) * 4;
          const bg = [...pixels.slice(i, i + 3)];
          const a = luminance(bg), b = luminance(bg.map((v, i) => alpha * rgba[i] + (1 - alpha) * v));
          const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
          if (ratio < lowest) { lowest = ratio; label = node.data.slice(0, 55); }
        }
      }
      tested++;
    }
    return { lowest, tested, label };
  }, screenshot.toString("base64"));
}

async function compareThemes(page) {
  const panel = page.locator(comp), card = band => panel.locator('[data-sp-band="' + band + '"]');
  let minimum = 21;
  for (const size of [desktop, mobile]) {
    await page.setViewportSize(size);
    for (const theme of Object.keys(THEME_LABELS)) {
      await applyAppearance(page, { theme });
      const state = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme, mode: document.documentElement.dataset.wallpaperMode,
        bg: getComputedStyle(document.querySelector(".mainarea"), "::before").backgroundImage,
        width: document.documentElement.scrollWidth,
      }));
      assert.equal(state.theme, theme);
      assert.equal(state.width, size.width, theme + " overflow");
      if (theme.startsWith("miku")) {
        assert.equal(state.mode, "ambient");
        assert.match(state.bg, /miku-stage\.webp/);
      }
      const bands = size === mobile ? ["65", "75"] : ["75"];
      for (const band of bands) {
        if (size === mobile) {
          await panel.locator('[data-sp-tab="' + band + '"]').click();
          assert.equal(await panel.getAttribute("data-sp-active"), band);
          assert.ok(!await card(band === "65" ? "75" : "65").isVisible());
        } else {
          const basic = await card("65").boundingBox(), advanced = await card("75").boundingBox();
          assert.ok(basic && advanced && advanced.x >= basic.x + basic.width - 1, "Two adjacent desktop cards");
        }
        assert.ok(await card(band).isVisible());
        const { tested, lowest, label } = await panelContrast(panel);
        assert.ok(tested >= 6, "Too little comparison text audited");
        assert.ok(lowest >= 4.5, theme + " at " + size.width + "px: " + label + " · " + lowest.toFixed(2) + ":1");
        minimum = Math.min(minimum, lowest);
      }
      if (size === desktop && theme.startsWith("miku")) {
        await capture(page, "speaking-pro-compare-" + theme + ".png", comp, 18);
      }
    }
  }
  console.log("PASS comparison layout and contrast across eight themes and both viewports. Minimum", minimum.toFixed(2) + ":1");
}

async function shadowing(page) {
  const btn = page.locator("[data-sp-shadow]"), rate = page.locator("[data-sp-rate]");
  for (const speed of [.9, 1]) {
    const option = (await rate.locator("option").evaluateAll(all => all.map(x => x.value))).find(v => Number(v) === speed);
    assert.ok(option);
    await rate.selectOption(option);
    const start = await page.evaluate(() => wave37.synth.said.length);
    await btn.click();
    const said = await page.evaluate(start => {
      for (let i = 0; wave37.synth.speaking && i < 80; i++) wave37.synth.finishSentence();
      return wave37.synth.said.slice(start);
    }, start);
    assert.ok(said.length > 0 && said.every(u => u.lang === "en-GB" && Math.abs(u.rate - speed) < .00001));
    assert.equal(said.map(u => u.text).join(" "), speakingComparisons["s-quiet-place"].advanced);
    assert.equal(await btn.getAttribute("aria-pressed"), "false");
    await btn.click();
    assert.match(await btn.innerText(), /停止/);
    if (speed === 1) await page.evaluate(() => { location.hash = "#/home"; });
    else await btn.click();
    await page.waitForFunction(() => !window.wave37.synth.speaking);
  }
}

await mkdir(shots, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const context = await browser.newContext({ viewport: desktop, deviceScaleFactor: 1 });
  try {
    await context.addInitScript(installAudioProbe);
    const page = await context.newPage(), errors = [];
    page.setDefaultTimeout(8000);
    page.on("pageerror", e => errors.push(e.message));
    await openPart2(page, base);
    await applyAppearance(page, { theme: "paper" });
    await checkDiagnostics(page);
    await examAndRecording(page);
    await openPart2(page, base);
    await compareThemes(page);
    await shadowing(page);
    await checkAudioFallbacks(page, base);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
  const handheld = await browser.newContext({ viewport: mobile, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  try {
    await handheld.addCookies([{ name: "yasi-preview", value: "b", url: base }]);
    await handheld.addInitScript(installAudioProbe);
    const page = await handheld.newPage(), errors = [];
    page.setDefaultTimeout(8000);
    page.on("pageerror", e => errors.push(e.message));
    await openPart2(page, base);
    await applyAppearance(page, { theme: "miku-night" });
    await checkDiagnostics(page);
    await examAndRecording(page);
    assert.deepEqual(errors, []);
    console.log("PASS mobile Miku-night · complete exam clock, live waveform, teardown and diagnostics");
  } finally { await handheld.close(); }
});
console.log("PASS Speaking Pro · Part 2 thresholds, live audio sampling and cleanup, diagnostics, shadowing and visual evidence");
