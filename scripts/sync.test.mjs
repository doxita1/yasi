import assert from "node:assert/strict";
import test from "node:test";
import { flushSync, getState, initSync, saveAttempt } from "../public/sync.js";

function mockBrowser(t, fetchApi, snapshot) {
  const browserGlobals = {
    location: new URL("https://study.test/"),
    window: new EventTarget(),
    document: new EventTarget(),
    localStorage: {
      getItem: (key) =>
        key === "yasi-study-v1:state:account:wave2" && snapshot
          ? JSON.stringify(snapshot)
          : null,
      setItem() {},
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
      ? Response.json({ authenticated: true, userId: "wave2" })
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
