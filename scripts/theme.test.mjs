import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { getState } from "../public/sync.js";
import { THEME_LABELS } from "../public/theme.js";

const defaults = { theme: "paper", font: "normal", density: "normal", wallpaper: "london", wallpaperMode: "banner" };
const preMiku = "ielts.appearance.preMiku";

function mountAppearance(t) {
  const records = new Map();
  let customReads = 0;
  const storage = {
    getItem(key) {
      if (key === "ielts.wallpaper.custom") customReads++;
      return records.get(key) ?? null;
    },
    setItem: (key, value) => records.set(key, value),
    removeItem: (key) => records.delete(key),
  };
  const styles = new Map();
  const root = { dataset: {}, style: { setProperty: (key, value) => styles.set(key, value) } };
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
  function checkFirstPaint() {
    const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
    const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
    assert.ok(html.indexOf(script) < html.indexOf('rel="stylesheet"'));
    const firstStyles = new Map();
    const firstMeta = {};
    const firstRoot = { dataset: { ...defaults }, style: { setProperty: (k,v) => firstStyles.set(k,v) } };
    runInNewContext(script, { localStorage: storage, document: { documentElement: firstRoot, querySelector: () => firstMeta } });
    assert.deepEqual(firstRoot.dataset, root.dataset);
    assert.deepEqual(firstStyles, styles);
    assert.equal(firstMeta.content, meta.content);
  }
  return { storage, root, styles, changed, meta, checkFirstPaint, customReads: () => customReads };
}

test("all themes cycle, persist and restore synced preferences, while wallpaper bytes stay on this device", async (t) => {
  const { storage, root, styles, changed, meta, checkFirstPaint, customReads } = mountAppearance(t);
  const appearance = await import("../public/theme.js");
  const key = appearance.APPEARANCE_KEY;
  storage.setItem(key, "corrupt");
  assert.deepEqual(appearance.syncAppearance({}), defaults);
  assert.equal(appearance.cycleTheme().theme, "mint");
  assert.equal(appearance.cycleTheme().theme, "night");
  appearance.setAppearance({ font: "large", density: "relaxed" });
  const expected = { ...defaults, theme: "night", font: "large", density: "relaxed" };
  assert.deepEqual(root.dataset, expected);
  assert.equal(meta.content, "#101714");
  assert.deepEqual(JSON.parse(storage.getItem(key)), expected);
  assert.deepEqual(getState().profile.appearance, expected);
  const reloaded = await import("../public/theme.js?reload");
  assert.deepEqual(reloaded.getAppearance(), expected);
  reloaded.setAppearance({ theme: "invalid", font: {}, density: null });
  assert.deepEqual(reloaded.getAppearance(), expected);
  for (const theme of ["oxford", "blossom", "midnight", "miku", "miku-night", "paper"]) assert.equal(reloaded.cycleTheme().theme, theme);
  const remote = reloaded.syncAppearance({ appearance: { theme: "mint", font: "normal" } });
  assert.deepEqual(remote, { ...defaults, theme: "mint", density: "relaxed" });
  assert.deepEqual(changed.at(-1), remote);
  const count = changed.length;
  reloaded.syncAppearance({ appearance: remote });
  assert.equal(changed.length, count);
  const themeIds = Object.keys(reloaded.THEME_LABELS);
  const wallpaperIds = Object.keys(reloaded.WALLPAPER_LABELS);
  assert.deepEqual(wallpaperIds, ["london", "oxford-library", "cambridge-river", "kyoto-desk", "nordic-lake", "ink-mist", "miku-stage", "minimal", "custom"]);
  assert.deepEqual(reloaded.WALLPAPERS["miku-stage"], {
    label: "苍翠电音天台", url: "/assets/wallpapers/miku-stage.webp", objectPosition: "78% 52%",
  });
  for (const [index, wallpaper] of wallpaperIds.entries()) {
    reloaded.setAppearance({ theme: themeIds[index % themeIds.length], wallpaper, wallpaperMode: index % 2 ? "ambient" : "banner" });
    checkFirstPaint();
  }
  assert.deepEqual(reloaded.resolveWallpaper("custom"), reloaded.WALLPAPERS.london);
  const data = "data:image/jpeg;base64,/9j/2Q==";
  reloaded.saveCustomWallpaper(data);
  assert.equal(reloaded.getCustomWallpaper(), data);
  assert.equal(reloaded.resolveWallpaper().url, data);
  checkFirstPaint();
  assert.equal(getState().profile.appearance.wallpaper, "custom");
  for (const obj of [getState().profile, ...changed]) assert.ok(!JSON.stringify(obj).includes("base64"));
  assert.equal(storage.getItem("ielts.wallpaper.custom"), data);
  const reads = customReads();
  reloaded.syncAppearance(getState().profile);
  reloaded.setAppearance({ density: "normal" });
  assert.equal(customReads(), reads, "draft saves and typography changes reuse the installed wallpaper");
  const replacement = "data:image/png;base64,iVBORw0KGgo=";
  reloaded.saveCustomWallpaper(replacement);
  assert.equal(styles.get("--home-wallpaper-url"), `url("${replacement}")`);
  assert.throws(() => reloaded.saveCustomWallpaper("data:image/svg+xml;base64,PHN2Zz4="), /图片/);
  assert.throws(() => reloaded.saveCustomWallpaper("data:image/webp;base64," + "A".repeat(900 * 1024)), /900 KB/);
  await assert.rejects(reloaded.compressWallpaper({ type: "text/html" }), /格式/);
  const set = storage.setItem;
  storage.setItem = () => { throw Error("Quota exceeded"); };
  assert.throws(() => reloaded.saveCustomWallpaper(data), /空间/);
  storage.setItem = set;
  reloaded.clearCustomWallpaper();
  assert.equal(reloaded.getCustomWallpaper(), null);
  assert.equal(reloaded.getAppearance().wallpaper, "london");
});

