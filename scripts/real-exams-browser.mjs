import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { withIsolatedPreview } from "./exam-level-browser.mjs";
import { verifyReviewScreens } from "./real-exams-review-browser.mjs";

const route = "/#/pastpapers/cam17-a/1/";
const answer = (page, n) => page.locator(`[data-paper-answer="${n}"]`);
const flush = page => page.evaluate(async () => (await import("/sync.js")).flushSync());

async function exportedAnswers(page) {
  await page.locator("[data-paper-transfer] > summary").click();
  const saved = page.waitForEvent("download");
  await page.locator("[data-paper-export]").click();
  const file = await saved;
  return JSON.parse(await readFile(await file.path(),"utf8"));
}
async function importAnswers(page,data) {
  await page.locator("[data-paper-import]").setInputFiles({
    name:"my-progress.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data)),
  });
}
async function verifyHostedAudio(browser, base) {
  const page = await browser.newPage();
  const host = "https://study.example.test";
  const previewRequests = [], writes = [];
  try {
    await page.route(host + "/**", async route => {
      const request = route.request(), url = new URL(request.url());
      if (url.pathname.startsWith("/api/local-exam-audio/")) previewRequests.push(url.pathname);
      if (request.method() !== "GET") writes.push(url.pathname);
      await route.fulfill({response: await page.request.get(base + url.pathname + url.search)});
    });
    const transcript = host + "/#/transcript/pastpapers/cam17-a/1/part/1";
    await page.route(url => url.origin === host && url.pathname === "/real-exams/cam17-a.json",
      route => route.abort("failed"), {times:1});
    await page.goto(transcript);
    await page.getByRole("alert").filter({hasText:"听力原文暂时无法加载"}).waitFor();
    await page.getByRole("button", {name:"重新加载"}).click();
    await page.locator(".ts-manuscript").waitFor();
    await page.goto(host + "/#/transcript/pastpapers/unknown/1");
    await page.getByRole("alert").filter({hasText:"没有找到这份听力原文"}).waitFor();
    await page.goto(host + route + "listening");
    await page.getByText("支持导入自备原版听力 MP3 随卷播放。", {exact:true}).waitFor();
    assert.equal(await page.locator("[data-paper-audio]").count(),0);
    const sample = new URL("../public/input-audio/corpus-0-0.mp3", import.meta.url);
    await page.locator("[data-paper-track]").setInputFiles({
      name:"learner-part-one.mp3", mimeType:"audio/mpeg", buffer:await readFile(sample),
    });
    await page.waitForFunction(() => document.querySelector("[data-paper-audio]")?.duration > 0);
    assert.match(await page.locator("[data-paper-audio]").getAttribute("src"),/^blob:/);
    await page.locator("[data-open-transcript]").click();
    await page.getByRole("heading", {name:/剑17/}).waitFor();
    assert.match(await page.locator(".ts-console audio").getAttribute("src"),/^blob:/);
    await page.locator('.ts-parts a[href$="/part/2"]').click();
    await page.locator('.ts-parts a[href$="/part/2"][aria-current="page"]').waitFor();
    assert.equal(await page.locator(".ts-console audio").isVisible(),false);
    assert.ok(await page.getByRole("button", {name:"朗读本段原文"}).isVisible());
    assert.deepEqual(previewRequests,[]);
    assert.deepEqual(writes,[]);
  } finally { await page.close(); }
}

