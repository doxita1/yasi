import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { byId, findTopic, maskedSentence, topics } from "../public/core-word-bank.js";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { decodeWordBank } from "./cet4-words-browser.mjs";
import { applyAppearance, checkThemeLayouts } from "./wave23-review.mjs";

const topic = findTopic("exam-reading-01");
const shots = new URL("../.local/wave33-shots/", import.meta.url);
const examIndex = JSON.parse(await readFile(new URL("../public/exam-word-index.json", import.meta.url)));
const desktop = { width: 1440, height: 960 };
const studio = "[data-fc-studio]", card = "[data-fc-card]";
const front = card + '[data-face="front"]', back = card + '[data-face="back"]';
const wordOnCard = async page => byId.get(await page.locator(card).getAttribute("data-word-id"));
const readReview = (page, key) => page.evaluate(async key => (await import("/sync.js")).getState().review[key], key);

async function capture(page, filename) {
  await page.waitForFunction(() => [...document.styleSheets].some(sheet => sheet.href?.endsWith("/flashcard-studio.css")));
  await page.evaluate(async () => {
    scrollTo({top: 0, behavior: "instant"});
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const bytes = await page.screenshot({ path: fileURLToPath(new URL(filename, shots)), animations: "disabled" });
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1440, 960]);
  console.log("Captured", filename);
}

async function checkAudioShortcut(page, word) {
  // Observe the actual shortcut's native play() and decode the same bytes independently.
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      HTMLMediaElement.prototype.play = play;
      window.flashcardTestClip = this;
      return play.apply(this, args);
    };
  });
  await page.keyboard.press("r");
  await page.waitForFunction(() => window.flashcardTestClip?.currentTime > 0.02 || window.flashcardTestClip?.error);
  const decoded = await page.evaluate(async () => {
    const player = window.flashcardTestClip;
    if (player.error) throw Error(player.error.message);
    const response = await fetch(player.currentSrc);
    const pcm = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(await response.arrayBuffer());
    return { url: new URL(player.currentSrc).pathname, ok: response.ok, duration: pcm.duration,
      audible: pcm.getChannelData(0).some(value => Math.abs(value) > 0.01) };
  });
  assert.ok(decoded.ok && decoded.audible && decoded.duration > 0.2);
  assert.equal(decoded.url, word.url.replace(/\.wav$/, ".mp3"));
  console.log("Decoded", decoded.url, decoded.duration.toFixed(2) + " s");
}

async function checkKeyboardBoundaries(page) {
  const id = await page.locator(card).getAttribute("data-word-id");
  await page.keyboard.press("Control+k");
  const query = page.locator("dialog[open] [data-study-query]");
  await query.fill("沉浸闪卡背词");
  await page.getByRole("option", {name: /沉浸闪卡背词/}).first().waitFor();
  await query.press("h");
  await query.press("1");
  assert.equal(await query.inputValue(), "沉浸闪卡背词h1");
  await query.press("Escape");
  await page.locator("dialog[open]").waitFor({state: "hidden"});
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press("?");
  const help = page.locator("#study-help-panel");
  await help.waitFor();
  assert.match(await help.innerText(), /Space.*翻卡/s);
  await page.keyboard.press("h");
  await page.keyboard.press("3");
  await page.keyboard.press("Escape");
  for (const tag of ["input", "textarea", "select"]) {
    await page.evaluate(tag => {
      const field = document.createElement(tag);
      field.id = "shortcut-fixture";
      document.querySelector("#main").append(field);
      field.focus();
    }, tag);
    for (const key of ["h", "r", "Space", "Enter", "1"]) await page.keyboard.press(key);
    await page.locator("#shortcut-fixture").evaluate(el => el.remove());
    assert.equal(await page.locator(front).getAttribute("data-word-id"), id);
    assert.equal(await page.locator("[data-fc-hint]").isVisible(), false);
  }
}

async function finishRound(page, first) {
  const seen = new Map(), weak = new Set();
  let count = 0;
  while (await page.locator(card).count()) {
    assert.ok(++count <= 21, "One missed word must return exactly once");
    const word = await wordOnCard(page);
    const attempts = seen.get(word.id) || 0;
    seen.set(word.id, attempts + 1);
    if (await page.locator(front).count()) await page.keyboard.press("Space");
    if (count === 6) {
      await applyAppearance(page, {theme: "miku-night"});
      await capture(page, "flashcards-back-miku-night.png");
    }
    const key = count === 1 ? "1" : count === 2 ? "2" : count % 3 ? "3" : "4";
    const grade = {1: "again", 2: "hard", 3: "good", 4: "easy"}[key];
    if (key === "1" || key === "2") weak.add(word.id);
    await page.keyboard.press(key);
    const saved = await readReview(page, word.reviewKey);
    assert.equal(saved.flashcard.rating, grade);
    assert.equal(saved.word, word.term);
    assert.ok(Date.parse(saved.due) > Date.now());
  }
  assert.equal(seen.get(first.id), 2);
  assert.equal(count, seen.size + 1);
  const summary = page.locator("[data-fc-summary]");
  await summary.waitFor();
  const result = await summary.innerText();
  assert.ok(result.includes(Math.round((seen.size - 2) / seen.size * 100) + "%"), result);
  for (const id of weak) assert.ok(result.includes(byId.get(id).term));
  for (const label of ["忘记", "模糊", "认识", "熟练"]) assert.ok(result.includes(label));
  return { seen, weak };
}

