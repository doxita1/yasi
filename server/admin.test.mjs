import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fixture } from "./test-fixture.mjs";
import { runScheduledNotifications } from "./notifications.js";
const emails = ["doxita55@gmail.com", "qiqiaoshuang@gmail.com"];
const emailHeaders = (email) => ({ "oai-authenticated-user-email": email });
const account = {
  username: "reader.one",
  displayName: "Reader",
  password: "safe-test-only",
};
function setup() {
  const f = fixture();
  return {
    ...f,
    admin: (path, method = "GET", data, extra = {}) =>
      f.call("admin/" + path, method, data, "host-admin", {
        ...emailHeaders(emails[0]),
        ...extra,
      }),
  };
}
async function result(response, status = 200, code) {
  const res = await response,
    data = await res.json();
  assert.equal(res.status, status, JSON.stringify(data));
  assert.equal(res.headers.get("cache-control"), "private, no-store");
  if (code) assert.equal(data.error, code);
  return data;
}
async function enable(admin, on = true) {
  return result(
    admin("whitelist/settings", "PUT", {
      whitelistEnabled: on,
      blockedMessage: "Members only",
    }),
  );
}
async function register(call, headers = {}, host = "") {
  const response = await call(
    "accounts/register",
    "POST",
    account,
    host,
    headers,
  );
  return {
    cookie: response.headers.get("set-cookie")?.split(";")[0],
    session: await result(response, 201),
  };
}
test("0006: replay preserves all twelve original schemas and their existing rows", () => {
  const db = new DatabaseSync(":memory:"),
    load = (tag) =>
      readFileSync(
        new URL("../drizzle/" + tag + ".sql", import.meta.url),
        "utf8",
      ),
    journal = JSON.parse(
      readFileSync(new URL("../drizzle/meta/_journal.json", import.meta.url)),
    );
  for (const entry of journal.entries.slice(0, 6)) db.exec(load(entry.tag));
  db.exec("INSERT INTO progress VALUES('existing','profile','{}')");
  const tables = () =>
      db
        .prepare(
          "SELECT name,sql FROM sqlite_schema WHERE type='table' ORDER BY name",
        )
        .all(),
    old = tables();
  assert.equal(old.length, 12);
  db.exec(load(journal.entries[6].tag));
  db.exec(load(journal.entries[6].tag));
  assert.equal(tables().length, 16);
  assert.deepEqual(
    tables().filter((t) => old.some((o) => o.name === t.name)),
    old,
  );
  assert.equal(
    db.prepare("SELECT owner FROM progress").get().owner,
    "existing",
  );
  const snapshot = (id) =>
    JSON.parse(
      readFileSync(
        new URL("../drizzle/meta/" + id + "_snapshot.json", import.meta.url),
      ),
    );
  assert.equal(snapshot("0006").prevId, snapshot("0005").id);
  assert.deepEqual(
    Object.keys(snapshot("0006").tables).sort(),
    tables().map((t) => t.name),
  );
  db.close();
});
test("admin requires verified host ID and one of exactly two normalized emails; local and recipient identities do not grant authority", async () => {
  const { call, admin, sql } = setup();
  for (const email of emails) {
    const data = await result(
      call("admin/overview", "GET", undefined, "verified", {
        ...emailHeaders(" " + email.toUpperCase() + " "),
        "oai-authenticated-user-full-name": "%E5%AD%A6%E5%91%98",
        "oai-authenticated-user-full-name-encoding": "percent-encoded-utf-8",
      }),
    );
    assert.deepEqual(data.admin, {
      email,
      fullName: "学员",
      hostUserId: "verified",
      superAdmins: emails,
    });
  }
  await result(
    call("admin/users", "GET", undefined, "", emailHeaders(emails[0])),
    401,
    "sign_in_required",
  );
  await result(
    call(
      "admin/users",
      "GET",
      undefined,
      "local:forged",
      emailHeaders(emails[0]),
    ),
    401,
    "sign_in_required",
  );
  sql
    .prepare(
      "INSERT INTO notification_config(owner,email,sections_json,updated_at) VALUES('alice',?,'[]','now')",
    )
    .run(emails[0]);
  await result(
    call("admin/activity", "GET", undefined, "alice", {
      "x-admin-email": emails[0],
    }),
    403,
    "forbidden",
  );
  const { cookie, session } = await register(call);
  sql
    .prepare("UPDATE local_accounts SET username=? WHERE account_id=?")
    .run(emails[1], session.activeAccountId);
  await result(
    call("admin/users", "GET", undefined, "", {
      cookie,
      ...emailHeaders(emails[1]),
    }),
    403,
    "forbidden",
  );
  await result(
    admin(
      "whitelist/settings",
      "PUT",
      { whitelistEnabled: true },
      { origin: "https://outside.example" },
    ),
    403,
    "cross_origin",
  );
  assert.equal(
    (await result(admin("whitelist"))).settings.whitelistEnabled,
    false,
  );
});
test("whitelist policy: open default, batch normalization, permanent entries, pause, delete, and closed gate responses", async () => {
  const { admin, call } = setup();
  assert.deepEqual(await result(call("session", "GET", undefined, "")), {
    authenticated: false,
  });
  await enable(admin);
  const headers = emailHeaders("visitor@example.test");
  for (const path of [
    "state",
    "attempts",
    "progress/x",
    "drafts/x",
    "audio/x",
    "ai",
    "ai/settings",
    "notifications",
    "accounts",
    "accounts/switch",
    "accounts/password",
    "accounts/profile",
  ])
    assert.deepEqual(
      await result(call(path, "GET", undefined, "visitor", headers), 403),
      { error: "whitelist_required", message: "Members only" },
    );
  const gate = await result(
    call("session", "GET", undefined, "visitor", headers),
  );
  assert.deepEqual(gate, {
    authenticated: false,
    accessRestricted: true,
    restrictionReason: "whitelist_only",
    blockedMessage: "Members only",
    accounts: [],
    hostEmail: "visitor@example.test",
  });
  await result(
    call("accounts/register", "POST", account, "visitor", headers),
    403,
    "whitelist_required",
  );
  await result(
    admin("whitelist", "POST", {
      entryType: "email",
      identifiers: ["broken", "visitor@example.test"],
    }),
    400,
  );
  let added = await result(
    admin("whitelist", "POST", {
      entryType: "email",
      identifiers: [
        " VISITOR@EXAMPLE.TEST ",
        emails[1],
        "visitor@example.test",
      ],
    }),
  );
  assert.deepEqual(
    added.results.map((r) => r.status),
    ["added", "super_admin", "duplicate"],
  );
  assert.equal(
    (await result(call("session", "GET", undefined, "visitor", headers)))
      .authenticated,
    true,
  );
  const { entries } = await result(admin("whitelist"));
  assert.equal(entries[0].userExists, true);
  await result(
    admin("whitelist/" + entries[0].id, "PATCH", {
      enabled: false,
      note: "paused",
    }),
  );
  assert.equal(
    (await result(call("session", "GET", undefined, "visitor", headers)))
      .accessRestricted,
    true,
  );
  await result(admin("whitelist/" + entries[0].id, "DELETE"));
  await result(
    admin("whitelist/" + emails[0], "DELETE"),
    400,
    "cannot_remove_super_admin",
  );
  for (const email of emails)
    assert.equal(
      (
        await result(
          call("session", "GET", undefined, "admin", emailHeaders(email)),
        )
      ).isSuperAdmin,
      true,
    );
  await enable(admin, false);
  assert.equal(
    (await result(call("session", "GET", undefined, "visitor", headers)))
      .authenticated,
    true,
  );
});
test("local whitelist uses validated target credentials, not current username or creating host; verified admin survives account switches", async () => {
  const { admin, call } = setup(),
    { cookie, session } = await register(
      call,
      emailHeaders(emails[0]),
      "host-admin",
    );
  await enable(admin);
  assert.equal(session.isSuperAdmin, true);
  assert.equal(
    (await result(admin("overview", "GET", undefined, { cookie }))).admin.email,
    emails[0],
  );
  await result(
    call("accounts/login", "POST", { ...account, password: "incorrect" }, ""),
    401,
    "invalid_credentials",
  );
  await result(
    call("accounts/login", "POST", account, ""),
    403,
    "whitelist_required",
  );
  await result(
    admin("whitelist", "POST", {
      entryType: "username",
      identifier: account.username,
    }),
  );
  const login = await call("accounts/login", "POST", account, "visitor", {
    "X-Yasi-Account": "",
  });
  const next = login.headers.get("set-cookie").split(";")[0];
  assert.equal((await result(login)).userId, session.userId);
  await result(call("state", "GET", undefined, "visitor", { cookie: next }));
  await result(
    call(
      "accounts/register",
      "POST",
      { ...account, username: "other" },
      "visitor",
      { cookie: next },
    ),
    403,
    "whitelist_required",
  );
  await result(
    call("accounts/switch", "POST", { accountId: "primary" }, "visitor", {
      cookie: next,
    }),
    403,
    "whitelist_required",
  );
  const after = await result(
    call("accounts/logout", "POST", { all: true }, "visitor", { cookie: next }),
  );
  assert.equal(after.accessRestricted, true);
  await result(
    admin("users/" + session.userId + "/revoke-sessions", "POST", {}),
  );
  assert.equal(
    (await result(call("session", "GET", undefined, "", { cookie })))
      .accessRestricted,
    true,
  );
});
test("reports union legacy owners, measure activity, return only safe projections and revoke local sessions", async () => {
  const { admin, call, sql } = setup(),
    { cookie, session } = await register(call);
  const owner = session.userId;
  sql
    .prepare(
      "INSERT INTO drafts VALUES(?, 'essay', 'private draft plaintext',3,'2026-12-01')",
    )
    .run(owner);
  sql.exec(
    "INSERT INTO ai_config(owner,provider,model,secret) VALUES('legacy','openai','model','vault-secret');INSERT INTO notification_config(owner,sections_json,updated_at,secret,cron_token_hash) VALUES('legacy','[]','now','mail-secret','cron-hash');INSERT INTO progress VALUES('legacy','review.one','{}')",
  );
  const list = await result(admin("users"));
  assert.ok(list.users.find((u) => u.owner === "legacy"));
  assert.equal(
    (await result(admin("users?q=legacy&type=chatgpt"))).users[0].stats
      .reviewCount,
    1,
  );
  await result(admin("users/%"), 400, "invalid_id");
  const details = await result(admin("users/" + owner));
  assert.equal(details.sessions.length, 1);
  assert.equal(details.drafts[0].charCount, 23);
  const sensitive = [
    ...Object.values(
      sql.prepare("SELECT password_hash FROM local_accounts").get(),
    ),
    ...Object.values(
      sql.prepare("SELECT token_hash FROM account_sessions").get(),
    ),
    "password_hash",
    "token_hash",
    "vault-secret",
    "mail-secret",
    "cron-hash",
    account.password,
    "private draft plaintext",
  ];
  for (const payload of [
    list,
    details,
    await result(admin("users/legacy")),
    await result(admin("overview")),
    await result(admin("activity")),
    await result(admin("whitelist")),
  ])
    for (const secret of sensitive)
      assert.ok(!JSON.stringify(payload).includes(secret));
  await result(admin("users/" + owner + "/revoke-sessions", "POST", {}));
  assert.deepEqual(
    await result(call("session", "GET", undefined, "", { cookie })),
    { authenticated: false },
  );
  assert.equal(
    (await result(admin("activity?type=admin_session_revoke"))).events.length,
    1,
  );
});
test("host inactivity and block windows throttle audit writes; login, registration, logout and failed credentials are logged", async () => {
  const { admin, sql, call } = setup();
  for (let count = 0; count < 3; count++) await result(call("session"));
  assert.equal(
    sql
      .prepare("SELECT login_count FROM host_users WHERE host_user_id='alice'")
      .get().login_count,
    1,
  );
  sql.exec("UPDATE host_users SET last_seen_at='2000-01-01'");
  await result(call("session"));
  assert.equal(
    sql
      .prepare("SELECT login_count FROM host_users WHERE host_user_id='alice'")
      .get().login_count,
    2,
  );
  const { cookie } = await register(call);
  await result(call("accounts/logout", "POST", { all: true }, "", { cookie }));
  await result(call("accounts/login", "POST", account, ""));
  await result(
    call("accounts/login", "POST", { ...account, password: "incorrect" }, ""),
    401,
  );
  await enable(admin);
  for (let count = 0; count < 3; count++)
    await result(call("session", "GET", undefined, "visitor"));
  const log = (await result(admin("activity"))).events;
  for (const type of [
    "local_logout",
    "local_login",
    "local_register",
    "local_login_failed",
    "admin_whitelist_toggle",
  ])
    assert.ok(log.some((e) => e.eventType === type));
  assert.equal(
    log.filter((e) => e.eventType === "whitelist_blocked").length,
    1,
  );
  assert.equal(
    (await result(admin("activity?limit=2&offset=2"))).events[0].id,
    log[2].id,
  );
});
test("scheduled digests use verified owner identity, never destination email or creator privileges", async () => {
  const { sql, admin, env, call } = setup();
  await result(
    call(
      "session",
      "GET",
      undefined,
      "denied",
      emailHeaders("other@example.test"),
    ),
  );
  await result(admin("overview"));
  sql
    .prepare(
      "INSERT INTO notification_config(owner,enabled,email,sections_json,updated_at) VALUES('denied',1,?,'[]','now')",
    )
    .run(emails[0]);
  await enable(admin);
  let deliveries = 0;
  env.NOTIFICATION_TRANSPORT = () => {
    deliveries++;
    throw Error("unexpected delivery");
  };
  const totals = await runScheduledNotifications(env);
  assert.deepEqual(totals, { sent: 0, skipped: 1, failed: 0 });
  assert.equal(deliveries, 0);
});

