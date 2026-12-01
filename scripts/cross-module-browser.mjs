import path from "node:path";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { verifyPublicAccounts } from "./accounts-browser.mjs";
import { verifyPaperPractice } from "./paper-practice-browser.mjs";

async function checkLayouts(page) {
  for (const width of [360, 390, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 });
    for (const theme of ["night", "mint", "paper"]) {
      await page.evaluate(async theme => (await import("/theme.js")).setAppearance({ theme }), theme);
      assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${new URL(page.url()).hash} overflows ${width}px (${theme})`);
    }
  }
}

async function checkTranscript(page, base) {
  await page.goto(base + "/#/listening/1");
  await page.locator("[data-open-transcript]").first().click();
  const back = page.locator(".ts-back");
  assert.equal(await back.getAttribute("href"), "#/listening/1");
  const lens = page.locator("[data-vocab-lens]");
  const evidence = page.locator("[data-ts-evidence]");
  const lines = page.locator("[data-script-line]");
  const original = await lines.allTextContents();
  assert.equal(await lens.getAttribute("aria-pressed"), "false");
  assert.equal(await evidence.getAttribute("aria-pressed"), "false");
  await page.locator('[data-ts-rate][value="0.75"]').click();
  await page.locator('[data-script-turn="1"] header [data-transcript-cue]').click();
  await page.waitForFunction(() => {
    const audio = document.querySelector(".ts-page audio");
    return !audio.paused && audio.currentTime > 1 && audio.playbackRate === 0.75;
  });
  await page.locator(".ts-page audio").evaluate(audio => audio.pause());
  await lens.click();
  assert.deepEqual(await lines.allTextContents(), original);
  await evidence.click();
  assert.match(await page.locator(".ts-evidence:visible").first().innerText(), /Q1 · bicycle shelter/);
  const word = lines.first().locator("[data-lens-word]").first();
  const id = await word.getAttribute("data-lens-word");
  await word.click();
  const card = page.locator(".lens-card");
  await card.getByText(/真题出现 \d+ 次/).waitFor();
  const [sound] = await Promise.all([
    page.waitForResponse(r => r.url().endsWith(".mp3") && r.ok()),
    card.locator("[data-lens-play]").click(),
  ]);
  assert.match(sound.url(), /audio\//);
  await card.locator("[data-lens-save]").click();
  assert.match(await card.locator("[data-lens-save]").innerText(), /已收复习本/);
  await checkLayouts(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  const directory = new URL("../.local/wave19-shots/", import.meta.url);
  await mkdir(directory, { recursive: true });
  assert.ok(await card.isVisible());
  await page.screenshot({path: fileURLToPath(new URL("transcript-paper.png", directory)), animations: "disabled"});
  await card.getByRole("link", {name:/去单词模块精练/}).click();
  await page.locator(".cw-question").waitFor();
  assert.equal(new URL(page.url()).hash, "#/words/card/" + id);
  await page.goBack();
  await back.click();
  await page.locator("[data-open-transcript]").first().waitFor();
  assert.equal(new URL(page.url()).hash, "#/listening/1");

  await page.goto(base + "/#/pastpapers/cam17-a/1/listening");
  await page.locator('[data-paper-part="2"]').click();
  await page.locator("[data-open-transcript]").click();
  await page.locator(".ts-past-prose").waitFor();
  assert.equal(new URL(page.url()).hash, "#/transcript/pastpapers/cam17-a/1/part/2");
  const part2 = await lines.innerText();
  await page.locator(".ts-parts").getByRole("link", {name:"Part 3"}).click();
  await page.locator('.ts-parts a[aria-current="page"]').filter({hasText:"Part 3"}).waitFor();
  assert.notEqual(await lines.innerText(), part2);
  await lens.click();
  await page.locator("[data-lens-word]").first().click();
  await checkLayouts(page);
  await page.keyboard.press("Escape");
  await back.click();
  await page.locator("[data-open-transcript]").waitFor();
  assert.equal(new URL(page.url()).hash, "#/pastpapers/cam17-a/1/listening");

  await page.goto(base + "/#/transcript/listening/set-9");
  await page.locator("[data-ts-bilingual]").click();
  assert.ok(await page.locator(".ts-zh").first().isVisible());
  await page.locator(".ts-sentence-cue").first().click();
  await page.waitForFunction(() => document.querySelector(".ts-page audio")?.currentTime > 0);
  await page.keyboard.press("Control+k");
  await page.locator("[data-study-query]").fill("听力原文复盘页");
  await page.locator('[role=option][href="#/transcript/listening/1"]').waitFor();
  await page.locator("[data-study-query]").fill("cam17-a Audioscript");
  await page.locator('[role=option][href="#/transcript/pastpapers/cam17-a/1"]').waitFor();
  await page.keyboard.press("Escape");
}

async function checkLearningLinks(page, base) {
  await page.goto(base + "/#/accuracy/24");
  const draft = "Only after school did the library reopen.";
  await page.locator("[data-transfer]").fill(draft);
  const links = page.locator(".study-links");
  await links.locator('[href="#/coach"]').click();
  const coachInput = page.locator("[data-coach-input]");
  await coachInput.waitFor();
  assert.equal(await coachInput.inputValue(), draft);
  await page.goBack();
  await links.locator('[href="#/sentences/pattern/inversion"]').click();
  await page.locator(".ss-bank-chips a").first().waitFor();
  assert.equal(await links.locator('[href="#/accuracy/24"]').count(), 1);
  await checkLayouts(page);
  await links.locator('a[href^="#/translation/"]').click();
  await page.locator("[data-tr-draft]").waitFor();
  await links.locator('a[href^="#/writing/"]').click();
  await page.locator(".ol-root").waitFor();
  await checkLayouts(page);
  for (const route of ["speaking", "pastpapers/cam17-a/1/writing"]) {
    await page.goto(base + "/#/" + route);
    await page.locator(route === "speaking" ? "[data-ol-status]" : "[data-paper-draft]").waitFor({state:"attached"});
    await checkLayouts(page);
    assert.ok(await links.locator('a[href^="#/words/"]').count());
    await links.locator('a[href^="#/realenglish/debates/"]').click();
    await page.waitForFunction(() => document.querySelector("#main")?.dataset.route.startsWith("realenglish/debates/") &&
      !!document.querySelector(".studio-sheet"));
  }
}

export async function verifyCrossModule(browser, base) {
  assert.ok(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
  const ctx = await browser.newContext({baseURL: base, viewport:{width:1440,height:960}});
  const errors = [];
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  try {
    await verifyPublicAccounts(page, base);
    await page.goto(base + "/__preview/account/a");
    await checkTranscript(page, base);
    await verifyPaperPractice(page, base);
    await checkLearningLinks(page, base);
    assert.deepEqual(errors, []);
    console.log("PASS · public account isolation, transcript audio and evidence, vocabulary lens, linked word practice and nine theme/viewport layouts");
  } finally {
    await ctx.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  await runBrowserVerification(verifyCrossModule);
}
