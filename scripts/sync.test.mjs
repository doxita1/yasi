import assert from "node:assert/strict";
import test from "node:test";
import { flushSync, getState, initSync, saveAttempt } from "../public/sync.js";

function mockBrowser(t, fetchApi, snapshot, session = () => ({ authenticated: true, userId: "wave2" })) {
  const storage = new Map();
  if (snapshot) storage.set("yasi-study-v1:state:account:wave2", JSON.stringify(snapshot));
  const browserGlobals = {
    location: new URL("https://study.test/"),
    window: new EventTarget(),
    document: new EventTarget(),
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  };
  for (const [key, value] of Object.entries(browserGlobals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
  // A scheduled flush must not complete writes on behalf of the call under test.
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(globalThis, "fetch", async (path, options) =>
    path === "/api/session"
      ? Response.json(await session(options))
      : fetchApi(path, options),
  );
}

test("flushSync waits for a progress write replaced while its request is in flight", async (t) => {
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  const progressWrites = [];
  mockBrowser(t, async (path, options) => {
    switch (path) {
      case "/api/state":
        return Response.json({});
      case "/api/progress/attempt.exam": {
        const { value } = JSON.parse(options.body);
        if (!value.completed) {
          started.resolve();
          await release.promise;
        }
        progressWrites.push(value);
        return Response.json({ value });
      }
      case "/api/attempts":
        return Response.json({});
      default:
        throw new Error("Unexpected request " + path);
    }
  });

  await initSync();
  const initial = saveAttempt("exam", { completed: false });
  const firstFlush = flushSync();
  await started.promise;
  const completed = saveAttempt("exam", { completed: true });
  const joinedFlush = flushSync();

  function assertDrained(result) {
    assert.equal(result, true);
    assert.deepEqual(progressWrites, [initial, completed]);
    assert.deepEqual(getState().queue, {});
    assert.equal(getState().syncStatus, "synced");
  }
  const checked = Promise.all([
    firstFlush.then(assertDrained),
    joinedFlush.then(assertDrained),
  ]);
  release.resolve();
  await checked;
});

test("unchanged inline state is silent and forced and scheduled refreshes share one read", async t => {
  const account = { authenticated: true, userId: "wave2" };
  const value = { day: 2, completed: true };
  let remote = { progress: { "attempt.work": value } };
  const requests = [];
  mockBrowser(t, path => assert.fail("Unexpected request " + path), undefined, options => {
    requests.push(options.headers.get("X-Yasi-Include-State"));
    return { ...account, state: remote };
  });
  const sync = await import("../public/sync.js?inlineState");
  await sync.initSync();
  assert.deepEqual(sync.getAccountInfo(), account);
  const initialSavedAt = sync.getState().savedAt;
  const saves = t.mock.method(localStorage, "setItem");
  const emitted = t.mock.fn(), merged = t.mock.fn();
  sync.subscribe(emitted);
  window.addEventListener("remotesync", merged);
  remote = { progress: { "attempt.work": { completed: true, day: 2 } } };
  const first = sync.refreshSync();
  assert.equal(sync.refreshSync(), first);
  assert.deepEqual(requests, ["1"], "route calls observe the cooldown");
  assert.equal(sync.refreshSync({ force: true }), first);
  await first;
  assert.deepEqual(requests, ["1", "1"]);
  assert.equal(sync.getState().savedAt, initialSavedAt);
  assert.equal(saves.mock.callCount(), 0);
  assert.equal(emitted.mock.callCount(), 0);
  assert.equal(merged.mock.callCount(), 0);

  remote.progress["attempt.work"].day = 3;
  const trailing = sync.refreshSync();
  t.mock.timers.tick(2500);
  await trailing;
  assert.deepEqual(requests, ["1", "1", "1"]);
  assert.equal(sync.getState().attempts.work.day, 3);
  assert.equal(merged.mock.callCount(), 1);
  assert.equal(emitted.mock.callCount(), 1);
  assert.equal(saves.mock.callCount(), 1);
  t.mock.timers.tick(5000);
  assert.deepEqual(requests, ["1", "1", "1"]);
});

test("a reconnect snapshot cannot overwrite writes acknowledged during its request", async t => {
  const account = { authenticated: true, userId: "wave2" };
  const old = { completed: false, day: 1 };
  const stale = { ...account, state: { progress: { "attempt.lesson": old } } };
  const started = Promise.withResolvers(), release = Promise.withResolvers();
  let reads = 0;
  mockBrowser(t, (path, options) => {
    if (path === "/api/attempts") return Response.json({});
    assert.equal(path, "/api/progress/attempt.lesson");
    return Response.json({ value: JSON.parse(options.body).value });
  }, undefined, async () => {
    if (++reads > 1) { started.resolve(); await release.promise; }
    return stale;
  });
  const sync = await import("../public/sync.js?snapshotRace");
  await sync.initSync();
  const refresh = sync.refreshSync({ force: true });
  await started.promise;
  const latest = sync.saveAttempt("lesson", { completed: true });
  await sync.flushSync();
  assert.equal(reads, 2, "writes use account-pinned requests directly");
  assert.deepEqual(sync.getState().queue, {});
  release.resolve();
  await refresh;
  assert.deepEqual(sync.getState().attempts.lesson, latest);
});

test("vault changes recheck an in-flight identity and cosmetic changes keep the mounted route", async t => {
  let name = "First", reads = 0;
  const started = Promise.withResolvers(), release = Promise.withResolvers();
  mockBrowser(t, path => assert.fail("Unexpected request " + path), undefined, async () => {
    const session = { authenticated: true, userId: "alice", accounts: [{ displayName: name }], state: {} };
    if (++reads === 2) { started.resolve(); await release.promise; }
    return session;
  });
  const sync = await import("../public/sync.js?vaultRace");
  await sync.initSync();
  const ownerChange = t.mock.fn();
  const metadataChange = Promise.withResolvers();
  window.addEventListener("accountchange", ownerChange);
  window.addEventListener("accountmetadata", metadataChange.resolve);
  const refresh = sync.refreshSync({ force: true });
  await started.promise;
  name = "Second";
  for (let i = 0; i < 2; i++)
    window.dispatchEvent(Object.assign(new Event("storage"), { key: "yasi-study-v1:vault-changed" }));
  release.resolve();
  await refresh;
  await metadataChange.promise;
  assert.equal(reads, 3);
  assert.equal(sync.getAccountInfo().accounts[0].displayName, "Second");
  assert.equal(ownerChange.mock.callCount(), 0);

  const key = "yasi-study-v1:state:account:alice";
  const newer = JSON.stringify({ savedAt: "2099-01-01T00:00:00.000Z", attempts: { work: { completed: true } } });
  localStorage.setItem(key, newer);
  await sync.switchAccountInPlace({ authenticated: true, userId: "bob", state: {} });
  assert.equal(localStorage.getItem(key), newer, "externally switching a drained account leaves the newer tab's cache intact");
});

test("account snapshots coalesce in IndexedDB and checkpoint on hide and flush", async t => {
  const writes = [];
  const snapshots = new Map();
  const handle = { transaction() {
    const tx = { objectStore: () => ({
      get(key) {
        const req = { result: snapshots.get(key) };
        queueMicrotask(() => { req.onsuccess?.(); tx.oncomplete(); });
        return req;
      },
      put(snapshot, scope) {
        snapshots.set(scope, snapshot);
        writes.push({ scope, state: JSON.parse(snapshot) });
        return {};
      },
    }) };
    return tx;
  } };
  const previous = Object.getOwnPropertyDescriptor(globalThis, "indexedDB");
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: { open() {
    const req = { result: handle };
    queueMicrotask(() => req.onsuccess());
    return req;
  } } });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "indexedDB", previous);
    else delete globalThis.indexedDB;
  });
  mockBrowser(t, () => Response.json({ revision: 1 }), undefined,
    () => ({ authenticated: true, userId: "wave2", state: {} }));
  const sync = await import("../public/sync.js?debounce");
  await sync.initSync();
  const tick = async ms => { t.mock.timers.tick(ms); await new Promise(resolve => setImmediate(resolve)); };
  sync.saveDraft("test", "a");
  await tick(250);
  sync.saveDraft("test", "ab");
  await tick(349);
  assert.equal(writes.length, 0);
  assert.equal(JSON.parse(localStorage.getItem("yasi-study-v1:state:account:wave2")).drafts.test.text, "ab");
  await tick(1);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].state.drafts.test.text, "ab");
  sync.saveDraft("test", "abc");
  window.dispatchEvent(new Event("pagehide"));
  await tick(0);
  assert.equal(writes.length, 2);
  assert.equal(writes[1].state.drafts.test.text, "abc");
  sync.saveDraft("test", "abcd");
  await sync.flushSync();
  assert.equal(writes.length, 3);
  assert.equal(writes[2].scope, "account:wave2");
  assert.equal(writes[2].state.drafts.test.text, "abcd");

  const key = "account:wave2";
  t.mock.method(localStorage, "setItem", () => { throw Error("Unavailable"); });
  sync.saveDraft("test", "delayed");
  const newer = JSON.stringify({ savedAt: "2099-01-01T00:00:00.000Z", drafts: { test: { text: "other tab" } } });
  snapshots.set(key, newer);
  await tick(350);
  assert.equal(snapshots.get(key), newer, "a delayed IDB checkpoint preserves the newer tab's snapshot");
});

