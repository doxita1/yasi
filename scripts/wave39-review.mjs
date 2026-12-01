import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { readingSets } from "../public/reading-lab.js";
import { THEME_LABELS } from "../public/theme.js";
import { panelContrast } from "./browser-contrast.mjs";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const directory = new URL("../.local/wave39-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 };
// Solve through the visible controls. Numeric entries select a radio by its
// one-based position; strings are the printed choice or the learner's typed answer.
const solutions = {
  "ac-17-tidal-silt-harbours": [5, 3, 1, "YES", "NOT GIVEN", "NO", "YES", 3, 1, 4, "flocs", "slack water", "resuspension"],
  "ac-18-archival-pigments": ["E", "D", "A", "TRUE", "FALSE", "NOT GIVEN", "TRUE", 2, 4, 1, "carbon black", "energies", "registration"],
  "gt-05-co-working-membership": ["FALSE", "TRUE", "NOT GIVEN", "TRUE", "FALSE", "F", "D", "A", "E", "bowl", "setup", "30", "reference"],
  "gt-06-apprenticeship-handbook": ["FALSE", "TRUE", "FALSE", "NOT GIVEN", "TRUE", "D", "B", "F", "E", "lockers", "code", "sketch", "passport"],
};
const scenarios = [
  ["task2-plan", "polish", "Task 2 审题立意破题", /反驳/],
  ["task1-trends", "polish", "Task 1 图表关键趋势提炼", /Overview/],
  ["reading-syntax", "sentence", "阅读长难句主干拆解", /同义替换/],
  ["speaking-story", "conversation", "口语 Part 2 2 分钟故事扩充", /关键词/],
  ["writing-upgrade", "polish", "写作段落 Band 6 → 7.5 升格", /逐句/],
  ["mistake-review", "diagnose", "真题错题深度归因", /原文.*证据/],
];

async function theme(page, name) {
  await applyAppearance(page, { theme: name });
  const html = page.locator("html");
  assert.equal(await html.getAttribute("data-theme"), name);
  if (name.startsWith("miku")) {
    assert.equal(await html.getAttribute("data-wallpaper-mode"), "ambient");
    assert.equal(await html.getAttribute("data-wallpaper"), "miku-stage");
  }
}

async function capture(page, name) {
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    scrollTo({ top: 0, behavior: "instant" });
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const png = await page.screenshot({ path: fileURLToPath(new URL(name + ".png", directory)), animations: "disabled", caret: "hide" });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [desktop.width, desktop.height]);
}

async function checkReading(page, base) {
  await page.goto(base + "/#/reading");
  const cards = page.locator("[data-reading-cards] .readingCard");
  await cards.first().waitFor();
  await theme(page, "paper");
  for (const [label, count] of [["原创深度长文", 18], ["TED 深度精读", 12], ["Academic 全部", 30], ["General G 类", 6], ["全部", 36]]) {
    await page.getByRole("button", { name: label + " · " + count, exact: true }).click();
    assert.equal(await cards.count(), count);
  }
  await capture(page, "reading-36-catalogue-paper");
  for (const [id, answers] of Object.entries(solutions)) {
    const set = readingSets.find(s => s.id === id);
    const questions = set.groups.flatMap(g => g.questions);
    await page.locator('.readingCard[href="#/reading/' + id + '"]').click();
    const card = page.locator(".questionCard");
    await card.waitFor();
    await page.locator("[data-exam-vocab-drawer] summary").filter({ hasText: /[1-9]\d* 词/ }).waitFor();
    if (id.startsWith("ac-17")) {
      await theme(page, "miku");
      await capture(page, "reading-ac17-miku");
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
    assert.match(await page.locator(".sheetResult h2").innerText(), /^13 \/ 13/);
    for (const [i, q] of questions.entries()) {
      await page.locator('[data-jump="' + i + '"]').click();
      assert.equal(await card.locator(".readFeedback.correct blockquote").textContent(), q.evidence);
      await card.locator("[data-act=locate]").click();
      const mark = page.locator("#reading-evidence");
      assert.equal(await mark.textContent(), q.evidence);
      assert.equal(await mark.evaluate(el => document.activeElement === el && el.closest("[data-par]").dataset.par), q.paragraph);
    }
    await page.getByRole("link", { name: "← 全部阅读" }).click();
    assert.match(await page.locator('.readingCard[href="#/reading/' + id + '"] .readingScore').innerText(), /13 \/ 13/);
    console.log(id + " · 13/13 · 13 evidence jumps");
  }
}

async function checkCoach(page, base) {
  await page.goto(base + "/#/coach");
  const cards = page.locator("[data-coach-preset]"), input = page.locator("[data-coach-input]");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 6);
  const card = id => page.locator('[data-coach-preset="' + id + '"]');
  for (const size of [desktop, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    for (const name of Object.keys(THEME_LABELS)) {
      await theme(page, name);
      const bounds = await cards.evaluateAll(items => items.every(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height >= 40 && r.left >= 0 && r.right <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1;
      }) && document.documentElement.scrollWidth <= innerWidth);
      assert.ok(bounds, name + " at " + size.width);
      const contrast = await panelContrast(page, ".coach-presets");
      assert.ok(contrast.tested >= 13 && contrast.lowest >= 4.5, name + " " + contrast.label + " " + contrast.lowest.toFixed(2));
    }
  }
  await page.setViewportSize(desktop);
  await theme(page, "paper");
  const original = "Although journeys grew longer, attendance at evening classes remained steady.";
  await input.fill(original);
  const templates = new Set();
  for (const [id, mode, title, guidance] of scenarios) {
    assert.ok((await card(id).innerText()).includes(title));
    await card(id).click();
    assert.equal(await card(id).getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator('[data-coach-mode][aria-pressed="true"]').getAttribute("data-coach-mode"), mode);
    assert.match(await input.inputValue(), guidance);
    assert.ok((await input.inputValue()).includes("\n\n"));
    assert.ok((await input.getAttribute("placeholder")).trim());
    templates.add(await input.inputValue());
    if (id === "task2-plan") await capture(page, "coach-presets-paper");
    if (id === "speaking-story") {
      await theme(page, "miku-night");
      await capture(page, "coach-presets-miku-night");
    }
  }
  assert.equal(templates.size, 6);
  await card("task2-plan").click();
  const planning = (await input.inputValue()).replace(/【[^】]+】/, "Should cities subsidise public transport?");
  await input.fill(planning);
  await card("task1-trends").click();
  await card("task2-plan").click();
  assert.equal(await input.inputValue(), planning);
  await page.locator("[data-coach-submit]").click();
  await page.locator("[data-coach-result]").getByText("内置练习指导", { exact: true }).waitFor();
  await page.locator("[data-coach-preset-back]").click();
  assert.equal(await input.inputValue(), original);
  console.log("6 scenario templates · all 8 themes at desktop and mobile sizes · draft restoration and local feedback");
}

await mkdir(directory, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const page = await browser.newPage({ viewport: desktop, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await checkReading(page, base);
    await checkCoach(page, base);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
});
