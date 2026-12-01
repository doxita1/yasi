import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { bank, byId, findTopic } from "../public/core-word-bank.js";
import { readingSets } from "../public/reading-lab.js";
import { checkPlayback } from "./cet4-words-browser.mjs";
import { withIsolatedPreview } from "./exam-level-browser.mjs";

const index = JSON.parse(await readFile(new URL("../public/exam-word-index.json", import.meta.url), "utf8"));
const shots = fileURLToPath(new URL("../.local/wave17-shots/", import.meta.url));
const paper = "pastpapers/cam17-a/1/reading";
const drawerSelector = "details[data-exam-vocab-drawer]";
const cardSelector = "[data-vocab-card]";
const drawerControls = drawerSelector + " :is(summary, article, button, a)";
const widths = [1440, 390, 360];

async function themeLayout(page, controls, checkWidths = widths) {
  const before = page.viewportSize();
  for (const width of checkWidths) {
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 });
    for (const theme of ["paper", "mint", "night"]) {
      await page.evaluate(async theme => (await import("/theme.js")).setAppearance({theme}), theme);
      assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
      const clipped = await page.evaluate(({controls, width}) => {
        if (document.documentElement.scrollWidth > width + 1) return "document";
        for (const element of document.querySelectorAll(controls)) {
          const rect = element.getBoundingClientRect();
          if (rect.width && (rect.left < -1 || rect.right > width + 1)) return element.outerHTML.slice(0, 150);
        }
        return null;
      }, {controls, width});
      assert.equal(clipped, null, page.url() + " " + theme + " " + width + "px: " + clipped);
    }
  }
  await page.setViewportSize(before);
}

async function flush(page) {
  assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
}

async function openDrawer(page, route) {
  const drawer = page.locator(`#main[data-route="${route}"] ${drawerSelector}`);
  await drawer.locator("summary").waitFor();
  assert.equal(await drawer.evaluate(el => el.open), false, route + " should start folded");
  assert.equal(await drawer.locator(cardSelector + ":visible").count(), 0);
  await drawer.locator("summary").click();
  await drawer.locator(cardSelector).first().waitFor();
  const actual = await drawer.locator(cardSelector).evaluateAll(cards => cards.map(c => c.dataset.vocabCard));
  assert.deepEqual(actual.toSorted(), index.paperWords[route].toSorted(), route);
  assert.match(await drawer.locator("summary").innerText(), /本卷高频与疑难词表/);
  assert.ok((await drawer.locator("summary").innerText()).includes(String(actual.length)));
  return drawer;
}

async function saveFromDrawer(page, drawer, route) {
  const word = index.paperWords[route].map(id => byId.get(id))
    .find(w => w.url?.endsWith(".mp3") && w.tier);
  const card = drawer.locator(`[data-vocab-card="${word.id}"]`);
  const text = await card.innerText();
  for (const field of [word.term, word.pos, word.gloss, word.collocation]) assert.ok(text.includes(field), field);
  assert.equal(await card.locator("a").getAttribute("href"), "#/words/card/" + word.id);
  await checkPlayback(page, card.locator("[data-vocab-play]"), word.url);
  await card.locator("[data-vocab-save]").click();
  await card.getByText("已收复习本", {exact: false}).waitFor();
  await flush(page);
  const synced = await page.evaluate(async key => (await (await fetch("/api/state")).json()).progress["review." + key], word.reviewKey);
  assert.equal(synced.word, word.term);
  assert.equal(synced.meaning, word.gloss);
  return word;
}

async function verifyPaper(page, peer, base) {
  await page.goto(base + "/#/" + paper);
  const drawer = await openDrawer(page, paper);
  const cards = drawer.locator(cardSelector);
  assert.equal(await drawer.locator("[data-vocab-answer]").count(), 0);
  for (const [filter, tiers] of [["difficult", ["advanced", "trap"]], ["frequent", ["high-freq", "answer-key"]]]) {
    await drawer.locator(`[data-vocab-filter="${filter}"]`).click();
    const filtered = await cards.evaluateAll(rows => rows.map(r => r.dataset.vocabCard).sort());
    const expected = index.paperWords[paper].filter(id => tiers.includes(byId.get(id).tier));
    assert.ok(expected.length > 0);
    assert.deepEqual(filtered, expected.sort());
  }
  await drawer.locator("[data-vocab-filter=all]").click();
  await themeLayout(page, drawerControls);
  const saved = await saveFromDrawer(page, drawer, paper);
  await page.reload();
  await openDrawer(page, paper);
  const savedCard = `[data-vocab-card="${saved.id}"]`;
  await drawer.locator(savedCard).getByText("已收复习本", {exact: false}).waitFor();
  await peer.goto(base + "/#/" + paper);
  const peerDrawer = await openDrawer(peer, paper);
  await peerDrawer.locator(savedCard).getByText("已收复习本", {exact: false}).waitFor();
  await peer.goto(base + "/#/review");
  await peer.locator('[data-filter="all"]').click();
  await peer.locator(`[data-key="${saved.reviewKey}"]`).waitFor();

  await page.locator('[data-paper-answer="1"]').fill("population");
  await page.locator("[data-paper-submit]").first().click();
  await page.locator("[data-paper-score]").waitFor();
  if (!await drawer.evaluate(el => el.open)) await drawer.locator("summary").click();
  await drawer.locator("[data-vocab-answer]").first().waitFor();
  const tagged = await drawer.locator(cardSelector).filter({has: page.locator("[data-vocab-answer]")})
    .evaluateAll(rows => rows.map(r => r.dataset.vocabCard));
  assert.deepEqual(tagged.sort(), index.paperAnswers[paper].toSorted());
  await page.evaluate(async () => (await import("/theme.js")).setAppearance({theme: "night"}));
  await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"}));
  await page.screenshot({path: path.join(shots, "pastpaper-vocab-night.png"), animations: "disabled"});
}