test("an account change during a draft PUT preserves the old queue until its owner returns", async t => {
  const primary = { authenticated: true, userId: "alice", activeAccountId: "primary" };
  const local = { authenticated: true, userId: "local:acct_b", activeAccountId: "acct_b" };
  let session = primary, writes = 0;
  mockBrowser(t, (path, options) => {
    if (path === "/api/state") return Response.json({});
    if (path === "/api/accounts/switch") {
      assert.equal(options.headers.get("X-Yasi-Account"), local.userId);
      session = primary;
      return Response.json(session);
    }
    assert.equal(path, "/api/drafts/essay");
    assert.equal(options.headers.get("X-Yasi-Account"), primary.userId);
    if (++writes === 1) {
      session = local;
      return Response.json({ error: "account_changed" }, { status: 409 });
    }
    assert.equal(JSON.parse(options.body).text, "Working draft");
    return Response.json({ revision: 1 });
  }, undefined, () => session);
  const sync = await import("../public/sync.js?staleDraft");
  await sync.initSync();
  let notified = false;
  window.addEventListener("accountstale", () => { notified = true; });
  sync.saveDraft("essay", "Working draft");
  assert.equal(await sync.flushSync(), false);
  assert.ok(notified);
  assert.ok(sync.getState().queue["draft/essay"]);
  assert.deepEqual(sync.getState().conflicts, []);
  // The switching tab just checkpointed its own copy of Alice's state.
  localStorage.setItem("yasi-study-v1:state:account:alice", "{}");
  await sync.switchAccountInPlace(session);
  assert.equal(sync.getDraft("essay"), undefined);
  assert.deepEqual(sync.getState().queue, {});
  await sync.changeAccount("switch", { accountId: "primary" });
  assert.equal(writes, 2);
  assert.equal(sync.getDraft("essay"), "Working draft");
  assert.deepEqual(sync.getState().queue, {});
});

test("initSync reconciles queued local edits with another device's completed attempt before returning", async (t) => {
  const local = { completed: false, notes: { 0: "desktop note" } };
  let remote = { completed: true, correct: 12, total: 13 };
  const writes = [];
  mockBrowser(t, (path, options) => {
    if (path === "/api/state")
      return Response.json({ progress: { "attempt.exam": remote } });
    if (path === "/api/progress/attempt.exam" && options.method === "PUT") {
      const { value } = JSON.parse(options.body);
      writes.push(value);
      remote = { ...value, ...remote };
      return Response.json({ value: remote });
    }
    throw new Error("Unexpected request " + path);
  }, {
    attempts: { exam: local },
    queue: {
      "progress/attempt.exam": {
        type: "progress", key: "attempt.exam", value: local, nonce: "desktop-edit",
      },
    },
  });

  const reloadedPage = await import("../public/sync.js?reload");
  const state = await reloadedPage.initSync();
  assert.deepEqual(writes, [local]);
  assert.deepEqual(state.attempts.exam, {
    completed: true, correct: 12, total: 13, notes: local.notes,
  });
  assert.deepEqual(state.attempts.exam, remote);
  assert.deepEqual(state.queue, {});
  assert.equal(state.syncStatus, "synced");
});
