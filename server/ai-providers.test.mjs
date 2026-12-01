import test from "node:test";
import assert from "node:assert/strict";
import { callAIProvider, checkProviderNetwork, validateBaseUrl, validateModelId } from "./ai-providers.js";

const apiKey = "fixture-secret-credential";
const messages = [
  { role: "system", content: "You are a tutor." },
  { role: "user", content: "Context from the lesson." },
  { role: "user", content: "She go to work." },
];
const correction = "She goes to work. 第三人称单数。";
const chatReply = { choices: [{ message: { content: correction } }] };
function upstream(content, status = 200) {
  const requests = [], lookups = [], addresses = ["1.1.1.1", "2606:4700:4700::1111"];
  const env = { AI_TRANSPORT: {
    async resolve(host) { lookups.push(host); return addresses; },
    async fetch(request, pinned) {
      requests.push({ request, pinned, payload: await request.json() });
      return Response.json(content, { status });
    },
  } };
  return { env, requests, lookups, addresses };
}
function run(env, provider, options) {
  return callAIProvider(env, { provider, model: "lesson-model", messages, apiKey, ...options });
}

test("Responses keeps message roles, reasoning, priority and the model version served", async () => {
  const { env, requests } = upstream({
    model: "lesson-model-2026", service_tier: "priority", output: [
      { type: "reasoning", content: [{ text: "hidden" }] },
      { type: "message", role: "assistant", content: [{ type: "output_text", text: correction }] },
    ],
  });
  const answer = await run(env, "openai", { fastMode: true, reasoningEffort: "max", testing: true });
  const { request, payload } = requests[0];
  assert.equal(request.headers.get("Authorization"), "Bearer " + apiKey);
  assert.equal(request.headers.get("Content-Type"), "application/json");
  assert.equal(request.redirect, "manual");
  assert.deepEqual(payload, { model: "lesson-model", input: messages, store: false, max_output_tokens: 1800,
    reasoning: { effort: "max" }, service_tier: "priority" });
  assert.deepEqual(answer, { text: correction, provider: "openai", model: "lesson-model", servedModel: "lesson-model-2026",
    reasoningEffort: "max", fastMode: true, serviceTier: "priority" });
});

test("Chat Completions supports strings, structured text, gateway model IDs and OpenRouter headers", async () => {
  const content = [
    { type: "reasoning", text: "hidden" }, { type: "text", text: '{"score":' }, { type: "text", text: "90}" },
  ];
  for (const [provider, model, structured] of [
    ["openrouter", "meta-llama/llama-3.3-70b-instruct:free", true],
    ["openrouter", "openrouter/free", false],
    ["siliconflow", "deepseek-ai/DeepSeek-V4-Flash", false],
    ["groq", "openai/gpt-oss-120b", true],
    ["custom", "deepseek-ai/DeepSeek-V4-Flash", true],
  ]) {
    const { env, requests } = upstream({ choices: [{ message: {
      reasoning_content: "hidden", content: structured ? content : '{"score":90}',
    } }] });
    const answer = await run(env, provider, {
      model, reasoningEffort: "medium", fastMode: true, origin: structured ? "https://ielts.example.com" : undefined,
      baseUrl: provider === "custom" ? "https://gateway.example.com/v1" : "",
    });
    const { request, payload } = requests[0];
    assert.equal(request.redirect, "manual");
    assert.equal(request.headers.get("authorization"), "Bearer " + apiKey);
    assert.equal(request.headers.get("Content-Type"), "application/json");
    assert.equal(request.headers.get("HTTP-Referer"), provider === "openrouter" ?
      (structured ? "https://ielts.example.com" : "https://yasi-study-room.blissfulduet2.chatgpt.site") : null);
    assert.equal(request.headers.get("X-Title"), provider === "openrouter" ? "IELTS Studio" : null);
    assert.deepEqual(payload, { model, messages, max_tokens: 3500,
      ...(provider === "siliconflow" ? {} : { reasoning_effort: "medium" }) });
    assert.equal(answer.reasoningEffort, provider === "siliconflow" ? "auto" : "medium");
    assert.deepEqual(JSON.parse(answer.text), { score: 90 });
  }
});

