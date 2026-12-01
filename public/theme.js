import { updateProfile } from "./sync.js";

export const APPEARANCE_KEY = "ielts.appearance";
const preMikuKey = "ielts.appearance.preMiku";
export const MIKU_THEMES = new Set(["miku", "miku-night"]);
const mikuStage = { wallpaper: "miku-stage", wallpaperMode: "ambient" };
export const THEME_LABELS = Object.freeze({
  paper: "温润米纸",
  mint: "青岚护眼绿",
  night: "静谧夜读",
  oxford: "牛津靛蓝",
  blossom: "绯樱暖杏",
  midnight: "暮蓝星夜",
  miku: "初音苍翠",
  "miku-night": "霓虹歌姬",
});
const customKey = "ielts.wallpaper.custom";
const maxCustomLength = 900 * 1024;
export const WALLPAPERS = Object.freeze({
  london: { label: "伦敦雾都钟楼", url: "/assets/london.jpg", objectPosition: "73% 15%" },
  "oxford-library": { label: "牛津古典书院", url: "/assets/wallpapers/oxford-library.webp", objectPosition: "78% 50%" },
  "cambridge-river": { label: "剑桥康河晨秋", url: "/assets/wallpapers/cambridge-river.webp", objectPosition: "75% 48%" },
  "kyoto-desk": { label: "雨夜窗畔书桌", url: "/assets/wallpapers/kyoto-desk.webp", objectPosition: "78% 55%" },
  "nordic-lake": { label: "北欧雪湖晨曦", url: "/assets/wallpapers/nordic-lake.webp", objectPosition: "76% 45%" },
  "ink-mist": { label: "青岚水墨远山", url: "/assets/wallpapers/ink-mist.webp", objectPosition: "80% 45%" },
  "miku-stage": { label: "苍翠电音天台", url: "/assets/wallpapers/miku-stage.webp", objectPosition: "78% 52%" },
  minimal: { label: "极简纯色留白", url: "", objectPosition: "center" },
  custom: { label: "我的自定义壁纸", url: "", objectPosition: "center" },
});
export const WALLPAPER_LABELS = Object.freeze(Object.fromEntries(
  Object.entries(WALLPAPERS).map(([key, wallpaper]) => [key, wallpaper.label]),
));
export const WALLPAPER_MODES = Object.freeze({ banner: "仅主页头图（清爽聚焦）", ambient: "全站柔和氛围背景" });
const choices = {
  theme: Object.keys(THEME_LABELS),
  font: ["normal", "large"],
  density: ["normal", "relaxed"],
  wallpaper: Object.keys(WALLPAPERS),
  wallpaperMode: Object.keys(WALLPAPER_MODES),
};
const defaults = { theme: "paper", font: "normal", density: "normal", wallpaper: "london", wallpaperMode: "banner" };
const chromeColors = {
  paper: "#F2EDE3", mint: "#E6EFE8", night: "#101714", oxford: "#EEF2F7",
  blossom: "#F6EFEA", midnight: "#0E1420", miku: "#EDFBF9", "miku-night": "#0B1221",
};
let current;
let paintedRoot;

function validImage(data) {
  return typeof data === "string" && data.length <= maxCustomLength &&
    /^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/]+={0,2}$/u.test(data);
}

export function getCustomWallpaper() {
  try {
    const data = localStorage.getItem(customKey);
    return validImage(data) ? data : null;
  } catch {
    return null;
  }
}

export function resolveWallpaper(id = getAppearance().wallpaper) {
  if (id === "custom") {
    const url = getCustomWallpaper();
    return url ? { ...WALLPAPERS.custom, url } : WALLPAPERS.london;
  }
  return Object.hasOwn(WALLPAPERS, id) ? WALLPAPERS[id] : WALLPAPERS.london;
}

export function saveCustomWallpaper(dataUrl) {
  if (!validImage(dataUrl)) throw new Error("请选择 JPEG、PNG 或 WebP 图片。压缩后的壁纸需小于 900 KB。");
  try {
    localStorage.setItem(customKey, dataUrl);
  } catch {
    throw new Error("浏览器无法保存壁纸，请检查存储权限或释放空间后再试。");
  }
  if (getAppearance().wallpaper === "custom") apply(getAppearance(), true);
  else setAppearance({ wallpaper: "custom" });
}

export function clearCustomWallpaper() {
  try {
    localStorage.removeItem(customKey);
  } catch {
    throw new Error("未能清除壁纸，请检查浏览器的存储权限。");
  }
  if (getAppearance().wallpaper === "custom") setAppearance({ wallpaper: "london" });
  else apply(getAppearance(), true);
}

