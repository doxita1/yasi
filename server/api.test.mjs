import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fixture } from "./test-fixture.mjs";
import { seal, unseal } from "./api-shared.js";
import { AI_MODEL_OPTIONS } from "../public/ai-model-options.js";
import { blindInputLimit } from "../public/blind-progress.js";
import { listeningSets } from "../public/input-listening.js";
import { tedSentences } from "../public/ted-segments.js";

test("unexpected API failures log the method, pathname and error message and return a generic 503", async (t) => {
  const { call, env } = fixture();
  const message = "D1_ERROR: too many terms in compound SELECT: SQLITE_ERROR";
  const log = t.mock.method(console, "error", () => {});
  t.mock.method(env.DB, "prepare", () => { throw new Error(message); });

  const response = await call("progress/profile?private=query", "PUT", { value: { note: "private note" } }, "alice", {
    cookie: "private-cookie",
    "oai-authenticated-user-email": "private@example.test",
  });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "service_unavailable" });
  assert.deepEqual(log.mock.calls.map((call) => call.arguments), [
    ["[api]", "PUT", "/api/progress/profile", message],
  ]);
});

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

test("blind attempts merge concurrent cue grades and retain the latest cursor on stale retries", async () => {
  const { call } = fixture();
  const key = "attempt.blind:listening/set-1";
  const put = async (currentIndex, updatedAt, sentences) => {
    const response = await call("progress/" + encodeURIComponent(key), "PUT", {
      value: { sentenceCount: 2, currentIndex, updatedAt, sentences, accuracy: 0, completed: false },
    });
    assert.equal(response.status, 200);
    return (await response.json()).value;
  };
  const at = minute => `2026-02-01T12:0${minute}:00.000Z`;
  const first = { typed: "I listen", matched: 2, totalRefWords: 5, updatedAt: at(1) };
  const second = { typed: "Yes", matched: 1, totalRefWords: 1, updatedAt: at(2) };
  const corrected = { ...first, typed: "I listen to the guide", matched: 5, updatedAt: at(3) };
  await Promise.all([put(0, at(1), { 0: first }), put(1, at(2), { 1: second })]);
  const state = (await (await call("state")).json()).progress[key];
  assert.equal(state.currentIndex, 1);
  assert.deepEqual(state.sentences, { 0: first, 1: second });
  assert.deepEqual(state.completedIndices, [0, 1]);
  assert.deepEqual([state.matched, state.totalRefWords, state.accuracy, state.completed], [3, 6, 50, true]);
  await put(0, at(3), { 0: corrected });
  const cursorOnly = await put(1, at(4), { 0: first });
  assert.deepEqual(cursorOnly.sentences, { 0: corrected, 1: second });
  assert.deepEqual([cursorOnly.currentIndex, cursorOnly.accuracy, cursorOnly.completed], [1, 100, true]);
  assert.deepEqual(await put(0, at(3), { 0: corrected }), cursorOnly);
});

