import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createHash, pbkdf2Sync } from "node:crypto";
import { fixture } from "./test-fixture.mjs";
import { seal, unseal } from "./api-shared.js";

const registration = {
  username: "mira.study", displayName: "米拉", password: "a test password", avatarColor: "sage",
};

// Each client holds its own browser cookie. Only the platform fixture supplies the host identity.
function client(call, host = "alice") {
  let cookie = "";
  async function request(path, method = "GET", data, headers = {}) {
    const response = await call(path, method, data, host, { cookie, ...headers });
    const next = response.headers.getSetCookie().find((item) => item.startsWith("yasi_acct_vault="));
    if (next) cookie = next.split(";")[0];
    return response;
  }
  async function json(path, method, data, status = 200) {
    const response = await request(path, method, data);
    const result = await response.json();
    assert.equal(response.status, status, `${method || "GET"} ${path}: ${result.error || response.status}`);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    return result;
  }
  return { request, json, get cookie() { return cookie; } };
}

async function expectError(request, status, code) {
  const response = await request;
  assert.equal(response.status, status);
  assert.equal((await response.json()).error, code);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
}

function ids(session) {
  return session.accounts.map((account) => account.id);
}

test("0004 can run twice over populated legacy tables, including owner-bound ciphertext", async () => {
  const migration = (name) => readFileSync(new URL("../drizzle/" + name + ".sql", import.meta.url), "utf8");
  const db = new DatabaseSync(":memory:");
  const vault = { AI_VAULT_KEY: Buffer.alloc(32, 9).toString("base64") };
  try {
    for (const name of ["0000_learning", "0001_deep_model", "0002_notifications", "0003_ai_model_options"])
      db.exec(migration(name));
    const tables = db.prepare("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name").all().map((r) => r.name);
    assert.equal(tables.length, 9);
    const secret = await seal(vault, "alice", "openai", "existing fixture key");
    db.exec(`
      INSERT INTO progress VALUES('alice','week','2');
      INSERT INTO attempts VALUES('alice','one','{"correct":true}','2026-01-01');
      INSERT INTO drafts VALUES('alice','essay','working draft',2,'2026-01-01');
      INSERT INTO draft_conflicts VALUES('alice','essay','copy','earlier draft',1,'2026-01-01');
      INSERT INTO recordings VALUES('alice','voice','audio/webm',5,'2026-01-01','legacy-object');
      INSERT INTO ai_selection VALUES('alice','openai');
      INSERT INTO notification_config(owner,sections_json,updated_at) VALUES('alice','["daily"]','2026-01-01');
      INSERT INTO notification_logs(id,owner,sent_at,channel,status,subject) VALUES('log','alice','2026-01-01','resend','sent','daily');
    `);
    db.prepare("INSERT INTO ai_config(owner,provider,model,secret) VALUES('alice','openai','custom',?)").run(secret);
    const snapshot = () => tables.map((name) => db.prepare("SELECT * FROM " + name).all());
    const before = snapshot();
    for (let i = 0; i < 2; i++) {
      db.exec(migration("0004_multi_accounts"));
      assert.deepEqual(snapshot(), before);
    }
    assert.deepEqual(db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT IN (" +
      tables.map(() => "?").join(",") + ") ORDER BY name").all(...tables).map((row) => row.name),
    ["account_profiles", "account_sessions", "local_accounts"]);
    assert.deepEqual(db.prepare("PRAGMA index_info(account_sessions_account_idx)").all().map((row) => row.name),
      ["account_id", "expires_at"]);
    const config = db.prepare("SELECT owner,provider,secret FROM ai_config").get();
    assert.equal(await unseal(vault, config.owner, config.provider, config.secret), "existing fixture key");
  } finally {
    db.close();
  }
});

