import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { bank } from "../public/core-word-bank.js";
import { listeningSets } from "../public/input-listening.js";
import { placementQuestions } from "../public/placement-data.js";
import { scorePlacement } from "../public/placement-engine.js";
import { readingSets } from "../public/reading-lab.js";
import { THEME_LABELS } from "../public/theme.js";
import { panelContrast } from "./browser-contrast.mjs";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { objectiveSubmission } from "./mock-attempt-fixture.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const shots = new URL("../.local/wave38-shots/", import.meta.url);
const certificate = "[data-mock-certificate]", shelf = "[data-milestone-shelf]";
const row = "[data-mistake-key]";
const desktop = { width: 1440, height: 960 }, mobile = { width: 390, height: 844 };

function learnerRecords() {
  const date = new Date();
  date.setHours(9, 0, 0, 0);
  date.setDate(date.getDate() - 1);
  const completedAt = date.toISOString();
  const attempts = {}, review = {};
  const answers = Object.fromEntries(placementQuestions.map((q, i) => [q.id, (q.answer + Number(i % 4 === 0)) % q.options.length]));
  attempts["placement:latest"] = { ...scorePlacement(answers), answers, timestamp: +date, completedAt, completed: true };
  for (const set of readingSets.slice(0, 2)) {
    const key = "reading:" + set.id + ":1";
    const questions = set.groups.flatMap(g => g.questions);
    const responses = Object.fromEntries(questions.map((q, i) => [i, {
      submitted: true, text: i ? q.answer : (q.answer === "TRUE" ? "FALSE" : "TRUE"), correct: i !== 0,
    }]));
    const route = "reading/" + set.id;
    attempts[key] = { readingSet: set.id, track: set.track, labRoute: route, labArea: "reading", labTitle: set.title,
      completed: true, completedAt, answers: responses, correct: questions.length - 1, graded: questions.length, total: questions.length };
    const [q] = questions;
    review["reading-" + key + "-0"] = { word: q.prompt, meaning: q.explanation, example: q.evidence,
      labRoute: route, labQuestion: 0, labAttempt: key, category: "reading" };
  }
  const [set] = listeningSets, [question] = set.questions;
  review["input-listen:" + set.id + ":0"] = { word: set.title + " · 第 1 题", labTitle: set.title, labRoute: "listening/1", labQuestion: 0,
    blockId: "exam", category: "听力笔记填空", meaning: question.explanation, example: set.turns[question.turn][1],
    problem: { prompt: question.prompt, userAnswer: "ticket office", correctAnswer: question.answer, explanation: question.explanation } };
  review["accuracy-1-q1"] = { word: "主谓一致 · Q1", labRoute: "accuracy/1", drillId: "q1", category: "语法阶梯强化", blockId: "grammar",
    problem: { prompt: "The number of participants has increased.", userAnswer: "have", correctAnswer: "has",
      explanation: "主语是 the number，谓语动词用单数。" } };
  review["pastpaper:cam10-a:1:reading:q2"] = { word: "剑桥雅思 10 · Test 1 · Reading · Q2", category: "剑雅真题",
    meaning: "suburbs", labRoute: "pastpapers/cam10-a/1/reading/q2", problem: { prompt: "Locate the area described in the passage.", correctAnswer: "suburbs" } };
  const mistakes = { evidence: "evidance", accommodation: "accomodation", environment: "enviroment" };
  for (const word of bank.filter((w, i) => Object.hasOwn(mistakes, w.term) || i < 10)) {
    const miss = mistakes[word.term], open = !!miss && word.term !== "environment";
    review[word.reviewKey] = { word: word.term, meaning: word.gloss, example: word.example,
      labRoute: "words/card/" + word.id, blockId: "vocab", corePractice: {
        total: open ? 1 : 2, misses: Number(!!miss), open: open ? ["audio"] : [], at: completedAt,
        ...(miss && { lastMiss: { input: miss, mode: "audio", label: "拼写偏差", at: completedAt } }),
      } };
  }
  const missedReading = new Set([1, 3, 7, 9, 14, 15, 18, 22, 26, 30, 33, 35, 36]);
  const mocks = [
    objectiveSubmission("reading", index => !missedReading.has(index)),
    objectiveSubmission("listening", (index, q) => q.kind !== "matching" && index < 38),
  ];
  for (const [key, attempt] of mocks) attempts[key] = { ...attempt, completedAt };
  attempts["mock:3:academic:writing"] = { mock: true, round: 3, skill: "writing", completed: true, completedAt,
    answers: { 0: { text: "The diagram illustrates the sorting process." }, 1: { text: "Public transport helps reduce traffic." } } };
  const focus = [];
  for (let i = 0; i < 3; i++) {
    focus.push(+date);
    date.setDate(date.getDate() - 1);
  }
  return { review, attempts, focus };
}