test("cycling into Miku pairs the stage and ambient, then restores the classic wallpaper after reload", async (t) => {
  const { storage, changed, checkFirstPaint } = mountAppearance(t);
  const appearance = await import("../public/theme.js?cycle-miku");
  const classic = { wallpaper: "nordic-lake", wallpaperMode: "ambient" };
  appearance.setAppearance({ theme: "midnight", ...classic });
  const paired = { ...defaults, theme: "miku", wallpaper: "miku-stage", wallpaperMode: "ambient" };
  assert.deepEqual(appearance.cycleTheme(), paired);
  assert.deepEqual(changed.at(-1), paired);
  assert.deepEqual(getState().profile.appearance, paired);
  assert.deepEqual(JSON.parse(storage.getItem(preMiku)), classic);
  checkFirstPaint();
  const reloaded = await import("../public/theme.js?cycle-miku-reload");
  assert.deepEqual(reloaded.cycleTheme(), { ...paired, theme: "miku-night" });
  assert.deepEqual(JSON.parse(storage.getItem(preMiku)), classic);
  checkFirstPaint();
  assert.deepEqual(reloaded.cycleTheme(), { ...defaults, ...classic });
  assert.deepEqual(changed.at(-1), getState().profile.appearance);
  checkFirstPaint();
});

test("a legacy theme-only Miku cache uses the same stage and ambient mode before and after startup", async (t) => {
  const { storage, checkFirstPaint } = mountAppearance(t);
  const { APPEARANCE_KEY, syncAppearance } = await import("../public/theme.js?legacy-miku");
  storage.setItem(APPEARANCE_KEY, JSON.stringify({ theme: "miku-night" }));
  assert.deepEqual(syncAppearance({}), { ...defaults, theme: "miku-night", wallpaper: "miku-stage", wallpaperMode: "ambient" });
  // Exercise the original, pre-wallpaper cache in the inline script too.
  storage.setItem(APPEARANCE_KEY, JSON.stringify({ theme: "miku-night" }));
  checkFirstPaint();
});

test("explicit wallpaper and mode choices survive Miku theme changes and sync", async (t) => {
  const { checkFirstPaint } = mountAppearance(t);
  const { setAppearance, syncAppearance } = await import("../public/theme.js?overrides");
  assert.deepEqual(setAppearance({ theme: "miku", wallpaperMode: "banner" }), { ...defaults, theme: "miku" });
  assert.deepEqual(setAppearance({ theme: "paper" }), defaults);
  assert.deepEqual(setAppearance({ theme: "miku-night", wallpaper: "minimal" }), { ...defaults, theme: "miku-night", wallpaper: "minimal" });
  setAppearance({ theme: "paper" });
  setAppearance({ theme: "miku" });
  setAppearance({ wallpaper: "kyoto-desk" });
  const chosen = { ...defaults, theme: "miku-night", wallpaper: "kyoto-desk", wallpaperMode: "banner" };
  setAppearance({ wallpaperMode: "banner" });
  assert.deepEqual(setAppearance({ theme: "miku-night" }), chosen);
  assert.deepEqual(getState().profile.appearance, chosen);
  checkFirstPaint();
  assert.deepEqual(setAppearance({ theme: "oxford" }), { ...chosen, theme: "oxford" });
  assert.deepEqual(syncAppearance({ appearance: chosen }), chosen);
  checkFirstPaint();
  setAppearance({ wallpaper: "miku-stage", wallpaperMode: "ambient" });
  assert.deepEqual(setAppearance({ theme: "paper", wallpaper: "ink-mist" }),
    { ...defaults, wallpaper: "ink-mist", wallpaperMode: "ambient" });
});

