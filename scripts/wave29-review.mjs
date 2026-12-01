import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runBrowserVerification } from "./exam-level-browser.mjs";

const shots = new URL("../.local/wave29-shots/", import.meta.url);
await mkdir(shots, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  async function capture(name, theme, selector) {
    await page.evaluate(async ({ theme, selector }) => {
      (await import("/theme.js")).setAppearance({ theme });
      await document.fonts.ready;
      const target = selector && document.querySelector(selector);
      window.scrollTo({ top: target ? window.scrollY + target.getBoundingClientRect().top - 18 : 0, behavior: "instant" });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, { theme, selector });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const path = fileURLToPath(new URL(name, shots));
    const image = await page.screenshot({ path, animations: "disabled" });
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [1440, 960]);
    console.log("PASS " + path);
  }
  try {
    await page.goto(base + "/__preview/account/signedout");
    await page.locator("[data-home-goals]").waitFor();
    await capture("home-onboarding-paper.png", "paper");

    // Representative progress for the two catalogue strips in this disposable guest profile.
    await page.evaluate(async () => {
      const { saveAttempt, saveDraft } = await import("/sync.js");
      const id = "ac-01-beyond-the-counter";
      saveAttempt("reading:" + id + ":1", { readingSet: id, correct: 10, total: 13, completed: true,
        startedAt: "2026-01-10T09:00:00Z", completedAt: "2026-01-10T09:18:00Z" });
      saveAttempt("pastpaper:cam18-g:1:reading", { correct: 32, total: 40, completed: true });
      saveDraft("pastpaper:essay:essay-2015-01-10:task2", "A useful starting point is to consider who benefits.");
    });
    await page.goto(base + "/#/reading");
    await page.locator(".readingCard").first().waitFor();
    assert.equal(await page.locator(".readingCard").count(), 32);
    assert.match(await page.locator(".readingProgress").innerText(), /平均正确率 77%/);
    await capture("reading-calibrated-paper.png", "paper");

    await page.goto(base + "/#/pastpapers");
    await page.locator("[data-paper-open]").first().waitFor();
    const progress = await page.locator("[data-paper-progress]").innerText();
    assert.match(progress, /1 \/ 182/);
    assert.match(progress, /1 \/ 281/);
    assert.doesNotMatch(await page.locator("#main").innerText(), /E:[\\/]|导入质检|本地扫描版/);
    await capture("pastpapers-clean-paper.png", "paper");

    await page.goto(base + "/#/materials");
    await page.getByRole("button", { name: "书架指南" }).click();
    const books = page.locator(".materialGuide details");
    assert.equal(await books.count(), 7);
    for (const book of (await books.all()).slice(0, 6)) await book.locator("summary").click();
    assert.doesNotMatch(await page.locator(".materialGuide").textContent(), /0[1257]\.|\.pdf|文件夹|视频/);
    await capture("materials-bookshelf-night.png", "night", ".materialGuide");
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
});