async function navigate(page, route, marker) {
  await page.evaluate(value => { location.hash = "#/" + value; }, route);
  await page.locator(marker).first().waitFor();
}

async function checkTheme(page, theme, width) {
  await applyAppearance(page, { theme });
  const actual = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme, width: document.documentElement.scrollWidth,
    mode: document.documentElement.dataset.wallpaperMode,
    image: getComputedStyle(document.querySelector(".mainarea"), "::before").backgroundImage,
  }));
  assert.equal(actual.theme, theme);
  assert.equal(actual.width, width, page.url() + " overflow in " + theme);
  if (theme.startsWith("miku")) {
    assert.equal(actual.mode, "ambient");
    assert.match(actual.image, /miku-stage\.webp/);
  }
}

async function capture(page, name) {
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    scrollTo({ top: 0, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const png = await page.screenshot({ path: fileURLToPath(new URL(name, shots)), animations: "disabled", caret: "hide" });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1440, 960]);
}

async function printed(page, button, check, singlePage = false) {
  const before = await page.evaluate(() => window.printCalls);
  await button.click();
  assert.equal(await page.evaluate(() => window.printCalls), before + 1);
  await page.emulateMedia({ media: "print" });
  try {
    assert.ok(!await page.locator(".topbar").isVisible());
    assert.ok(!await page.locator(".sidebar").isVisible());
    assert.ok(!await button.isVisible());
    await check();
    const pdf = (await page.pdf({ format: "A4", preferCSSPageSize: true, printBackground: true })).toString("latin1");
    const count = [...pdf.matchAll(/\/Type\s*\/Page\b/g)].length;
    assert.ok(count >= 1);
    if (singlePage) assert.equal(count, 1, "A4 page count at " + page.url());
    const box = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/.exec(pdf);
    assert.ok(box && Math.abs(+box[1] - 595.28) < 1 && Math.abs(+box[2] - 841.89) < 1, "A4 portrait");
  } finally {
    await page.emulateMedia({ media: "screen" });
  }
}

async function notebook(page, width) {
  await navigate(page, "mistakes", row);
  const cat = id => page.locator('[data-mistake-category="' + id + '"]');
  const status = id => page.locator('[data-mistake-status="' + id + '"]');
  const search = page.locator("[data-mistake-search]");
  for (const theme of Object.keys(THEME_LABELS)) await checkTheme(page, theme, width);
  await checkTheme(page, width === desktop.width ? "paper" : "miku-night", width);
  await status("all").click();
  assert.equal(await page.locator(row).count(), 8);
  for (const [id, count] of [["vocab", 3], ["reading", 2], ["listening", 1], ["grammar", 1], ["exam", 1]]) {
    assert.match(await cat(id).innerText(), new RegExp(String(count)));
    await cat(id).click();
    assert.equal(await page.locator(row).count(), count);
  }
  await cat("all").click();
  await status("resolved").click();
  assert.equal(await page.locator(row).count(), 1);
  assert.match(await page.locator(row).innerText(), /environment/);
  await status("open").click();
  assert.equal(await page.locator(row).count(), 7);
  if (width === desktop.width) await capture(page, "mistakes-pro-paper.png");
  await cat("vocab").click();
  await search.fill(" ACCOMMODATION ");
  assert.equal(await page.locator(row).count(), 1);
  await printed(page, page.locator("[data-mistake-print]"), async () => {
    assert.ok(!await search.isVisible());
    const sheet = page.locator(row);
    assert.match(await sheet.innerText(), /accommodation/i);
    assert.match(await sheet.innerText(), /accomodation/);
    assert.match(await sheet.innerText(), /住宿/);
    assert.match(await sheet.innerText(), /词汇与拼写/);
    assert.ok(await sheet.locator("[data-mistake-check]").isVisible());
  }, true);
  await search.fill("zzzzzz");
  assert.equal(await page.locator(row).count(), 0);
  await search.fill("");
  await cat("all").click();
  const next = page.locator("[data-mistake-next]"), href = await next.getAttribute("href");
  assert.equal(href, await page.locator(row).first().getByRole("link", { name: /回到原题/ }).getAttribute("href"));
  await next.click();
  await page.waitForFunction(hash => location.hash === hash, href);
  await navigate(page, "mistakes", row);
  await page.locator("[data-mistake-flashcards]").click();
  await page.locator("[data-fc-term]").waitFor();
  assert.equal(new URL(page.url()).hash, "#/words/errors/flashcards");
  for (let i = 0; i < 2; i++) {
    await page.locator('[data-fc="flip"]').click();
    await page.locator('[data-fc-rating="good"]').click();
  }
  await page.locator("[data-fc-summary]").waitFor();
}

