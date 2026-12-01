import assert from "node:assert/strict";
import { withIsolatedPreview } from "./exam-level-browser.mjs";

export async function verifySmartPlanner(browser) {
  await withIsolatedPreview(async (base) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(base + "/#/home");
      await page.locator('[data-nav="plan"]').click();
      const form = page.locator(".planStudio");
      await form.locator('input[value="sprint30"]').check();
      await form.locator('input[value="listening"]').check();
      const examDate = await page.evaluate(() => {
        const date = new Date();
        date.setDate(date.getDate() + 12);
        return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
      });
      await form.locator('[name="examDate"]').fill(examDate);
      await form.locator('[data-minutes-preset="45"]').click();
      assert.equal(await form.locator(".planSteps li").count(), 4);
      assert.equal((await form.locator(".planRatios li strong").allTextContents()).reduce((n, s) => n + parseInt(s, 10), 0), 100);
      await form.getByRole("button", { name: /保存计划/ }).click();
      await form.locator('[role="status"]').filter({ hasText: /已同步/ }).waitFor();
      const profile = await page.evaluate(async () => (await (await fetch("/api/state")).json()).progress.profile);
      assert.equal(profile.planMode, "sprint30");
      assert.equal(profile.examDate, examDate);
      assert.equal(profile.dailyMinutes, 45);
      assert.deepEqual(profile.focusSkills, ["listening"]);

      await page.locator('[data-nav="home"]').click();
      await page.locator("[data-desk-banner]").filter({ hasText: "距考试 12 天" }).waitFor();
      assert.equal(await page.locator("[data-pace]").inputValue(), "45");
      const taskLinks = page.locator(".deskTaskCopy a");
      const queue = () => taskLinks.evaluateAll(links => links.map(link => link.hash));
      const first = await queue();
      assert.ok(first.length >= 3 && first.length <= 5);
      await page.locator("[data-desk-shuffle]").click();
      const chosen = await queue();
      assert.notDeepEqual(chosen, first);
      await page.locator("[data-desk-check]").first().check();
      await page.reload();
      await taskLinks.first().waitFor();
      assert.deepEqual(await queue(), chosen);
      assert.equal(await page.locator("[data-desk-check]").first().isChecked(), true);
      await page.locator("[data-desk-save]").click();
      assert.ok(await page.locator("[data-desk-save]").isDisabled());
      const clip = page.waitForResponse(r => r.url().includes("/studio-audio/") && r.ok());
      await page.locator("[data-desk-play]").click();
      await clip;
      await page.locator('[data-nav="report"]').click();
      await page.locator("#ability-title").waitFor();
      assert.equal(await page.locator(".abilityChart .abilityTracks").count(), 7);
      const cells = page.locator("button.studyHeat");
      assert.equal(await cells.count(), 84);
      await cells.first().focus();
      assert.equal(await page.locator("[data-heat-details]").textContent(), await cells.first().getAttribute("aria-label"));
      await page.clock.install();
      await page.locator("[data-study-focus]").click();
      await page.locator('[data-focus-duration="15"]').click();
      await page.locator("[data-focus-toggle]").click();
      await page.clock.fastForward(15 * 60000 + 1000);
      const today = page.locator('button.studyHeat[aria-current="date"]');
      assert.match(await today.getAttribute("aria-label"), /15 分钟/);
      await page.evaluate(async () => (await import("/sync.js")).flushSync());
      await page.reload();
      await today.waitFor();
      assert.match(await today.getAttribute("aria-label"), /15 分钟/);
      await page.setViewportSize({ width: 360, height: 800 });
      for (const theme of ["paper", "mint", "night"]) {
        assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        assert.ok(await page.locator(".abilityChart > g").evaluateAll(rows => rows.every(row => {
          const bounds = selector => row.querySelector(selector).getBoundingClientRect();
          const rail = bounds(".abilityRail");
          return rail.width > 0 && bounds(".abilityLabel").right <= rail.left && rail.right < bounds(".abilityCount").left;
        })), "The mobile SVG reserves space for labels and values");
        await page.locator("[data-study-theme]").click();
      }
      await page.goto(base + "/#/plan");
      await form.locator('input[value="cet4_to_ielts"]').check();
      await form.locator('[name="examDate"]').fill("");
      assert.deepEqual(await form.locator(".planStepTime").allTextContents(), [
        "第 1–30 天", "第 31–60 天", "第 61–95 天", "第 96–120 天",
      ]);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await form.getByRole("button", { name: /保存计划/ }).click();
      await form.locator('[role="status"]').filter({ hasText: /已同步/ }).waitFor();
      await page.reload();
      assert.equal(await form.locator('input[value="cet4_to_ielts"]').isChecked(), true);
      await page.goto(base + "/#/home");
      await taskLinks.first().waitFor();
      assert.ok((await queue()).some(href => /^#\/accuracy\/cet4-(?:[1-9]|1[0-2])$/.test(href)));
      assert.ok((await queue()).some(href => /^#\/words\/cet4-[a-z]+\/train$/.test(href)));
      assert.ok((await queue()).some(href => /^#\/translation\/tr-(49|5\d|6[0-4])$/.test(href)));
      await page.goto(base + "/#/mocks/3");
      assert.equal(await page.locator('[data-mock="round:2"]').getAttribute("aria-pressed"), "true");
      await page.goto(base + "/__preview/account/b");
      await page.locator("[data-desk-banner]").filter({ hasText: "持续精进" }).waitFor();
      assert.ok(await page.locator("[data-desk-save]").isEnabled());
      assert.equal(await page.locator("[data-desk-check]:checked").count(), 0);
      assert.deepEqual(errors, []);
      console.log("PASS · adaptive plan sync, daily queue, expression audio and review, dated focus, 84-day report and themes.");
    } finally {
      await context.close();
    }
  });
}