export async function compressWallpaper(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file?.type))
    throw new Error("请选择 JPEG、PNG 或 WebP 格式的图片。");
  const src = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement("canvas");
    let scale = Math.min(1, 1600 / image.naturalWidth, 1000 / image.naturalHeight);
    for (let attempt = 0; attempt < 4; attempt++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      let data = canvas.toDataURL("image/webp", 0.82);
      if (!data.startsWith("data:image/webp;")) data = canvas.toDataURL("image/jpeg", 0.82);
      if (validImage(data)) return data;
      scale *= 0.8;
    }
  } catch {
    throw new Error("无法读取这张图片，请重新选择有效的 JPEG、PNG 或 WebP 文件。");
  } finally {
    URL.revokeObjectURL(src);
  }
  throw new Error("图片压缩后仍然太大，请选择尺寸较小的图片。");
}

function validated(value, base = defaults) {
  const next = { ...base };
  for (const [key, options] of Object.entries(choices)) {
    if (options.includes(value?.[key])) next[key] = value[key];
  }
  return next;
}

function hasWallpaperChoice(patch) {
  return patch != null && (Object.hasOwn(patch, "wallpaper") || Object.hasOwn(patch, "wallpaperMode"));
}

function readStoredAppearance(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function getAppearance() {
  if (!current) {
    const saved = readStoredAppearance(APPEARANCE_KEY);
    // Old theme-only records use the same defaults as the inline first paint.
    const base = MIKU_THEMES.has(saved?.theme) && !hasWallpaperChoice(saved) ? { ...defaults, ...mikuStage } : defaults;
    current = validated(saved, base);
  }
  return { ...current };
}

function apply(next, force = false) {
  const root = globalThis.document?.documentElement;
  const changed = Object.keys(choices).some(
    (key) => next[key] !== current?.[key] || (root && root.dataset[key] !== next[key]),
  );
  const paintWallpaper = root && (force || root !== paintedRoot || next.wallpaper !== current?.wallpaper);
  current = next;
  if (!changed && !force && !paintWallpaper) return;
  if (root) {
    const chrome = document.querySelector('meta[name="theme-color"]');
    if (chrome && chrome.content !== chromeColors[next.theme]) chrome.content = chromeColors[next.theme];
  }
  if (paintWallpaper) {
    const wallpaper = resolveWallpaper(next.wallpaper);
    root.style?.setProperty("--home-wallpaper-url", wallpaper.url ? `url("${wallpaper.url}")` : "none");
    root.style?.setProperty("--home-wallpaper-position", wallpaper.objectPosition);
    paintedRoot = root;
  }
  if (!changed && !force) return;
  if (root) Object.assign(root.dataset, next);
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next));
  } catch {
    // A restricted browser can still apply appearance for the current visit.
  }
  globalThis.window?.dispatchEvent(new CustomEvent("appearancechange", { detail: { ...next } }));
}

// A synced account preference takes priority over the cached first-paint values.
export function syncAppearance(profile, reset = false) {
  const next = validated(profile?.appearance, reset ? defaults : getAppearance());
  apply(next);
  return { ...next };
}

export function setAppearance(patch) {
  const before = getAppearance();
  const next = validated(patch, before);
  const wasMiku = MIKU_THEMES.has(before.theme);
  const isMiku = MIKU_THEMES.has(next.theme);
  const automatic = !hasWallpaperChoice(patch);
  if (!wasMiku && isMiku && automatic) {
    if (before.wallpaper !== "custom") {
      const { wallpaper, wallpaperMode } = before;
      try { localStorage.setItem(preMikuKey, JSON.stringify({ wallpaper, wallpaperMode })); } catch {}
      next.wallpaper = mikuStage.wallpaper;
    }
    next.wallpaperMode = mikuStage.wallpaperMode;
  } else if (wasMiku && !isMiku) {
    if (automatic && before.wallpaper === mikuStage.wallpaper) {
      const { wallpaper, wallpaperMode } = validated(readStoredAppearance(preMikuKey));
      Object.assign(next, { wallpaper, wallpaperMode });
    }
    try { localStorage.removeItem(preMikuKey); } catch {}
  }
  apply(next);
  if (Object.keys(choices).some((key) => next[key] !== before[key])) {
    updateProfile({ appearance: { ...next } });
  }
  return { ...next };
}

export function cycleTheme() {
  const themes = choices.theme;
  const index = themes.indexOf(getAppearance().theme);
  return setAppearance({ theme: themes[(index + 1) % themes.length] });
}