test("Anthropic sends a separate system prompt and reserves output tokens above the thinking budget", async () => {
  for (const [effort, budget, testing] of [["auto", null, true], ["low", 1024, false], ["medium", 2048, true], ["high", 4096, false]]) {
    const { env, requests } = upstream({ content: [
      { type: "thinking", text: "hidden" }, { type: "text", text: correction }, { type: "text", text: "Try again." },
    ] });
    const answer = await run(env, "anthropic", { reasoningEffort: effort, testing });
    const { request, payload } = requests[0];
    assert.equal(request.url, "https://api.anthropic.com/v1/messages");
    assert.equal(request.redirect, "manual");
    assert.deepEqual(Object.fromEntries(request.headers), {
      "anthropic-version": "2023-06-01", "content-type": "application/json", "x-api-key": apiKey,
    });
    const baseMax = testing ? 1800 : 3500;
    assert.deepEqual(payload, {
      model: "lesson-model", system: messages[0].content, messages: messages.slice(1),
      max_tokens: budget ? Math.max(baseMax, budget + 1800) : baseMax,
      ...(budget ? { thinking: { type: "enabled", budget_tokens: budget } } : {}),
    });
    assert.equal(answer.text, correction + "\nTry again.");
  }
});

test("Gemini authenticates in a header, encodes the model, sends thinking budgets and drops thought parts", async () => {
  for (const [effort, budget] of [["auto", null], ["low", 1024], ["medium", 2048], ["high", 4096]]) {
    const { env, requests } = upstream({ candidates: [{ content: { parts: [
      { thought: true, text: "hidden" }, { text: correction }, { text: "Try again." },
    ] } }], modelVersion: "gemini-reviewed" });
    const testing = effort !== "auto";
    const answer = await run(env, "gemini", { model: "gemini:alias@1", reasoningEffort: effort, testing });
    const { request, payload } = requests[0];
    assert.equal(request.url, "https://generativelanguage.googleapis.com/v1beta/models/gemini%3Aalias%401:generateContent");
    assert.equal(new URL(request.url).search, "");
    assert.equal(request.redirect, "manual");
    assert.deepEqual(Object.fromEntries(request.headers), { "content-type": "application/json", "x-goog-api-key": apiKey });
    assert.deepEqual(payload, {
      systemInstruction: { parts: [{ text: messages[0].content }] },
      contents: messages.slice(1).map(m => ({ role: "user", parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: testing ? 1800 : 3500, ...(budget ? { thinkingConfig: { thinkingBudget: budget } } : {}) },
    });
    assert.equal(answer.text, correction + "\nTry again.");
    assert.equal(answer.servedModel, "gemini-reviewed");
  }
});

test("public endpoint overrides normalize per protocol, including custom Responses", async () => {
  const origin = "https://gateway.example.com";
  for (const [provider, input, path, reply] of [
    ["custom", "/v1", "/v1/chat/completions", chatReply],
    ["custom", "/v1/", "/v1/chat/completions", chatReply],
    ["custom", "/v1/chat/completions", "/v1/chat/completions", chatReply],
    ["custom", "/proxy/responses", "/proxy/responses", { output_text: correction }],
    ["openai", "/v1", "/v1/responses", { output_text: correction }],
    ["ark", "/v3/responses", "/v3/responses", { output_text: correction }],
    ["anthropic", "", "/v1/messages", { content: [{ type: "text", text: correction }] }],
    ["anthropic", "/proxy/v1", "/proxy/v1/messages", { content: [{ type: "text", text: correction }] }],
    ["anthropic", "/my/messages", "/my/messages", { content: [{ type: "text", text: correction }] }],
    ["gemini", "/v1beta/", "/v1beta/models/lesson-model:generateContent", { candidates: [{ content: { parts: [{ text: correction }] } }] }],
    ["gemini", "/models/current:generateContent", "/models/current:generateContent", { candidates: [{ content: { parts: [{ text: correction }] } }] }],
  ]) {
    const { env, requests, lookups, addresses } = upstream(reply);
    const answer = await run(env, provider, { baseUrl: origin + input, testing: true });
    const { request, payload, pinned } = requests[0];
    assert.equal(request.url, origin + path);
    assert.equal(request.redirect, "manual");
    assert.deepEqual(lookups, ["gateway.example.com"]);
    assert.deepEqual(pinned, addresses);
    if (path.endsWith("/responses")) assert.deepEqual(payload.input, messages);
    if (path.endsWith("/chat/completions"))
      assert.deepEqual(payload, { model: "lesson-model", messages, max_tokens: 1800 });
    assert.equal(answer.text, correction);
  }
});

test("URL validation blocks local addresses, DNS failures and changes in DNS before transmission", async () => {
  const { env, requests } = upstream(chatReply);
  for (const value of ["", null]) assert.equal(await validateBaseUrl(env, value), "");
  for (const value of ["http://public.example.com/v1", "https://127.0.0.1", "https://10.0.0.1",
    "https://169.254.169.254", "https://[::1]", "https://localhost", "https://node.internal/v1",
    "https://alice:pass@public.example.com", "https://public.example.com/#code",
    "https://public.example.com/\n", {}]) {
    await assert.rejects(validateBaseUrl(env, value), { status: 400, message: "invalid_base_url" });
    await assert.rejects(run(env, "custom", { baseUrl: value }), { message: "invalid_base_url" });
  }
  for (const value of ["", null])
    await assert.rejects(run(env, "custom", { baseUrl: value }), { status: 409, message: "base_url_required" });
  const value = "https://endpoint.example.com/v1";
  assert.equal(await validateBaseUrl(env, value), value);
  // Simulate an endpoint that was public when its owner saved the settings.
  env.NOTIFICATION_TRANSPORT = env.AI_TRANSPORT;
  delete env.AI_TRANSPORT;
  env.NOTIFICATION_TRANSPORT.resolve = async () => ["1.1.1.1", "::ffff:127.0.0.1"];
  await assert.rejects(run(env, "custom", { baseUrl: value }), { message: "invalid_base_url" });
  env.NOTIFICATION_TRANSPORT.resolve = async () => { throw Error(apiKey); };
  await assert.rejects(validateBaseUrl(env, value), { message: "invalid_base_url" });
  assert.equal(requests.length, 0);
});

test("Gemini endpoint overrides reject pasted query credentials and retain non-secret regional parameters", async () => {
  const { env, requests } = upstream({ candidates: [{ content: { parts: [{ text: correction }] } }] });
  const base = "https://gateway.example.com/v1beta";
  for (const name of ["key", "%6bey", "X-Goog-Api-Key"]) {
    const baseUrl = base + "?" + name + "=" + apiKey;
    await assert.rejects(validateBaseUrl(env, baseUrl, "gemini"), { message: "invalid_base_url" });
    await assert.rejects(run(env, "gemini", { baseUrl }), { message: "invalid_base_url" });
  }
  await assert.rejects(run(env, "gemini", { baseUrl: base + "?q=" + apiKey }), { message: "invalid_base_url" });
  assert.equal(requests.length, 0);
  const baseUrl = base + "?region=eu";
  assert.equal(await validateBaseUrl(env, baseUrl, "gemini"), baseUrl);
  await run(env, "gemini", { baseUrl });
  assert.equal(requests[0].request.url, base + "/models/lesson-model:generateContent?region=eu");
});

test("model IDs permit gateway namespaces and prevent path traversal or separators in Gemini URL segments", async () => {
  for (const provider of ["openrouter", "siliconflow", "groq", "custom"]) {
    for (const model of ["openrouter/free", "deepseek-ai/DeepSeek-V4-Flash", "meta-llama/llama-3.3-70b-instruct:free",
      "a", "a".repeat(160)]) validateModelId(provider, model);
    for (const model of ["a".repeat(161), "a..b", "a//b", "/a", "a/", " a", "a b", "a\n", "a\u0000", "a\\b", "a%2fb"])
      assert.throws(() => validateModelId(provider, model), { message: "invalid_model" });
  }
  const { env, lookups, requests } = upstream(null);
  await assert.rejects(run(env, "gemini", { model: "vendor/model" }), { message: "invalid_model" });
  assert.equal(lookups.length + requests.length, 0);
});

test("each protocol classifies native errors without exposing upstream messages or credentials", async () => {
  for (const [provider, status, signature, expected] of [
    ["openai", 403, { code: "unsupported_country_region_territory" }, "upstream_region"],
    ["deepseek", 429, { code: "insufficient_quota" }, "upstream_quota"],
    ["openrouter", 402, {}, "upstream_quota"],
    ["anthropic", 401, { type: "authentication_error" }, "upstream_auth"],
    ["anthropic", 403, { type: "permission_error" }, "upstream_permission"],
    ["anthropic", 429, { type: "rate_limit_error" }, "upstream_limit"],
    ["anthropic", 200, { type: "invalid_request_error" }, "upstream_request"],
    ["anthropic", 529, { type: "overloaded_error" }, "upstream_service"],
    ["gemini", 401, { status: "UNAUTHENTICATED" }, "upstream_auth"],
    ["gemini", 403, { status: "PERMISSION_DENIED" }, "upstream_permission"],
    ["gemini", 429, { status: "RESOURCE_EXHAUSTED" }, "upstream_limit"],
    ["gemini", 404, { status: "NOT_FOUND" }, "upstream_model"],
    ["gemini", 400, { status: "INVALID_ARGUMENT" }, "upstream_request"],
    ["gemini", 400, { status: "INVALID_ARGUMENT", details: [{ reason: "API_KEY_INVALID" }] }, "upstream_auth"],
  ]) {
    const { env } = upstream({ error: { ...signature, message: "secret detail " + apiKey } }, status);
    await assert.rejects(run(env, provider), error => {
      assert.equal(error.message, expected);
      assert.equal(error.status, 502);
      assert.deepEqual(error.details, { provider, model: "lesson-model", providerStatus: status });
      return true;
    });
  }
});

test("custom transport rejects redirects and never transmits to a redirect destination", async () => {
  const { env } = upstream(null);
  const calls = [];
  env.AI_TRANSPORT.fetch = async request => {
    calls.push({ url: request.url, redirect: request.redirect });
    return Response.redirect("https://localhost/second", 307);
  };
  await assert.rejects(run(env, "custom", { baseUrl: "https://first.example.com/v1" }),
    { status: 502, message: "upstream_redirect" });
  assert.deepEqual(calls, [{ url: "https://first.example.com/v1/chat/completions", redirect: "manual" }]);
});

test("anonymous probes select the catalog endpoint and recognize a Gemini permission challenge", async () => {
  const { env, requests } = upstream({ error: { status: "PERMISSION_DENIED" } }, 403);
  const info = await (await checkProviderNetwork(env, "gemini")).json();
  assert.deepEqual(info, { provider: "gemini", providerStatus: 403, reachable: true, attempts: 1 });
  assert.match(requests[0].request.url, /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/[^?]+:generateContent$/);
  assert.deepEqual(requests[0].payload, {});
  assert.deepEqual(Object.fromEntries(requests[0].request.headers), { accept: "application/json", "content-type": "application/json" });
  await assert.rejects(checkProviderNetwork(env, "custom"), { message: "probe_unsupported" });
  await assert.rejects(checkProviderNetwork(env, "__proto__"), { message: "unknown_provider" });
  assert.equal(requests.length, 1);
  const chat = upstream({ code: "missing_credentials", error: "Authentication required" }, 401);
  assert.equal((await (await checkProviderNetwork(chat.env, "xai")).json()).reachable, true);
});
