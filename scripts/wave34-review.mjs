import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { THEME_LABELS } from "../public/theme.js";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const shots = new URL("../.local/wave34-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 };
const host = "[data-wd-host]";
const model = '[data-wd-model="e-efficiency"]';
const kinds = ["thesis", "topic", "cohesion", "lexical"];

const first = `Speed is important when a council answers an urgent request. A fast answer sounds good, and a good result matters too. For example, a family might wait all night before someone finds them a room.

However, a quick appointment alone tells us little about what happens afterwards. A council might close a case in five minutes because it's easy to hand someone a form. I think the outcome is important because the family still needs a safe place to sleep. A quick appointment gives the council a quick answer, but the family still needs a room. A safe room matters more to a family than a fast answer does.`;

const revision = `Waiting time and the outcome of a case measure different aspects of public service. Although a rapid response deserves particular weight in an emergency, I would ordinarily judge a service by whether the person seeking assistance can act on the advice received.

Time has immediate consequences for a household that loses its accommodation overnight. For instance, parents with young children cannot shelter safely outside while an officer reviews applications in the order they arrived. A council could record the interval between the initial request and an offer of suitable accommodation. Counting from the moment a file is opened would conceal delays at the reception desk and give managers a misleading impression of their performance.

A different priority applies when a tenant asks how to appeal against eviction. Mailing a form promptly allows an adviser to close a file, whereas the tenant may still be unable to identify the deadline or explain the grounds for an appeal. A telephone call several days later could establish whether the applicant understood the instructions and submitted the documents in time. In addition, comparing those records with the outcomes of completed appeals would reveal recurring gaps in the guidance.

The two indicators should therefore be published together, with their relative importance explained for each department. Emergency teams could review delays each morning and follow up on unsuitable placements separately. Advice centres could examine completed applications each month while retaining a threshold for urgent referrals. Such an arrangement would give residents a good idea of the service they can expect and help managers identify where to improve it.`;

const words = text => text.trim().split(/\s+/).length;

async function capture(page, filename, anchor, topOffset) {
  await anchor.evaluate(async (element, offset) => {
    await document.fonts.ready;
    window.scrollBy({ top: element.getBoundingClientRect().top - offset, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, topOffset);
  const image = await page.screenshot({
    path: fileURLToPath(new URL(filename, shots)), animations: "disabled", caret: "hide",
  });
  assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [desktop.width, desktop.height]);
  console.log("Captured", filename);
}

async function checkCount(page, text, target) {
  const panel = page.locator(host);
  await page.waitForFunction(expected =>
    Number(document.querySelector("[data-wd-words]")?.textContent) === expected, words(text));
  assert.equal(Number(await panel.locator("[data-wd-target]").innerText()), target);
  const progress = await panel.locator("[data-wd-progress]").evaluate(el => el.position);
  assert.ok(Math.abs(progress - Math.min(words(text) / target, 1)) < .011, "Progress bar tracks the word target");
  const status = await panel.locator("[data-wd-status]").innerText();
  if (words(text) < target) assert.match(status, new RegExp("还差\\s*" + (target - words(text)) + "\\s*词"));
  else assert.match(status, /已达标|字数充裕/);
}

async function verifyWriting(page, base) {
  await page.goto(base + "/#/writing");
  await page.locator("[data-ol-topic]").selectOption("e-efficiency");
  const editor = page.locator("#ol-editor");
  const panel = page.locator(host);
  await editor.pressSequentially("Speed");
  await checkCount(page, "Speed", 250);
  await page.keyboard.insertText(first.slice(5));
  await checkCount(page, first, 250);
  assert.equal(await panel.locator('[data-wd-metric="paragraphs"]').innerText(), "2");
  assert.equal(await panel.locator('[data-wd-metric="sentences"]').innerText(), "8");
  assert.equal(await panel.locator('[data-wd-cohesion][data-covered="true"]').count(), 2);
  assert.equal(await panel.locator('[data-wd-cohesion][data-covered="false"]').count(), 2);
  assert.match(await panel.locator("[data-wd-contraction]").innerText(), /it's/i);
  const weak = panel.locator('[data-wd-weak="important"]');
  assert.match(await weak.innerText(), /[×x]\s*2/i);
  const upgrade = weak.locator('[data-wd-insert="crucial"]');
  await editor.evaluate(el => {
    const start = el.value.indexOf("important");
    el.setSelectionRange(start, start + "important".length);
  });
  await upgrade.click();
  const edited = first.replace("important", "crucial");
  assert.equal(await editor.inputValue(), edited);
  assert.equal(await editor.evaluate(el => document.activeElement === el && el.selectionStart === el.selectionEnd), true);
  await editor.press("Control+z");
  assert.equal(await editor.inputValue(), first, "Undo restores the selected words and the rest of the draft");
  await editor.press("Control+Shift+z");
  assert.equal(await editor.inputValue(), edited);
  assert.match(await weak.innerText(), /[×x]\s*1/i);

  await applyAppearance(page, { theme: "paper" });
  await editor.press("Control+Home");
  await panel.getByRole("heading", { name: "写作诊断" }).click();
  await capture(page, "writing-pro-paper.png", page.locator(".ol-head"), 100);
  const missing = panel.locator('[data-wd-cohesion][data-covered="false"]').first();
  const phrase = await missing.getAttribute("data-wd-insert");
  await editor.press("Control+End");
  await page.keyboard.insertText(" ");
  await missing.click();
  assert.ok((await editor.inputValue()).toLowerCase().endsWith(phrase.trim().toLowerCase()));
  assert.equal(await panel.locator('[data-wd-cohesion][data-covered="true"]').count(), 3);
  await editor.fill(edited);
  await page.locator('[data-ol="second"]').first().click();
  assert.equal(await editor.inputValue(), edited, "Revision inherits the learner's first draft");
  await editor.fill(revision);
  await checkCount(page, revision, 250);
  assert.equal(await panel.locator('[data-wd-cohesion][data-covered="true"]').count(), 4);
  const delta = async key => (await panel.locator('[data-wd-delta="' + key + '"]').innerText()).trim();
  assert.equal(parseFloat(await delta("words")), words(revision) - words(edited));
  assert.ok(parseFloat(await delta("diversity")) > 0, "Vocabulary diversity increased");
  assert.ok(parseFloat(await delta("weakReduction")) > 0, "Revision uses fewer weak expressions");
  await editor.press("Control+Home");
  await panel.getByRole("heading", { name: "写作诊断" }).click();
  for (const theme of ["miku", "miku-night"]) {
    await applyAppearance(page, { theme });
    await capture(page, "writing-pro-" + theme + ".png", page.locator(".ol-head"), 100);
  }
  await page.locator('[data-ol="first"]').click();
  assert.equal(await editor.inputValue(), edited);
  await page.reload();
  await editor.waitFor();
  assert.equal(await editor.inputValue(), edited, "First draft survives route reload");
  await page.locator('[data-ol="second"]').first().click();
  assert.equal(await editor.inputValue(), revision, "Second draft survives route reload");
  await page.locator('[data-ol="first"]').click();
}

// Audit the foreground against its actual ancestor backgrounds, including translucent
// nested highlights. Canvas converts Chromium's computed CSS colors to sRGB bytes.
function measureText(roots) {
  const ctx = document.createElement("canvas").getContext("2d", {willReadFrequently: true});
  const colors = new Map(), fills = new Map();
  function rgba(value) {
    if (!colors.has(value)) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      colors.set(value, [...ctx.getImageData(0, 0, 1, 1).data]);
    }
    return colors.get(value);
  }
  const over = (fg, bg) => bg.map((v, i) => fg[i] * fg[3] / 255 + v * (1 - fg[3] / 255));
  function background(el) {
    if (!el) return [255, 255, 255];
    if (!fills.has(el)) {
      const fg = rgba(getComputedStyle(el).backgroundColor);
      fills.set(el, fg[3] === 255 ? fg.slice(0, 3) : over(fg, background(el.parentElement)));
    }
    return fills.get(el);
  }
  function luminance(rgb) {
    const [r, g, b] = rgb.map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return r * .2126 + g * .7152 + b * .0722;
  }
  let minimum = Infinity, tested = 0;
  const failures = [];
  for (const root of roots) {
    const boundary = root.getBoundingClientRect();
    const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node; (node = nodes.nextNode());) {
      const label = node.data.trim();
      const el = node.parentElement;
      if (!label || !el.checkVisibility({visibilityProperty: true, opacityProperty: true})) continue;
      const range = new Range();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter(r => r.width && r.height);
      if (!rects.length || getComputedStyle(el).clipPath === "inset(50%)") continue;
      const bg = background(el);
      const fg = over(rgba(getComputedStyle(el).color), bg);
      const l1 = luminance(fg), l2 = luminance(bg);
      const ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
      minimum = Math.min(minimum, ratio);
      tested++;
      if (ratio < 4.5) failures.push(label.slice(0, 64) + " · contrast " + ratio.toFixed(2));
      if (rects.some(r => r.left < boundary.left - 2 || r.right > boundary.right + 2)) {
        failures.push(label.slice(0, 64) + " · extends outside panel");
      }
    }
  }
  return { minimum, failures, tested, width: document.documentElement.scrollWidth, viewport: innerWidth };
}

async function verifyAnatomy(page) {
  const example = page.locator(model);
  await example.locator("summary").click();
  const read = example.getByRole("button", { name: "纯阅读视图" });
  const anatomy = example.getByRole("button", { name: "结构拆解视图" });
  const marks = example.locator(".wd-anatomy-text [data-anatomy]");
  const paragraphs = example.locator('.wd-anatomy-text p[lang="en"]');
  const reading = await paragraphs.allTextContents();
  assert.equal(reading.length, 4);
  assert.equal(await read.getAttribute("aria-pressed"), "true");
  assert.equal(await marks.count(), 0);
  await anatomy.focus();
  await anatomy.press("Space");
  assert.equal(await anatomy.getAttribute("aria-pressed"), "true");
  assert.deepEqual(await paragraphs.allTextContents(), reading, "Anatomy preserves the original English paragraphs");
  for (const kind of kinds) {
    const mark = example.locator('.wd-anatomy-text [data-anatomy="' + kind + '"]');
    assert.ok((await mark.count()) >= 1, "Expected a " + kind + " highlight");
    assert.ok(await mark.first().isVisible());
  }
  let lowest = Infinity;
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 });
    for (const theme of Object.keys(THEME_LABELS)) {
      await applyAppearance(page, { theme });
      assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
      const result = await page.locator(host + ", " + model).evaluateAll(measureText);
      assert.ok(result.tested > 30);
      assert.deepEqual(result.failures, [], theme + " at " + width + "px: " + result.failures.join(" | "));
      assert.equal(result.width, result.viewport, theme + " document overflow at " + width + "px");
      lowest = Math.min(lowest, result.minimum);
    }
  }
  console.log("Eight themes passed at 1440px and 390px. Minimum text contrast", lowest.toFixed(2) + ":1");
  await page.setViewportSize(desktop);
  await applyAppearance(page, { theme: "paper" });
  await capture(page, "writing-anatomy-paper.png", example, 92);
  await read.click();
  assert.equal(await read.getAttribute("aria-pressed"), "true");
  assert.equal(await marks.count(), 0, "Reading mode removes inline annotations");

  await page.locator("[data-ol-topic]").selectOption("g-visitor");
  const informal = "Dear Jo, it's lovely to hear from you. Don't worry about the train.";
  await page.locator("#ol-editor").fill(informal);
  await checkCount(page, informal, 150);
  assert.equal(await page.locator("[data-wd-contraction]").count(), 0, "Contractions belong in a letter to a friend");
}

