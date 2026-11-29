import assert from "node:assert/strict";
import test from "node:test";
import { getState } from "../public/sync.js";

test("appearance cycles through three themes, persists and restores synced profile preferences", async (t) => {
  const records = new Map();
  const storage = {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
  };
  const root = { dataset: {} };
  const meta = { content: "" };
  const events = new EventTarget();
  const changed = [];
  events.addEventListener("appearancechange", ({ detail }) => changed.push(detail));
  for (const [key, value] of Object.entries({
    localStorage: storage,
    window: events,
    document: { documentElement: root, querySelector: () => meta },
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
  }
  const appearance = await import("../public/theme.js");
  const key = appearance.APPEARANCE_KEY;
  storage.setItem(key, "corrupt");
  assert.deepEqual(appearance.syncAppearance({}), { theme: "paper", font: "normal", density: "normal" });
  assert.equal(appearance.cycleTheme().theme, "mint");
  assert.equal(appearance.cycleTheme().theme, "night");
  appearance.setAppearance({ font: "large", density: "relaxed" });
  const expected = { theme: "night", font: "large", density: "relaxed" };
  assert.deepEqual(root.dataset, expected);
  assert.equal(meta.content, "#101714");
  assert.deepEqual(JSON.parse(storage.getItem(key)), expected);
  assert.deepEqual(getState().profile.appearance, expected);
  const reloaded = await import("../public/theme.js?reload");
  assert.deepEqual(reloaded.getAppearance(), expected);
  reloaded.setAppearance({ theme: "invalid", font: {}, density: null });
  assert.deepEqual(reloaded.getAppearance(), expected);
  assert.equal(reloaded.cycleTheme().theme, "paper");
  const remote = reloaded.syncAppearance({ appearance: { theme: "mint", font: "normal" } });
  assert.deepEqual(remote, { theme: "mint", font: "normal", density: "relaxed" });
  assert.deepEqual(changed.at(-1), remote);
  const count = changed.length;
  reloaded.syncAppearance({ appearance: remote });
  assert.equal(changed.length, count);
});
