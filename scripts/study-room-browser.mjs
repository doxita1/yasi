import assert from "node:assert/strict";
import { reviewShot } from "./wave22-review-shots.mjs";
import { fileURLToPath } from "node:url";
import { THEME_LABELS, WALLPAPERS } from "../public/theme.js";
import { applyAppearance, checkThemeLayouts, wave23Shot } from "./wave23-review.mjs";

async function verifyWallpaperStudio(page, base) {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(base + "/#/home");
  const opener = page.locator("[data-home-appearance-toggle]");
  const panel = page.locator("[data-home-appearance-popover]");
  const image = page.locator(".deskBanner img");
  await opener.click();
  for (const theme of Object.keys(THEME_LABELS)) {
    const choice = panel.locator(`[data-value="${theme}"]`);
    await choice.click();
    assert.equal(await choice.getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
  }
  for (const [id, preset] of Object.entries(WALLPAPERS).filter(([id]) => id !== "custom")) {
    const choice = panel.locator(`[data-wallpaper-choice="${id}"]`);
    await choice.click();
    assert.equal(await choice.getAttribute("aria-pressed"), "true");
    if (!preset.url) assert.equal(await image.count(), 0);
    else {
      assert.equal(await image.getAttribute("src"), preset.url);
      assert.equal(await image.evaluate(async img => { await img.decode(); return getComputedStyle(img).objectPosition; }), preset.objectPosition);
    }
  }
  await applyAppearance(page, { theme: "oxford", wallpaper: "oxford-library", wallpaperMode: "banner", density: "normal", font: "normal" });
  const backdrop = () => page.locator(".mainarea").evaluate(el => getComputedStyle(el, "::before").backgroundImage);
  assert.equal(await backdrop(), "none");
  await wave23Shot(page, "home-oxford-library-wallpaper.png");
  await panel.locator("[data-wallpaper-mode-choice=ambient]").click();
  assert.match(await backdrop(), /oxford-library.webp/);
  await checkThemeLayouts(page);
  await panel.locator("[data-value=midnight]").click();
  await panel.locator("[data-wallpaper-choice=kyoto-desk]").click();
  await page.keyboard.press("Escape");
  assert.equal(await opener.getAttribute("aria-expanded"), "false");
  assert.ok(await opener.evaluate(el => document.activeElement === el));
  await wave23Shot(page, "home-midnight-kyoto-ambient.png");
  await opener.click();
  await panel.locator("[data-wallpaper-upload]").setInputFiles(fileURLToPath(new URL("../public/assets/london.jpg", import.meta.url)));
  await page.waitForFunction(() => document.documentElement.dataset.wallpaper === "custom");
  assert.match(await image.getAttribute("src"), /^data:image\/(webp|jpeg);base64,/);
  assert.ok(await page.evaluate(async () => {
    const sync = await import("/sync.js");
    return await sync.flushSync() && !JSON.stringify(sync.getState().profile).includes("base64");
  }));
  // The same account can open on a device without the locally uploaded image.
  const peer = await page.context().browser().newContext();
  try {
    await peer.addCookies(await page.context().cookies());
    const second = await peer.newPage();
    await second.goto(base + "/#/home");
    await second.waitForFunction(() => document.documentElement.dataset.wallpaper === "custom");
    assert.equal(await second.locator(".deskBanner img").getAttribute("src"), WALLPAPERS.london.url);
    assert.equal(await second.evaluate(() => localStorage.getItem("ielts.wallpaper.custom")), null);
  } finally { await peer.close(); }
  await panel.locator("[data-wallpaper-clear]").click();
  assert.equal(await image.getAttribute("src"), WALLPAPERS.london.url);
  await panel.getByRole("link", { name: /全部外观设置/ }).click();
  const settings = page.locator(".appearanceCard");
  await settings.waitFor();
  assert.equal(await settings.locator("[data-value]").count(), Object.keys(THEME_LABELS).length);
  assert.equal(await settings.locator("[data-wallpaper-choice]").count(), Object.keys(WALLPAPERS).length);
  assert.match(await backdrop(), /london\.jpg/);
  await checkThemeLayouts(page);
  await settings.locator("[data-value=blossom]").click();
  await settings.locator("[data-wallpaper-choice=ink-mist]").click();
  await wave23Shot(page, "settings-appearance-blossom.png", true);
  await applyAppearance(page, { theme: "paper", wallpaper: "london", wallpaperMode: "banner" });
}

async function verifyCoach(page, base) {
  const settings = { provider: "openai", providers: { openai: {
    configured: false, model: "gpt-6-luna", deepModel: "my-deep-model",
    reasoningEffort: "medium", fastMode: true,
  }, deepseek: {
    configured: false, model: "deepseek-chat", deepModel: "deepseek-reasoner",
    reasoningEffort: "auto", fastMode: false,
  } } };
  const savedSettings = [];
  const requests = [];
  await page.route("**/api/ai/settings", (route) => {
    if (route.request().method() === "PUT") {
      const data = route.request().postDataJSON();
      savedSettings.push(data);
      settings.provider = data.provider;
      settings.depth = data.depth;
      Object.assign(settings.providers[data.provider], {
        reasoningEffort: data.reasoningEffort, fastMode: data.fastMode,
      });
    }
    return route.fulfill({ json: settings });
  });
  await page.route("**/api/ai", (route) => {
    const data = route.request().postDataJSON();
    const config = settings.providers[data.provider];
    requests.push(data);
    return route.fulfill({ json: {
      text: data.task === "conversation"
        ? JSON.stringify({ reply: "How did you do that?", hint: "We cut the wait in half." })
        : JSON.stringify({ sections: [{ title: "主句", quote: "The survey found a change.", text: "found 是主句谓语。" }] }),
      provider: data.provider, model: data.depth === "deep" ? config.deepModel : config.model,
      reasoningEffort: data.reasoningEffort, fastMode: data.fastMode, serviceTier: data.fastMode ? "priority" : null,
    } });
  });
  try {
    await page.goto(base + "/#/coach");
    const mode = (name) => page.locator(`[data-coach-mode="${name}"]`);
    const run = page.locator("[data-coach-submit]");
    const input = page.locator("[data-coach-input]");
    const bar = page.locator("[data-coach-quick]");
    const depth = bar.getByLabel("模型档位");
    const provider = bar.locator("[data-coach-provider]");
    const effort = bar.getByLabel("推理强度");
    const fast = bar.getByRole("switch", { name: "Fast 极速" });
    const sync = bar.getByLabel("存为默认");
    await input.waitFor();
    const localLink = bar.getByRole("link", { name: /OpenAI 未配置.*内置免费分析可用/ });
    await localLink.waitFor();
    assert.equal(await localLink.getAttribute("href"), "#/settings/ai");
    assert.deepEqual(await provider.locator("option").evaluateAll(nodes => nodes.map(node => node.value)), ["openai"]);
    assert.equal(await depth.inputValue(), "daily");
    assert.equal(await effort.inputValue(), "medium");
    assert.ok(await fast.isChecked());
    assert.equal(await page.locator("[data-coach-example]").count(), 6);
    await page.locator('[data-coach-example="1"]').click();
    await run.click();
    await page.locator("[data-coach-status]").filter({ hasText: "已更新" }).waitFor();
    assert.match(await page.locator("[data-coach-result]").innerText(), /survey/i);
    await mode("polish").click();
    assert.equal(await depth.inputValue(), "deep");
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
    settings.providers.openai.configured = true;
    settings.providers.deepseek.configured = true;
    await page.reload();
    await bar.getByRole("link", { name: /OpenAI 已配置/ }).waitFor();
    await depth.selectOption("deep");
    await effort.selectOption("max");
    await fast.uncheck();
    await bar.getByRole("button", { name: "应用" }).click();
    assert.equal(await bar.locator("[data-coach-model]").innerText(), "my-deep-model");
    await input.fill("The survey, which lasted ten years, found a change.");
    await run.click();
    await page.getByText("found 是主句谓语。").waitFor();
    assert.equal(requests.length, 1);
    assert.equal(requests[0].task, "sentence");
    assert.match(requests[0].input, /ten years/);
    assert.equal(requests[0].provider, "openai");
    assert.equal(savedSettings.length, 0);
    for (const task of ["polish", "conversation", "diagnose"]) {
      await mode(task).click();
      if (task !== "diagnose") {
        await input.fill("We improved the service by listening to our customers.");
        await run.click();
      }
      await page.locator("[data-coach-result]").getByText(/OpenAI 私教反馈/).waitFor();
    }
    assert.deepEqual(requests.map(({ task, depth, reasoningEffort, fastMode }) =>
      [task, depth, reasoningEffort, fastMode]),
    ["sentence", "polish", "conversation", "diagnose"].map(task => [task, "deep", "max", false]));
    await page.reload();
    await bar.getByRole("link", { name: /OpenAI 已配置/ }).waitFor();
    assert.equal(await depth.inputValue(), "daily");
    assert.equal(await effort.inputValue(), "medium");
    assert.ok(await fast.isChecked());

    await depth.selectOption("deep");
    await effort.selectOption("high");
    await sync.check();
    await bar.getByRole("button", { name: "应用" }).click();
    await bar.getByRole("status").filter({ hasText: "已保存默认偏好" }).waitFor();
    assert.deepEqual(savedSettings, [{ provider: "openai", depth: "deep", reasoningEffort: "high", fastMode: true }]);
    await bar.getByRole("link").click();
    await page.waitForFunction(() => document.querySelector("#aiForm [name=reasoningEffort]")?.value === "high");
    assert.ok(await page.locator("#aiForm [name=fastMode]").isChecked());
    await page.goto(base + "/#/coach");
    await bar.getByRole("link", { name: /OpenAI 已配置/ }).waitFor();
    assert.equal(await depth.inputValue(), "deep");
    assert.equal(await effort.inputValue(), "high");
    assert.ok(await fast.isChecked());
    await run.click();
    await page.locator("[data-coach-result]").getByText(/my-deep-model.*high.*Fast 优先通道/).waitFor();

    assert.deepEqual(await provider.locator("option").evaluateAll(nodes => nodes.map(node => node.value)), ["openai", "deepseek"]);
    await provider.selectOption("deepseek");
    assert.equal(await bar.locator("[data-coach-model]").innerText(), "deepseek-reasoner");
    assert.equal(await effort.inputValue(), "auto");
    assert.deepEqual(await effort.locator("option").evaluateAll(nodes => nodes.map(node => node.value)), ["auto"]);
    assert.equal(await fast.isChecked(), false);
    await run.click();
    await page.locator("[data-coach-result]").getByText(/DeepSeek 私教反馈/).waitFor();
    assert.equal(requests.at(-1).provider, "deepseek");
    assert.equal(savedSettings.length, 1);
    await sync.check();
    await bar.getByRole("button", { name: "应用" }).click();
    await bar.getByRole("status").filter({ hasText: "已保存默认偏好" }).waitFor();
    assert.deepEqual(savedSettings.at(-1), {provider: "deepseek", depth: "deep", reasoningEffort: "auto", fastMode: false});
    await page.reload();
    await bar.getByRole("link", { name: /DeepSeek 已配置/ }).waitFor();
    assert.equal(await provider.inputValue(), "deepseek");
    await page.evaluate(async () => (await import("/theme.js")).setAppearance({ theme: "paper", density: "normal" }));
    await page.evaluate(() => window.scrollTo(0, 0));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await reviewShot(page, "coach-multi-provider-paper.png");

    await page.setViewportSize({ width: 390, height: 844 });
    for (const theme of Object.keys(THEME_LABELS)) {
      await page.evaluate(async theme => (await import("/theme.js")).setAppearance({ theme }), theme);
      assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), theme + " 工坊页面溢出");
      for (const control of [provider, depth, effort, fast, sync, bar.getByRole("button", { name: "应用" })]) {
        const rect = await control.boundingBox();
        assert.ok(rect && rect.width > 0 && rect.x >= 0 && rect.x + rect.width <= 390, theme + " 工坊控件超出屏幕");
      }
    }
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

    await page.keyboard.press("?");
    const help = page.getByRole("region", { name: "快捷键与学习工具" });
    assert.match(await help.innerText(), /点词查词/);
    assert.match(await help.innerText(), /循环复读/);
    await page.keyboard.press("Escape");
    assert.equal(await help.isVisible(), false);
    assert.ok(await page.locator("[data-study-help]").evaluate(el => el === document.activeElement));
    await page.locator("[data-study-help]").click();
    await page.keyboard.press("Control+k");
    const query = page.locator("[data-study-query]");
    await query.fill("?");
    assert.equal(await help.isVisible(), false);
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
    await verifyWallpaperStudio(page, base);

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
