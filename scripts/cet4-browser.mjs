import assert from "node:assert/strict";
import { cet4GrammarUnits } from "../public/cet4-grammar.js";
import { checkMobileThemes, verifyCet4Words } from "./cet4-words-browser.mjs";
import { withIsolatedPreview } from "./exam-level-browser.mjs";

async function flush(page) {
  assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
}

async function verifyGrammar(page, peer, base) {
  await page.goto(base + "/#/accuracy");
  const filters = page.locator("[data-grammar-category]");
  const cards = page.locator("[data-grammar-cards] .paperCard");
  await cards.first().waitFor();
  assert.deepEqual((await filters.allTextContents()).slice(0, 2), ["全部", "四级基础入门"]);
  assert.equal(await cards.first().getAttribute("href"), "#/accuracy/cet4-1");
  assert.equal(await cards.nth(12).getAttribute("href"), "#/accuracy/1");
  await checkMobileThemes(page);
  await filters.nth(1).click();
  assert.equal(await cards.count(), 12);
  await cards.first().click();

  for (const [index, lesson] of cet4GrammarUnits.entries()) {
    const route = "/#/accuracy/" + lesson.id;
    if (index) await page.goto(base + route);
    await page.getByRole("heading", { level: 1, name: lesson.title, exact: true }).waitFor();
    const questions = page.locator("[data-drill-question]");
    assert.equal(await questions.count(), 8);
    await checkMobileThemes(page);
    for (const [i, q] of lesson.questions.entries()) {
      const inputs = questions.nth(i).locator("input");
      if (i < 4) await inputs.nth(q.options.indexOf(q.answers[0])).check();
      else await inputs.fill(!index && i === 7 ? "wrong answer" : q.answers.at(-1));
    }
    await page.locator("[data-drill-check=q1]").click();
    assert.ok((await page.locator("[data-drill-feedback=q1]").innerText()).includes(lesson.questions[0].explanation));
    await page.locator("[data-drill-all]").click();
    if (index) {
      assert.match(await page.locator("[data-drill-score]").innerText(), /8\s*\/\s*8/);
      continue;
    }

    assert.match(await page.locator("[data-drill-score]").innerText(), /7\s*\/\s*8/);
    const draft = "I gave my friend a ticket. I gave a ticket to my friend.";
    await page.locator("[data-transfer]").fill(draft);
    await flush(page);
    await page.reload();
    assert.equal(await page.locator("[data-transfer]").inputValue(), draft);
    assert.match(await page.locator("[data-drill-score]").innerText(), /7\s*\/\s*8/);
    // A fresh browser context has no local progress. Recover and correct the missed eighth question there.
    await peer.goto(base + route);
    assert.equal(await peer.locator("[data-transfer]").inputValue(), draft);
    assert.equal(await peer.locator("[data-drill-input=q8]").inputValue(), "wrong answer");
    await peer.locator("[data-drill-retry]").click();
    assert.equal(await peer.locator("[data-drill-question]:visible").count(), 1);
    const retry = peer.locator("[data-drill-input=q8]");
    assert.equal(await retry.inputValue(), "");
    await retry.fill(lesson.questions[7].answers[0]);
    await peer.locator("[data-drill-all]").click();
    assert.match(await peer.locator("[data-drill-score]").innerText(), /8\s*\/\s*8/);
    await peer.locator("[data-finish]").click();
    assert.match(await peer.locator("[data-status]").innerText(), /已完成/);
    await flush(peer);
    await page.reload();
    assert.match(await page.locator("[data-drill-score]").innerText(), /8\s*\/\s*8/);

    await page.goto(base + "/#/review");
    await page.locator("[data-filter=all]").click();
    await page.locator(".ep-word").filter({hasText: lesson.title + " · Q8"}).click();
    await page.locator("[data-act=reveal]").click();
    assert.ok((await page.locator(".ep-feedback").innerText()).includes(lesson.questions[7].explanation));
    const source = page.getByRole("link", {name: /回到原练习/});
    assert.equal(await source.getAttribute("href"), route.slice(1));
    await source.click();
    await page.getByRole("heading", { name: lesson.title, exact: true }).waitFor();
    await page.keyboard.press("Control+k");
    await page.locator("[data-study-query]").fill(cet4GrammarUnits[1].title);
    await page.keyboard.press("Enter");
    await page.waitForURL("**/#/accuracy/cet4-2");
  }
  await flush(page);
  const scores = await page.evaluate(async () => {
    const { progress } = await (await fetch("/api/state")).json();
    return Object.entries(progress).filter(([key]) => key.startsWith("attempt.accuracy:cet4-"))
      .map(([, a]) => Object.values(a.drills).filter(q => q.checked && q.correct).length);
  });
  assert.deepEqual(scores, Array(12).fill(8));
}

export async function verifyCet4Flow(browser) {
  await withIsolatedPreview(async base => {
    const mobile = await browser.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true });
    const desktop = await browser.newContext();
    try {
      const page = await mobile.newPage(), peer = await desktop.newPage();
      const errors = [];
      for (const tab of [page, peer]) tab.on("pageerror", error => errors.push(error.message));
      await verifyCet4Words(page, base);
      await verifyGrammar(page, peer, base);
      assert.deepEqual(errors, []);
      console.log("PASS · 192 decoded CET-4 pronunciations, 96 graded questions, mobile themes, notebook and cross-device recovery.");
    } finally {
      await mobile.close();
      await desktop.close();
    }
  });
}
