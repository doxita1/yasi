import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export async function verifyReviewScreens(browser, base) {
  const context = await browser.newContext({viewport:{width:1440,height:960},deviceScaleFactor:1});
  const dir = new URL("../.local/wave21-shots/",import.meta.url);
  await mkdir(dir,{recursive:true});
  try {
    await context.addCookies([{name:"yasi-preview",value:"signedout",url:base}]);
    const page = await context.newPage();
    const open = async (route,selector,theme = "paper") => {
      await page.goto(base + "/#/pastpapers" + route);
      await page.locator(selector).first().waitFor();
      await page.evaluate(async t => { (await import("/theme.js")).setAppearance({theme:t}); await document.fonts.ready; },theme);
    };
    const shot = async name => {
      const image = await page.screenshot({path:fileURLToPath(new URL(name+".png",dir)),animations:"disabled"});
      assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[1440,960]);
    };
    const frameQuestions = async (selector,offset) => {
      await page.locator(".re-questions").evaluate((panel,[selector,offset]) => {
        const target = panel.querySelector(selector);
        panel.scrollTop += target.getBoundingClientRect().top-panel.getBoundingClientRect().top-offset;
        const toolbar = document.querySelector(".re-paper-toolbar");
        window.scrollBy(0,document.querySelector(".re-tabs").getBoundingClientRect().top-toolbar.offsetHeight-4);
      },[selector,offset]);
    };
    await open("","[data-paper-archive]");
    assert.equal(await page.locator("[data-paper-archive] [data-paper-readonly]").count(),18);
    await shot("catalog-paper");
    await open("/cam10-a/2/reading",".re-questions");
    // A wider CSS viewport at 75% renders the matching bank and the next
    // question in the same 1440 x 960 review frame.
    const session = await context.newCDPSession(page);
    await session.send("Emulation.setDeviceMetricsOverride",{width:1920,height:1280,deviceScaleFactor:0.75,mobile:false});
    await page.locator('[data-paper-part="3"]').click();
    assert.equal(await page.locator(".re-bank").count(),1);
    assert.equal(await page.locator("#paper-question-32 .re-choice-text").count(),4);
    await frameQuestions(".re-bank",4);
    const entireQuestionVisible = await page.locator(".re-questions").evaluate(panel => {
      const available = panel.getBoundingClientRect();
      return panel.querySelector(".re-bank").getBoundingClientRect().top >= available.top &&
        panel.querySelector("#paper-question-32 [data-re-option=D]").getBoundingClientRect().bottom <= available.bottom;
    });
    assert.ok(entireQuestionVisible,"The review frame should show the full matching bank and all four MCQ cards");
    const capture = await session.send("Page.captureScreenshot",{format:"png",fromSurface:true});
    const matchingImage = Buffer.from(capture.data,"base64");
    assert.deepEqual([matchingImage.readUInt32BE(16),matchingImage.readUInt32BE(20)],[1440,960]);
    await writeFile(new URL("reading-matching-mcq-paper.png",dir),matchingImage);
    await session.send("Emulation.setDeviceMetricsOverride",{width:1440,height:960,deviceScaleFactor:1,mobile:false});
    await session.detach();
    await open("/cam10-a/1/listening",".re-listen","night");
    await page.locator('[data-paper-part="2"]').click();
    const cards = page.locator('[data-re-members="11,12"]');
    const pick = key => cards.locator(`[data-re-option="${key}"]`).click();
    await pick("A"); await pick("C");
    assert.equal(await page.locator('[data-paper-answer="12"]').inputValue(),"C");
    await pick("A"); await pick("A");
    assert.equal(await cards.locator('[aria-pressed="true"]').count(),2);
    await frameQuestions('[data-first="11"]',0);
    await shot("listening-choose2-notes-night");
    await open("/cam17-a/1/reading","[data-re-passage-text] p");
    assert.equal(await page.locator('.re-inline-question input[type="text"]').count(),6);
    assert.equal(await page.locator("#paper-question-7 [data-re-option]").count(),3);
    await frameQuestions('[data-first="7"]',345);
    await shot("reading-notes-tfng-paper");

    const {reading} = (await (await fetch(base+"/real-exams/cam17-a.json")).json()).tests[0];
    for (const part of reading.parts) {
      await page.locator(`[data-paper-part="${part.number}"]`).click();
      for (const q of reading.questions.filter(q => q.part === part.number)) {
        if ([5,36,37,38,39].includes(q.number)) continue;
        const value = q.number === 2 ? "stations" : q.number === 7 ? "TRUE" : q.answer;
        const field = page.locator(`[data-paper-answer="${q.number}"]`);
        const kind = await field.evaluate(el => el.type);
        if (kind === "text") await field.fill(value);
        else if (kind === "select-one") await field.selectOption(value);
        else {
          const group = q.unorderedGroup ? `[data-first="${q.unorderedGroup.split("-")[0]}"]` : `#paper-question-${q.number}`;
          await page.locator(`${group} [data-re-option="${value}"]`).click();
        }
      }
    }
    await page.locator('[data-paper-part="1"]').click();
    await page.locator("[data-paper-submit]").first().click();
    const card = page.locator("[data-paper-score]");
    assert.match(await card.innerText(),/33\/40/);
    assert.match(await card.innerText(),/Band 7\.5/);
    assert.match(await card.innerText(),/答对 33\s+答错 2\s+未作答 5/);
    assert.match(await card.innerText(),/Passage 1 · 10\/13/);
    await page.locator("[data-paper-comparison] summary").click();
    assert.equal(await page.locator("[data-result-row]").count(),40);
    assert.match(await page.locator('[data-result-row="2"]').innerText(),/stations\s+suburbs\s+✗/);
    assert.match(await page.locator("#paper-question-2 .re-feedback").innerText(),/suburbs/);
    assert.match(await page.locator("#paper-question-5 .re-feedback").innerText(),/未作答.*正确答案/);
    await card.evaluate(el => el.scrollIntoView({block:"start"}));
    await page.locator(".re-questions").evaluate(panel => {
      panel.scrollTop += panel.querySelector("#paper-question-1").getBoundingClientRect().top-panel.getBoundingClientRect().top-24;
    });
    await shot("graded-results-paper");
  } finally { await context.close(); }
}