async function verifyCambridge(page, base) {
  await page.goto(base + "/#/pastpapers/cam17-a/1/writing");
  const editor = page.locator("[data-paper-draft]");
  await editor.fill("Overall, rail accounted for many journeys.");
  await checkCount(page, await editor.inputValue(), 150);
  assert.equal(await page.locator('[data-wd-weak="many"]').count(), 1);
  await page.locator('[data-output-part="2"]').click();
  await editor.fill(first);
  await checkCount(page, first, 250);
  assert.match(await page.locator("[data-wd-contraction]").innerText(), /it's/i);
  await page.locator('[data-output-part="1"]').click();
  assert.equal(await editor.inputValue(), "Overall, rail accounted for many journeys.");
  await checkCount(page, await editor.inputValue(), 150);
  await page.goto(base + "/#/pastpapers/cam17-g/1/writing");
  const informal = "I'm glad you've decided to try a new sport.";
  await editor.fill(informal);
  await checkCount(page, informal, 150);
  assert.match(await page.locator(".re-writing-prompt").innerText(), /to your friend/i);
  assert.equal(await page.locator("[data-wd-contraction]").count(), 0);
}

await mkdir(shots, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const context = await browser.newContext({ viewport: desktop, deviceScaleFactor: 1, reducedMotion: "reduce" });
  try {
    await context.addCookies([{ name: "yasi-preview", value: "signedout", url: base }]);
    const page = await context.newPage();
    const errors = [], coachRequests = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => { if (new URL(request.url()).pathname === "/api/coach") coachRequests.push(request.url()); });
    page.setDefaultTimeout(8000);
    await verifyWriting(page, base);
    await verifyAnatomy(page);
    await verifyCambridge(page, base);
    assert.deepEqual(coachRequests, []);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});
console.log("PASS · live writing diagnostics, cursor insertion, revision, model anatomy and Cambridge Writing");