async function mocks(page, width) {
  await navigate(page, "mocks", certificate);
  const card = page.locator(certificate);
  assert.match(await card.innerText(), /第 3 轮/);
  assert.deepEqual(await card.locator(".trfBand").allTextContents(), ["7.0", "6.5", "7.0"]);
  assert.equal(await card.locator("[data-trf-type]").count(), 5);
  assert.match(await card.locator('.trfWeakest').innerText(), /匹配题/);
  assert.equal(await card.locator(".trfWeakest a").getAttribute("href"), "#/listening");
  for (const theme of Object.keys(THEME_LABELS)) {
    await checkTheme(page, theme, width);
    if (width === desktop.width && theme.startsWith("miku")) await capture(page, "mock-trf-card-" + theme + ".png");
  }
  await card.getByRole("button", { name: "复制成绩摘要" }).click();
  await page.getByRole("status").filter({ hasText: "成绩摘要已复制" }).waitFor();
  const summary = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(summary, /听力 7\.0（30 \/ 40）/);
  assert.match(summary, /阅读 6\.5（27 \/ 40）/);
  assert.match(summary, /写作已交卷，口语未交卷/);
  await printed(page, card.getByRole("button", { name: "打印 / 导出模考成绩单" }), async () => {
    assert.ok(await card.isVisible());
    assert.ok(!await page.locator(".mock-grid").isVisible());
    assert.ok(await card.locator(".trfWeakest").isVisible());
    assert.ok(!await card.locator(".trfActions").isVisible());
  }, true);
  await page.locator("[data-track]").selectOption("general");
  assert.deepEqual(await card.locator(".trfBand").allTextContents(), ["7.0"]);
  assert.match(await card.locator(".trfEstimate").innerText(), /待齐两科/);
  await page.locator('[data-mock="round:0"]').click();
  assert.equal(await card.count(), 0);
  await page.locator('[data-mock="begin:0:listening"]').click();
  await page.locator('[data-answer="0"]').fill("Park");
  await page.locator('[data-mock="submit"]').click();
  await page.locator('[data-mock="confirm"]').click();
  await page.locator(".mock-result").waitFor();
  await page.getByRole("button", { name: "查看本轮成绩单" }).click();
  assert.deepEqual(await card.locator(".trfBand").allTextContents(), ["1.0"]);
  assert.match(await card.locator(".trfSkill").first().innerText(), /答对 1 \/ 40/);
}

async function report(page, width) {
  await navigate(page, "report", shelf);
  const panel = page.locator(shelf);
  assert.equal(await panel.locator("[data-milestone]").count(), 8);
  assert.equal(await panel.locator('[data-unlocked="true"]').count(), 4);
  assert.equal(await panel.locator('[data-unlocked="false"]').count(), 4);
  assert.match(await panel.locator('[data-milestone="reading"]').innerText(), /2\s*\/\s*5/);
  let minimum = 21;
  for (const theme of Object.keys(THEME_LABELS)) {
    await checkTheme(page, theme, width);
    const result = await panelContrast(page, shelf);
    assert.ok(result.tested >= 18, "Insufficient painted badge text");
    assert.ok(result.lowest >= 4.5, width + "px " + theme + " · " + result.label + " · " + result.lowest.toFixed(2) + ":1");
    minimum = Math.min(minimum, result.lowest);
    if (width === desktop.width && theme === "paper") await capture(page, "report-milestones-paper.png");
  }
  await printed(page, page.locator("[data-print-report]"), async () => {
    assert.ok(await panel.isVisible());
    assert.equal(await panel.locator("[data-milestone]:visible").count(), 8);
  }, true);
  console.log(width + "px · all eight themes · minimum milestone text contrast " + minimum.toFixed(2) + ":1");
}

