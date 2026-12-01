import assert from "node:assert/strict";
import { withIsolatedPreview } from "./exam-level-browser.mjs";

// Always run the writing portion against a new database, even when the caller
// already has a loopback preview open in another browser tab.
export async function verifyWordRoutes(page, base) {
  assert.ok(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
  await withIsolatedPreview(async (url) => {
    const context = await page.context().browser().newContext();
    try {
      const browserErrors = [];
      await context.route("**/*", (r) =>
        r
          .request()
          .url()
          .startsWith(url + "/")
          ? r.continue()
          : r.abort(),
      );
      const tab = await context.newPage();
      tab.on("pageerror", (error) => browserErrors.push(error.message));
      await tab.goto(url + "/#/home");
      const home = tab.locator(".homeWords");
      await home.getByRole("heading", { name: "雅思核心词汇" }).waitFor();
      assert.ok(await home.getByRole("link", { name: /开始练词/ }).isVisible());
      assert.ok(
        await home.getByRole("link", { name: /单词错题本/ }).isVisible(),
      );
      await tab.locator('[data-nav="words"]').click();
      await tab
        .getByRole("heading", { name: "雅思核心词汇", exact: true })
        .waitFor();
      const books = tab.locator(".cw-topic");
      const filterBar = tab.getByRole("group", { name: "词书分类" });
      const search = tab.getByRole("searchbox", { name: "查找词书" });
      await search.waitFor();
      assert.equal(await books.count(), 106);
      assert.deepEqual(await filterBar.getByRole("button").allTextContents(), ["全部", "四级夯基", "词头", "学术搭配", "场景表达", "真题高频", "题目疑难"]);
      for (const [kind, count] of [["四级夯基", 12], ["词头", 16], ["学术搭配", 12], ["场景表达", 26], ["真题高频", 24], ["题目疑难", 16]]) {
        const button = filterBar.getByRole("button", { name: kind, exact: true });
        await button.click();
        assert.equal(await button.getAttribute("aria-pressed"), "true");
        assert.equal(await books.count(), count);
      }
      await search.fill("REHABILITATION");
      assert.equal(await books.count(), 0);
      await tab.getByText("没有匹配的词书。", { exact: false }).waitFor();
      await filterBar.getByRole("button", { name: "全部", exact: true }).click();
      assert.equal(await books.count(), 1);
      assert.equal(await books.getAttribute("href"), "#/words/health-medical/train");
      await books.scrollIntoViewIfNeeded();
      assert.match(await books.innerText(), /rehabilitation/);
      const originalViewport = tab.viewportSize();
      await tab.setViewportSize({ width: 360, height: 780 });
      for (const keyword of ["建筑与地理", "建筑朝向"]) {
        await search.fill(keyword);
        assert.equal(await books.count(), 1);
        assert.equal(await books.getAttribute("href"), "#/words/architecture/train");
      }
      await search.fill("");
      assert.equal(await books.count(), 106);
      assert.ok(await tab.locator(".cw-topics").evaluate((el) =>
        el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth,
      ));
      await tab.setViewportSize(originalViewport);
      await tab.getByRole("link", { name: "查找全部词条" }).click();
      const totalWords = await tab.evaluate(async () => (await import("/core-word-bank.js")).bank.length);
      const entries = tab.locator("[data-word-id]");
      const more = tab.locator("[data-cw=more]");
      await more.waitFor();
      assert.equal(await entries.count(), 60);
      assert.equal(await more.textContent(), `加载更多词条（剩余 ${totalWords - 60} 词）`);
      await more.click();
      assert.equal(await entries.count(), 120);
      assert.equal(await more.textContent(), `加载更多词条（剩余 ${totalWords - 120} 词）`);
      const wordSearch = tab.locator("[data-search]");
      await wordSearch.fill("rehabilitation");
      await tab.waitForFunction(() => {
        const rows = document.querySelectorAll("[data-word-id]");
        return rows.length === 1 && rows[0].dataset.wordId === "w-rehabilitation";
      });
      assert.equal(await more.count(), 0);
      assert.ok(await wordSearch.evaluate(el => el === document.activeElement));
      await tab.locator('[data-nav="home"]').click();
      await home.getByRole("link", { name: /单词错题本/ }).click();
      await tab.getByText("目前没有待订正的单词。", { exact: false }).waitFor();
      await tab.locator('[data-nav="home"]').click();
      await home.getByRole("link", { name: /开始练词/ }).click();
      const question = tab.locator(".cw-question");
      await question.locator("[data-answer]").first().waitFor();
      const route = new URL(tab.url()).hash;
      assert.match(route, /^#\/words\/.+\/train$/);
      const { term, gloss } = await tab.evaluate(async () => {
        const { getState } = await import("/sync.js");
        const { byId } = await import("/core-word-bank.js");
        const run = Object.values(getState().attempts).find(
          (a) => a.coreWordRun,
        );
        const word = byId.get(run.questions[0].id);
        return { term: word.term, gloss: word.gloss };
      });
      const choices = question.locator("[data-answer]");
      const labels = await choices.allTextContents();
      const incorrect = labels.findIndex((text) => text !== gloss);
      assert.notEqual(incorrect, -1);
      await choices.nth(incorrect).click();
      await question
        .locator(".readFeedback")
        .getByText(/需要订正/)
        .waitFor();
      await question.locator("[data-cw=next]").click();
      const step = tab.locator("#main .pageHead p");
      assert.match(await step.innerText(), /第\s*2\s*\//);
      assert.ok(
        await tab.evaluate(
          async () => await (await import("/sync.js")).flushSync(),
        ),
      );
      await tab.reload();
      await question.locator("[data-answer]").first().waitFor();
      assert.match(await step.innerText(), /第\s*2\s*\//);
      await tab.locator('#main a[href="#/words/errors"]').click();
      const row = tab
        .locator(".cw-entry")
        .filter({ has: tab.getByText(term, { exact: true }) });
      await row.waitFor();
      await row.scrollIntoViewIfNeeded();
      assert.ok((await row.innerText()).includes(labels[incorrect]));
      await tab.goto(url + "/__preview/account/b");
      await home.getByRole("link", { name: /单词错题本/ }).click();
      await tab.getByText("目前没有待订正的单词。", { exact: false }).waitFor();
      assert.equal(await tab.locator(".cw-entry").count(), 0);
      await tab.goto(url + "/__preview/account/a");
      await home.getByRole("link", { name: /单词错题本/ }).click();
      await row.waitFor();
      await tab.locator('[data-nav="home"]').click();
      await home.getByRole("link", { name: /开始练词/ }).click();
      await question.locator("[data-answer]").first().waitFor();
      assert.equal(new URL(tab.url()).hash, route);
      assert.match(await step.innerText(), /第\s*2\s*\//);
      for (const [kind, topic, term] of [
        ["真题高频", "exam-listening-01", "bedsit"], ["题目疑难", "exam-trap-01", "yield"],
      ]) {
        await tab.locator('[data-nav="words"]').click();
        await filterBar.getByRole("button", { name: kind, exact: true }).click();
        await tab.locator('a[href="#/words/' + topic + '/train"]').click();
        const word = await tab.evaluate(async term =>
          (await import("/core-word-bank.js")).findWordByTerm(term), term);
        await question.getByRole("button", { name: word.gloss, exact: true }).click();
        const [clip] = await Promise.all([
          tab.waitForResponse(r => new URL(r.url()).pathname === word.url),
          question.locator(".readFeedback [data-cw=listen]").click(),
        ]);
        assert.ok(clip.ok(), word.url);
      }
      assert.deepEqual(browserErrors, []);
      console.log(
        "PASS · dashboard and navigation word routes, saved wrong answer, reload/resume, A/B word-book isolation",
      );
    } finally {
      await context.close();
    }
  });
}
