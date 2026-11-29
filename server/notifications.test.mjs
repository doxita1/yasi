import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fixture } from "./test-fixture.mjs";
import worker from "./worker.js";

const root = "notifications";
const key = "re_0123456789_test_notification_abcdefghijklmnop";
const config = {
  enabled: true, channel: "resend", email: "learner@example.com",
  fromEmail: "lessons@example.com", sendTime: "08:30", timezone: "Asia/Shanghai",
  days: [1, 2, 3, 4, 5], sections: ["plan", "dueWords", "dailyPhrase", "weeklySummary"],
  secret: key,
};

async function ok(responsePromise) {
  const response = await responsePromise;
  const result = await response.json();
  assert.equal(response.ok, true, JSON.stringify(result));
  return result;
}

function dispatch(call, token, data = {}, account = "") {
  return call(root + "/dispatch", "POST", data, account, {
    authorization: "Bearer " + token, origin: "https://scheduler.example", "sec-fetch-site": "cross-site",
  });
}

test("0002 upgrades populated installations and can be applied twice", () => {
  const db = new DatabaseSync(":memory:");
  const migration = tag => readFileSync(new URL("../drizzle/" + tag + ".sql", import.meta.url), "utf8");
  try {
    db.exec(migration("0000_learning"));
    db.exec(migration("0001_deep_model"));
    db.exec(`
      INSERT INTO progress VALUES ('a','profile','{}');
      INSERT INTO attempts VALUES ('a','1','{}','yesterday');
      INSERT INTO drafts VALUES ('a','d','draft',1,'yesterday');
      INSERT INTO draft_conflicts VALUES ('a','d','1','conflict',1,'yesterday');
      INSERT INTO recordings VALUES ('a','r','audio/webm',5,'yesterday','object/key');
      INSERT INTO ai_config VALUES ('a','ark','model','sealed','deep');
    `);
    const history = ["progress", "attempts", "drafts", "draft_conflicts", "recordings", "ai_config"];
    const readHistory = () => history.map(table => db.prepare("SELECT * FROM " + table).all());
    const before = readHistory();
    db.exec(migration("0002_notifications"));
    db.exec("INSERT INTO notification_config(owner, sections_json, updated_at) VALUES ('a', '[]', 'now')");
    db.exec(migration("0002_notifications"));
    assert.deepEqual(readHistory(), before);
    const fresh = db.prepare("SELECT * FROM notification_config").get();
    assert.equal(fresh.channel, "resend");
    assert.equal(fresh.enabled, 0);
    assert.equal(fresh.send_time, "08:30");
    assert.equal(fresh.timezone, "Asia/Shanghai");
    assert.deepEqual(JSON.parse(fresh.days_json), [1, 2, 3, 4, 5, 6, 0]);
    assert.equal(db.prepare("SELECT count(*) n FROM notification_logs").get().n, 0);
  } finally {
    db.close();
  }
});

