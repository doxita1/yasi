import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fixture } from "./test-fixture.mjs";
import { seal, unseal } from "./api-shared.js";

test("anonymous session, protected data, same-origin writes, account separation", async () => {
  const { call } = fixture();
  assert.deepEqual(await (await call("session", "GET", undefined, "")).json(), {
    authenticated: false,
  });
  assert.equal((await call("state", "GET", undefined, "")).status, 401);
  assert.deepEqual(await (await call("session")).json(), {
    authenticated: true,
    userId: "alice",
    hostUserId: "alice",
    activeAccountId: "primary",
    accounts: [{ id: "primary", username: null, displayName: "主账号", avatarColor: "forest" }],
  });
  assert.equal(
    (
      await call("progress/a", "PUT", { value: true }, "alice", {
        origin: "https://other.example",
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await call("progress/a", "PUT", { value: true }, "alice", {
        "sec-fetch-site": "cross-site",
      })
    ).status,
    403,
  );
  const attempt = { id: "week:1", skill: "vocabulary", correct: false };
  assert.deepEqual(
    await (await call("attempts", "POST", attempt)).json(),
    attempt,
  );
  assert.deepEqual(
    await (
      await call("attempts", "POST", { ...attempt, correct: true })
    ).json(),
    attempt,
  );
  const progressKey = "item:a/b";
  assert.equal(
    (
      await call("progress/" + encodeURIComponent(progressKey), "PUT", {
        value: { step: 3 },
      })
    ).status,
    200,
  );
  let saved = await (await call("state")).json();
  assert.deepEqual(saved.attempts, [attempt]);
  assert.deepEqual(saved.progress[progressKey], { step: 3 });
  saved = await (await call("state", "GET", undefined, "bob")).json();
  assert.deepEqual(saved.attempts, []);
  assert.deepEqual(saved.progress, {});
});

test("draft updates preserve both concurrent texts and deduplicate a retry", async () => {
  const { call } = fixture();
  const put = (text, revision) =>
    call("drafts/essay", "PUT", { text, revision });
  const first = await (await put("Draft from PC", 0)).json();
  const retry = await (await put("Draft from PC", 0)).json();
  assert.equal(first.revision, 1);
  assert.deepEqual(retry, first);
  assert.equal((await (await put("Final PC version", 1)).json()).revision, 2);
  const stale = await put("Phone version", 1);
  assert.equal(stale.status, 409);
  assert.equal((await stale.json()).current.text, "Final PC version");
  await put("Phone version", 1);
  const state = await (await call("state")).json();
  assert.equal(state.drafts.essay.text, "Final PC version");
  assert.equal(state.drafts.essay.conflicts.length, 1);
  assert.equal(state.drafts.essay.conflicts[0].text, "Phone version");
  await call("drafts/essay", "PUT", {
    text: "Phone version",
    revision: 2,
    resolveConflictId: state.drafts.essay.conflicts[0].id,
  });
  const resolved = (await (await call("state")).json()).drafts.essay;
  assert.equal(resolved.text, "Phone version");
  assert.equal(resolved.conflicts.length, 0);
});

test("independent device checkpoints merge answers and preserve completed tasks", async () => {
  const { call } = fixture();
  const put = (value) => call("progress/attempt.lesson", "PUT", { value });
  await put({
    updatedAt: "2026-01-03",
    answers: {
      0: { submitted: true, correct: true, submittedAt: "2026-01-03" },
    },
    elapsedSeconds: 45,
    completed: true,
    completedAt: "2026-01-03",
    total: 2,
    graded: 2,
  });
  const { value } = await (
    await put({
      updatedAt: "2026-01-04",
      answers: {
        0: { selected: 1 },
        1: { submitted: true, correct: true, submittedAt: "2026-01-02" },
      },
      elapsedSeconds: 20,
    })
  ).json();
  assert.equal(value.completed, true);
  assert.equal(value.correct, 2);
  assert.equal(value.elapsedSeconds, 45);
  assert.equal(value.answers[0].submitted, true);
  assert.equal(value.answers[1].submitted, true);
});

test("audio sync stores immutable user-scoped objects and only serves supported types", async () => {
  const { call, objects } = fixture();
  const spoken = new Blob(["voice memo"], { type: "audio/webm;codecs=opus" });
  assert.equal((await call("audio/lesson", "POST", spoken)).status, 201);
  assert.equal((await call("audio/lesson", "POST", spoken)).status, 200);
  assert.equal(objects.size, 1);
  const reply = await call("audio/lesson");
  assert.equal(reply.headers.get("content-type"), "audio/webm");
  assert.equal(await reply.text(), "voice memo");
  assert.equal(
    (await call("audio/lesson", "GET", undefined, "bob")).status,
    404,
  );
  assert.equal(
    (await call("audio/bad", "POST", new Blob(["bad"], { type: "text/html" })))
      .status,
    415,
  );
  const state = await (await call("state")).json();
  assert.equal(state.audio.length, 1);
  assert.equal(state.audio[0].object_key, undefined);
});

test("both AI providers use encrypted account-scoped keys, preserve settings, and return actual exercise feedback", async (t) => {
  const { call, sql } = fixture();
  const seen = [];
  t.mock.method(globalThis, "fetch", async (req) => {
    assert.equal(req.redirect, "manual");
    const data = await req.json();
    seen.push({
      url: req.url,
      data,
      authorization: req.headers.get("authorization"),
    });
    assert.equal(data.store, false);
    const prompt = data.input.at(-1).content;
    const text = prompt.includes("She go")
      ? "She goes to work on Monday. 第三人称单数加 s。"
      : "Could we move the release to Monday?";
    return Response.json({
      output: [
        {
          type: "message",
          role: "assistant",
          content: [{ type: "output_text", text }],
        },
      ],
    });
  });
  for (const [provider, host] of [
    ["ark", "ark.cn-beijing.volces.com"],
    ["openai", "api.openai.com"],
  ]) {
    const token = "user-test-" + provider;
    const prefs = await (
      await call("ai/settings", "PUT", { provider, apiKey: token })
    ).json();
    assert.equal(prefs.providers[provider].configured, true);
    assert(!JSON.stringify(prefs).includes(token));
    const ciphertext = sql
      .prepare("SELECT secret FROM ai_config WHERE provider=?")
      .get(provider).secret;
    assert(!ciphertext.includes(token));
    const check = await (await call("ai/test", "POST", { provider })).json();
    assert.match(check.text, /She goes/);
    assert.equal(new URL(seen.at(-1).url).host, host);
    assert.equal(seen.at(-1).authorization, "Bearer " + token);
    const feedback = await (
      await call("coach", "POST", {
        provider,
        task: "conversation",
        input: "Our shipment will be late.",
        context: "We work together.",
      })
    ).json();
    assert.match(feedback.text, /Monday/);
    assert.match(seen.at(-1).data.input.at(-1).content, /shipment/);
    const separate = await (
      await call("ai/settings", "GET", undefined, "bob")
    ).json();
    assert.equal(separate.providers[provider].configured, false);
    const switched = await (
      await call("ai/settings", "PUT", {
        provider,
        model: "another-model",
        deepModel: "advanced-review",
      })
    ).json();
    assert.equal(switched.providers[provider].configured, true);
    assert.equal(switched.providers[provider].deepModel, "advanced-review");
    const deep = await (
      await call("coach", "POST", {
        provider,
        task: "writing",
        input: "Our deadline is Monday.",
        depth: "deep",
      })
    ).json();
    assert.equal(deep.model, "advanced-review");
    assert.equal(seen.at(-1).data.model, "advanced-review");
    await call("ai/settings", "PUT", { provider, clearKey: true });
    assert.equal((await call("ai/test", "POST", { provider })).status, 409);
  }
  assert.equal(seen.length, 6);
});

test("0003 preserves legacy ciphertext, custom models and preferences on partial and repeated upgrades", async () => {
  const migration = (name) => readFileSync(new URL("../drizzle/" + name + ".sql", import.meta.url), "utf8");
  const wave9 = migration("0003_ai_model_options");
  const vault = { AI_VAULT_KEY: Buffer.alloc(32, 7).toString("base64") };
  const secret = await seal(vault, "alice", "openai", "migration-fixture-key");
  for (const [hasEffort, hasFast] of [[false, false], [true, false], [false, true], [true, true]]) {
    const db = new DatabaseSync(":memory:");
    try {
      for (const name of ["0000_learning", "0001_deep_model", "0002_notifications"]) db.exec(migration(name));
      db.prepare("INSERT INTO ai_config(owner,provider,model,secret,deep_model) VALUES(?,?,?,?,?)")
        .run("alice", "openai", "my-daily", secret, "my-deep");
      db.exec("INSERT INTO ai_selection VALUES ('alice','openai')");
      db.exec("INSERT INTO ai_config(owner,provider,model) VALUES ('bob','ark','my-endpoint')");
      if (hasEffort) {
        db.exec("ALTER TABLE ai_config ADD COLUMN reasoning_effort TEXT NOT NULL DEFAULT 'auto'");
        db.exec("UPDATE ai_config SET reasoning_effort='xhigh' WHERE owner='alice'");
      }
      if (hasFast) {
        db.exec("ALTER TABLE ai_config ADD COLUMN fast_mode INTEGER NOT NULL DEFAULT 0");
        db.exec("UPDATE ai_config SET fast_mode=1 WHERE owner='alice'");
      }
      for (let run = 0; run < 2; run++) {
        db.exec(wave9);
        const [alice, bob] = db.prepare("SELECT * FROM ai_config ORDER BY owner").all();
        assert.equal(db.prepare("SELECT provider FROM ai_selection WHERE owner='alice'").get().provider, "openai");
        assert.equal(alice.model, "my-daily");
        assert.equal(alice.deep_model, "my-deep");
        assert.equal(alice.secret, secret);
        assert.equal(await unseal(vault, alice.owner, alice.provider, alice.secret), "migration-fixture-key");
        assert.equal(alice.reasoning_effort, hasEffort || run === 1 ? "xhigh" : "auto");
        assert.equal(alice.fast_mode, hasFast || run === 1 ? 1 : 0);
        assert.equal(bob.model, "my-endpoint");
        assert.equal(bob.secret, null);
        assert.equal(bob.reasoning_effort, "auto");
        assert.equal(bob.fast_mode, 0);
        db.exec("UPDATE ai_config SET reasoning_effort='xhigh',fast_mode=1 WHERE owner='alice'");
      }
    } finally {
      db.close();
    }
  }
});

test("settings list provider capabilities and preserve ciphertext and both old and new client preferences", async () => {
  const { call, sql } = fixture();
  const settings = await (await call("ai/settings")).json();
  assert.equal(settings.depth, null);
  const initial = settings.providers;
  for (const pref of Object.values(initial)) {
    assert.equal(pref.reasoningEffort, "auto");
    assert.equal(pref.fastMode, false);
    assert.equal(pref.model, pref.presets.daily[0]);
    assert.equal(pref.deepModel, pref.presets.deep[0]);
  }
  assert.deepEqual(initial.openai.reasoningEfforts, ["auto", "low", "medium", "high", "xhigh", "max"]);
  assert.deepEqual(initial.ark.reasoningEfforts, ["auto", "low", "medium", "high"]);
  assert.equal(initial.openai.supportsFastMode, true);
  assert.equal(initial.ark.supportsFastMode, false);
  const put = async (fields) => (await (await call("ai/settings", "PUT", { provider: "openai", ...fields })).json()).providers.openai;
  const before = await put({ apiKey: "legacy-secret-key", model: "custom-daily", deepModel: "custom-deep" });
  assert.deepEqual([before.reasoningEffort, before.fastMode], ["auto", false]);
  const getSecret = () => sql.prepare("SELECT secret FROM ai_config WHERE owner='alice' AND provider='openai'").get().secret;
  const ciphertext = getSecret();
  assert.ok(ciphertext && ciphertext !== "legacy-secret-key");
  const changed = await put({ reasoningEffort: "max", fastMode: true });
  assert.deepEqual([changed.model, changed.deepModel, changed.configured], ["custom-daily", "custom-deep", true]);
  assert.deepEqual([changed.reasoningEffort, changed.fastMode], ["max", true]);
  const legacy = await put({ model: "next-daily", apiKey: "" });
  assert.deepEqual([legacy.reasoningEffort, legacy.fastMode, legacy.deepModel], ["max", true, "custom-deep"]);
  const otherAccount = (await (await call("ai/settings", "GET", undefined, "bob")).json()).providers.openai;
  assert.deepEqual([otherAccount.reasoningEffort, otherAccount.fastMode, otherAccount.configured], ["auto", false, false]);
  const reset = await put({ reasoningEffort: "auto", fastMode: false });
  assert.equal(reset.configured, true);
  assert.equal(reset.reasoningEffort, "auto");
  assert.equal(reset.fastMode, false);
  assert.equal(getSecret(), ciphertext);
});

test("settings and all coach entry points reject invalid options before saving or calling the provider", async (t) => {
  const { call, sql } = fixture();
  const upstream = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected fetch"); });
  const fields = { provider: "openai", clearKey: true, task: "grammar", input: "Test." };
  const invalid = [
    ["reasoningEffort", "invalid_reasoning_effort", ["urgent", "HIGH", "", null, false, 1, ["low"]]],
    ["fastMode", "invalid_fast_mode", [0, 1, "true", "false", null, []]],
    ["depth", "invalid_depth", ["other", "", null, 1, ["daily"]]],
  ];
  for (const [key, error, values] of invalid) {
    for (const value of values) {
      for (const path of ["ai", "coach", "ai/test", "ai/settings"]) {
        const response = await call(path, path === "ai/settings" ? "PUT" : "POST", { ...fields, [key]: value });
        assert.equal(response.status, 400);
        assert.deepEqual(await response.json(), { error });
      }
    }
  }
  assert.equal(upstream.mock.callCount(), 0);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM ai_config").get().n, 0);
  assert.equal((await call("ai/settings", "PUT", { ...fields, depth: "fast" })).status, 400);
  assert.equal((await call("progress/profile", "PUT", { value: { coachDepth: "other" } })).status, 400);
});

test("coach sends saved and per-request OpenAI options and reports the tier actually served", async (t) => {
  const { call } = fixture();
  const text = "She goes to work on Monday. 第三人称单数。";
  const daily = "my-daily", deep = "my-deep";
  await call("ai/settings", "PUT", {
    provider: "openai", apiKey: "fixture-key", model: daily, deepModel: deep, reasoningEffort: "max", fastMode: true,
  });
  const study = { task: "grammar", input: "She go to work." };
  let sent, reportedTier, servedModel;
  t.mock.method(globalThis, "fetch", async (req) => {
    assert.equal(req.url, "https://api.openai.com/v1/responses");
    sent = await req.json();
    return Response.json({ output_text: text, model: servedModel, service_tier: reportedTier });
  });
  reportedTier = "priority";
  const saved = await (await call("ai", "POST", study)).json();
  assert.deepEqual(saved, { text, provider: "openai", model: daily, reasoningEffort: "max", fastMode: true, serviceTier: "priority" });
  assert.deepEqual(sent.reasoning, { effort: "max" });
  assert.equal(sent.service_tier, "priority");

  reportedTier = "default";
  servedModel = "my-deep-2026-09-15";
  const review = await (await call("ai/test", "POST", { depth: "deep", reasoningEffort: "low" })).json();
  assert.deepEqual(review, { ...saved, model: deep, servedModel, reasoningEffort: "low", serviceTier: "default" });
  assert.equal(sent.model, deep);
  assert.deepEqual(sent.reasoning, { effort: "low" });
  assert.equal(sent.service_tier, "priority");

  reportedTier = undefined;
  servedModel = undefined;
  const once = await (await call("coach", "POST", { ...study, depth: "daily", reasoningEffort: "auto", fastMode: false })).json();
  assert.deepEqual(once, { ...saved, reasoningEffort: "auto", fastMode: false, serviceTier: null });
  assert.equal(Object.hasOwn(sent, "reasoning"), false);
  assert.equal(Object.hasOwn(sent, "service_tier"), false);
  const again = await (await call("ai/test", "POST", { depth: "fast" })).json();
  assert.deepEqual(again, { ...saved, serviceTier: null });
  assert.equal(sent.service_tier, "priority");

  await call("progress/profile", "PUT", { value: { dailyMinutes: 30 } });
  const defaults = await (await call("ai/settings", "PUT", {
    provider: "openai", depth: "deep", reasoningEffort: "medium", fastMode: false,
  })).json();
  assert.equal(defaults.depth, "deep");
  assert.deepEqual((await (await call("state")).json()).progress.profile, { dailyMinutes: 30, coachDepth: "deep" });
  await call("progress/profile", "PUT", { value: { dailyMinutes: 40 } });
  const withDefaults = await (await call("coach", "POST", study)).json();
  assert.deepEqual(withDefaults, { ...saved, model: deep, reasoningEffort: "medium", fastMode: false, serviceTier: null });
  assert.equal(sent.model, deep);
  assert.deepEqual(sent.reasoning, { effort: "medium" });
  assert.equal(Object.hasOwn(sent, "service_tier"), false);
  assert.equal((await (await call("ai/test", "POST", { depth: "daily" })).json()).model, daily);
  assert.equal((await (await call("ai/settings")).json()).depth, "deep");
});

test("Ark maps unsupported effort levels to high and never sends a priority tier", async (t) => {
  const { call } = fixture();
  await call("ai/settings", "PUT", { provider: "ark", apiKey: "fixture-ark", reasoningEffort: "max", fastMode: true });
  let sent;
  t.mock.method(globalThis, "fetch", async (req) => {
    assert.equal(req.url, "https://ark.cn-beijing.volces.com/api/v3/responses");
    sent = await req.json();
    return Response.json({ output_text: "She goes to work on Monday. 主谓一致。", service_tier: "priority" });
  });
  for (const requested of [undefined, "xhigh", "max", "high", "medium", "low", "auto"]) {
    const checked = await (await call("ai/test", "POST", { depth: "deep", reasoningEffort: requested })).json();
    const effective = [undefined, "xhigh", "max"].includes(requested) ? "high" : requested;
    assert.equal(checked.model, "doubao-seed-2-1-pro-260915");
    assert.equal(checked.reasoningEffort, effective);
    assert.equal(checked.fastMode, true);
    assert.equal(checked.serviceTier, null);
    assert.equal(Object.hasOwn(sent, "service_tier"), false);
    assert.deepEqual(sent.reasoning, effective === "auto" ? undefined : { effort: effective });
  }
  assert.equal((await (await call("ai/settings")).json()).providers.ark.reasoningEffort, "max");
});

test("upstream 400 errors identify rejected effort or tier with fixed, key-safe advice", async (t) => {
  const { call } = fixture();
  const apiKey = "fixture-private-key";
  await call("ai/settings", "PUT", { provider: "openai", apiKey, reasoningEffort: "max", fastMode: true });
  let reply;
  t.mock.method(globalThis, "fetch", async () => reply);
  for (const [path, errorBody, code, advice] of [
    ["ai/test", { param: "reasoning.effort", message: apiKey }, "upstream_reasoning_effort", /auto/],
    ["coach", { code: "unsupported_parameter", message: "Unsupported service_tier " + apiKey }, "upstream_service_tier", /关闭 Fast/],
    ["ai", "Invalid parameter reasoning_effort " + apiKey, "upstream_reasoning_effort", /auto/],
  ]) {
    reply = typeof errorBody === "string" ? new Response(errorBody, { status: 400 })
      : Response.json({ error: errorBody }, { status: 400 });
    const response = await call(path, "POST", { task: "grammar", input: "Learn." });
    assert.equal(response.status, 502);
    const data = await response.json();
    assert.equal(data.error, code);
    assert.equal(data.providerStatus, 400);
    assert.match(data.message, advice);
    assert.ok(!JSON.stringify(data).includes(apiKey));
  }
});

test("workshop requests reach the configured provider with their mode, model and learning context", async (t) => {
  const { call } = fixture();
  await call("ai/settings", "PUT", {
    provider: "openai", apiKey: "fixture-workshop", model: "daily-model", deepModel: "review-model",
  });
  let sent;
  const reply = JSON.stringify({ sections: [{ title: "练习", text: "Read it aloud." }] });
  t.mock.method(globalThis, "fetch", async (request) => {
    sent = await request.json();
    assert.equal(request.headers.get("authorization"), "Bearer fixture-workshop");
    return Response.json({ output_text: reply });
  });
  for (const [task, prompt] of [
    ["sentence", "句子主干"], ["polish", "scores"], ["diagnose", "错题分布"], ["conversation", "hint"],
  ]) {
    const context = "Current lesson context";
    const input = task === "diagnose" ? '{"completed":3}' : "The survey found a change.";
    const response = await call("ai", "POST", { task, context, input, depth: task === "polish" ? "deep" : "fast" });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).text, reply);
    assert.equal(sent.model, task === "polish" ? "review-model" : "daily-model");
    assert.ok(sent.input[0].content.includes(prompt));
    assert.ok(sent.input[1].content.includes(context));
    assert.equal(sent.input.at(-1).content, input);
    assert.equal(sent.store, false);
  }
});