async function verifyAccountRound(browser, page, base) {
  const requests = [];
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  await page.goto(base + "/#/words");
  await page.locator(".cw-topic").first().waitFor();
  assert.equal(await page.locator('.cw-topics a[href$="/flashcards"]').count(), topics.length);
  assert.ok(await page.getByRole("link", { name: "沉浸闪卡", exact: true }).first().isVisible());
  assert.ok(!requests.some(path => path.includes("flashcard-studio") || path.includes("flashcard-engine")));
  await page.locator('a[href="#/words/' + topic.id + '/flashcards"]').last().click();
  await page.locator(front).waitFor();
  const first = await wordOnCard(page);
  assert.ok(topic.words.includes(first.id));
  assert.equal(await page.locator("[data-fc-term]").getAttribute("lang"), "en");
  assert.equal(await page.locator(card).getByText(first.gloss, {exact: true}).count(), 0);
  await applyAppearance(page, {theme: "miku"});
  await checkKeyboardBoundaries(page);
  await page.keyboard.press("h");
  const hint = page.locator("[data-fc-hint]");
  await hint.waitFor();
  assert.ok((await hint.innerText()).includes(maskedSentence(first)));
  await capture(page, "flashcards-front-miku.png");
  await page.keyboard.press("h");
  await checkAudioShortcut(page, first);
  await page.keyboard.press("Space");
  await page.locator(back).waitFor();
  assert.ok((await page.locator(card).innerText()).includes(first.gloss));
  assert.equal((await page.locator(back + " mark").first().innerText()).toLowerCase(), first.term.toLowerCase());
  const source = page.locator("[data-fc-sources] a").first();
  const sourceHref = await source.getAttribute("href");
  assert.ok(examIndex.words[first.id].refs.some(([route]) => "#/" + route + "/word/" + first.id === sourceHref),
    "Back links to one of this word's indexed sources");
  const [passage] = await Promise.all([
    page.context().waitForEvent("page"), source.click({modifiers: ["Control"]}),
  ]);
  try {
    await passage.locator('[data-paper-part="2"][aria-current="page"]').waitFor({timeout: 7000});
    assert.match(await passage.locator("[data-re-passage-text]").innerText(), /\binvestigat(?:e[ds]?|ing)\b/i);
  } finally { await passage.close(); }
  for (const rating of ["again", "hard", "good", "easy"]) {
    assert.match(await page.locator('[data-fc-rating="' + rating + '"]').innerText(), /天|小时|今天/);
  }
  await checkThemeLayouts(page);
  await applyAppearance(page, {theme: "paper"});
  await capture(page, "flashcards-back-paper.png");
  const {seen, weak} = await finishRound(page, first);
  await applyAppearance(page, {theme: "paper"});
  await capture(page, "flashcards-summary-paper.png");
  const consolidation = page.locator("[data-fc-summary] [data-fc-practice]");
  assert.ok((await consolidation.getAttribute("href")).startsWith("#/words/" + topic.id + "/train"));
  await page.locator("[data-fc=next]").click();
  await page.locator(front).waitFor();
  assert.ok(!seen.has((await wordOnCard(page)).id), "Next batch starts with a new word");

  const saved = await readReview(page, first.reviewKey);
  assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
  const response = await page.request.get(base + "/api/state");
  assert.ok(response.ok());
  assert.deepEqual((await response.json()).progress["review." + first.reviewKey], saved);
  await page.reload();
  await page.locator(front).waitFor();
  assert.deepEqual(await readReview(page, first.reviewKey), saved);
  const peer = await browser.newContext();
  try {
    await peer.addCookies([{name: "yasi-preview", value: "b", url: base}]);
    const remote = await peer.newPage();
    await remote.goto(base + "/#/review");
    await remote.locator('#main[data-route="review"] h1').waitFor();
    assert.deepEqual(await readReview(remote, first.reviewKey), saved);
  } finally { await peer.close(); }
  console.log("Round complete:", seen.size, "words,", weak.size, "difficult; local and account records agree.");
}

