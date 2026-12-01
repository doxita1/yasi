import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { readingSets } from "../public/reading-lab.js";
import { byId } from "../public/core-word-bank.js";

const screenshots = new URL("../.local/wave19-shots/", import.meta.url);

async function verifyPassageAnnotations(browser, base) {
  // Use a fresh guest notebook so these marks never alter either test account.
  const context = await browser.newContext({viewport: {width: 1440, height: 960}});
  try {
    await context.addCookies([{name: "yasi-preview", value: "signedout", url: base}]);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    for (const [route, selector, markButton] of [
      ["reading/" + readingSets[0].id, "[data-passage] .paragraph p", "[data-act=highlight]"],
      ["pastpapers/cam17-a/1/reading", "[data-re-passage-text]", "[data-re-mark]"],
    ]) {
      await page.goto(base + "/#/" + route);
      const passage = page.locator(selector).first();
      await passage.waitFor();
      const original = await passage.textContent();
      const toggle = page.locator("[data-vocab-lens]").first();
      await toggle.click();
      await passage.locator("[data-lens-word]").nth(1).waitFor();
      const selected = await passage.evaluate(el => {
        const [first, second] = el.querySelectorAll("[data-lens-word]");
        const range = document.createRange();
        range.setStart(first.firstChild, 0);
        range.setEnd(second.firstChild, second.textContent.length);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        return range.toString();
      });
      await page.locator(markButton).click();
      const mark = passage.locator("mark");
      await mark.waitFor();
      assert.equal(await mark.textContent(), selected);
      assert.equal(await mark.locator("[data-lens-word]").count(), 2);
      for (const enabled of [false, true]) {
        await toggle.click();
        assert.equal(await toggle.getAttribute("aria-pressed"), String(enabled));
        assert.equal(await passage.textContent(), original);
        assert.equal(await mark.textContent(), selected);
        assert.equal(await mark.locator("[data-lens-word]").count(), enabled ? 2 : 0);
      }
      await page.reload();
      await mark.waitFor();
      assert.equal(await passage.textContent(), original);
      assert.equal(await mark.textContent(), selected);
      assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    }
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

export async function verifyPaperPractice(page, base) {
  const route = "reading/" + readingSets[0].id;
  const practiceHash = "#/words/paper/" + encodeURIComponent(route);
  const viewport = page.viewportSize();
  await page.setViewportSize({width: 1440, height: 960});
  await page.goto(base + "/#/" + route);
  const toggle = page.locator("[data-vocab-lens]").first();
  await toggle.waitFor();
  const previousTheme = await page.locator("html").getAttribute("data-theme");
  const paragraphs = page.locator("[data-passage] .paragraph p");
  await paragraphs.first().waitFor();
  const original = await paragraphs.allTextContents();
  assert.ok(original.length > 0);
  assert.equal(await paragraphs.locator("[data-lens-word]").count(), 0);
  await toggle.click();
  await paragraphs.locator("[data-lens-word]").first().waitFor();
  assert.deepEqual(await paragraphs.allTextContents(), original);
  const links = page.getByRole("heading", {name: "关联延伸训练"});
  await links.waitFor();
  for (const width of [360, 390, 1440]) {
    await page.setViewportSize({width, height: width === 1440 ? 960 : 844});
    for (const theme of ["paper", "mint", "night"]) {
      await page.evaluate(async theme => (await import("/theme.js")).setAppearance({theme}), theme);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true,
        `Reading overflows at ${width}px in ${theme}`);
    }
  }
  await links.evaluate(el => el.parentElement.scrollIntoView({block: "end", behavior: "instant"}));
  await mkdir(screenshots, {recursive: true});
  await page.screenshot({path: fileURLToPath(new URL("reading-links-night.png", screenshots)), animations: "disabled"});
  const drawer = page.locator("[data-exam-vocab-drawer]");
  await drawer.locator("summary").click();
  const launch = drawer.getByRole("link", {name: "专项练本卷重点词 →"});
  assert.equal(await launch.getAttribute("href"), practiceHash);
  await launch.click();
  const question = page.locator(".cw-question");
  await question.waitFor();
  assert.equal(new URL(page.url()).hash, practiceHash);
  const back = page.getByRole("link", {name: "← 返回原卷"});
  assert.equal(await back.getAttribute("href"), "#/" + route);
  const ids = [];
  let attemptKey;
  for (let n = 0; n < 9; n++) {
    if (n < 3) {
      const term = await question.locator("p b[lang=en]").innerText();
      const id = await page.evaluate(async t => (await import("/core-word-bank.js")).findWordByTerm(t).id, term);
      ids.push(id);
      await question.getByRole("button", {name: byId.get(id).gloss, exact: true}).click();
    } else {
      if (n >= 6) {
        await question.locator("[data-cw=listen]").click();
        await question.getByRole("button", {name: /已播/}).waitFor();
      }
      await question.locator("[data-typed]").fill(byId.get(ids[n % 3]).term);
      await question.locator("[type=submit]").click();
    }
    await question.locator("[data-cw=next]").click();
    if (n === 2) {
      const progress = await page.evaluate(async () => {
        if (!await (await import("/sync.js")).flushSync()) throw Error("词练进度同步失败");
        return (await (await fetch("/api/state")).json()).progress;
      });
      const partial = Object.entries(progress).filter(([, row]) => row.scope === "paper:" + route && !row.completed);
      assert.equal(partial.length, 1);
      const [key, run] = partial[0];
      attemptKey = key.slice("attempt.".length);
      assert.deepEqual(run.ids, ids);
      assert.equal(run.index, 3);
      assert.equal(run.labRoute, practiceHash.slice(2));
      await page.reload();
      await question.locator("[data-typed]").waitFor();
      await page.goto(base + "/#/words/start");
      await page.waitForURL(url => url.hash === practiceHash);
      await question.locator("[data-typed]").waitFor();
      assert.equal(new URL(page.url()).hash, practiceHash);
    }
  }
  const applications = page.locator(".cw-complete [data-word-applications] a");
  await applications.first().waitFor();
  assert.ok(await applications.count() >= 2 && await applications.count() <= 3);
  const citations = await applications.evaluateAll(rows => rows.map(el => el.hash));
  assert.ok(citations.every(hash => /^#\/(pastpapers|reading|transcript|sentences)\//.test(hash)));
  assert.ok(citations.every(hash => hash !== "#/" + route));
  const wordsForPaper = await page.evaluate(async key =>
    (await (await import("/exam-vocab-lookup.js")).loadExamWordIndex()).paperWords[key], route);
  assert.ok(ids.every(id => wordsForPaper.includes(id)));
  await page.locator("[data-cw=another]").click();
  await question.waitFor();
  const runs = await page.evaluate(async () => {
    if (!await (await import("/sync.js")).flushSync()) throw Error("词练结果同步失败");
    return (await (await fetch("/api/state")).json());
  });
  const completed = runs.attempts.find(row => row.id === attemptKey);
  assert.equal(completed.correct, 9);
  assert.equal(completed.graded, 9);
  assert.deepEqual(completed.ids, ids);
  const next = Object.entries(runs.progress).filter(([, row]) => row.scope === "paper:" + route && !row.completed);
  assert.equal(next.length, 1);
  assert.notEqual(next[0][0], "attempt." + attemptKey);
  assert.ok(next[0][1].ids.every(id => wordsForPaper.includes(id) && !ids.includes(id)));
  await back.click();
  await page.locator("[data-passage]").waitFor();
  assert.equal(new URL(page.url()).hash, "#/" + route);
  await page.evaluate(async theme => (await import("/theme.js")).setAppearance({theme}), previousTheme);
  if (viewport) await page.setViewportSize(viewport);
  await verifyPassageAnnotations(page.context().browser(), base);
}
