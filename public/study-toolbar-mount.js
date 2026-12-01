import { icon } from "./icons.js";
import { getAccountScope, getState, saveFocusSession } from "./sync.js";
import { cycleTheme, getAppearance, THEME_LABELS } from "./theme.js";

const durations = [15, 25, 45];
const minute = 60000;
export function restoreFocus(saved) {
  const duration = durations.includes(saved?.duration) ? saved.duration : 25;
  const remainingMs = Number.isFinite(saved?.remainingMs) && saved.remainingMs > 0
    ? Math.min(saved.remainingMs, duration * minute) : duration * minute;
  return {
    duration, remainingMs,
    endsAt: Number.isSafeInteger(saved?.endsAt) && saved.endsAt > 0 ? saved.endsAt : 0,
    totalMinutes: Number.isSafeInteger(saved?.totalMinutes) && saved.totalMinutes >= 0 ? saved.totalMinutes : 0,
  };
}

export function updateFocus(state, action, now, duration = state.duration) {
  if (state.endsAt && now >= state.endsAt) {
    state = { ...state, endsAt: 0, remainingMs: state.duration * minute, totalMinutes: state.totalMinutes + state.duration };
  }
  if (action === "start" && !state.endsAt) return { ...state, endsAt: now + state.remainingMs };
  if (action === "pause" && state.endsAt) return { ...state, endsAt: 0, remainingMs: state.endsAt - now };
  if (action === "reset" && durations.includes(duration)) return { ...state, duration, endsAt: 0, remainingMs: duration * minute };
  return state;
}
function clockText(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export function mountStudyToolbar(root) {
  const key = "yasi-focus-v1:" + getAccountScope();
  root.classList.add("st-toolbar");
  const shortcut = /Mac|iPhone|iPad/i.test(navigator.platform) ? "⌘ K" : "Ctrl K";
  root.innerHTML = `<button type="button" class="st-search-button" data-study-search aria-label="全局搜索" aria-haspopup="dialog"
    title="搜索词条和练习（${shortcut}）">${icon("search", 17)}<span>搜索</span><kbd>${shortcut}</kbd></button>
    <button type="button" class="st-timer-button" data-study-focus aria-expanded="false" aria-controls="study-focus-panel">
    ${icon("clock", 17)}<span data-focus-badge>专注</span></button>
    <button class="st-theme-button" type="button" data-study-theme></button>
    <section id="study-focus-panel" class="st-focus-panel" aria-label="番茄专注钟" hidden>
      <header><h2>番茄专注钟</h2><button class="st-icon-button" type="button" data-focus-close aria-label="收起番茄钟">${icon("close", 16)}</button></header>
      <div class="st-focus-clock" data-focus-clock role="timer"></div>
      <div class="st-durations" role="group" aria-label="专注时长">${durations.map(n =>
        `<button type="button" data-focus-duration="${n}">${n} 分钟</button>`).join("")}</div>
      <div class="st-focus-actions"><button type="button" data-focus-toggle></button><button type="button" data-focus-reset>重置</button></div>
      <p class="st-focus-stats" data-focus-stats></p>
    </section>
    <div class="st-toast" role="status" data-focus-notice></div>`;
  const q = (s) => root.querySelector(s);
  const panel = q("[data-focus-clock]").closest("section");
  const trigger = q("[data-study-focus]");
  const themeButton = q("[data-study-theme]");
  let search, routeVersion = 0;
  async function openSearch() {
    const version = routeVersion;
    try {
      const { mountStudySearch } = await import("./study-toolbar.js");
      if (version !== routeVersion) return;
      search ??= mountStudySearch(root);
      search.open();
    } catch {
      if (version === routeVersion)
        q("[data-focus-notice]").textContent = "搜索暂时无法打开，请重试。";
    }
  }
  q("[data-study-search]").onclick = openSearch;
  function defaultDuration() {
    const minutes = getState().profile.focusMinutes;
    return durations.includes(minutes) ? minutes : undefined;
  }
  let state = restoreFocus({ duration: defaultDuration() }), timer, clearNotice;
  let storageAvailable = true;
  function read() {
    if (!storageAvailable) return state;
    try {
      const saved = localStorage.getItem(key);
      if (saved) return restoreFocus(JSON.parse(saved));
    } catch { storageAvailable = false; }
    return state;
  }
  function renderTheme() {
    const { theme } = getAppearance();
    themeButton.innerHTML = icon(({ paper: "sun", mint: "leaf", night: "moon", oxford: "book", blossom: "leaf", midnight: "moon" })[theme], 18);
    themeButton.title = "切换护眼主题（当前：" + THEME_LABELS[theme] + "）";
    themeButton.setAttribute("aria-label", themeButton.title);
  }
  function setPanel(open, focusButton = false) {
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open) {
      const rect = trigger.getBoundingClientRect();
      panel.style.setProperty("--focus-top", Math.max(8, rect.bottom + 9) + "px");
      q("[data-focus-toggle]").focus({ preventScroll: true });
    } else if (focusButton) trigger.focus({ preventScroll: true });
  }
  function draw(now) {
    const remaining = state.endsAt ? state.endsAt - now : state.remainingMs;
    const clock = clockText(remaining);
    const active = !!state.endsAt || remaining < state.duration * minute;
    q("[data-focus-clock]").textContent = clock;
    q("[data-focus-badge]").textContent = active ? clock : "专注";
    trigger.dataset.active = String(active);
    const paused = active && !state.endsAt;
    trigger.dataset.paused = String(paused);
    trigger.title = active ? (paused ? "番茄钟已暂停，剩余 " : "正在专注，剩余 ") + clock : "打开番茄专注钟";
    trigger.setAttribute("aria-label", trigger.title);
    q("[data-focus-toggle]").textContent = state.endsAt ? "暂停" : (active ? "继续专注" : "开始专注");
    q("[data-focus-stats]").textContent = "累计专注 " + state.totalMinutes + " 分钟";
    panel.querySelectorAll("[data-focus-duration]").forEach((button) => {
      button.setAttribute("aria-pressed", String(Number(button.dataset.focusDuration) === state.duration));
      button.disabled = active;
    });
  }
  function update(action = "tick", duration) {
    const now = Date.now();
    const lastDisplayed = state;
    const previous = read();
    state = updateFocus(previous, action, now, duration);
    if (state.totalMinutes > previous.totalMinutes) {
      saveFocusSession(previous.endsAt, previous.duration);
      window.dispatchEvent(new Event("studyfocuscomplete"));
      if (!state.endsAt && defaultDuration())
        state = updateFocus(state, "reset", now, defaultDuration());
    }
    if (state !== previous && storageAvailable) {
      try { localStorage.setItem(key, JSON.stringify(state)); } catch { storageAvailable = false; }
    }
    if (state.totalMinutes > previous.totalMinutes || (lastDisplayed.endsAt && state.totalMinutes > lastDisplayed.totalMinutes)) {
      const completed = previous.endsAt ? previous : lastDisplayed;
      q("[data-focus-notice]").textContent = "完成了 " + completed.duration + " 分钟专注，起身休息一下吧。";
      clearTimeout(clearNotice);
      clearNotice = setTimeout(() => q("[data-focus-notice]").textContent = "", 6500);
    }
    draw(now);
    if (state.endsAt && !timer) timer = setInterval(update, 500);
    if (!state.endsAt && timer) { clearInterval(timer); timer = undefined; }
  }
  function outside(e) {
    if (!panel.hidden && !panel.contains(e.target) && !trigger.contains(e.target)) setPanel(false);
  }
  function keydown(e) {
    if (!e.isComposing && (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      void openSearch();
    }
    if (e.key === "Escape" && !panel.hidden && !q("dialog[open]")) { e.preventDefault(); setPanel(false, true); }
  }
  function onStorage(e) { if (e.key === key) update(); }
  function refreshClock() { update(); }
  function applyDuration() {
    const current = read();
    if (!current.endsAt && current.remainingMs === current.duration * minute)
      update("reset", defaultDuration());
  }
  function onRoute() {
    setPanel(false);
    routeVersion++;
    search?.close();
  }
  trigger.onclick = () => setPanel(panel.hidden);
  themeButton.onclick = () => cycleTheme();
  q("[data-focus-close]").onclick = () => setPanel(false, true);
  q("[data-focus-toggle]").onclick = () => update(state.endsAt ? "pause" : "start");
  q("[data-focus-reset]").onclick = () => update("reset");
  panel.querySelectorAll("[data-focus-duration]").forEach((b) => b.onclick = () => update("reset", Number(b.dataset.focusDuration)));
  document.addEventListener("pointerdown", outside);
  document.addEventListener("keydown", keydown);
  document.addEventListener("visibilitychange", refreshClock);
  window.addEventListener("appearancechange", renderTheme);
  window.addEventListener("focuspreferencechange", applyDuration);
  window.addEventListener("hashchange", onRoute);
  window.addEventListener("storage", onStorage);
  renderTheme();
  update();
  return () => {
    clearInterval(timer);
    clearTimeout(clearNotice);
    document.removeEventListener("pointerdown", outside);
    document.removeEventListener("keydown", keydown);
    document.removeEventListener("visibilitychange", refreshClock);
    window.removeEventListener("appearancechange", renderTheme);
    window.removeEventListener("focuspreferencechange", applyDuration);
    window.removeEventListener("hashchange", onRoute);
    window.removeEventListener("storage", onStorage);
    routeVersion++;
    search?.close();
    root.replaceChildren();
  };
}