test("registration normalizes names and securely stores verifiable 100000-round password hashes", async (t) => {
  const { call, sql } = fixture();
  const pc = client(call);
  const result = await pc.request("accounts/register", "POST", { ...registration, username: "MIRA.Study" });
  assert.equal(result.status, 201);
  const session = await result.json();
  assert.equal(session.authenticated, true);
  assert.equal(session.hostUserId, "alice");
  assert.equal(session.userId, "local:" + session.activeAccountId);
  assert.deepEqual(ids(session), ["primary", session.activeAccountId]);
  assert.deepEqual(session.accounts.map(({ displayName, username }) => [displayName, username]),
    [["主账号", null], [registration.displayName, registration.username]]);
  const attributes = result.headers.getSetCookie()[0].split(/;\s*/).slice(1);
  for (const attr of ["HttpOnly", "SameSite=Lax", "Path=/", "Max-Age=7776000", "Secure"])
    assert.ok(attributes.includes(attr), attr);
  const hash = sql.prepare("SELECT password_hash FROM local_accounts").get().password_hash;
  const [algorithm, iterations, salt, output] = hash.split("$");
  assert.equal(algorithm, "pbkdf2-sha256");
  assert.equal(iterations, "100000");
  assert.equal(Buffer.from(salt, "base64url").length, 16);
  assert.equal(output, pbkdf2Sync(registration.password, Buffer.from(salt, "base64url"), 100000, 32, "sha256").toString("base64url"));
  const sessionRow = sql.prepare("SELECT * FROM account_sessions").get();
  assert.equal(Date.parse(sessionRow.expires_at) - Date.parse(sessionRow.created_at), 7776000 * 1000);
  const token = pc.cookie.split(".").at(-1);
  assert.equal(Buffer.from(token, "base64url").length, 32);
  assert.equal(sessionRow.token_hash, createHash("sha256").update(token).digest("hex"));
  assert.ok(!pc.cookie.includes(sessionRow.token_hash));
  assert.ok(!JSON.stringify(session).includes(hash));
  await expectError(pc.request("accounts/register", "POST", registration), 409, "username_taken");
  const derive = t.mock.method(crypto.subtle, "deriveBits");
  for (const username of [registration.username, "missing.user"]) {
    const previousCount = derive.mock.callCount();
    await expectError(pc.request("accounts/login", "POST", { username, password: "incorrect" }), 401, "invalid_credentials");
    assert.equal(derive.mock.callCount(), previousCount + 1);
    const kdf = derive.mock.calls.at(-1).arguments[0];
    assert.equal(kdf.iterations, 100000);
    assert.equal(kdf.name, "PBKDF2");
    assert.equal(typeof kdf.hash === "string" ? kdf.hash : kdf.hash.name, "SHA-256");
  }
});

test("account management rejects visitors without credentials and applies the existing write origin guard", async () => {
  const { call } = fixture();
  const endpoints = [
    ["accounts", "GET"], ["accounts/register", "POST"], ["accounts/login", "POST"],
    ["accounts/switch", "POST"], ["accounts/logout", "POST"], ["accounts/profile", "PUT"],
    ["accounts/password", "PUT"],
  ];
  for (const [path, method] of endpoints) {
    const data = method === "GET" ? undefined : {};
    await expectError(call(path, method, data, ""), 401, "sign_in_required");
    if (data) await expectError(call(path, method, data, "alice", { origin: "https://other.example" }), 403, "cross_origin");
  }
  const pc = client(call);
  for (const fields of [{ username: "x" }, { username: "abc+" }, { displayName: "" }, { displayName: "A".repeat(33) },
    { password: "12345" }, { password: "A".repeat(129) }, { avatarColor: "unsupported" }])
    assert.equal((await pc.request("accounts/register", "POST", { ...registration, ...fields })).status, 400);
});