test("full blind attempts fit the progress and completion API bodies even for JSON-escaped answers", async () => {
  const { call } = fixture();
  const updatedAt = "2026-02-01T12:00:00.000Z";
  for (const set of listeningSets) {
    const lines = set.turns.flatMap(([, text]) => tedSentences(text));
    const id = "blind:listening/" + set.id;
    const sentences = Object.fromEntries(lines.map((text, index) => {
      const limit = blindInputLimit(text, lines.length);
      assert.ok(limit > text.length);
      return [index, { typed: "\u0001".repeat(limit), matched: 0, totalRefWords: 10, updatedAt }];
    }));
    const value = { id, sentences, currentIndex: 0, sentenceCount: lines.length, updatedAt, completed: true,
      completedIndices: lines.map((_, i) => i), accuracy: 0, matched: 0, totalRefWords: lines.length * 10,
      activity: { "2026-02-01": 0 }, studyDate: "2026-02-01" };
    assert.equal((await call("progress/" + encodeURIComponent("attempt." + id), "PUT", { value })).status, 200, set.id);
    assert.equal((await call("attempts", "POST", value)).status, 200, set.id);
  }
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

test("0005 rebuilds a populated 0004 database and preserves ciphertext and endpoints on reapplication", async () => {
  const db = new DatabaseSync(":memory:");
  const migrate = (name) => db.exec("BEGIN;\n" +
    readFileSync(new URL("../drizzle/" + name + ".sql", import.meta.url), "utf8") + "\nCOMMIT;");
  const vault = { AI_VAULT_KEY: Buffer.alloc(32, 7).toString("base64") };
  const secret = await seal(vault, "alice", "openai", "wave22-fixture-key");
  try {
    for (const name of ["0000_learning", "0001_deep_model", "0002_notifications", "0003_ai_model_options", "0004_multi_accounts"])
      migrate(name);
    db.prepare("INSERT INTO ai_config(owner,provider,model,deep_model,secret,reasoning_effort,fast_mode) VALUES(?,?,?,?,?,?,?)")
      .run("alice", "openai", "daily-id", "deep-id", secret, "xhigh", 1);
    db.exec("INSERT INTO ai_config(owner,provider,model) VALUES ('alice','ark','ep-legacy'),('bob','openai','other-model')");
    db.exec("INSERT INTO ai_selection VALUES ('alice','openai')");
    const before = db.prepare("SELECT * FROM ai_config ORDER BY owner,provider").all();
    for (const endpoint of [null, "https://gateway.example/v1"]) {
      migrate("0005_ai_provider_base_url");
      const after = db.prepare("SELECT * FROM ai_config ORDER BY owner,provider").all();
      assert.deepEqual(after.map((row) => ({ ...row })), before.map((row) => ({
        ...row, base_url: row.secret ? endpoint : null,
      })));
      assert.equal(await unseal(vault, "alice", "openai", after[1].secret), "wave22-fixture-key");
      assert.equal(db.prepare("SELECT provider FROM ai_selection WHERE owner='alice'").get().provider, "openai");
      db.exec("UPDATE ai_config SET base_url='https://gateway.example/v1' WHERE secret IS NOT NULL");
    }
    assert.throws(() => db.exec("UPDATE ai_config SET fast_mode=2"), /CHECK/);
    assert.throws(() => db.exec("UPDATE ai_config SET reasoning_effort='invalid'"), /CHECK/);
  } finally {
    db.close();
  }
});

test("settings list provider capabilities and preserve ciphertext and both old and new client preferences", async () => {
  const { call, sql } = fixture();
  const settings = await (await call("ai/settings")).json();
  assert.equal(settings.depth, null);
  const initial = settings.providers;
  assert.deepEqual(Object.keys(initial), [
    "openai", "anthropic", "gemini", "xai", "ark", "deepseek", "qwen",
    "zhipu", "moonshot", "minimax", "siliconflow", "openrouter", "groq", "custom",
  ]);
  for (const pref of Object.values(initial)) {
    assert.equal(pref.baseUrl, "");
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

test("settings validate, retain and clear provider URLs independently for each account and model", async () => {
  const { call, sql, env } = fixture();
  env.AI_TRANSPORT = { resolve: async () => ["8.8.8.8"] };
  const put = (provider, fields) => call("ai/settings", "PUT", { provider, ...fields });
  const secret = () => sql.prepare("SELECT secret FROM ai_config WHERE provider='openrouter'").get().secret;
  const baseUrl = "https://gateway.example/v1";
  const response = await put("openrouter", { baseUrl, model: "openrouter/free", apiKey: "sk-or-v1-test-key" });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).providers.openrouter.baseUrl, baseUrl);
  const encrypted = secret();
  assert.equal((await (await put("openrouter", { deepModel: "meta-llama/model:free" })).json()).providers.openrouter.baseUrl, baseUrl);
  assert.equal((await (await call("ai/settings", "GET", undefined, "bob")).json()).providers.openrouter.baseUrl, "");
  for (const empty of [null, ""]) {
    await put("openrouter", { baseUrl });
    assert.equal((await (await put("openrouter", { baseUrl: empty })).json()).providers.openrouter.baseUrl, "");
    assert.equal(secret(), encrypted);
  }
  for (const provider of ["openrouter", "siliconflow", "groq", "custom"]) {
    assert.equal((await put(provider, { baseUrl, model: "deepseek-ai/DeepSeek-V4-Flash", deepModel: "openrouter/free" })).status, 200);
    assert.deepEqual(await (await put(provider, { model: "model/../v2" })).json(), { error: "invalid_model" });
  }
  assert.deepEqual(await (await put("gemini", { deepModel: "namespace/model" })).json(), { error: "invalid_model" });
  assert.equal((await put("custom", { baseUrl: null, clearKey: true })).status, 200);
  const missing = await put("custom", { apiKey: "custom-test-credential" });
  assert.equal(missing.status, 400);
  assert.equal((await missing.json()).error, "invalid_base_url");
  const unavailable = await call("ai/test", "POST", { provider: "custom" });
  assert.equal(unavailable.status, 409);
  assert.equal((await unavailable.json()).error, "base_url_required");
  await put("custom", { baseUrl });
  assert.equal((await (await put("custom", { apiKey: "custom-test-credential" })).json()).providers.custom.configured, true);
  const invalid = await put("custom", { baseUrl: "http://localhost" });
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error, "invalid_base_url");
  assert.equal((await (await call("ai/settings")).json()).providers.custom.baseUrl, baseUrl);
});

test("rotating a custom key cannot overwrite another device's endpoint, selection or depth", async () => {
  const { call, env, sql } = fixture();
  const gateway = "https://old.example/v1", replacement = "https://new.example/v1";
  env.AI_TRANSPORT = { resolve: async () => ["8.8.8.8"] };
  await call("ai/settings", "PUT", { provider: "custom", baseUrl: gateway, apiKey: "existing-key" });
  const readSecret = () => sql.prepare("SELECT secret FROM ai_config WHERE provider='custom'").get().secret;
  const before = readSecret();
  const started = Promise.withResolvers(), resume = Promise.withResolvers();
  env.AI_TRANSPORT.resolve = async host => {
    if (host === "old.example") {
      started.resolve();
      await resume.promise;
    }
    return ["8.8.8.8"];
  };
  const rotating = call("ai/settings", "PUT", { provider: "custom", apiKey: "replacement-key", depth: "deep" });
  await started.promise;
  try {
    await call("ai/settings", "PUT", { provider: "custom", baseUrl: replacement });
    await call("ai/settings", "PUT", { provider: "openai", depth: "daily" });
  } finally {
    resume.resolve();
  }
  const result = await rotating;
  assert.equal(result.status, 409);
  assert.deepEqual(await result.json(), { error: "provider_settings_changed" });
  const settings = await (await call("ai/settings")).json();
  assert.deepEqual([settings.provider, settings.depth, settings.providers.custom.baseUrl], ["openai", "daily", replacement]);
  assert.equal(readSecret(), before);
});

test("the account-selected provider and deep model reach the native endpoint for all fourteen operators", async () => {
  const { env, call } = fixture();
  const text = "Useful feedback.";
  const calls = [];
  env.AI_TRANSPORT = {
    resolve: async () => ["1.1.1.1"],
    async fetch(request) {
      calls.push(request);
      if (request.headers.has("x-goog-api-key"))
        return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
      if (request.headers.has("x-api-key"))
        return Response.json({ content: [{ type: "text", text }] });
      return Response.json(new URL(request.url).pathname.endsWith("/responses") ? { output_text: text } :
        { choices: [{ message: { content: text } }] });
    },
  };
  for (const [provider, info] of Object.entries(AI_MODEL_OPTIONS)) {
    const apiKey = "fixture-account-key-" + provider;
    const override = provider === "custom" ? { baseUrl: "https://gateway.example/v1" } : {};
    const settings = await call("ai/settings", "PUT", { provider, depth: "deep", apiKey, ...override });
    assert.equal(settings.status, 200, provider);
    const result = await call("coach", "POST", { task: "writing", input: "Please review my draft." });
    assert.equal(result.status, 200);
    const model = info.presets.deep[0];
    assert.deepEqual(await result.json(), { text, model, provider, reasoningEffort: "auto", fastMode: false, serviceTier: null });
    const endpoint = provider === "gemini" ? info.defaultUrl + "/models/" + model + ":generateContent" :
      provider === "custom" ? override.baseUrl + "/chat/completions" : info.defaultUrl;
    assert.equal(calls.at(-1).url, endpoint);
    assert.equal(calls.at(-1).headers.get("authorization") ??
      calls.at(-1).headers.get("x-api-key") ?? calls.at(-1).headers.get("x-goog-api-key"),
      ["gemini", "anthropic"].includes(provider) ? apiKey : "Bearer " + apiKey);
  }
  assert.equal(calls.length, 14);
});

test("network probes accept an empty stream or an explicit built-in provider without account credentials", async () => {
  const { env, call } = fixture();
  const urls = [];
  env.AI_TRANSPORT = {
    async fetch(request) {
      urls.push(request.url);
      for (const header of ["authorization", "x-api-key", "x-goog-api-key"]) assert.equal(request.headers.get(header), null);
      return Response.json({ error: { type: "authentication_error" } }, { status: 401 });
    },
  };
  for (const [payload, provider] of [[new Blob([]), "openai"], [{}, "openai"], [{ provider: "anthropic" }, "anthropic"]]) {
    const response = await call("ai/network", "POST", payload);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { reachable: true, provider, providerStatus: 401, attempts: 1 });
    assert.equal(urls.at(-1), AI_MODEL_OPTIONS[provider].defaultUrl);
  }
  for (const id of ["missing", null, "custom"]) assert.equal((await call("ai/network", "POST", { provider: id })).status, 400);
  assert.equal(urls.length, 3);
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
  for (const [preset, task, expected] of [
    ["task2-plan", "polish", "反驳角度"],
    ["task1-trends", "polish", "三组最值得比较的特征"],
    ["reading-syntax", "sentence", "同义替换"],
    ["speaking-story", "conversation", "约两分钟"],
    ["writing-upgrade", "polish", "逐句对照"],
    ["mistake-review", "diagnose", "逐字引用给定原文的证据"],
  ]) {
    const input = "This is my own material for " + preset;
    const response = await call("ai", "POST", { task, preset, input });
    assert.equal(response.status, 200);
    assert.equal(sent.input[0].role, "system");
    assert.ok(sent.input[0].content.includes(expected));
    assert.ok(sent.input[0].content.includes('"sections"'));
    assert.equal(sent.input.at(-1).content, input);
  }
  for (const [task, preset] of [
    ["polish", "unlisted-preset"], ["polish", "speaking-story"], ["sentence", null],
  ]) {
    const response = await call("ai", "POST", { task, preset, input: "My own material." });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, "unknown_preset");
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
