import { updateProfile } from "./sync.js";

export const APPEARANCE_KEY = "ielts.appearance";
export const THEME_LABELS = Object.freeze({
  paper: "温润米纸",
  mint: "青岚护眼绿",
  night: "静谧夜读",
});
const choices = {
  theme: Object.keys(THEME_LABELS),
  font: ["normal", "large"],
  density: ["normal", "relaxed"],
};
const defaults = { theme: "paper", font: "normal", density: "normal" };
const chromeColors = { paper: "#F2EDE3", mint: "#E6EFE8", night: "#101714" };
let current;

function validated(value, base = defaults) {
  const next = { ...base };
  for (const [key, options] of Object.entries(choices)) {
    if (options.includes(value?.[key])) next[key] = value[key];
  }
  return next;
}

function restoreLocal() {
  try {
    return validated(JSON.parse(localStorage.getItem(APPEARANCE_KEY)));
  } catch {
    return { ...defaults };
  }
}

export function getAppearance() {
  current ??= restoreLocal();
  return { ...current };
}

function apply(next) {
  const root = globalThis.document?.documentElement;
  const changed = Object.keys(choices).some(
    (key) => next[key] !== current?.[key] || (root && root.dataset[key] !== next[key]),
  );
  current = next;
  if (root) {
    const chrome = document.querySelector('meta[name="theme-color"]');
    if (chrome && chrome.content !== chromeColors[next.theme]) chrome.content = chromeColors[next.theme];
  }
  if (!changed) return;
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