async function largePrintPack(page) {
  const extra = readingSets.slice(2, 5).flatMap(set => set.groups.flatMap(g => g.questions).map((q, i) =>
    ["reading-" + set.id + "-" + i, { word: q.prompt, meaning: q.explanation, example: q.evidence,
      labRoute: "reading/" + set.id, labQuestion: i, category: "reading" }]));
  await page.evaluate(async rows => {
    const { saveReview } = await import("/sync.js");
    for (const [key, item] of rows) saveReview(key, item);
  }, extra);
  await navigate(page, "mistakes", row);
  const filter = cat => page.locator('[data-mistake-category="' + cat + '"]').click();
  await filter("reading");
  const firstCount = await page.locator(row).count(), total = extra.length + 2;
  assert.ok(firstCount > 0 && firstCount < total);
  await page.locator("[data-mistake-more]").click();
  assert.equal(await page.locator(row).count(), total);
  await filter("all");
  await filter("reading");
  await page.evaluate(() => {
    window.addEventListener("beforeprint", () => {
      window.printedMistakes = [...document.querySelectorAll("[data-mistake-key]")].map(el => el.dataset.mistakeKey);
    }, { once: true });
  });
  const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
  assert.ok([...pdf.toString("latin1").matchAll(/\/Type\s*\/Page\b/g)].length > 1);
  const printedKeys = await page.evaluate(() => window.printedMistakes);
  assert.equal(new Set(printedKeys).size, total);
  assert.ok(printedKeys.every(key => key.startsWith("reading-")));
  await page.waitForFunction(n => document.querySelectorAll("[data-mistake-key]").length === n, firstCount);
}

async function legacyReviewItem(page) {
  const key = "legacy:路名/100%";
  await page.evaluate(async key => {
    const { saveReview } = await import("/sync.js");
    saveReview(key, { word: "Thistledown", meaning: "地名", blockId: "vocab", streak: 0,
      tiers: { 看得懂: "learning" }, due: "2000-01-01T00:00:00.000Z" });
  }, key);
  await navigate(page, "home", "[data-desk-mistake-count]");
  const homeCount = Number((await page.locator("[data-desk-mistake-count]").innerText()).match(/\d+/)[0]);
  await navigate(page, "mistakes", row);
  assert.equal(homeCount, Number((await page.locator("[data-mistake-count]").innerText()).match(/\d+/)[0]));
  const href = "#/review/item/" + encodeURIComponent(key);
  const next = page.locator("[data-mistake-next]");
  assert.equal(await next.getAttribute("href"), href);
  await next.click();
  await page.locator("[data-review-input]").waitFor();
  assert.equal(await page.locator("#main h2").innerText(), "Thistledown");
  await page.locator('[data-act="return"]').click();
  await page.locator(".ep-library").waitFor();
  assert.equal(new URL(page.url()).hash, "#/review");
  await navigate(page, "words/errors/flashcards", "[data-fc-card]");
  assert.equal(await page.locator("[data-fc-term]").innerText(), "Thistledown");
  const source = page.locator(".fc-nav-practice");
  assert.equal(await source.getAttribute("href"), href);
  await source.click();
  await page.locator("[data-review-input]").waitFor();
  assert.equal(await page.locator("#main h2").innerText(), "Thistledown");
}

await mkdir(shots, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  for (const viewport of [desktop, mobile]) {
    const handheld = viewport === mobile;
    const context = await browser.newContext({ viewport, isMobile: handheld, hasTouch: handheld, deviceScaleFactor: 1 });
    try {
      if (handheld) await context.addCookies([{ name: "yasi-preview", value: "b", url: base }]);
      await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
      await context.addInitScript(() => { window.printCalls = 0; window.print = () => window.printCalls++; });
      const page = await context.newPage(), errors = [];
      page.setDefaultTimeout(7000);
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(base + "/#/report");
      await page.locator(shelf).waitFor();
      assert.equal(await page.locator(shelf + ' [data-unlocked="true"]').count(), 0);
      await page.evaluate(async ({ attempts, review, focus }) => {
        const { saveAttempt, saveReview, saveFocusSession, flushSync } = await import("/sync.js");
        for (const [key, attempt] of Object.entries(attempts)) saveAttempt(key, attempt);
        for (const [key, item] of Object.entries(review)) saveReview(key, item);
        for (const endsAt of focus) saveFocusSession(endsAt, 25);
        if (!await flushSync()) throw Error("Unable to sync seeded progress");
      }, learnerRecords());
      await notebook(page, viewport.width);
      await mocks(page, viewport.width);
      await report(page, viewport.width);
      if (!handheld) {
        await largePrintPack(page);
        await legacyReviewItem(page);
      }
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }
});
console.log("PASS Wave 38 · source links, filters, flashcards, copy, A4 PDFs, badges and four desktop screenshots");