async function verifyExercises(page, base) {
  const first = "reading/" + readingSets[0].id;
  const ted = "reading/" + readingSets.find(s => s.ted).id;
  for (const route of [first, ted, "listening/1", "listening/set-9", "pastpapers/cam17-a/1/listening", "pastpapers/cam1-a/1/reading"]) {
    await page.goto(base + "/#/" + route);
    let drawer = await openDrawer(page, route);
    assert.equal(await drawer.locator("[data-vocab-answer]").count(), 0);
    if (route === first) {
      await themeLayout(page, drawerControls);
      const saved = await saveFromDrawer(page, drawer, route);
      await page.reload();
      drawer = await openDrawer(page, route);
      const card = drawer.locator(`[data-vocab-card="${saved.id}"]`);
      await card.getByText("已收复习本", {exact: false}).waitFor();
      await card.locator("a").click();
      await page.locator(".cw-question").waitFor();
      assert.equal(new URL(page.url()).hash, "#/words/card/" + saved.id);
    }
    if (route === ted || route === "listening/set-9") {
      await page.locator(route === ted ? "[data-act=study]" : "[data-do=study]").click();
      await openDrawer(page, route);
      await themeLayout(page, drawerControls, [390, 360]);
    }
  }
}

async function verifyExistingDictation(page, base) {
  const route = "pastpapers/cam3-a/2/listening";
  const word = byId.get("w-waiting-list");
  const history = {
    word: word.term, meaning: word.gloss, example: word.example, blockId: "vocab",
    labRoute: "dictation/9/4", labQuestion: 3, labTitle: "第九周听写", labAttempt: "dictation:9:4",
    category: "拼写错误", lastDictation: "拼写错误", lastSpelling: "waitng list",
    tiers: {"听得出": "learning"}, due: "2030-01-02T00:00:00.000Z",
  };
  await page.evaluate(async ({key, history}) => (await import("/sync.js")).saveReview(key, history),
    {key: word.reviewKey, history});
  await flush(page);
  await page.goto(base + "/#/" + route);
  const drawer = await openDrawer(page, route);
  const savedCard = drawer.locator(`[data-vocab-card="${word.id}"]`);
  const add = savedCard.locator("[data-vocab-save]");
  assert.ok(await add.isEnabled(), "A dictation miss hidden from the notebook can still be collected");
  await add.click();
  await savedCard.getByText("已收复习本").waitFor();
  await flush(page);
  const current = await page.evaluate(async key => (await import("/sync.js")).getState().review[key], word.reviewKey);
  for (const [field, value] of Object.entries(history)) assert.deepEqual(current[field], value, field);
  await page.goto(base + "/#/review");
  await page.locator('[data-filter="all"]').click();
  await page.locator(`[data-key="${word.reviewKey}"]`).waitFor();
}