test("public visitors authenticate independently, switch isolated owners and return to guest on last logout", async () => {
  const { call, sql } = fixture();
  const visitor = client(call, ""), otherDevice = client(call, "");
  const guest = { authenticated: false };
  const checkProtectedRoutes = async () => {
    for (const [path, method] of [["state", "GET"], ["progress/lesson", "PUT"], ["attempts", "POST"],
      ["drafts/essay", "PUT"], ["audio/memo", "GET"], ["ai/settings", "GET"], ["notifications/config", "GET"]])
      await expectError(visitor.request(path, method), 401, "sign_in_required");
    assert.deepEqual(await visitor.json("session"), guest);
  };
  await checkProtectedRoutes();
  for (const action of ["register", "login"])
    await expectError(visitor.request("accounts/" + action, "POST", registration, { origin: "https://other.example" }), 403, "cross_origin");
  const a = await visitor.json("accounts/register", "POST", registration, 201);
  assert.equal(a.hostUserId, null);
  assert.equal(a.userId, "local:" + a.activeAccountId);
  assert.deepEqual(ids(a), [a.activeAccountId]);
  assert.equal(sql.prepare("SELECT created_by_host FROM local_accounts").get().created_by_host, null);
  await visitor.json("progress/lesson", "PUT", { value: "first" });
  await visitor.json("audio/memo", "POST", new Blob(["first voice"], { type: "audio/webm" }), 201);
  await visitor.json("ai/settings", "PUT", { provider: "openai", apiKey: "first-personal-key", model: "custom-a" });
  await visitor.json("accounts/profile", "PUT", { displayName: "甲", avatarColor: "blue" });
  const newPassword = "a new test password";
  await visitor.json("accounts/password", "PUT", { currentPassword: registration.password, newPassword });
  await otherDevice.json("accounts/login", "POST", { username: registration.username, password: newPassword });
  assert.equal((await otherDevice.json("state")).progress.lesson, "first");
  const b = await visitor.json("accounts/register", "POST", { ...registration, username: "public-b" }, 201);
  assert.deepEqual(ids(b), [a.activeAccountId, b.activeAccountId]);
  assert.deepEqual(await visitor.json("accounts"), b);
  await expectError(visitor.request("accounts/switch", "POST", { accountId: "primary" }), 401, "sign_in_required");
  const fresh = await visitor.json("state");
  assert.deepEqual(fresh.progress, {});
  assert.deepEqual(fresh.audio, []);
  assert.equal(fresh.settings.providers.openai.configured, false);
  const restored = await visitor.json("accounts/switch", "POST", { accountId: a.activeAccountId });
  assert.equal(restored.userId, a.userId);
  assert.equal(restored.accounts[0].displayName, "甲");
  assert.equal(await (await visitor.request("audio/memo")).text(), "first voice");
  assert.equal((await visitor.json("state")).settings.providers.openai.model, "custom-a");
  const remaining = await visitor.json("accounts/logout", "POST", { accountId: a.activeAccountId });
  assert.equal(remaining.activeAccountId, b.activeAccountId);
  const result = await visitor.request("accounts/logout", "POST", { accountId: b.activeAccountId });
  assert.deepEqual(await result.json(), { ...guest, userId: null, hostUserId: null, activeAccountId: null, accounts: [] });
  assert.match(result.headers.get("set-cookie"), /^yasi_acct_vault=;.*Max-Age=0/);
  await checkProtectedRoutes();
  assert.equal((await otherDevice.json("session")).userId, a.userId);
});

test("public requests ignore unverified account selectors, expired sessions and unknown vault tokens", async () => {
  const { call, sql } = fixture();
  const host = client(call);
  const local = await host.json("accounts/register", "POST", registration, 201);
  await host.json("accounts/switch", "POST", { accountId: "primary" });
  // The gateway signs out, while the independently authenticated vault remains.
  const publicSession = await (await call("session", "GET", undefined, "", {cookie: host.cookie})).json();
  assert.deepEqual(ids(publicSession), [local.activeAccountId]);
  assert.equal(publicSession.userId, local.userId);
  sql.prepare("UPDATE account_sessions SET expires_at='2000-01-01T00:00:00Z'").run();
  for (const cookie of [host.cookie, "yasi_acct_vault=" + local.activeAccountId + "." + "a".repeat(43)]) {
    const headers = { cookie, "X-Yasi-Account": local.userId };
    assert.deepEqual(await (await call("session", "GET", undefined, "", headers)).json(), { authenticated: false });
    await expectError(call("state", "GET", undefined, "", headers), 401, "sign_in_required");
  }
});