test("notification settings, secrets, token and logs belong to the signed-in account", async () => {
  const { call, sql } = fixture();
  for (const [route, method] of [["", "GET"], ["", "PUT"], ["/preview", "POST"], ["/test", "POST"], ["/token", "POST"]]) {
    assert.equal((await call(root + route, method, method === "GET" ? undefined : {}, "")).status, 401);
  }
  assert.equal((await call(root, "PUT", config, "alice", { origin: "https://elsewhere.example" })).status, 403);
  assert.equal((await call(root + "/preview", "POST", {}, "bob", { "X-Yasi-Account": "alice" })).status, 409);
  const saved = await ok(call(root, "PUT", config));
  assert.equal(saved.config.hasSecret, true);
  assert.ok(!JSON.stringify(saved).includes(key));
  const stored = () => sql.prepare("SELECT secret FROM notification_config WHERE owner='alice'").get().secret;
  const initialCipher = stored();
  assert.match(initialCipher, /^[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/);
  assert.ok(!initialCipher.includes(key));
  await ok(call(root, "PUT", { email: "new@example.com" }));
  assert.equal(stored(), initialCipher);
  const second = await ok(call(root, "GET", undefined, "bob"));
  assert.equal(second.config.hasSecret, false);
  assert.equal(second.config.enabled, false);
  assert.deepEqual(second.logs, []);
  await ok(call(root, "PUT", config, "bob"));
  assert.notEqual(sql.prepare("SELECT secret FROM notification_config WHERE owner='bob'").get().secret, initialCipher);
  sql.prepare("UPDATE notification_config SET secret=? WHERE owner='bob'").run(initialCipher);
  assert.equal((await call(root + "/test", "POST", {}, "bob")).ok, false);
  await ok(call(root, "PUT", { clearSecret: true, enabled: false }));
  assert.equal(stored(), null);
  assert.equal((await ok(call(root))).config.hasSecret, false);
});

test("invalid settings and unsafe Webhook destinations fail before delivery", async () => {
  const { call, env } = fixture();
  let lookups = 0, deliveries = 0;
  env.NOTIFICATION_TRANSPORT = {
    async resolve() { lookups++; return ["1.1.1.1", "10.0.0.3"]; },
    async fetch() { deliveries++; throw new Error("unexpected delivery"); },
  };
  for (const field of [
    {channel: "smtp"}, {email: "not-an-email"}, {fromEmail: "bad@example.com\r\ncc:x"},
    {sendTime: "24:00"}, {sendTime: "8:30"}, {timezone: "Invalid/Zone"},
    {days: [7]}, {days: ["1"]}, {sections: ["madeUp"]}, {secret: "invalid key"},
  ]) {
    assert.equal((await call(root, "PUT", {...config, ...field})).status, 400, Object.keys(field).join());
  }
  for (const address of [
    "http://example.com/hook", "file:///tmp/hook", "https://localhost/hook",
    "https://127.0.0.1/", "https://10.0.1.2/", "https://169.254.169.254/",
    "https://192.168.1.2/", "https://[::1]/", "https://[fd23::1]/",
    "https://[::ffff:7f00:1]/", "https://user:pass@example.com/",
  ]) {
    assert.equal((await call(root, "PUT", { ...config, channel: "webhook", secret: address })).status, 400);
  }
  assert.equal(lookups, 0);
  assert.equal((await call(root, "PUT", { ...config, channel: "webhook", secret: "https://hooks.example.com/secret" })).ok, false);
  assert.ok(lookups > 0);
  assert.equal(deliveries, 0);
});

test("Resend and Webhook tests send the digest, reject redirects and log safe results", async (t) => {
  const { call, env, sql } = fixture();
  const sent = [];
  let status = 200;
  const webhook = "https://hooks.example.com/incoming/secret-for-test";
  const transmit = async (request) => {
    const req = new Request(request);
    assert.equal(req.redirect, "manual");
    sent.push({ url: req.url, headers: req.headers, body: await req.json() });
    return Response.json(status === 200 ? { id: "delivered" } : { message: webhook + key }, {
      status, headers: status === 302 ? { location: "https://other.example" } : {},
    });
  };
  t.mock.method(globalThis, "fetch", transmit);
  let dns = ["1.1.1.1"];
  env.NOTIFICATION_TRANSPORT = { resolve: async () => dns, fetch: transmit };
  await ok(call(root, "PUT", config));
  await ok(call(root + "/test", "POST", {}));
  assert.equal(sent[0].url, "https://api.resend.com/emails");
  assert.equal(sent[0].headers.get("authorization"), "Bearer " + key);
  assert.match(sent[0].body.subject, /\[测试\]/);
  assert.ok(sent[0].body.html.includes("</html>") && sent[0].body.text.length > 100);
  status = 302;
  assert.equal((await call(root + "/test", "POST", {})).ok, false);
  await ok(call(root, "PUT", { channel: "webhook", secret: webhook }));
  status = 200;
  await ok(call(root + "/test", "POST", {}));
  assert.equal(sent.at(-1).url, webhook);
  assert.ok(JSON.stringify(sent.at(-1).body).includes("[测试]"));
  for (status of [302, 429]) {
    const failed = await call(root + "/test", "POST", {});
    assert.equal(failed.ok, false);
    assert.ok(!(await failed.text()).includes("secret-for-test"));
  }
  dns = ["127.0.0.1"];
  assert.equal((await call(root + "/test", "POST", {})).ok, false);
  assert.equal(sent.length, 5);
  const result = await ok(call(root));
  assert.equal(result.config.lastSentDate, null);
  assert.equal(result.logs.length, 6);
  assert.equal(result.logs.filter(row => row.status === "sent").length, 2);
  assert.ok(!JSON.stringify(result).includes(webhook));
  assert.ok(!JSON.stringify(result).includes(key));
  assert.ok(!JSON.stringify(sql.prepare("SELECT * FROM notification_logs").all()).includes(key));
  assert.deepEqual((await ok(call(root, "GET", undefined, "bob"))).logs, []);
});

test("Bearer rotation, local day and time, force, concurrent claims and Worker cron", async (t) => {
  const { call, sql, env } = fixture();
  const start = new Date("2026-11-29T23:59:00Z"); // Monday 07:59 in Shanghai
  t.mock.timers.enable({ apis: ["Date"], now: start });
  let deliveries = 0;
  t.mock.method(globalThis, "fetch", async () => {
    deliveries++;
    return Response.json({ id: "accepted" });
  });
  await ok(call(root, "PUT", config));
  const issue = () => ok(call(root + "/token", "POST", {}));
  const oldToken = (await issue()).cronToken;
  const token = (await issue()).cronToken;
  assert.notEqual(token, oldToken);
  assert.ok(token.length >= 40);
  assert.equal(sql.prepare("SELECT cron_token_hash hash FROM notification_config").get().hash,
    createHash("sha256").update(token).digest("hex"));
  assert.ok(!JSON.stringify(await ok(call(root))).includes(token));
  assert.equal((await call(root + "/dispatch", "POST", {})).status, 401);
  const preflight = await call(root + "/dispatch", "OPTIONS", undefined, "", {
    origin: "https://scheduler.example", "access-control-request-method": "POST",
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "*");
  assert.match(preflight.headers.get("access-control-allow-headers"), /authorization/i);
  assert.equal((await dispatch(call, oldToken)).status, 401);
  assert.equal((await ok(dispatch(call, token))).skipped, "before_send_time");
  assert.equal(deliveries, 0);
  const monday = Date.parse("2026-11-30T00:30:00Z");
  t.mock.timers.setTime(monday);
  await Promise.all([
    worker.scheduled({ scheduledTime: monday }, env, {}),
    ok(dispatch(call, token, {}, "bob")),
    ok(dispatch(call, token)),
  ]);
  assert.equal(deliveries, 1);
  assert.equal((await ok(call(root))).config.lastSentDate, "2026-11-30");
  assert.deepEqual((await ok(call(root, "GET", undefined, "bob"))).logs, []);
  assert.equal((await ok(dispatch(call, token))).skipped, "already_sent_today");
  await ok(dispatch(call, token, { force: true }));
  assert.equal(deliveries, 2);
  const sunday = Date.parse("2026-12-06T05:00:00Z");
  t.mock.timers.setTime(sunday);
  assert.equal((await ok(dispatch(call, token))).skipped, "weekday");
  await worker.scheduled({ scheduledTime: sunday }, env, {});
  assert.equal(deliveries, 2);
  const nextMonday = Date.parse("2026-12-07T00:31:00Z");
  t.mock.timers.setTime(nextMonday);
  await worker.scheduled({ scheduledTime: nextMonday }, env, {});
  await worker.scheduled({ scheduledTime: nextMonday }, env, {});
  assert.equal(deliveries, 3);
  assert.equal((await ok(call(root))).config.lastSentDate, "2026-12-07");
  await ok(call(root, "PUT", { enabled: false }));
  assert.equal((await ok(dispatch(call, token))).skipped, "disabled");
});

test("one failing account does not block another and a repeated DST hour only sends once", async (t) => {
  const { call, env } = fixture();
  const requests = [];
  let refused = true;
  t.mock.method(globalThis, "fetch", async req => {
    const destination = (await req.json()).to[0];
    requests.push(destination);
    return Response.json({ id: "accepted" }, { status: destination === config.email && refused ? 429 : 200 });
  });
  const opts = { ...config, days: [0], sendTime: "01:15", timezone: "America/New_York" };
  await ok(call(root, "PUT", opts));
  await ok(call(root, "PUT", { ...opts, email: "bob@example.com" }, "bob"));
  const tick = async time => worker.scheduled({ scheduledTime: Date.parse(time) }, env, {});
  await tick("2026-11-01T05:15:00Z");
  assert.equal((await ok(call(root))).config.lastStatus, "failed");
  assert.equal((await ok(call(root, "GET", undefined, "bob"))).config.lastStatus, "sent");
  await tick("2026-11-01T05:16:00Z");
  assert.equal(requests.length, 2);
  refused = false;
  await tick("2026-11-01T06:15:00Z");
  assert.deepEqual(requests, [config.email, "bob@example.com", config.email]);
  assert.equal((await ok(call(root))).config.lastSentDate, "2026-11-01");
});

test("recent log history is limited and ordered per account", async () => {
  const { call, sql } = fixture();
  const insert = sql.prepare(`INSERT INTO notification_logs (id,owner,sent_at,channel,status,subject)
    VALUES(?,?,?,'resend','sent',?)`);
  for (let i = 0; i < 20; i++) {
    const time = new Date(Date.UTC(2026, 10, i + 1)).toISOString();
    insert.run("a" + i, "alice", time, "日报 " + i);
    insert.run("b" + i, "bob", time, "其他账号");
  }
  const { logs } = await ok(call(root));
  assert.deepEqual(logs.map(log => log.subject), Array.from({ length: 15 }, (_, i) => "日报 " + (19 - i)));
});
