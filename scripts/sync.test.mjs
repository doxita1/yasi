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
  t.mock.method(globalThis, "fetch", (path, options) =>
    path === "/api/session"
      ? Response.json(session())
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