async function verifyGuestAndPaper(page, base) {
  await page.goto(base + "/#/words");
  await page.locator(".cw-topic").first().waitFor();
  const devtools = await page.context().newCDPSession(page);
  const keyListeners = async () => (await devtools.send("Runtime.evaluate", {
    expression: "(getEventListeners(document).keydown || []).length", includeCommandLineAPI: true,
  })).result.value;
  const baseline = await keyListeners();
  const seeds = ["w-evidence", "w-yield"].map(id => byId.get(id));
  await page.evaluate(async words => {
    const {saveReview} = await import("/sync.js");
    for (const word of words) saveReview(word.reviewKey, {
      word: word.term, meaning: word.gloss, blockId: "vocab", due: "2020-01-01T00:00:00Z",
      corePractice: {open: ["audio"], total: 1, misses: 1},
    });
  }, seeds);
  await page.goto(base + "/#/review");
  await page.getByRole("link", {name: /用闪卡刷到期词/}).click();
  await page.locator(front).waitFor();
  assert.equal(await keyListeners(), baseline + 1);
  assert.equal(new URL(page.url()).hash, "#/words/due/flashcards");
  const first = await wordOnCard(page);
  assert.ok(seeds.some(word => word.id === first.id));
  await checkAudioShortcut(page, first);
  await page.locator("[data-fc=autoplay]").click();
  await page.locator("[data-fc-term]").click();
  await page.locator("[data-fc-rating=hard]").click();
  const second = await wordOnCard(page);
  assert.notEqual(second.id, first.id);
  await page.keyboard.press("Enter");
  await page.keyboard.press("4");
  await page.locator("[data-fc-summary]").waitFor();
  await page.locator("[data-fc=retry]").click();
  assert.equal((await wordOnCard(page)).id, first.id, "Retry includes the hard card");
  await page.keyboard.press("Space");
  await page.keyboard.press("3");
  await page.locator("[data-fc-summary]").waitFor();
  assert.equal(await page.locator("[data-fc=retry]").count(), 0);
  const saved = await readReview(page, first.reviewKey);
  await page.locator("[data-fc-summary] [data-fc-practice]").click();
  await page.locator(".cw-question").waitFor();
  assert.match(new URL(page.url()).hash, /^#\/words\/due\/train\//);
  assert.ok((await page.locator(".cw-question").innerText()).includes(first.term));
  assert.equal(await keyListeners(), baseline, "Leaving flashcards removes the document shortcut listener");
  await page.reload();
  await page.locator(".cw-question").waitFor();
  assert.ok((await page.locator(".cw-question").innerText()).includes(first.term));
  assert.deepEqual(await readReview(page, first.reviewKey), saved);
  await page.goto(base + "/#/words/errors/flashcards");
  await page.locator(front).waitFor();
  const mistake = await wordOnCard(page);
  assert.ok(seeds.some(word => word.id === mistake.id), "Legacy audio mistakes remain in scope");
  assert.equal(await page.evaluate(() => localStorage.getItem("yasi-flashcard-autoplay")), "1");
  assert.equal(await page.locator("[data-fc=autoplay]").getAttribute("aria-checked"), "true");
  await page.locator("[data-fc=autoplay]").click();

  const paper = "pastpapers/cam17-a/1/reading";
  await page.goto(base + "/#/" + paper);
  const drawer = page.locator("[data-exam-vocab-drawer]");
  await drawer.locator("summary").click();
  const path = "#/words/paper/" + encodeURIComponent(paper);
  await drawer.locator('a[href="' + path + '/flashcards"]').click();
  await page.locator(front).waitFor();
  assert.ok(examIndex.paperWords[paper].includes((await wordOnCard(page)).id));
  await page.locator("[data-fc-term]").click();
  const source = page.locator("[data-fc-sources] a").first();
  const target = await source.getAttribute("href");
  await source.click();
  assert.ok(target.startsWith("#/" + paper + "/word/"));
  await page.locator("[data-re-passage-text]").waitFor();
  const prior = await readReview(page, first.reviewKey);
  await page.keyboard.press("h");
  await page.keyboard.press("4");
  assert.deepEqual(await readReview(page, first.reviewKey), prior);
  assert.equal(await page.locator(studio).count(), 0);
  await page.goto(base + "/#/words/exam-listening-01/flashcards");
  await page.locator(front).waitFor();
  assert.equal((await wordOnCard(page)).term, "bedsit");
  await page.locator("[data-fc-term]").click();
  await page.locator("[data-fc-sources] a").first().click();
  const script = page.locator(".ts-manuscript");
  await script.waitFor();
  assert.equal(new URL(page.url()).hash, "#/transcript/pastpapers/cam9-a/2/part/1");
  assert.match(await script.innerText(), /\bbedsit\b/i);
  await devtools.detach();
  console.log("Guest reload, due and error routes, targeted retry, exam drawer and source navigation passed.");
  assert.equal(await decodeWordBank(page, { mp3Only: true }), 2912);
  console.log("Chromium decoded all 2,912 flashcard MP3s and found audible samples in every recording.");
}

await mkdir(shots, {recursive: true});
await runBrowserVerification(async (browser, base) => {
  for (const [account, viewport] of [["b", desktop], ["signedout", {width: 390, height: 844}]]) {
    const context = await browser.newContext({viewport, deviceScaleFactor: 1});
    try {
      await context.addCookies([{name: "yasi-preview", value: account, url: base}]);
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.setDefaultTimeout(7000);
      if (account === "b") await verifyAccountRound(browser, page, base);
      else await verifyGuestAndPaper(page, base);
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});