test("same identifiers store separate progress, attempts, drafts, audio and AI keys across hosts and accounts", async () => {
  const { call, env, sql } = fixture();
  const pc = client(call), phone = client(call, "bob");
  const register = (c, fields) => c.json("accounts/register", "POST", { ...registration, ...fields }, 201);
  const switchTo = (c, accountId) => c.json("accounts/switch", "POST", { accountId });
  async function write(c, label) {
    await c.json("progress/lesson", "PUT", { value: label });
    await c.json("attempts", "POST", { id: "one", label });
    await c.json("drafts/essay", "PUT", { text: label, revision: 0 });
    await c.json("audio/memo", "POST", new Blob([label], { type: "audio/webm" }), 201);
    await c.json("ai/settings", "PUT", { provider: "openai", apiKey: "test-secret-" + label, model: label });
  }
  async function verify(c, label, owner) {
    const state = await c.json("state");
    assert.deepEqual(state.progress, { lesson: label });
    assert.deepEqual(state.attempts, [{ id: "one", label }]);
    assert.equal(state.drafts.essay.text, label);
    assert.deepEqual(state.audio.map((meta) => meta.id), ["memo"]);
    assert.equal(await (await c.request("audio/memo")).text(), label);
    assert.equal(state.settings.providers.openai.model, label);
    assert.ok(state.settings.providers.openai.configured);
    const { secret } = sql.prepare("SELECT secret FROM ai_config WHERE owner=? AND provider='openai'").get(owner);
    assert.equal(await unseal(env, owner, "openai", secret), "test-secret-" + label);
  }
  await write(pc, "primary-data");
  const primary = await pc.json("session");
  assert.equal(primary.userId, "alice");
  assert.equal(primary.activeAccountId, "primary");
  const a = await register(pc, {});
  await write(pc, "alpha");
  const b = await register(pc, { username: "study-b", displayName: "柏舟" });
  assert.deepEqual((await pc.json("state")).progress, {});
  await write(pc, "bravo");
  const stale = { "X-Yasi-Account": a.userId };
  await expectError(pc.request("progress/lesson", "PUT", { value: "stale" }, stale), 409, "account_changed");
  for (const [target, label] of [[a, "alpha"], [primary, "primary-data"], [b, "bravo"]]) {
    const switched = await switchTo(pc, target.activeAccountId);
    assert.equal(switched.userId, target.userId);
    assert.equal(ids(switched)[0], "primary");
    assert.deepEqual(new Set(ids(switched)), new Set(["primary", a.activeAccountId, b.activeAccountId]));
    await verify(pc, label, target.userId);
  }
  await expectError(phone.request("accounts/switch", "POST", { accountId: a.activeAccountId }), 401, "session_required");
  const remote = await phone.json("accounts/login", "POST", { username: registration.username, password: registration.password });
  assert.equal(remote.userId, a.userId);
  assert.equal(remote.hostUserId, "bob");
  await verify(phone, "alpha", a.userId);
  assert.equal((await switchTo(phone, "primary")).userId, "bob");
  assert.deepEqual((await phone.json("state")).progress, {});
  assert.deepEqual(await pc.json("accounts"), await pc.json("session"));
});