async function verifyLocalMount(page, base) {
  const sources = JSON.parse(await readFile(new URL("./real-exam-sources.json", import.meta.url), "utf8"));
  const relative = sources.audio["cam17-a"]["1"]["2"];
  const source = path.join("E:/yasi",relative);
  if (!existsSync(source)) return;
  const temporary = await mkdtemp(path.join(os.tmpdir(),"ielts-folder-selection-"));
  const writes = [];
  const observe = request => { if (["POST","PATCH","PUT"].includes(request.method())) writes.push(request.url()); };
  const blockAudio = "**/api/local-exam-audio/**";
  try {
    await page.route(blockAudio,route => route.fulfill({status:404}));
    await page.locator("[data-paper-audio]").evaluate(player => player.play().catch(() => {}));
    await page.waitForFunction(() => document.querySelector("[data-audio-note]")?.textContent.includes("无法播放"));
    assert.equal(await flush(page),true);
    const directory = path.join(temporary,path.basename(path.dirname(source)));
    await mkdir(directory);
    await copyFile(source,path.join(directory,path.basename(source)));
    page.on("request",observe);
    await page.locator("[data-paper-directory]").setInputFiles(directory);
    const audio = page.locator("[data-paper-audio]");
    assert.match(await audio.getAttribute("src"),/^blob:/);
    await audio.evaluate(async player => { await player.play(); player.pause(); });
    assert((await audio.evaluate(player => player.duration)) > 60);
    assert.deepEqual(writes,[],"mounted MP3 playback must stay on the device");
  } finally {
    page.off("request",observe); await page.unroute(blockAudio);
    await rm(temporary,{recursive:true,force:true,maxRetries:3});
  }
}
async function verifyMobileThemes(page) {
  for (const theme of ["paper","mint","night"]) {
    await page.evaluate(theme => document.documentElement.dataset.theme = theme,theme);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),theme + " overflows at 390px");
  }
}

async function verifyTypesetting(page, base) {
  const shots = new URL("../.local/wave20-shots/", import.meta.url);
  await mkdir(shots, {recursive:true});
  async function openPaper(book, skill, selector) {
    await page.goto("about:blank");
    await page.goto(base + "/#/pastpapers/" + book + "/1/" + skill);
    await page.locator(selector).first().waitFor();
  }
  async function layout() {
    for (const width of [360, 390, 1440]) {
      await page.setViewportSize({width, height:960});
      for (const theme of ["paper", "mint", "night"]) {
        const measured = await page.evaluate(async theme => {
          (await import("/theme.js")).setAppearance({theme});
          await new Promise(requestAnimationFrame);
          const sections = [...document.querySelectorAll(".real-exams, .re-source, .re-questions, .re-listen, .re-writing, .re-speaking")];
          return {theme:document.documentElement.dataset.theme, width:innerWidth,
            overflow:Math.max(document.documentElement.scrollWidth - innerWidth,
              ...sections.map(el => el.scrollWidth - el.clientWidth))};
        }, theme);
        assert.deepEqual([measured.theme, measured.width], [theme, width]);
        assert.equal(measured.overflow, 0, page.url() + " overflows at " + width + "px in " + theme);
      }
    }
  }
  async function capture(skill, theme) {
    await page.evaluate(async theme => {
      (await import("/theme.js")).setAppearance({theme});
      await document.fonts.ready;
      window.scrollTo(0, 0);
    }, theme);
    assert.equal(await page.locator("html").getAttribute("data-theme"),theme);
    const png = await page.screenshot({path:fileURLToPath(new URL("pastpaper-" + skill + "-" + theme + ".png", shots)), animations:"disabled"});
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1440,960]);
  }
  const visibleImages = () => page.locator(".real-exams img:visible").count();
  await page.goto(base + "/#/pastpapers/cam14-a/2/reading/q27");
  await answer(page,27).waitFor();
  assert.equal(await answer(page,27).locator("option").last().getAttribute("value"),"ix",
    "Offer the printed heading range in Cambridge 14 Test 2");
  for (const book of ["cam15-a", "cam10-a", "cam17-a"]) {
    await openPaper(book, "reading", ".re-group");
    await page.locator('[data-paper-part="1"]').click();
    assert.equal(await visibleImages(), 0, book + " first reading passage displays a scan");
    assert.ok((await page.locator("[data-re-passage-text]").innerText()).length > 500);
    for (const stem of await page.locator(".re-question-stem").allInnerTexts()) assert.match(stem, /[a-z]{2}/i);
    assert.ok(await page.locator(".re-instruction:visible").count());
    if (book === "cam17-a") { await layout(); await capture("reading", "paper"); }
  }
  await openPaper("cam17-a", "listening", ".re-group");
  await page.locator('[data-paper-part="1"]').click();
  assert.equal(await visibleImages(), 0);
  assert.equal(await page.locator("[data-open-transcript]").getAttribute("href"), "#/transcript/pastpapers/cam17-a/1/part/1");
  assert.ok(await page.locator(".re-group-text:visible").count());
  await layout(); await capture("listening", "night");

  await openPaper("cam11-a", "listening", ".re-group");
  await page.locator('[data-paper-part="2"]').click();
  const map = page.locator('.re-group[data-has-graphic="true"] .re-graphic img').first();
  await map.evaluate(img => img.decode());
  assert.ok(await map.evaluate(img => img.naturalWidth > 300 && !!img.clientHeight));
  assert.equal(await page.locator('.re-group[data-has-graphic="false"] img:visible, .re-origin-scan img:visible').count(), 0);
  await layout();
  assert.match(await map.evaluate(img => getComputedStyle(img).filter), /brightness\(0\./);

  await openPaper("cam15-a", "writing", "[data-output-part]");
  await page.locator('[data-output-part="1"]').click();
  await page.locator(".re-graphic img").first().evaluate(img => img.decode());
  await layout();
  await page.locator('[data-output-part="2"]').click();
  await page.locator(".re-sample > summary").click();
  assert.equal(await visibleImages(), 0);
  assert.ok((await page.locator(".re-writing-prompt").innerText()).length > 80);
  assert.ok((await page.locator(".re-sample-text").innerText()).length > 200);
  await layout();
  await openPaper("cam15-g", "writing", "[data-output-part]");
  await page.locator('[data-output-part="1"]').click();
  assert.equal(await visibleImages(), 0);
  await openPaper("cam17-a", "speaking", "[data-output-part]");
  for (const number of [1, 2, 3]) {
    await page.locator(`[data-output-part="${number}"]`).click();
    assert.equal(await visibleImages(), 0);
    if (number === 2) { await page.locator(".re-cue-card").waitFor(); await layout(); }
  }
  await page.evaluate(async () => (await import("/theme.js")).setAppearance({theme:"paper"}));
}

