import assert from "node:assert/strict";
import { AI_MODEL_OPTIONS, AI_PROVIDER_GROUPS, AI_PROVIDER_ORDER } from "../public/ai-model-options.js";
import { reviewShot } from "./wave22-review-shots.mjs";

// The main smoke suite supplies its isolated local preview and browser context.
export async function verifyAiSettings(page, base) {
  assert.ok(
    ["127.0.0.1", "localhost", "[::1]"].includes(new URL(base).hostname),
  );
  const settings = {
    provider: "ark",
    providers: {
      ...Object.fromEntries(AI_PROVIDER_ORDER.map(id => [id, {
        configured: false, model: AI_MODEL_OPTIONS[id].presets.daily[0],
        deepModel: AI_MODEL_OPTIONS[id].presets.deep[0], baseUrl: "",
      }])),
      ark: {
        configured: false,
        model: "ark-fixture",
        deepModel: "ark-deep-fixture",
      },
      openai: {
        configured: false,
        model: "openai-fixture",
        deepModel: "openai-deep-fixture",
      },
    },
  };
  const calls = [];
  const probeResults = [
    { reachable: true, providerStatus: 401, attempts: 2 },
    {
      error: "provider_unreachable",
      provider: "openai",
      stage: "response_headers",
      reason: "connection_reset",
    },
    {
      error: "upstream_redirect",
      provider: "openai",
      providerStatus: 307,
      stage: "response_headers",
      reason: "redirect",
    },
  ];
  const pattern = "**/api/ai/**";
  const output = page.locator("#aiForm output");
  const aiForm = page.locator("#aiForm");
  const modelPreset = aiForm.locator("[name=modelPreset]");
  const deepPreset = aiForm.locator("[name=deepPreset]");
  const effort = aiForm.locator("[name=reasoningEffort]");
  const fast = aiForm.getByRole("switch", { name: "优先启用 Fast 极速通道" });
  await page.route(pattern, async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    let status = 200,
      body = settings;
    if (path === "/api/ai/network") {
      assert.equal(req.method(), "POST");
      if (req.postData() === null) {
        body = probeResults.shift();
      } else {
        assert.deepEqual(req.postDataJSON(), { provider: "gemini" });
        body = { reachable: true, provider: "gemini", providerStatus: 403, attempts: 1 };
      }
      assert.ok(body, "unexpected extra network probe");
      status = body.error ? 502 : 200;
    } else if (req.method() !== "GET") {
      const data = req.postDataJSON(),
        provider = data.provider;
      calls.push({ path, provider, depth: data.depth, hasKey: Object.hasOwn(data, "apiKey") });
      if (path === "/api/ai/settings") {
        settings.provider = provider;
        settings.providers[provider] = {
          baseUrl: data.baseUrl || "",
          model: data.model,
          deepModel: data.deepModel,
          reasoningEffort: data.reasoningEffort,
          fastMode: data.fastMode,
          configured: Boolean(data.apiKey) || settings.providers[provider].configured,
        };
      } else if (path === "/api/ai/test") {
        const saved = settings.providers[provider];
        assert.ok(["daily", "deep"].includes(data.depth));
        assert.equal(data.reasoningEffort, saved.reasoningEffort);
        assert.equal(data.fastMode, saved.fastMode);
        if (data.depth === "deep" && saved.deepModel === "openai-deep-fixture") {
          status = 502;
          body = {
            error: "upstream_quota",
            provider,
            providerStatus: 429,
            model: settings.providers[provider].deepModel,
          };
        } else
          body = {
            provider, model: data.depth === "deep" ? saved.deepModel : saved.model,
            servedModel: data.depth === "deep" ? saved.deepModel + "-snapshot" : undefined,
            reasoningEffort: provider === "ark" && ["xhigh", "max"].includes(saved.reasoningEffort)
              ? "high" : saved.reasoningEffort,
            fastMode: saved.fastMode,
            serviceTier: provider === "ark" ? null : saved.fastMode ? "priority" : "default",
            text: "She goes to work on Monday. 第三人称单数。",
          };
      } else throw Error("unexpected AI request path");
    }
    await route.fulfill({ status, json: body });
  });
  try {
    await page.route("**/api/ai/settings", route => route.fulfill({
      status: 503, json: { error: "service_unavailable" },
    }), { times: 1 });
    await page.goto(base + "/#/settings/openai");
    assert.match(await page.locator("#aiForm [role=status]").filter({ hasText: "暂不可用" }).innerText(), /请稍后重试/);
    await page.getByRole("button", { name: "重新读取配置" }).click();
    await page.waitForFunction(
      () =>
        document.querySelector("#aiForm [name=provider]")?.value === "openai",
    );
    assert.equal(calls.length, 0);
    await page.locator("[data-action=network]").click();
    await page.waitForFunction(() =>
      document
        .querySelector("#aiForm output")
        ?.textContent.includes("网络可达"),
    );
    assert.match(
      await output.innerText(),
      /学习室网络可达.*POST \/v1\/responses.*401.*第二次尝试/,
    );
    assert.match(await output.innerText(), /测试日常模型/);
    await page.locator("[data-action=network]").click();
    await page.waitForFunction(() =>
      document
        .querySelector("#aiForm output")
        ?.textContent.includes("连接被重置"),
    );
    assert.match(await output.innerText(), /本机预览.*等待响应头.*代理/);
    await page.locator("[data-action=network]").click();
    await page.waitForFunction(() =>
      document.querySelector("#aiForm output")?.textContent.includes("跳转"),
    );
    assert.match(await output.innerText(), /307.*已停止请求.*代理/);
    assert.equal(probeResults.length, 0);
    await page.goto(base + "/#/settings");
    await page.waitForFunction(
      () => document.querySelector("#aiForm [name=provider]")?.value === "ark",
    );
    const field = page.locator("#aiForm [name=key]");
    await field.waitFor();
    assert.match(await page.locator("#aiForm").innerText(), /尚未保存密钥|已保存密钥/);
    assert.equal(
      await page.locator("[data-action=switch-openai]").isVisible(),
      false,
    );
    await field.fill("sk-proj-fictional-browser-fixture");
    assert.match(await output.innerText(), /OpenAI/);
    await page.locator("[data-action=test]").click();
    assert.equal(calls.length, 0);
    await page.locator("[data-action=switch-openai]").click();
    assert.equal(await page.locator("[name=provider]").inputValue(), "openai");
    assert.equal(await modelPreset.inputValue(), "custom");
    assert.equal(await modelPreset.locator("option").last().innerText(), "自定义模型 ID");
    assert.equal(await deepPreset.inputValue(), "custom");
    await modelPreset.selectOption("gpt-6-luna");
    assert.equal(await page.locator("[name=model]").isVisible(), false);
    await modelPreset.selectOption("custom");
    await page.locator("[name=model]").fill("chosen-test-model");
    await effort.selectOption("xhigh");
    await fast.check();
    await page.locator("[data-action=test]").click();
    await page.waitForFunction(() =>
      document
        .querySelector("#aiForm output")
        ?.textContent.includes("纠错测试成功"),
    );
    assert.match(await output.innerText(), /chosen-test-model.*推理强度 xhigh.*已命中 Fast/);
    assert.equal(await field.inputValue(), "");
    assert.deepEqual(
      calls.map((c) => c.provider),
      ["openai", "openai"],
    );
    await page.locator("[data-action=test-deep]").click();
    await page.waitForFunction(() =>
      document
        .querySelector("#aiForm output")
        ?.textContent.includes("额度不足"),
    );
    assert.match(await output.innerText(), /openai-deep-fixture/);
    assert.equal(calls.at(-1).depth, "deep");
    await field.fill("fictional-invalid-key\\");
    assert.match(await output.innerText(), /反斜线/);
    await field.fill("");
    await modelPreset.selectOption("gpt-5.4-mini");
    await deepPreset.selectOption("gpt-6.1-terra");
    await effort.selectOption("high");
    await fast.uncheck();
    await page.locator("[data-action=test-deep]").click();
    await output.filter({ hasText: "纠错测试成功" }).waitFor();
    assert.match(await output.innerText(), /gpt-6\.1-terra-snapshot（所选 gpt-6\.1-terra）.*推理强度 high.*Fast 已关闭/);
    assert.equal(calls.at(-2).hasKey, false, "changing the models keeps the encrypted key");
    assert.equal(settings.providers.openai.model, "gpt-5.4-mini");
    await deepPreset.selectOption("custom");
    await aiForm.locator("[name=deep]").fill("my-deep-endpoint");
    await effort.selectOption("max");
    await fast.check();
    await aiForm.getByRole("button", { name: "保存 AI 配置" }).click();
    await output.filter({ hasText: "已保存" }).waitFor();
    await page.reload();
    await aiForm.getByPlaceholder("已配置 · 留空可保留原密钥").waitFor();
    assert.equal(await field.inputValue(), "");
    assert.equal(await modelPreset.inputValue(), "gpt-5.4-mini");
    assert.equal(await deepPreset.inputValue(), "custom");
    assert.equal(await aiForm.locator("[name=deep]").inputValue(), "my-deep-endpoint");
    assert.equal(await effort.inputValue(), "max");
    assert.equal(await fast.isChecked(), true);

    const previousViewport = page.viewportSize();
    const previousTheme = await page.locator("html").getAttribute("data-theme") || "paper";
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      for (const theme of ["paper", "mint", "night"]) {
        await page.locator(`.themeChoice[data-value="${theme}"]`).click();
        assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
        const overflow = await page.evaluate(() => {
          const controls = document.querySelectorAll("#aiForm select, #aiForm input, #aiForm .aiFastCard");
          return document.documentElement.scrollWidth > innerWidth + 1 || [...controls].some((control) => {
            const bounds = control.getBoundingClientRect();
            return bounds.width > 0 && (bounds.left < 0 || bounds.right > innerWidth + 1);
          });
        });
        assert.equal(overflow, false, `AI settings overflow at 390px in ${theme}`);
      }
    } finally {
      await page.locator(`.themeChoice[data-value="${previousTheme}"]`).click();
      if (previousViewport) await page.setViewportSize(previousViewport);
    }
    await page.goto(base + "/#/settings/ai");
    // Hash navigation refreshes account state before mounting the new form.
    await page.locator('#main[data-route="settings/ai"] #aiForm fieldset:not(:disabled)').waitFor();
    await aiForm.locator("[name=provider]").selectOption("ark");
    await modelPreset.selectOption("doubao-seed-2-0-lite");
    await deepPreset.selectOption("doubao-1-5-thinking-pro-250415");
    assert.match(await aiForm.innerText(), /实际使用 high/);
    await effort.selectOption("max");
    await fast.check();
    await field.fill("ark-fixture-key");
    await aiForm.locator("[data-action=test]").click();
    await output.filter({ hasText: "纠错测试成功" }).waitFor();
    assert.match(await output.innerText(), /doubao-seed-2-0-lite.*推理强度 high（所选 max）.*Fast 未启用/);

    const providerSelect = aiForm.locator("[name=provider]");
    const baseUrl = aiForm.locator("[name=baseUrl]");
    const groups = await providerSelect.locator("optgroup").evaluateAll(nodes => nodes.map(node => node.label));
    assert.deepEqual(groups, Object.values(AI_PROVIDER_GROUPS));
    assert.deepEqual(await providerSelect.locator("option").evaluateAll(nodes => nodes.map(node => node.value)), AI_PROVIDER_ORDER);
    for (const id of AI_PROVIDER_ORDER) {
      await providerSelect.selectOption(id);
      const catalog = AI_MODEL_OPTIONS[id];
      for (const [selector, presets] of [[modelPreset, catalog.presets.daily], [deepPreset, catalog.presets.deep]]) {
        assert.deepEqual(await selector.locator("option").evaluateAll(nodes => nodes.map(node => node.value)), [...presets, "custom"]);
      }
      assert.equal(await baseUrl.isVisible(), id === "custom");
      assert.equal(await aiForm.locator("[data-action=network]").isVisible(), id !== "custom");
      if (catalog.guide) assert.ok(await aiForm.locator('a[href="' + catalog.guide + '"]').isVisible());
    }
    for (const [prefix, target] of [
      ["sk-ant-", "anthropic"], ["AIza", "gemini"], ["xai-", "xai"], ["gsk_", "groq"], ["sk-or-v1-", "openrouter"],
    ]) {
      await providerSelect.selectOption("ark");
      const key = prefix + "fictional-paste";
      await field.fill(key);
      await aiForm.locator("[data-key-switch]").click();
      assert.equal(await providerSelect.inputValue(), target);
      assert.equal(await field.inputValue(), key);
      await aiForm.getByRole("button", { name: "保存 AI 配置" }).click();
      await output.filter({ hasText: "已保存" }).waitFor();
      assert.ok(await aiForm.locator('[data-configured-provider="' + target + '"]').isVisible());
    }
    await providerSelect.selectOption("gemini");
    await aiForm.locator("[data-action=network]").click();
    await output.filter({ hasText: "网络可达" }).waitFor();
    await aiForm.locator(".aiAdvancedUrl summary").click();
    await baseUrl.fill("https://region.example/v1beta");
    assert.match(await aiForm.locator("[data-ai-endpoint]").innerText(), /region\.example\/v1beta\/models\/gemini-4-neon:generateContent/);
    await aiForm.locator('[data-configured-provider="openai"]').click();
    assert.equal(await providerSelect.inputValue(), "openai");
    await modelPreset.selectOption("gpt-6-luna");
    await deepPreset.selectOption("gpt-6.2-sol");
    await effort.selectOption("auto");
    await aiForm.locator(".aiProviderGuide summary").click();
    assert.match(await aiForm.locator(".aiProviderGuide").innerText(), /:free/);
    await page.evaluate(async () => (await import("/theme.js")).setAppearance({theme: "paper"}));
    await page.evaluate(() => window.scrollTo(0, 0));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await reviewShot(page, "settings-ai-providers-paper.png", { fullPage: true });
    await providerSelect.selectOption("custom");
    assert.ok(await baseUrl.evaluate(node => node.required));
    const gateway = "https://your-gateway.example.com/v1";
    await baseUrl.fill(gateway + "/responses");
    assert.match(await aiForm.locator("[data-ai-protocol]").innerText(), /OpenAI Responses/);
    await baseUrl.fill(gateway);
    assert.equal(await aiForm.locator("[data-ai-endpoint]").innerText(), gateway + "/chat/completions");
    await modelPreset.selectOption("custom");
    await aiForm.locator("[name=model]").fill("meta-llama/llama-3.3-70b-instruct:free");
    await field.fill("fictional-custom-key");
    await aiForm.getByRole("button", { name: "保存 AI 配置" }).click();
    await output.filter({ hasText: "已保存" }).waitFor();
    await page.reload();
    await aiForm.locator('fieldset:not(:disabled)').waitFor();
    assert.equal(await providerSelect.inputValue(), "custom");
    assert.equal(await baseUrl.inputValue(), gateway);
    assert.equal(await field.inputValue(), "");
    assert.equal(await aiForm.locator("[name=model]").inputValue(), "meta-llama/llama-3.3-70b-instruct:free");
    await page.evaluate(async () => (await import("/theme.js")).setAppearance({theme: "night"}));
    await page.evaluate(() => window.scrollTo(0, 0));
    await reviewShot(page, "settings-ai-custom-night.png", { fullPage: true });
    await page.setViewportSize({ width: 360, height: 800 });
    for (const theme of ["paper", "mint", "night"]) {
      await page.evaluate(async theme => (await import("/theme.js")).setAppearance({theme}), theme);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), theme + " custom endpoint overflow");
    }
    await page.evaluate(async theme => (await import("/theme.js")).setAppearance({theme}), previousTheme);
    if (previousViewport) await page.setViewportSize(previousViewport);
  } finally {
    await page.unroute(pattern);
  }
}