test("invalid input, missing vault and upstream errors are actionable and contain no credentials", async (t) => {
  const { call, env } = fixture();
  assert.equal(
    (await call("coach", "POST", { task: "whatever", input: "a" })).status,
    400,
  );
  assert.equal(
    (await call("progress/x", "PUT", { value: "x".repeat(150000) })).status,
    413,
  );
  const key = env.AI_VAULT_KEY;
  env.AI_VAULT_KEY = "";
  assert.equal(
    (await call("ai/settings", "PUT", { provider: "ark", apiKey: "test-key" }))
      .status,
    503,
  );
  env.AI_VAULT_KEY = key;
  await call("ai/settings", "PUT", { provider: "ark", apiKey: "test-key" });
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("test-key", { status: 429 }),
  );
  const response = await call("ai/test", "POST", { provider: "ark" });
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), {
    error: "upstream_limit",
    providerStatus: 429,
    provider: "ark",
    model: "doubao-seed-2-1-lite-260915",
  });
});

test("model diagnostics distinguish billing, permissions, errors, timeouts and a usable correction", async (t) => {
  const { call } = fixture(),
    provider = "openai",
    model = "test-daily",
    deepModel = "test-deep";
  await call("ai/settings", "PUT", {
    provider,
    model,
    deepModel,
    apiKey: "fictional-key-for-test",
  });
  let reply;
  const calls = [];
  t.mock.method(globalThis, "fetch", async (req) => {
    assert.equal(req.redirect, "manual");
    calls.push((await req.json()).model);
    if (reply instanceof Error) throw reply;
    return reply;
  });
  for (const [status, upstream, expected] of [
    [401, "invalid_api_key", "upstream_auth"],
    [403, "permission_denied", "upstream_permission"],
    [403, "unsupported_country_region_territory", "upstream_region"],
    [404, "model_not_found", "upstream_model"],
    [429, "insufficient_quota", "upstream_quota"],
    [429, "rate_limit_exceeded", "upstream_limit"],
    [500, "internal_error", "upstream_service"],
  ]) {
    reply = Response.json(
      {
        error: {
          code: upstream,
          message: "PRIVATE detail fictional-key-for-test",
        },
      },
      { status },
    );
    const response = await call("ai/test", "POST", { provider, depth: "deep" });
    assert.deepEqual(await response.json(), {
      error: expected,
      providerStatus: status,
      provider,
      model: deepModel,
    });
    assert.equal(calls.at(-1), deepModel);
  }
  const networkFailure = (code) =>
    new TypeError("private transport details", {
      cause: Object.assign(new Error("private socket details"), { code }),
    });
  for (const [error, expected, reason] of [
    [networkFailure("ECONNRESET"), "provider_unreachable", "connection_reset"],
    [networkFailure("ENOTFOUND"), "provider_unreachable", "dns"],
    [networkFailure("CERT_HAS_EXPIRED"), "provider_unreachable", "tls"],
    [
      networkFailure("PRIVATE_ADAPTER_FAULT"),
      "provider_unreachable",
      "network",
    ],
    [
      new DOMException("private timeout", "TimeoutError"),
      "upstream_timeout",
      "timeout",
    ],
  ]) {
    reply = error;
    for (const [depth, expectedModel] of [
      ["daily", model],
      ["deep", deepModel],
    ]) {
      const previousCalls = calls.length;
      const result = await (
        await call("ai/test", "POST", { provider, depth })
      ).json();
      assert.equal(calls.length, previousCalls + 1);
      assert.equal(result.error, expected);
      assert.equal(result.model, expectedModel);
      assert.equal(result.provider, provider);
      assert.equal(result.stage, "response_headers");
      assert.equal(result.reason, reason);
      assert.doesNotMatch(
        JSON.stringify(result),
        /private|fictional-key|ECONNRESET|ENOTFOUND|CERT_HAS_EXPIRED/i,
      );
    }
  }
  reply = new Response(
    new ReadableStream({
      start(controller) {
        controller.error(networkFailure("ECONNRESET"));
      },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
  const previousCalls = calls.length;
  const brokenBody = await (await call("ai/test", "POST", { provider })).json();
  assert.equal(calls.length, previousCalls + 1);
  assert.equal(brokenBody.stage, "response_body");
  assert.equal(brokenBody.reason, "connection_reset");
  assert.doesNotMatch(JSON.stringify(brokenBody), /private|fictional-key/);
  reply = new Response("<html>private upstream page</html>", { status: 200 });
  const invalid = await (await call("ai/test", "POST", { provider })).json();
  assert.equal(invalid.error, "invalid_provider_response");
  assert.doesNotMatch(JSON.stringify(invalid), /private/);
  reply = Response.json({ output_text: "goes" });
  assert.equal(
    (await (await call("ai/test", "POST", { provider })).json()).error,
    "unexpected_test_response",
  );
  reply = Response.json({
    output_text: "She goes to work on Mondays. 主语为第三人称单数。",
  });
  assert.match(
    (await (await call("ai/test", "POST", { provider, depth: "deep" })).json())
      .text,
    /She goes/,
  );
});

test("a misplaced provider credential is rejected before storage or transmission, including legacy encrypted settings", async (t) => {
  const { call, sql, env } = fixture();
  const auth = "sk-proj-fictional-fixture-only";
  const fetcher = t.mock.method(globalThis, "fetch", () => {
    throw Error("unexpected transmission");
  });
  for (const [value, code] of [
    [auth, "provider_key_mismatch"],
    ["example\\", "invalid_api_key"],
    ["example ", "invalid_api_key"],
  ]) {
    const response = await call("ai/settings", "PUT", {
      provider: "ark",
      apiKey: value,
    });
    assert.equal((await response.json()).error, code);
  }
  assert.equal(sql.prepare("SELECT count(*) AS n FROM ai_config").get().n, 0);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey(
    "raw",
    Buffer.from(env.AI_VAULT_KEY, "base64"),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const associated = new TextEncoder().encode(JSON.stringify(["alice", "ark"]));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: associated },
    key,
    new TextEncoder().encode(auth),
  );
  const sealed =
    Buffer.from(iv).toString("base64") +
    "." +
    Buffer.from(ciphertext).toString("base64");
  sql
    .prepare(
      "INSERT INTO ai_config(owner,provider,model,secret) VALUES (?,?,?,?)",
    )
    .run("alice", "ark", "demo-model", sealed);
  assert.equal(
    (await (await call("ai/test", "POST", { provider: "ark" })).json()).error,
    "provider_key_mismatch",
  );
  assert.equal(fetcher.mock.callCount(), 0);
});
test("network diagnostics post anonymously to the fixed Responses endpoint and retry one transport failure", async (t) => {
  const { call } = fixture(),
    answers = [];
  const probe = () => call("ai/network", "POST", undefined);
  const traffic = t.mock.method(globalThis, "fetch", async (req) => {
    assert.equal(req.url, "https://api.openai.com/v1/responses");
    assert.equal(req.method, "POST");
    assert.deepEqual(
      [...new Headers(req.headers)],
      [
        ["accept", "application/json"],
        ["content-type", "application/json"],
      ],
    );
    assert.equal(await req.text(), "{}");
    assert.equal(req.redirect, "manual");
    assert.ok(req.signal instanceof AbortSignal);
    const next = answers.shift();
    if (next instanceof Error) throw next;
    return next;
  });
  assert.equal((await call("ai/network", "POST", undefined, "")).status, 401);
  assert.equal(traffic.mock.callCount(), 0);
  const authChallenge = () =>
    Response.json({ error: { code: "missing_api_key" } }, { status: 401 });
  answers.push(authChallenge());
  assert.deepEqual(await (await probe()).json(), {
    provider: "openai",
    providerStatus: 401,
    reachable: true,
    attempts: 1,
  });
  answers.push(
    new TypeError("private transport details", {
      cause: Object.assign(new Error(), { code: "ECONNRESET" }),
    }),
    authChallenge(),
  );
  assert.deepEqual(await (await probe()).json(), {
    provider: "openai",
    providerStatus: 401,
    reachable: true,
    attempts: 2,
  });
  answers.push(
    Response.json(
      {
        error: {
          code: "unsupported_country_region_territory",
          message: "private upstream details",
        },
      },
      { status: 403 },
    ),
  );
  const region = await (await probe()).json();
  assert.equal(region.provider, "openai");
  assert.equal(region.providerStatus, 403);
  assert.equal(region.error, "upstream_region");
  assert.doesNotMatch(JSON.stringify(region), /private/);
  answers.push(
    new Response("<html>private gateway details</html>", { status: 403 }),
  );
  const gateway = await (await probe()).json();
  assert.equal(gateway.provider, "openai");
  assert.equal(gateway.providerStatus, 403);
  assert.equal(gateway.error, "probe_gateway");
  assert.doesNotMatch(JSON.stringify(gateway), /private/);
  answers.push(
    new DOMException("private timeout", "TimeoutError"),
    new DOMException("private timeout", "TimeoutError"),
  );
  const timeout = await (await probe()).json();
  assert.equal(timeout.provider, "openai");
  assert.equal(timeout.error, "upstream_timeout");
  assert.equal(timeout.stage, "response_headers");
  assert.equal(timeout.reason, "timeout");
  assert.equal(timeout.attempts, 2);
  assert.doesNotMatch(JSON.stringify(timeout), /private/);
  assert.equal(traffic.mock.callCount(), 7);
});

test("anonymous probes and authenticated requests reject every redirect without following or retrying", async (t) => {
  const { call } = fixture();
  await call("ai/settings", "PUT", {
    provider: "openai",
    apiKey: "fictional-redirect-key",
  });
  let status;
  const traffic = t.mock.method(globalThis, "fetch", async (request) => {
    assert.equal(request.redirect, "manual");
    assert.equal(request.url, "https://api.openai.com/v1/responses");
    return new Response(null, {
      status,
      headers: { Location: "https://private.invalid/location" },
    });
  });
  for (status of [300, 301, 302, 303, 304, 307, 308]) {
    for (const route of ["ai/network", "ai/test"]) {
      const before = traffic.mock.callCount();
      const response = await call(route, "POST", { provider: "openai" });
      const data = await response.json();
      assert.equal(response.status, 502);
      assert.equal(data.error, "upstream_redirect");
      assert.equal(data.stage, "response_headers");
      assert.equal(data.reason, "redirect");
      assert.equal(data.providerStatus, status);
      assert.equal(traffic.mock.callCount(), before + 1);
      assert.doesNotMatch(
        JSON.stringify(data),
        /private|fictional-redirect-key/,
      );
    }
  }
});

test("unsupported request initialization is reported before reaching the provider", async (t) => {
  const { call } = fixture();
  const provider = "openai";
  await call("ai/settings", "PUT", { provider, apiKey: "fictional-setup-key" });
  const NativeRequest = globalThis.Request;
  t.mock.method(
    globalThis,
    "Request",
    class extends NativeRequest {
      constructor(input, init) {
        super(input, init);
        if (this.url === "https://api.openai.com/v1/responses")
          throw new TypeError("private runtime error");
      }
    },
  );
  const fetcher = t.mock.method(globalThis, "fetch", () => {
    throw new Error("unexpected transmission");
  });
  for (const path of ["ai/network", "ai/test"]) {
    const response = await call(path, "POST", { provider });
    const data = await response.json();
    assert.equal(response.status, 502);
    assert.equal(data.stage, "request_setup");
    assert.doesNotMatch(JSON.stringify(data), /private|fictional-setup-key/);
  }
  assert.equal(fetcher.mock.callCount(), 0);
});