export async function verifyCatalogSources(page,base) {
  await page.goto(base + "/#/pastpapers");
  const archive = page.locator("[data-paper-archive]");
  await archive.waitFor({state:"attached"});
  assert.equal(await archive.locator("[data-paper-readonly]").count(),18);
  assert.equal(await archive.getAttribute("open"),null);
  const mainBooks = page.locator("[data-paper-results] > .re-book");
  assert.equal(await mainBooks.locator("[data-paper-readonly]").count(),0);
  const numbers = (await mainBooks.locator("h2").allTextContents()).map(title => Number(title.match(/\d+/)[0]));
  assert.deepEqual([...new Set(numbers)],Array.from({length:16},(_,i) => 18-i));
  assert.equal(await page.locator("[data-paper-results] > .re-book").first().locator("[data-paper-open=reading]").first().getAttribute("href"),"#/pastpapers/cam18-g/1/reading");
  const supplements = page.locator("[data-paper-supplements]");
  await supplements.locator(":scope > summary").waitFor();
  assert.equal(await page.evaluate(() => performance.getEntriesByType("resource").some(r => r.name.endsWith("/real-exams/supplements.json"))),false);
  await supplements.locator(":scope > summary").click();
  const sheets = supplements.locator("[data-supplement-paper]");
  await sheets.first().waitFor({state:"attached"});
  assert.equal(await sheets.count(),19);
  await sheets.first().locator(":scope > summary").click();
  assert.equal(await supplements.locator("code").count(),0);
  const sheetReading = sheets.first().locator('[data-supplement-pages="reading"]');
  await sheetReading.locator(":scope > summary").click();
  assert.match(await sheetReading.locator("h3").first().innerText(),/对应原卷第 100 页/);
  assert.match(await sheets.first().locator('[data-supplement-pages="writing"] h3').first().textContent(),/111/);
  assert.match(await sheets.nth(1).locator('[data-supplement-pages="reading"] h3').nth(1).textContent(),/47.*右页/);
  const pageImage = sheetReading.locator("img").first();
  assert.ok((await sheetReading.locator(".re-copy").first().innerText()).length > 80);
  assert.equal(await sheetReading.locator("img:visible").count(),0);
  await sheetReading.locator(".re-origin-scan summary").first().click();
  await pageImage.scrollIntoViewIfNeeded();
  await pageImage.evaluate(img => img.decode());
  assert.ok(await pageImage.evaluate(img => img.naturalWidth >= 500));
  await supplements.locator(":scope > summary").click();
  await page.locator("[data-paper-track]").selectOption("A");
  await page.locator("[data-paper-book]").selectOption("17");
  await page.locator("[data-paper-skill]").selectOption("reading");
  await page.locator("[data-paper-search]").fill("London underground railway");
  const found = page.locator("[data-paper-open]");
  await found.first().waitFor();
  assert.equal(await found.count(),1);
  assert.equal(await found.first().getAttribute("href"),"#/pastpapers/cam17-a/1/reading");
  await page.locator("[data-paper-book]").selectOption("11");
  await page.locator("[data-paper-search]").fill("Test 4");
  const original = page.locator('[data-paper-readonly="reading"]');
  await original.click();
  assert.equal(await page.locator("[data-paper-answer],[data-paper-submit]").count(),0);
  assert.ok((await page.locator("section.re-archive .re-copy").first().innerText()).length > 50);
  assert.equal(await page.locator("section.re-archive img:visible").count(),0);
  await page.locator("section.re-archive .re-origin-scan summary").first().click();
  const firstPage = page.locator("section.re-archive img").first();
  await firstPage.scrollIntoViewIfNeeded();
  await firstPage.evaluate(img => img.decode());
  assert.ok(await firstPage.evaluate(img => img.naturalWidth >= 500));
  assert.match(await page.locator(".real-exams").innerText(),/Q19|19/);
  await page.goto(base + "/#/pastpapers/cam16-a/1/speaking");
  await page.locator("[data-output-part]").first().waitFor();
  assert.match(await page.locator(".re-caption").first().innerText(),/G 类共用/);
  assert.match(await page.locator(".re-source").innerText(),/对应原卷第 \d+/);
  assert.equal(await page.locator(".real-exams code").count(),0);
}