test("entering Miku preserves an upload and enables ambient without copying its bytes to the profile", async (t) => {
  const { storage, checkFirstPaint } = mountAppearance(t);
  const { saveCustomWallpaper, setAppearance, resolveWallpaper } = await import("../public/theme.js?custom-miku");
  const data = "data:image/png;base64,iVBORw0KGgo=";
  saveCustomWallpaper(data);
  for (const theme of ["miku-night", "miku", "night"]) {
    const expected = { ...defaults, theme, wallpaper: "custom", wallpaperMode: "ambient" };
    assert.deepEqual(setAppearance({ theme }), expected);
    assert.deepEqual(getState().profile.appearance, expected);
    assert.equal(resolveWallpaper().url, data);
    assert.equal(storage.getItem(preMiku), null);
    checkFirstPaint();
  }
  assert.deepEqual(setAppearance({ theme: "miku", wallpaperMode: "banner" }),
    { ...defaults, theme: "miku", wallpaper: "custom" });
});

test("leaving a Miku stage with missing or unreadable history falls back to London in banner mode", async (t) => {
  const { storage } = mountAppearance(t);
  const { setAppearance, syncAppearance } = await import("../public/theme.js?fallback");
  const stage = { theme: "miku-night", wallpaper: "miku-stage", wallpaperMode: "ambient" };
  for (const history of [null, "broken json", '{"wallpaper":"unknown","wallpaperMode":"unknown"}']) {
    syncAppearance({ appearance: stage });
    if (history !== null) storage.setItem(preMiku, history);
    assert.deepEqual(setAppearance({ theme: "paper" }), defaults);
  }
  const denied = () => { throw Error("storage disabled"); };
  Object.assign(storage, { getItem: denied, setItem: denied, removeItem: denied });
  assert.deepEqual(setAppearance({ theme: "miku-night" }), { ...defaults, ...stage });
  assert.deepEqual(setAppearance({ theme: "paper" }), defaults);
});

test("reading, badge, cover, button, focus and hero palettes meet their WCAG contrast minimums", () => {
  const css = readFileSync(new URL("../public/style.css", import.meta.url), "utf8");
  const readColors = rule => Object.fromEntries([...rule.matchAll(/--([\w-]+):\s*#([a-f\d]{6});/ig)].map(m => [m[1], m[2]]));
  const defaults = readColors(css.match(/:root \{([^}]+)/)[1]);
  function luminance(hex) {
    const rgb = hex.match(/../g).map(c => parseInt(c, 16) / 255)
      .map(c => c <= 0.04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
  }
  for (const theme of Object.keys(THEME_LABELS)) {
    const overrides = css.match(new RegExp(':root\\[data-theme="' + theme + '"\\] \\{([^}]+)'));
    if (theme !== "paper") assert.ok(overrides, "Missing color palette for " + theme);
    const colors = { ...defaults, ...readColors(overrides?.[1] || "") };
    function check(fg, bg, minimum = 4.5) {
      const values = [luminance(colors[fg]), luminance(colors[bg])].sort((a,b) => b-a);
      const contrast = (values[0] + .05) / (values[1] + .05);
      assert.ok(contrast >= minimum, theme + " " + fg + "/" + bg + " " + contrast.toFixed(2));
    }
    for (const fg of ["ink", "muted", "green", "blue-ink", "clay-ink", "accent-ink"])
      for (const bg of ["paper", "surface", "surface-2"]) check(fg, bg);
    for (const fg of ["hero-text", "hero-detail", "hero-button"]) check(fg, "hero-bg");
    check("hero-rule", "hero-bg", 3);
    check("on-green", "green");
    check("desk-cover-type", "desk-listening-cover");
  }
});
