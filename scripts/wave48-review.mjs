// Run against the production build. All submissions belong to the temporary test account.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { part1Items } from "../public/part1-drill-data.js";
import { writingBank } from "../public/output-content.js";
import { APPEARANCE_KEY, THEME_LABELS, MIKU_THEMES } from "../public/theme.js";
import { panelContrast } from "./browser-contrast.mjs";
import { launchChromium, serveBuiltApp } from "./perf-verify.mjs";

const output = new URL("../.local/wave48-shots/", import.meta.url);
const site = await serveBuiltApp(fileURLToPath(new URL("../dist/", import.meta.url)));
const browser = await launchChromium();
const desktop = { width: 1440, height: 960 };
const page = await browser.newPage({ viewport: desktop, deviceScaleFactor: 1, reducedMotion: "reduce" });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
page.on("response", response => { if (response.status() >= 400) errors.push(response.status() + " " + response.url()); });
page.setDefaultTimeout(10000);
const report = "[data-question-type-mastery]", strip = ".mistakeDiagnosis", focus = "#study-focus-panel";
const writing = "writing/0/e-ai-classroom", model = '[data-wd-model="e-ai-classroom"]';
const scored = report + " [data-qtype-priority]";

async function go(route, marker) {
  await page.goto(site.base + "/#/" + route);
  await page.locator('#main[data-route="' + route + '"] ' + marker).first().waitFor();
}
async function theme(name) {
  const appearance = { theme: name, ...(MIKU_THEMES.has(name) && { wallpaper: "miku-stage", wallpaperMode: "ambient" }) };
  await page.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [APPEARANCE_KEY, appearance]);
  await page.reload();
  await page.locator('html[data-theme="' + name + '"] #main h1').first().waitFor();
  if (MIKU_THEMES.has(name)) assert.equal(await page.locator("html").getAttribute("data-wallpaper-mode"), "ambient");
}
async function capture(filename, anchor, evidence) {
  if (anchor) await page.locator(anchor).evaluate(el => {
    window.scrollBy({ top: el.getBoundingClientRect().top - 78, behavior: "instant" });
  });
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  for (const selector of evidence) {
    const b = await page.locator(selector).first().boundingBox();
    assert.ok(b && b.y >= 0 && b.y + b.height <= page.viewportSize().height, filename + " " + selector + " " + JSON.stringify(b));
  }
  await page.screenshot({ path: fileURLToPath(new URL(filename, output)), animations: "disabled", caret: "hide" });
}
async function contrast(selector) {
  const { lowest, tested, label } = await panelContrast(page, selector);
  assert.ok(tested > 0 && lowest >= 4.5, selector + " " + JSON.stringify({ lowest, tested, label }));
  return Number(lowest.toFixed(3));
}
async function openFocus() {
  await page.locator("[data-study-focus]").click();
  await page.locator('[data-focus-scene="waves"]').waitFor();
  assert.deepEqual(await page.locator("[data-focus-duration]").evaluateAll(rows => rows.map(r => r.dataset.focusDuration)),
    ["15", "25", "45", "60"]);
  await page.locator('[data-focus-duration="25"]').click();
  await page.locator('[data-focus-scene="waves"]').click();
  await page.locator("[data-focus-volume]").fill("48");
  await page.locator("[data-focus-chime]").check();
  await page.locator("[data-focus-toggle]").click();
  await page.locator('[data-study-focus][data-sound="on"]').waitFor();
}
async function stopFocus() {
  await page.locator("[data-focus-toggle]").click();
  await page.locator('[data-study-focus][data-sound="off"]').waitFor();
  await page.locator("[data-focus-reset]").click();
  await page.locator("[data-focus-close]").click();
}
async function openModel() {
  await go(writing, model);
  await page.locator(model + " summary").click();
  await page.locator(model + ' [data-wd-view="anatomy"]').click();
  const tags = await page.locator(model + " .wd-anatomy-text [data-anatomy]").evaluateAll(
    marks => [...new Set(marks.map(mark => mark.dataset.anatomy))].sort());
  assert.deepEqual(tags, ["cohesion", "lexical", "thesis", "topic"]);
}
async function searchNewEssays() {
  const bank = writingBank("all");
  for (const id of ["e-ai-classroom", "e-urban-parks-housing", "e-remote-early-career", "e-fast-fashion-waste"]) {
    await page.keyboard.press("Control+k");
    const dialog = page.locator("dialog[open]");
    await dialog.locator("input").fill(bank.find(task => task.id === id).title);
    await dialog.locator('a[href="#/writing/0/' + id + '"]').click();
    await page.locator('[data-wd-model="' + id + '"]').first().waitFor();
    assert.equal(await page.locator("[data-ol-topic]").inputValue(), id);
  }
}
try {
  await mkdir(output, { recursive: true });
  // The performance fixture already has two completed full mock sections. Add one
  // marked and one unmarked Part 1 item through the normal practice flow.
  await go("dictation/part1", "[data-p1-answer]");
  const prompt = await page.locator("#p1-prompt").innerText();
  assert.ok(part1Items.some(item => item.prompt === prompt));
  await page.locator("[data-p1-answer]").fill("000");
  await page.locator("[data-p1-submit]").click();
  await page.locator('[data-p1-feedback="incorrect"]').waitFor();
  await go("mistakes", strip);
  await page.locator(strip).click();
  await page.locator(scored).waitFor();
  assert.equal(await page.locator(report + " [data-qtype]").count(), 8);
  assert.match(await page.locator(scored).innerText(), /Part 1/);
  const foundation = page.locator("[data-report-foundation]");
  assert.equal(await foundation.locator("h2").count(), 0);
  await foundation.locator("summary").click();
  await foundation.getByRole("heading", { name: "首周起点诊断" }).waitFor();
  await foundation.locator("summary").click();
  await foundation.locator("summary").click();
  assert.equal(await foundation.getByRole("heading", { name: "首周起点诊断" }).count(), 1);
  await page.locator('[data-qtype="listening-matching"] a').click();
  await page.locator('[data-do="start"]').click();
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.q), "2");
  await searchNewEssays();

  const results = [];
  for (const name of Object.keys(THEME_LABELS)) {
    await theme(name);
    await go("report", scored);
    const counts = await page.locator(report + " .qtSample").allTextContents();
    assert.ok(counts.length === 8 && counts.every(c => /已答 [1-9]\d* 题/.test(c)));
    if (["paper", "miku"].includes(name)) {
      await capture(name === "paper" ? "01-report-qtype-analytics.png" : "02-report-qtype-miku.png",
        report, [report + " h2", scored, report + ' [data-qtype="reading-completion"]', report + ' [data-qtype="listening-part1"]']);
    }
    const diagnostics = await contrast(report);
    await go("mistakes", strip);
    const notebook = await contrast(strip);
    await go("home", ".deskHeader h1");
    await openFocus();
    if (name === "miku-night")
      await capture("03-focus-soundscapes.png", null, ["[data-study-focus]", "[data-focus-clock]", "[data-focus-chime]"]);
    const sound = await contrast(focus);
    await stopFocus();
    await openModel();
    if (name === "paper") await capture("04-writing-new-essay-anatomy.png", model, [
      model + " summary", model + ' [data-wd-view="anatomy"]', model + ' .wd-anatomy-text [data-anatomy="lexical"]',
    ]);
    const anatomy = await contrast(model);
    await page.locator("[data-ol-support] summary").click();
    const ideas = await contrast("[data-ol-support]");
    results.push({ theme: name, diagnostics, notebook, sound, anatomy, ideas });
  }
  console.table(results);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [route, marker] of [["mistakes", strip], ["report/question-types", scored], [writing, model]]) {
    await go(route, marker);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route + " at 390px");
  }
  await page.locator("[data-study-focus]").click();
  await page.locator("[data-focus-volume]").waitFor();
  const bounds = await page.locator(focus).boundingBox();
  assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 390 && bounds.y + bounds.height <= 844);
  assert.deepEqual(errors, []);
  console.log("Four production screenshots. Zero console errors, page errors or HTTP errors.");
} finally {
  await browser.close();
  await site.close();
}