test("profiles, password rotation, repeat login and targeted logout respect each browser's sessions", async () => {
  const { call, sql } = fixture();
  const pc = client(call), phone = client(call, "bob");
  const primary = await pc.json("accounts/profile", "PUT", { displayName: "我的主账号", avatarColor: "blue" });
  assert.equal(primary.accounts[0].displayName, "我的主账号");
  assert.equal((await phone.json("accounts")).accounts[0].displayName, "主账号");
  const a = await pc.json("accounts/register", "POST", registration, 201);
  await phone.json("accounts/login", "POST", registration);
  const b = await pc.json("accounts/register", "POST", { ...registration, username: "study-b" }, 201);
  const repeat = await pc.json("accounts/login", "POST", registration);
  assert.equal(ids(repeat).length, 3);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM account_sessions WHERE account_id=?").get(a.activeAccountId).n, 2);
  const updated = await pc.json("accounts/profile", "PUT", { displayName: "青岚", avatarColor: "plum" });
  assert.deepEqual(updated.accounts.find((row) => row.id === a.activeAccountId),
    { id: a.activeAccountId, username: registration.username, displayName: "青岚", avatarColor: "plum" });
  assert.equal((await phone.json("session")).accounts[1].displayName, "青岚");
  await expectError(pc.request("accounts/password", "PUT", { currentPassword: "incorrect", newPassword: "updated-password" }),
    401, "invalid_credentials");
  await pc.json("accounts/password", "PUT", { currentPassword: registration.password, newPassword: "updated-password" });
  assert.equal((await pc.json("session")).userId, a.userId);
  assert.deepEqual(ids(await phone.json("session")), ["primary"]);
  await expectError(phone.request("accounts/login", "POST", registration), 401, "invalid_credentials");
  const reauthed = await phone.json("accounts/login", "POST", { ...registration, password: "updated-password" });
  assert.equal(reauthed.activeAccountId, a.activeAccountId);
  const after = await pc.json("accounts/logout", "POST", { accountId: a.activeAccountId });
  assert.deepEqual(ids(after), ["primary", b.activeAccountId]);
  assert.equal(after.activeAccountId, b.activeAccountId);
  assert.equal((await phone.json("session")).activeAccountId, a.activeAccountId);
  await expectError(pc.request("accounts/switch", "POST", { accountId: a.activeAccountId }), 401, "session_required");
  assert.deepEqual(ids(await pc.json("accounts/logout", "POST", { all: true })), ["primary"]);
  assert.equal((await pc.json("session")).userId, "alice");
});

test("a vault holds eight independent sessions, renews switched sessions and drops expired entries", async () => {
  const { call, sql } = fixture();
  const pc = client(call);
  let result;
  for (let i = 0; i < 8; i++)
    result = await pc.json("accounts/register", "POST", { ...registration, username: "learner" + i }, 201);
  assert.equal(ids(result).length, 9);
  await expectError(pc.request("accounts/register", "POST", { ...registration, username: "learner8" }), 409, "account_limit");
  await expectError(pc.request("accounts/register", "POST", { ...registration, username: "learner0" }), 409, "username_taken");
  const empty = await (await pc.request("session", "GET", undefined, { cookie: "yasi_acct_vault=" })).json();
  assert.deepEqual(ids(empty), ["primary"]);
  assert.equal(empty.userId, "alice");
  const missingActive = pc.cookie.replace(/^yasi_acct_vault=[^.]+/, "yasi_acct_vault=unknown");
  const recovered = await (await pc.request("session", "GET", undefined, { cookie: missingActive })).json();
  assert.equal(recovered.activeAccountId, "primary");
  assert.deepEqual(ids(recovered), ids(result));
  const first = result.accounts.find((a) => a.username === "learner0");
  const tomorrow = new Date(Date.now() + 86400000).toISOString();
  sql.prepare("UPDATE account_sessions SET expires_at=?, last_used_at=created_at WHERE account_id=?").run(tomorrow, first.id);
  await pc.json("accounts/switch", "POST", { accountId: first.id });
  const renewed = sql.prepare("SELECT * FROM account_sessions WHERE account_id=?").get(first.id);
  assert.ok(renewed.last_used_at > renewed.created_at);
  assert.ok(Date.parse(renewed.expires_at) > Date.parse(tomorrow));
  sql.prepare("UPDATE account_sessions SET expires_at='2000-01-01T00:00:00Z' WHERE account_id=?").run(first.id);
  const fallback = await pc.json("session");
  assert.equal(fallback.activeAccountId, "primary");
  assert.ok(!ids(fallback).includes(first.id));
  assert.equal(ids(fallback).length, 8);
  await expectError(pc.request("accounts/switch", "POST", { accountId: first.id }), 401, "session_required");
});
