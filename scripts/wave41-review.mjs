import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { writingBank } from "../public/output-content.js";
import { THEME_LABELS } from "../public/theme.js";
import { countWords } from "../public/writing-words.js";
import { panelContrast } from "./browser-contrast.mjs";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const shots = new URL("../.local/wave41-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 }, mobile = { width: 390, height: 844 };
const bank = new Map(writingBank("all").map(entry => [entry.id, entry]));
const studio = "[data-wc-studio]", toolbox = "details[data-phrase-kind]";
const promptForShot = {
  paper: "a-transport-shares", miku: "a-clinic-waits", "miku-night": "a-learning-access",
};
const sampleDrafts = {
  "a-transport-shares": "Cars remained the most common means of crossing the river in each year. Rail accounted for a growing share of journeys and overtook buses between 2015 and 2025.",
  "a-clinic-waits": "Median waits fell for three of the four services. Physiotherapy recorded the largest reduction, although its median wait in 2025 was still one day above target.",
  "a-learning-access": "Enrolment rose in all three districts. Hillside was the only district where a larger intake coincided with an increase in the proportion of students completing their course.",
};

async function selectPrompt(page, id) {
  const entry = bank.get(id);
  await page.locator("[data-ol-topic]").selectOption(id);
  await page.locator(".ol-writing-prompt").getByRole("heading", { name: entry.title, exact: true }).waitFor();
  return entry;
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

async function capture(page, name, anchor, offset) {
  await page.mouse.move(0, 0);
  await page.locator(anchor).evaluate(async (el, offset) => {
    await document.fonts.ready;
    window.scrollBy({ top: el.getBoundingClientRect().top - offset, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, offset);
  const png = await page.screenshot({ path: fileURLToPath(new URL(name + ".png", shots)), animations: "disabled", caret: "hide" });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [desktop.width, desktop.height]);
}

async function chartViews(page, entry) {
  const chart = page.locator(studio);
  const plot = chart.locator("svg[data-wc-plot]:visible").first();
  const table = chart.locator("table:visible").first();
  const button = text => chart.getByRole("button", { name: text, exact: true });
  await plot.waitFor();
  assert.ok(!(await table.isVisible()), "Default view folds the source table");
  const source = chart.locator("details[data-wc-source] summary");
  await source.click();
  assert.ok(await table.isVisible());
  await source.click();
  await button("原始数据表").click();
  assert.ok(!(await plot.isVisible()));
  assert.deepEqual(await table.locator("tr").evaluateAll(rows => rows.map(row =>
    [...row.cells].map(cell => cell.textContent.trim()))), entry.table.map(row => row.map(String)));
  await button("图文对照").click();
  assert.ok(await plot.isVisible() && await table.isVisible());
  await button("可视化图表").click();
  assert.ok(await plot.isVisible() && !(await table.isVisible()));
}

async function checkMarks(page, entry, columns) {
  const plot = page.locator(studio + " svg[data-wc-plot]:visible");
  const clipped = await plot.evaluate(svg => {
    const frame = svg.getBoundingClientRect();
    return [...svg.querySelectorAll("text")].filter(text => {
      const box = text.getBoundingClientRect();
      return box.left < frame.left - 1 || box.right > frame.right + 1 ||
        box.top < frame.top - 1 || box.bottom > frame.bottom + 1;
    }).map(text => text.textContent);
  });
  assert.deepEqual(clipped, [], entry.id + " clipped plot labels");
  const points = plot.locator("[data-wc-row][data-wc-col][data-wc-value]:visible");
  const actual = await points.evaluateAll(els => els.map(el => ({
    row: Number(el.dataset.wcRow), column: Number(el.dataset.wcCol), value: Number(el.dataset.wcValue),
    label: el.getAttribute("aria-label"), tab: el.getAttribute("tabindex"),
  })));
  assert.equal(actual.length, (entry.table.length - 1) * columns.length, entry.id);
  assert.equal(new Set(actual.map(p => p.row + "," + p.column)).size, actual.length);
  for (const point of actual) {
    assert.ok(columns.includes(point.column));
    assert.equal(point.value, Number(entry.table[point.row][point.column]));
    assert.ok(point.label?.replaceAll(",", "").includes(String(point.value)), point.label);
    assert.equal(point.tab, "0");
  }
  const point = points.first();
  const tooltip = page.locator(studio + " [data-wc-tooltip]:visible");
  // A reference marker may cross the middle of a bar. Point inside the bar
  // itself, away from its reference and its numeric end label.
  const bar = point.locator(".wc-bar");
  if (await bar.count()) {
    const box = await bar.boundingBox();
    await bar.hover({ position: { x: box.width / 4, y: box.height / 2 } });
  } else await point.hover();
  assert.equal(await tooltip.innerText(), actual[0].label);
  await page.mouse.move(0, 0);
  await point.focus();
  assert.ok(await point.evaluate(el => el === document.activeElement), "Chart marks accept keyboard focus");
  assert.equal(await tooltip.innerText(), actual[0].label);
}

async function verifyGeometry(page, entry) {
  const chart = page.locator(studio);
  if (entry.id === "a-learning-access") {
    await chart.getByRole("button", { name: /招生人数/ }).click();
    await checkMarks(page, entry, [1, 3]);
    await chart.getByRole("button", { name: /结业率/ }).click();
    await checkMarks(page, entry, [2, 4]);
  } else {
    await checkMarks(page, entry, [1, 2, 3]);
  }
  if (entry.id === "a-clinic-waits") {
    const targets = chart.locator("[data-wc-target][data-wc-value]:visible");
    assert.deepEqual(await targets.evaluateAll(els => els.map(el => Number(el.dataset.wcValue))),
      entry.table.slice(1).map(row => Number(row.at(-1))));
    const dashed = await targets.evaluateAll(els => els.every(el => [el, ...el.querySelectorAll("*")]
      .some(mark => getComputedStyle(mark).strokeDasharray !== "none")));
    assert.ok(dashed, "Each service target has a dashed marker");
  }
  const legend = chart.locator("button[data-wc-legend]:visible").first();
  const points = chart.locator("[data-wc-value]:visible");
  const before = await points.count();
  await legend.click();
  assert.equal(await legend.getAttribute("aria-pressed"), "false");
  assert.ok(await points.count() < before, "Legend hides its plotted series");
  await legend.click();
  assert.equal(await points.count(), before);
}

async function checkDraft(page, text) {
  assert.equal(await page.locator("#ol-editor").inputValue(), text);
  await page.waitForFunction(words => Number(document.querySelector("[data-wd-words]").textContent) === words,
    countWords(text));
  assert.match(await page.locator("[data-ol-words]").innerText(), new RegExp("^" + countWords(text) + " /"));
}

async function checkInsertion(page, screenshot) {
  await selectPrompt(page, "a-transport-shares");
  const editor = page.locator("#ol-editor"), card = page.locator(toolbox);
  const original = "The bus share changed over the period.";
  const revised = "The bus share remained broadly stable over the period.";
  const chip = card.locator('[data-phrase-insert="remained broadly stable"]:visible');
  async function insert(start, end) {
    await editor.focus();
    await editor.evaluate((el, [a, b]) => el.setSelectionRange(a, b), [start, end]);
    await card.getByRole("tab", { name: "稳定与对比" }).click();
    await chip.click();
    assert.ok(await editor.evaluate(el => el === document.activeElement && el.selectionStart === el.selectionEnd));
    await checkDraft(page, revised);
  }
  await editor.fill(original);
  await insert(original.indexOf("changed"), original.indexOf("changed") + 7);
  await editor.press("Control+z");
  await checkDraft(page, original);
  await editor.press("Control+Shift+z");
  await checkDraft(page, revised);
  await page.locator('[data-ol="second"]').first().click();
  await checkDraft(page, revised);
  const gap = "The bus share over the period.";
  await editor.fill(gap);
  await insert(gap.indexOf(" over"), gap.indexOf(" over"));
  await editor.press("Control+z");
  await checkDraft(page, gap);
  await editor.press("Control+Shift+z");
  await checkDraft(page, revised);
  await page.locator('[data-ol="first"]').click();
  await checkDraft(page, revised);
  if (screenshot) {
    const lead = sampleDrafts["a-transport-shares"] + " ";
    await editor.fill(lead + original);
    await editor.evaluate((el, start) => el.setSelectionRange(start, start + 7), lead.length + original.indexOf("changed"));
    await card.getByRole("tab", { name: "稳定与对比" }).click();
    await chip.click();
    await checkDraft(page, lead + revised);
    await editor.blur();
    await capture(page, "writing-phrase-toolbox-paper", ".ol-manuscript", 90);
  }
}

async function checkToolboxes(page) {
  for (const [kind, id, tabCount] of [
    ["chart", "a-transport-shares", 4], ["process", "a-process-desalination", 3], ["map", "a-map-market", 3],
    ["letter", "g-refund", 3], ["essay", "e-efficiency", 4],
  ]) {
    await selectPrompt(page, id);
    const card = page.locator(`${toolbox}[data-phrase-kind="${kind}"]`);
    const tabs = card.getByRole("tab");
    assert.equal(await tabs.count(), tabCount, kind);
    for (const tab of await tabs.all()) {
      await tab.click();
      assert.equal(await tab.getAttribute("aria-selected"), "true");
      const panel = card.getByRole("tabpanel");
      assert.equal(await panel.count(), 1);
      assert.ok(await panel.locator("[data-phrase-insert]").count() > 0);
      assert.match(await panel.locator("[data-phrase-note]").first().innerText(), /\p{Script=Han}/u);
    }
    await card.locator("summary").click();
    assert.ok(!(await tabs.first().isVisible()));
    await card.locator("summary").click();
    if (kind === "process") {
      const editor = page.locator("#ol-editor"), initial = "First, the water enters the plant.";
      await editor.fill(initial);
      await editor.evaluate(el => el.setSelectionRange(0, 5));
      await tabs.first().click();
      await card.locator('[data-phrase-insert="Initially,"]').click();
      await checkDraft(page, "Initially, the water enters the plant.");
      await editor.press("Control+z");
      await checkDraft(page, initial);
    }
    if (kind === "map" || kind === "process") {
      assert.ok(await page.locator(`[data-writing-diagram="${kind}"]`).isVisible());
    }
  }
}

async function verifyLayout(page) {
  const layout = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, view: innerWidth }));
  assert.equal(layout.doc, layout.view, "Page-wide horizontal overflow");
}

async function contrast(page, selector, context, includeSVG = false) {
  const result = await panelContrast(page, selector);
  assert.ok(result.tested >= 8, context + " " + selector + " text coverage");
  if (includeSVG) assert.ok(result.svgTextRuns >= 4, context + " SVG text coverage");
  assert.ok(result.lowest >= 4.5, `${context} · ${result.label} · ${result.lowest.toFixed(2)}:1`);
  return result.lowest;
}

async function checkThemes(page, viewport) {
  let lowest = 21;
  for (const theme of Object.keys(THEME_LABELS)) {
    await setTheme(page, theme);
    const prompts = theme in promptForShot ? Object.values(promptForShot) : [promptForShot.paper];
    for (const id of prompts) {
      const entry = await selectPrompt(page, id);
      if (theme in promptForShot) {
        await chartViews(page, entry);
        await verifyGeometry(page, entry);
      }
      await page.locator("#ol-editor").fill(sampleDrafts[id]);
      await page.locator("#ol-editor").blur();
      await verifyLayout(page);
      const context = `${theme} ${viewport.width}px ${id}`;
      lowest = Math.min(lowest, await contrast(page, studio, context, true), await contrast(page, toolbox, context));
      if (viewport === desktop && id === promptForShot[theme]) {
        await capture(page, "writing-chart-" + theme, ".ol-head", 22);
      }
    }
    if (theme in promptForShot) {
      await checkInsertion(page, viewport === desktop && theme === "paper");
    }
    for (const id of ["a-process-desalination", "a-map-market"]) {
      await selectPrompt(page, id);
      lowest = Math.min(lowest, await contrast(page, "[data-writing-diagram]", `${theme} ${viewport.width}px ${id}`, true));
      await verifyLayout(page);
    }
  }
  console.log(`${viewport.width}×${viewport.height} · all eight themes · lowest sampled text contrast ${lowest.toFixed(2)}:1`);
}

await mkdir(shots, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  for (const viewport of [desktop, mobile]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: "reduce" });
    try {
      await context.addCookies([{ name: "yasi-preview", value: "signedout", url: base }]);
      const page = await context.newPage(), errors = [];
      page.setDefaultTimeout(6000);
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(base + "/#/writing");
      await checkToolboxes(page);
      await checkThemes(page, viewport);
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});
console.log("PASS · three chart views, source cells, metrics, targets, legends, five toolboxes, both drafts, undo and four desktop screenshots");