test("whitelist validation rejects mixed invalid batches, overlong notes, control characters and non-boolean updates without partial writes", async () => {
  const { admin } = setup();
  for (const data of [
    { entryType: "email", identifiers: ["valid@example.test", "not-an-email"] },
    { entryType: "username", identifiers: Array(101).fill("guest") },
    { entryType: "username", identifier: "a b" },
    { entryType: "username", identifier: "reader", note: "n".repeat(121) },
  ])
    await result(admin("whitelist", "POST", data), 400);
  for (const data of [
    { whitelistEnabled: 1 },
    { whitelistEnabled: true, blockedMessage: "one\ntwo" },
    { whitelistEnabled: true, blockedMessage: "n".repeat(241) },
  ])
    await result(admin("whitelist/settings", "PUT", data), 400);
  assert.deepEqual((await result(admin("whitelist"))).entries, []);
  const identifiers = Array.from(
    { length: 100 },
    (_, index) => "reader-" + index,
  );
  assert.equal(
    (
      await result(
        admin("whitelist", "POST", { entryType: "username", identifiers }),
      )
    ).results.filter((r) => r.status === "added").length,
    100,
  );
  const { entries } = await result(admin("whitelist"));
  await result(
    admin("whitelist/" + entries[0].id, "PATCH", { enabled: "false" }),
    400,
  );
  assert.equal(
    (await result(admin("activity?limit=200&type=admin_whitelist_add"))).events
      .length,
    100,
  );
});
test("scheduled dispatch delivers only to admin and whitelisted owners regardless of destination address", async (t) => {
  const { call, admin, env } = setup();
  const config = {
    enabled: true,
    channel: "resend",
    fromEmail: "lessons@example.com",
    sendTime: "00:00",
    timezone: "UTC",
    days: [0, 1, 2, 3, 4, 5, 6],
    sections: ["plan"],
    secret: "re_0123456789_test_notification_abcdefghijklmnop",
  };
  let sent = [];
  t.mock.method(globalThis, "fetch", async (input, init) => {
    const data = JSON.parse(init?.body || (await input.text()));
    sent.push(data.to);
    return Response.json({ id: "receipt" });
  });
  for (const [id, email, destination] of [
    ["host-admin", emails[0], "admin@example.test"],
    ["guest", "member@example.test", "notify@example.test"],
    ["outside", "outside@example.test", emails[0]],
  ])
    await result(
      call(
        "notifications",
        "PUT",
        { ...config, email: destination },
        id,
        emailHeaders(email),
      ),
    );
  await result(
    admin("whitelist", "POST", {
      entryType: "email",
      identifier: "member@example.test",
    }),
  );
  await enable(admin);
  const totals = await runScheduledNotifications(
    env,
    new Date("2026-12-01T12:00:00Z"),
  );
  assert.deepEqual(totals, { sent: 2, skipped: 1, failed: 0 });
  assert.deepEqual(sent.flat().sort(), [
    "admin@example.test",
    "notify@example.test",
  ]);
});
test("health requires every new table and audit retention keeps newest 2000", async () => {
  const { env, call, sql, admin } = setup();
  env.BUCKET.head = async () => null;
  await result(call("health"));
  sql.exec(
    "WITH RECURSIVE series(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM series WHERE n<2010) INSERT INTO auth_events(id,event_type,created_at) SELECT 'old-'||n,'local_logout','2000-01-01' FROM series",
  );
  await result(admin("overview"));
  assert.equal(sql.prepare("SELECT count(*) n FROM auth_events").get().n, 2000);
  for (const table of [
    "host_users",
    "auth_events",
    "site_access_settings",
    "site_whitelist",
  ]) {
    sql.exec("ALTER TABLE " + table + " RENAME TO original");
    await result(call("health"), 503);
    sql.exec("ALTER TABLE original RENAME TO " + table);
  }
  await result(call("health"));
});
