import assert from "node:assert/strict";

async function verifyCoach(page, base) {
  let configured = false;
  const requests = [];
  await page.route("**/api/ai/settings", (route) => route.fulfill({
    json: { provider: "openai", providers: { openai: { configured } } },
  }));
  await page.route("**/api/ai", (route) => {
    requests.push(route.request().postDataJSON());
    return route.fulfill({ json: {
      text: JSON.stringify({ sections: [{ title: "主句", quote: "The survey found a change.", text: "found 是主句谓语。" }] }),
      provider: "openai", model: "test-model",
    } });
  });
  try {
    await page.goto(base + "/#/coach");
    const mode = (name) => page.locator(`[data-coach-mode="${name}"]`);
    const run = page.locator("[data-coach-submit]");
    const input = page.locator("[data-coach-input]");
    await input.waitFor();
    assert.equal(await page.locator("[data-coach-example]").count(), 6);
    await page.locator('[data-coach-example="1"]').click();
    await run.click();
    await page.locator("[data-coach-status]").filter({ hasText: "已更新" }).waitFor();
    assert.match(await page.locator("[data-coach-result]").innerText(), /survey/i);
    await mode("polish").click();
    await page.locator("[data-coach-genre]").selectOption("email");
    await page.locator("[data-coach-sample]").click();
    await run.click();
    await page.locator("[data-coach-save]").first().waitFor();
    assert.equal(await page.locator("[data-coach-result] progress").count(), 4);
    await page.locator("[data-coach-save]").first().click();
    const saved = await page.evaluate(async () => Object.values((await import("/sync.js")).getState().review)
      .find((entry) => entry.topic === "私教工坊"));
    assert.ok(saved.word && saved.meaning && saved.example);
    await mode("conversation").click();
    assert.equal(await page.locator("[data-coach-scene] option").count(), 6);
    await page.locator("[data-coach-scene]").selectOption("1");
    for (const [i, line] of ["I worked on a booking system.", "We reduced the average waiting time by half."].entries()) {
      await input.fill(line);
      await run.click();
      await page.locator(".coach-turn").nth(i).getByText("更地道的说法").waitFor();
    }
    await mode("diagnose").click();
    await page.locator("[data-coach-result] a").first().waitFor();
    assert.equal(requests.length, 0);
    configured = true;
    await page.reload();
    await page.locator("[data-coach-example]").first().waitFor();
    await input.fill("The survey, which lasted ten years, found a change.");
    await run.click();
    await page.getByText("found 是主句谓语。").waitFor();
    assert.equal(requests.length, 1);
    assert.equal(requests[0].task, "sentence");
    assert.match(requests[0].input, /ten years/);
    assert.equal(requests[0].provider, "openai");
  } finally {
    await page.unroute("**/api/ai/settings");
    await page.unroute("**/api/ai");
  }
}

export async function verifyStudyRoom(browser, base) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base + "/#/settings/openai");
    const appearance = page.locator(".appearanceCard");
    await appearance.locator('[data-value="mint"]').click();
    await appearance.locator("[name=font]").selectOption("large");
    await appearance.locator("[name=density]").selectOption("relaxed");
    const preview = appearance.locator("[lang=en]");
    const large = await preview.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    await appearance.locator("[name=font]").selectOption("normal");
    assert.ok(large > await preview.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)));
    await page.locator("[data-study-theme]").click();
    assert.equal(await page.locator("html").getAttribute("data-theme"), "night");
    await page.evaluate(async () => (await import("/sync.js")).flushSync());
    await page.reload();
    await appearance.waitFor();
    assert.equal(await appearance.locator('[data-value="night"]').getAttribute("aria-pressed"), "true");
    assert.equal(await appearance.locator("[name=density]").inputValue(), "relaxed");
    assert.equal(await page.locator("#aiForm [name=provider]").inputValue(), "openai");
    const sidebar = page.locator(".sidebar");
    assert.ok(await sidebar.evaluate((node) => node.scrollHeight <= node.clientHeight + 1));

    await page.keyboard.press("Control+k");
    const query = page.locator("[data-study-query]");
    await query.fill("conserv");
    await page.keyboard.press("ArrowDown");
    const result = page.locator('[role=option][aria-selected=true]');
    const href = await result.getAttribute("href");
    assert.match(href, /^#\/words\/card\//);
    await page.keyboard.press("Enter");
    await page.waitForURL((url) => url.hash === href);
    await page.locator("#main h1").waitFor();
    await page.locator("[data-study-search]").click();
    await page.keyboard.press("Escape");
    assert.equal(await query.isVisible(), false);
    await verifyCoach(page, base);

    await page.setViewportSize({ width: 360, height: 800 });
    await page.locator(".menuToggle").click();
    await sidebar.locator('[data-nav="home"]').click();
    await page.locator(".trainingHero").waitFor();
    assert.equal(await sidebar.evaluate((el) => el.inert), true);
    await page.clock.install();
    const focus = page.locator("[data-study-focus]");
    await focus.click();
    await page.locator('[data-focus-duration="15"]').click();
    await page.locator("[data-focus-toggle]").click();
    await page.clock.fastForward(61000);
    assert.match(await page.locator("[data-focus-badge]").innerText(), /^13:5\d$/);
    await page.evaluate(() => { location.hash = "#/settings"; });
    await appearance.waitFor();
    assert.equal(await page.locator("[data-focus-clock]").isVisible(), false);
    await page.clock.fastForward(14 * 60000);
    await focus.click();
    assert.match(await page.locator("[data-focus-stats]").innerText(), /15 分钟/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
    console.log("PASS · appearance preferences, keyboard search, four tutor modes, phrase collection and cross-route focus timer");
  } finally {
    await context.close();
  }
}