async function verifyWords(page, base) {
  await page.goto(base + "/#/words");
  const categories = page.getByRole("group", {name: "词书分类"});
  await categories.waitFor();
  for (const [kind, topic] of [["真题高频", "exam-listening-01"], ["题目疑难", "exam-trap-01"]]) {
    await categories.getByRole("button", {name: kind, exact:true}).click();
    await themeLayout(page, ".cw-topic, [data-category], [data-topic-search]");
    await page.locator(`a[href="#/words/${topic}/train"]`).click();
    await gradeMeaning(page, byId.get(findTopic(topic).words[0]));
    await page.goto(base + "/#/words");
  }
  await page.getByRole("link", {name:"查找全部词条"}).click();
  const rowIds = () => page.locator("[data-word-id]").evaluateAll(rows => rows.map(r => r.dataset.wordId));
  const sort = page.locator("[data-word-sort]");
  await sort.selectOption("frequency");
  for (const tier of ["全部", "真题答案词", "题目疑难"]) {
    await page.locator(`[data-word-tier="${tier}"]`).click();
    await page.locator(".cw-source-link").first().waitFor();
    const included = w => tier === "全部" || (tier === "题目疑难" ? ["advanced","trap"].includes(w.tier) : index.words[w.id].answerCount > 0);
    const expected = bank.filter(included).sort((a, b) => index.words[b.id].examCount - index.words[a.id].examCount);
    const rows = await rowIds();
    assert.ok(rows.length > 0);
    assert.deepEqual(rows, expected.slice(0, rows.length).map(w => w.id));
  }
  await themeLayout(page, "[data-word-sort], [data-word-tier], .cw-entry, .cw-source-link, [data-search]");
  await page.evaluate(async () => (await import("/theme.js")).setAppearance({theme:"paper"}));
  await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"}));
  await page.screenshot({path: path.join(shots, "words-paper.png"), animations: "disabled"});
  await page.locator("[data-search]").fill("yield");
  const row = page.locator('[data-word-id="w-yield"]');
  await row.scrollIntoViewIfNeeded();
  // Cambridge 14 Academic T2 P3 includes "the benefit it yields".
  assert.match(await row.innerText(), /真题\s*18\s*次/);
  const sources = row.locator(".cw-source-link");
  assert.ok(await sources.count() >= 2 && await sources.count() <= 3);
  const href = await sources.first().getAttribute("href");
  assert.ok(index.words["w-yield"].refs.some(ref => "#/" + ref[0] === href));
  await sources.first().click();
  await page.locator(drawerSelector + " summary").waitFor();
  assert.equal(new URL(page.url()).hash, href);

  const book = findTopic("exam-listening-01");
  await page.keyboard.press("Control+k");
  const query = page.locator("[data-study-query]");
  await query.fill(book.title);
  await page.locator(`[role=option][href="#/words/${book.id}/train"]`).click();
  await page.locator(".cw-question").waitFor();
  const word = byId.get(book.words[0]);
  await page.keyboard.press("Control+k");
  await query.fill(word.gloss);
  await page.locator(`[role=option][href="#/words/card/${word.id}"]`).click();
  await page.locator(`#main[data-route="words/card/${word.id}"] .cw-question`).waitFor();
  await gradeMeaning(page, word);
  await page.locator("[data-cw=next]").click();
  await page.locator("[data-typed]").waitFor();
  assert.equal(await page.locator(".cw-evidence").count(), 0);
  assert.ok(!(await page.locator("#main").innerText()).toLowerCase().includes(word.term));
}

async function gradeMeaning(page, word) {
  const question = page.locator(".cw-question");
  await question.locator("[data-answer]").first().waitFor();
  assert.equal(await question.locator(".cw-evidence").count(), 0);
  await question.getByRole("button", {name:word.gloss, exact:true}).click();
  await question.locator(".readFeedback.correct").waitFor();
  const evidence = page.locator(".cw-evidence");
  await evidence.locator(".cw-source-link").first().waitFor();
  assert.ok((await evidence.innerText()).includes(String(index.words[word.id].examCount)));
  await checkPlayback(page, question.locator(".readFeedback [data-cw=listen]"), word.url);
}

export async function verifyExamVocab(browser) {
  await mkdir(shots, {recursive:true});
  await withIsolatedPreview(async base => {
    const desktop = await browser.newContext({viewport:{width:1440, height:960}});
    const mobile = await browser.newContext({viewport:{width:390, height:844}, isMobile:true, hasTouch:true});
    try {
      const page = await desktop.newPage(), peer = await mobile.newPage(), errors = [];
      for (const tab of [page, peer]) {
        tab.on("pageerror", e => errors.push(e.message));
        tab.setDefaultTimeout(12000);
      }
      await verifyWords(page, base);
      await verifyPaper(page, peer, base);
      await verifyExercises(peer, base);
      await verifyExistingDictation(peer, base);
      assert.deepEqual(errors, []);
      console.log("PASS · Wave 17 frequency search, source links, graded words, folded paper and TED vocabulary, MP3 and two-device review at 1440/390/360px in three themes.");
    } finally {
      await Promise.all([desktop.close(), mobile.close()]);
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const executablePath = [process.env.BROWSER_PATH,
    process.env.PROGRAMFILES && path.join(process.env.PROGRAMFILES, "Google/Chrome/Application/chrome.exe"),
    process.env["PROGRAMFILES(X86)"] && path.join(process.env["PROGRAMFILES(X86)"], "Microsoft/Edge/Application/msedge.exe"),
    "/usr/bin/chromium", "/usr/bin/google-chrome"].find(p => p && existsSync(p));
  const browser = await chromium.launch({headless: true, executablePath});
  try { await verifyExamVocab(browser); } finally { await browser.close(); }
}