export async function verifyRealExams(browser, base) {
  const desktop = await browser.newContext({ viewport:{width:1400,height:920}, permissions:["microphone"] });
  const mobile = await browser.newContext({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true });
  const errors = [];
  try {
    for (const ctx of [desktop,mobile]) {
      await ctx.addCookies([{name:"yasi-preview",value:"a",url:base}]);
      ctx.on("page", page => page.on("pageerror", err => errors.push(err.message)));
    }
    const p = await desktop.newPage(), m = await mobile.newPage();
    p.setDefaultTimeout(12000); m.setDefaultTimeout(12000);
    await verifyHostedAudio(browser,base);
    await verifyTypesetting(p,base);
    await p.goto(base + "/#/pastpapers");
    const summary = p.locator("[data-paper-progress]");
    assert.match(await summary.textContent(), /已完成 0 \/ 182 套听读真题/);
    assert.match(await summary.textContent(), /已练历年大作文 0 \/ 281 题/);
    assert.deepEqual(await summary.getByRole("progressbar").evaluateAll(bars =>
      bars.map(bar => [bar.value, bar.max])), [[0, 182], [0, 281]]);
    assert.equal(await p.locator("[data-paper-quality], [data-quality-book]").count(),0);
    await p.locator("[data-paper-book]").selectOption("17");
    await p.locator("[data-paper-track]").selectOption("A");
    await p.locator("[data-paper-skill]").selectOption("reading");
    await p.locator("[data-paper-search]").fill("Test 1");
    const only = p.locator("[data-paper-open]");
    assert.equal(await only.count(),1);
    assert.equal(await only.getAttribute("href"),route.slice(1) + "reading");
    await only.click();
    await answer(p,1).fill("population");
    await answer(p,2).fill("incorrect");
    await p.locator("[data-re-passage-text]").evaluate(node => {
      const range = document.createRange();
      const walker = document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      let text;
      while ((text = walker.nextNode()) && text.length < 7) {}
      range.setStart(text,0); range.setEnd(text,7);
      const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
    });
    await p.locator("[data-re-mark]").click();
    assert.equal(await p.locator("[data-re-unmark]").count(),1);
    await p.locator('[data-re-font="1"]').click();
    assert.equal(await flush(p),true);
    await m.goto(base + "/#/pastpapers");
    await m.locator("[data-paper-progress]").waitFor();
    await verifyMobileThemes(m);
    await m.goto(base + route + "reading");
    assert.equal(await answer(m,1).inputValue(),"population");
    assert.equal(await m.locator("[data-re-unmark]").count(),1);
    await m.reload();
    assert.equal(await answer(m,2).inputValue(),"incorrect");
    assert.equal(await m.locator("[data-paper-jump]").count(),40);
    await m.locator('[data-paper-jump="40"]').click(); await m.locator("#paper-question-40 button").first().waitFor();
    await verifyMobileThemes(m);
    assert.equal(await m.locator("[data-paper-submit]").count(),2);
    await m.locator("[data-paper-submit]").last().click();
    assert.match(await m.locator("[data-paper-score]").innerText(),/1\/40/);
    await m.locator('[data-paper-jump="2"]').click();
    assert.match(await m.locator("#paper-question-2 .re-feedback").innerText(),/suburbs/i);
    await m.locator("[data-paper-save-errors]").click();
    assert.match(await m.locator("[data-error-save-status]").innerText(),/39 道错题/);
    assert.equal(await flush(m),true);
    await p.goto(base + "/#/mistakes");
    await p.locator("[data-mistake-search]").fill("Q2");
    const source = p.locator(`[data-mistake-key] a[href="${route.slice(1)}reading/q2"]`);
    await source.click();
    assert.equal(await answer(p,2).isDisabled(),true);
    await p.locator("[data-paper-retry]").click();
    assert.equal(await p.locator("[data-paper-jump]").count(),39);
    assert.equal(await answer(p,2).isEnabled(),true);
    await answer(p,2).fill("suburbs");
    await p.locator("[data-paper-submit]").first().click();
    assert.match(await p.locator("[data-paper-score]").innerText(),/1\/39/);
    await p.locator("[data-paper-original]").click();
    assert.match(await p.locator("[data-paper-score]").innerText(),/1\/40/);
    const readingProgress = await exportedAnswers(p);
    assert.deepEqual(Object.keys(readingProgress).sort(),["bookId","format","marks","passages","responses","skill","submitted","testNo","version"].sort());
    assert.equal(await flush(p),true);
    await m.goto(base + route + "reading/q2");
    await m.locator("[data-paper-history] > summary").click();
    await m.locator("[data-paper-history] details summary").click();
    assert.match(await m.locator("[data-paper-history]").innerText(),/Q2 · 答对 · 我的答案 suburbs/);
    await p.goto(base + "/#/review");
    await p.getByText("剑17 A · Test 1 · 阅读 · Q2",{exact:true}).first().click();
    await p.locator("[data-review-input]").fill("suburbs");
    await p.locator("[data-act=reveal]").click();
    assert.match(await p.locator(".ep-feedback").innerText(),/suburbs/);
    await p.locator("[data-act=remember]").click();
    await p.goto(base + route + "listening");
    assert.match(await p.locator("audio[data-paper-audio]").getAttribute("src"),/cam17-a\/1\/1$/);
    await answer(p,1).fill("LITTER");
    await p.locator('[data-paper-part="2"]').click();
    await verifyLocalMount(p,base);
    const chooseTwo = p.locator('[data-re-members="15,16"]');
    await chooseTwo.locator('[data-re-option="D"]').click();
    await chooseTwo.locator('[data-re-option="A"]').click();
    assert.equal(await p.locator(".re-transcript").count(),0);
    await p.locator("[data-paper-submit]").first().click();
    assert.match(await p.locator("[data-paper-score]").innerText(),/3\/40/);
    const listeningProgress = await exportedAnswers(p);
    const part2 = (await (await fetch(base + "/real-exams/cam17-a.json")).json()).tests[0].listening.parts[1];
    assert.ok(part2.audioscript?.length > 1000,"missing full Cambridge 17 Test 1 Part 2 script");
    await p.locator(".re-transcript summary").click();
    assert.equal(await p.locator(".re-transcript [lang=en]").textContent(),part2.audioscript);
    await p.goto(base + "/#/pastpapers/essays");
    const essay = p.locator("[data-paper-essay]").first();
    await essay.click();
    const essayLink = p.url(), draft = "A complete response to the original prompt.";
    await p.locator("[data-paper-draft]").fill(draft); assert.equal(await flush(p),true);
    assert.equal(await p.locator("[data-paper-words]").innerText(),"7 词");
    await p.locator("[data-paper-coach]").click();
    assert.equal(await p.locator("[data-coach-input]").inputValue(),draft);
    assert.match(await p.locator(".coach-help").first().innerText(),/Task 2/);
    await m.goto(base + "/#/pastpapers");
    await m.waitForFunction(() => {
      const text = document.querySelector("[data-paper-progress]")?.innerText;
      return text?.includes("2 / 182") && text.includes("1 / 281");
    });
    await m.goto(essayLink);
    await m.waitForFunction(text => document.querySelector("[data-paper-draft]")?.value === text, draft);
    assert.equal(await m.locator("[data-paper-draft]").inputValue(),draft);
    await verifyMobileThemes(m);
    await m.goto(base + "/__preview/account/b");
    await m.goto(essayLink); assert.equal(await m.locator("[data-paper-draft]").inputValue(),"");
    await m.goto(base + route + "reading");
    assert.equal(await answer(m,1).inputValue(),"");
    assert.equal(await m.locator("[data-paper-score]").count(),0);
    await m.locator("[data-paper-transfer] > summary").click();
    await importAnswers(m,{...readingProgress,responses:{"41":"out of range"}});
    await m.getByText("文件包含无效题号或作答内容。",{exact:true}).waitFor();
    await importAnswers(m,{...readingProgress,bookId:"cam3-a"});
    await m.getByText("文件所属书册、Test 或科目与当前试卷不一致。",{exact:true}).waitFor();
    await answer(m,2).fill("suburbs");
    await importAnswers(m,readingProgress);
    await m.waitForFunction(() => document.querySelector('[data-paper-answer="1"]')?.value === "population");
    assert.equal(await answer(m,2).inputValue(),"suburbs","import overwrote target account's existing answer");
    assert.equal(await m.locator("[data-re-unmark]").count(),1);
    assert.equal(await m.locator("[data-paper-score]").count(),0);
    await m.locator("[data-paper-submit]").first().click();
    assert.match(await m.locator("[data-paper-score]").innerText(),/2\/40/);
    await m.goto(base + route + "listening"); await m.locator("[data-paper-audio]").waitFor();
    await m.locator("[data-paper-transfer] > summary").click();
    await importAnswers(m,{...listeningProgress,score:40,total:40});
    assert.match(await m.locator("[data-paper-score]").innerText(),/3\/40/,"always grade the imported answers locally");
    await verifyMobileThemes(m);
    await m.goto(base + route + "speaking"); await m.locator("[data-paper-record]").waitFor();
    await verifyMobileThemes(m);
    await p.goto(base + route + "speaking");
    await p.locator('[data-output-part="2"]').click();
    await p.locator("[data-speaking-start]").click();
    assert.match(await p.locator("[data-speaking-clock]").innerText(),/准备/);
    await p.locator("[data-speaking-talk]").click();
    assert.match(await p.locator("[data-speaking-clock]").innerText(),/作答/);
    await p.locator("[data-paper-record]").click();
    await p.getByRole("button",{name:"结束并保存录音"}).waitFor();
    await p.waitForTimeout(600);
    await p.locator("[data-paper-record]").click();
    await p.locator("[data-play-recording]").waitFor();
    await p.locator("[data-play-recording]").click();
    await p.waitForFunction(() => document.querySelector(".re-record audio")?.readyState >= 2);
    await p.keyboard.press("Control+k");
    await p.locator("[data-study-query]").fill("剑17 Test 1");
    await p.locator('[role=option][href*="cam17-a/1"]').first().waitFor();
    await p.keyboard.press("Escape");
    await verifyCatalogSources(p,base);
    await verifyReviewScreens(browser,base);
    assert.deepEqual(errors,[]);
  } finally {
    await Promise.all([desktop.close(),mobile.close()]);
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const executablePath = [process.env.BROWSER_PATH,
    process.env.PROGRAMFILES && path.join(process.env.PROGRAMFILES,"Google/Chrome/Application/chrome.exe"),
    process.env["PROGRAMFILES(X86)"] && path.join(process.env["PROGRAMFILES(X86)"],"Microsoft/Edge/Application/msedge.exe"),
    "/usr/bin/chromium","/usr/bin/google-chrome"].find(p => p && existsSync(p));
  const browser = await chromium.launch({headless:true,executablePath,args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]});
  try {
    await withIsolatedPreview(base => process.argv.includes("--review-only") ? verifyReviewScreens(browser,base) : verifyRealExams(browser,base));
    console.log("PASS · Cambridge desktop and mobile papers, grading, progress migration, mounted audio, recording, archived originals and passage search");
  } finally { await browser.close(); }
}
