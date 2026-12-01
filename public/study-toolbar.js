import { esc, icon } from "./icons.js";
import { bank, findTopic, topics } from "./core-word-bank.js";
import { readingSets } from "./reading-lab.js";
import { listeningSets } from "./input-listening.js";
import { lexisModules } from "./input-lexis.js";
import { canonicalInputUnit } from "./input-routes.js";
import { grammarUnits } from "./advanced-grammar.js";
import { cet4GrammarUnits } from "./cet4-grammar.js";
import { grammarDrills, drillLevels } from "./grammar-drills.js";
import { writingBank, speakingBank } from "./output-content.js";
import { units } from "./material-lessons.js";
import { sentences, sentencePatterns, rootFamilies } from "./sentence-data.js";
import { debates, idioms, dialogues } from "./real-english-data.js";
import { translations, translationLevels } from "./translation-data.js";
import { loadRealExamIndex, studioSections } from "./training-catalog.js";
import { getAccountScope, getState, saveFocusSession } from "./sync.js";
import { cycleTheme, getAppearance, THEME_LABELS } from "./theme.js";

const sections = {
  pastpapers: ["剑雅真题库", "book"],
  words: ["核心词库", "words"],
  reading: ["限时阅读", "book"],
  listening: ["听力精练", "headphones"],
  lexis: ["学术搭配", "layers"],
  accuracy: ["语法与改写", "grammar"],
  writing: ["独立写作", "pen"],
  speaking: ["口语话题", "mic"],
  materials: ["资料精练", "stack"],
  ...studioSections,
};
const kindLabels = { chart: "图表", map: "地图", process: "流程", letter: "书信", essay: "大作文" };
const normalize = (value) => value.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[’‘]/g, "'")
  .trim().toLowerCase().replace(/\s+/g, " ");

export function buildStudyIndex({ includeWordBooks = false, includeTranscripts = false } = {}) {
  const index = [];
  function add(section, unit, title, detail, extra = "") {
    index.push({
      section, title, detail, href: "#/" + section + (unit ? "/" + unit : ""),
      name: normalize(title),
      terms: normalize([title, detail, extra, sections[section][0], section].join(" ")),
    });
  }
  for (const w of bank) {
    const topic = findTopic(w.topic);
    add("words", "card/" + w.id, w.term, w.gloss, [w.collocation, topic.kind, topic.title].join(" "));
  }
  if (includeWordBooks) {
    for (const book of topics) {
      add("words", book.id + "/train", book.title,
        book.kind + "词书 · " + book.words.length + " 词", [book.focus, book.id].join(" "));
    }
  }
  function addPassage(section, route, set, tags) {
    const t = set.ted;
    if (t) {
      const type = section === "reading" ? "深度精读" : "演讲精听";
      add(section, route, "TED " + type + " · " + t.zhTitle, t.speaker + " · " + t.talkTitle,
        ["TED", type, t.level, t.topic, set.id, set.title, set.subtitle].join(" "));
    } else add(section, route, set.title, set.subtitle, tags);
  }
  for (const r of readingSets) addPassage("reading", r.id, r, r.track);
  listeningSets.forEach((s, i) => addPassage("listening", canonicalInputUnit("listening", i), s, "Part " + s.part + " " + s.id));
  if (includeTranscripts) listeningSets.forEach((s, i) => {
    const unit = canonicalInputUnit("listening", i);
    const title = "听力原文复盘 · " + s.title;
    const detail = s.ted?.talkTitle || s.subtitle;
    index.push({ section: "listening", title, detail, href: "#/transcript/listening/" + unit,
      name: normalize(title), terms: normalize([title, detail, s.id, "Audioscript transcript 听力原文复盘页"].join(" ")) });
  });
  lexisModules.forEach((s, i) => add("lexis", canonicalInputUnit("lexis", i), s.title, s.focus,
    s.terms.map((t) => t.term + " " + t.gloss).join(" ")));
  for (const lesson of cet4GrammarUnits)
    add("accuracy", lesson.id, lesson.title, lesson.label, "四级基础入门 " + lesson.rule);
  grammarUnits.forEach(([cn, en], i) => {
    const lesson = grammarDrills[i];
    add("accuracy", i + 1, cn, en, "共9项 微课精讲 " + lesson.rule);
    lesson.questions.forEach((q, j) => {
      const number = "Q" + (j + 1);
      add("accuracy", (i + 1) + "/" + number.toLowerCase(), cn + " · " + number, q.prompt,
        ["阶梯强化", drillLevels[Math.floor(j / 2)], en, ...q.answers, q.explanation].join(" "));
    });
  });
  for (const w of writingBank("all")) add("writing", "0/" + w.id, w.title, w.prompt, kindLabels[w.kind]);
  for (const s of speakingBank()) add("speaking", "0/" + s.id, s.title, s.cue, s.topic + " " + s.category);
  for (const u of units) add("materials", u.id, u.name, u.words,
    [u.category, u.level, u.bookTag, u.summary, u.transfer].join(" "));
  add("sentences", "", "长难句精读与词根词族工坊", "12 大语法结构 · 句法解剖、词根溯源与仿写",
    "100个句子记完7000个雅思单词 Word Power Made Easy 词根联想记忆法");
  add("realenglish", "", "真实英语思辨与地道表达馆", "议题对谈、习语自测与角色扮演",
    "Taking Sides Simon Ideas for IELTS Topics Golden Idioms English Conversation");
  add("translation", "", "顾家北式汉译英与词伙造句馆", "三级提示、词伙核对与译文润色", "100句翻译 顾家北词伙");
  for (const pattern of sentencePatterns) {
    add("sentences", "pattern/" + pattern.id, pattern.name, pattern.formula,
      [pattern.id, pattern.enName, pattern.tip, "长难句语法结构"].join(" "));
    for (const s of sentences.filter(s => s.pattern === pattern.id)) {
      add("sentences", "read/" + s.id, s.title, s.text,
        [s.id, s.topic, s.level, pattern.name, pattern.enName, pattern.id, s.formula, s.translation,
          s.source?.label, s.representative ? "典范代表句" : "", "长难句精读 三题微测", ...s.words.map(w => w.term)].join(" "));
    }
  }
  for (const r of rootFamilies) add("sentences", "roots/" + r.id, r.name, r.origin,
    "词根词族 " + r.name.replaceAll(" ", "") + " " + r.words.map(w => w.term + " " + w.meaning).join(" "));
  for (const d of debates) add("realenglish", "debates/" + d.id, d.title, d.question,
    "思辨对谈 " + d.background + " " + d.collocations.map(c => c.en + " " + c.zh).join(" "));
  for (const i of idioms) add("realenglish", "idioms/" + i.id, i.native, i.intent,
    ["习语 动词短语", i.scene, i.meaning, i.example].join(" "));
  for (const d of dialogues) add("realenglish", "dialogues/" + d.id, d.title, d.setting,
    "情景对话 跟读 " + d.turns.map(t => t.en + " " + t.intent).join(" "));
  for (const t of translations) add("translation", t.id, t.zh, t.level + " · " + t.topic,
    [translationLevels[t.level], "阶梯汉译英 四步精析", t.reference, t.review.upgrade,
      ...t.collocations.map(c => [c.zh, c.en, ...c.alternatives].join(" "))].join(" "));
  return index;
}

export function searchStudyIndex(index, query) {
  const q = normalize(query);
  if (!q) return [];
  const words = q.split(" ");
  const matches = [];
  for (const entry of index) {
    if (!words.every((w) => entry.terms.includes(w))) continue;
    let rank = 4;
    if (entry.name === q || entry.href.endsWith("/" + q) || normalize(entry.detail) === q) rank = 0;
    else if (entry.name.startsWith(q)) rank = 1;
    else if (entry.name.includes(q)) rank = 2;
    else if (normalize(entry.detail).includes(q)) rank = 3;
    matches.push({ entry, rank });
  }
  return matches.sort((a, b) => a.rank - b.rank).map((m) => m.entry);
}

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

const searchMarkup = `<dialog class="st-search" aria-labelledby="study-search-heading">
  <div class="st-dialog-inner">
    <header class="st-dialog-head"><h2 id="study-search-heading">搜索学习内容</h2>
      <button type="button" class="st-icon-button" data-search-close aria-label="关闭搜索">${icon("close", 17)}</button></header>
    <div class="st-query">${icon("search", 21)}<input data-study-query role="combobox" aria-autocomplete="list"
      aria-expanded="true" aria-controls="study-search-list" aria-label="搜索词条和练习" autocomplete="off" spellcheck="false"
      placeholder="输入英文、中文释义或练习标题…"></div>
    <p class="st-count" data-search-count role="status"></p>
    <div class="st-scroll"><div id="study-search-list" role="listbox" aria-label="搜索结果"></div>
      <button class="st-more" type="button" data-search-more hidden>显示更多结果</button></div>
    <footer class="st-search-keys"><span><kbd>↑</kbd> <kbd>↓</kbd> 选择</span><span><kbd>Enter</kbd> 打开</span><span><kbd>Esc</kbd> 关闭</span></footer>
  </div></dialog>`;

function bindSearch(root, dialog) {
  const input = dialog.querySelector("[data-study-query]");
  const list = dialog.querySelector("[role=listbox]");
  const more = dialog.querySelector("[data-search-more]");
  const count = dialog.querySelector("[data-search-count]");
  const trigger = root.querySelector("[data-study-search]");
  const batch = 30;
  let index, shortcuts, examSearch, results = [], active = 0, limit = batch, returnFocus;

  function markActive(scroll = false) {
    list.querySelector('[aria-selected="true"]')?.setAttribute("aria-selected", "false");
    const chosen = list.children[active];
    if (chosen) {
      input.setAttribute("aria-activedescendant", chosen.id);
      chosen.setAttribute("aria-selected", "true");
      if (scroll) chosen.scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  }
  function renderList() {
    list.innerHTML = results.slice(0, limit).map((r, i) => `<a id="study-option-${i}" role="option" tabindex="-1"
      aria-selected="false" href="${esc(r.href)}" class="st-result">
      <span class="st-result-icon">${icon(sections[r.section][1], 18)}</span>
      <span class="st-result-copy"><strong>${esc(r.title)}</strong><small>${esc(r.detail)}</small></span>
      <span class="st-result-type">${input.value.trim() ? esc(sections[r.section][0]) : icon("right", 15)}</span></a>`).join("");
    more.hidden = results.length <= limit;
    markActive();
  }
  function filter() {
    const searching = !!input.value.trim();
    results = searching ? searchStudyIndex(index, input.value) : shortcuts;
    active = 0;
    limit = batch;
    list.parentElement.scrollTop = 0;
    count.textContent = searching
      ? (results.length ? "找到 " + results.length + " 项内容" : "没有找到匹配的内容，试试更短的词或中文释义。")
      : "浏览学习模块";
    renderList();
  }
  function open() {
    if (dialog.open) { input.focus(); return; }
    index ??= buildStudyIndex({ includeWordBooks: true, includeTranscripts: true });
    shortcuts ??= Object.entries(sections).map(([section, [title]]) => ({
      section, title, href: "#/" + section, detail: index.filter((e) => e.section === section && e.href !== "#/" + section).length + " 项内容",
    }));
    input.value = "";
    examSearch ??= loadRealExamIndex().then(library => {
      const entries = [];
      function add(title, detail, path, extra = "") {
        entries.push({section: "pastpapers", title, detail, href: "#/pastpapers" + path,
          name: normalize(title), terms: normalize([title, detail, extra, "剑雅真题库 剑桥雅思 Cambridge IELTS"].join(" "))});
      }
      add("剑雅真题库", "阅读、听力、写作、口语", "");
      for (const book of library.books) for (const test of book.tests) {
        if (test.counts.listening || test.readOnly?.listening) {
          const title = `剑${book.number} ${book.category} · Test ${test.number} · 听力原文复盘`;
          entries.push({ section: "pastpapers", title, detail: book.title + " · Audioscript",
            href: `#/transcript/pastpapers/${book.id}/${test.number}`, name: normalize(title),
            terms: normalize([title, book.title, book.id, "Cambridge IELTS Audioscript transcript 听力原文复盘页"].join(" ")) });
        }
        for (const [skill, label] of Object.entries({listening:"听力",reading:"阅读",writing:"写作",speaking:"口语"})) {
          if (test.counts[skill] || test.readOnly?.[skill]) add("剑" + book.number + " " + book.category + " · Test " + test.number + " · " + label,
            book.title + " · " + (test.counts[skill] ? test.counts[skill] + " 题" : "查阅原卷"), "/" + book.id + "/" + test.number + "/" + skill,
            skill === "reading" ? (test.titles || []).join(" ") : "");
        }
      }
      if (library.essays.count) add("历年雅思大作文真题", "2015–2020 · " + library.essays.count + " 题", "/essays");
      index.push(...entries);
      const shortcut = shortcuts.find(entry => entry.section === "pastpapers");
      shortcut.detail = entries.length - 1 + " 项内容";
      if (dialog.open) filter();
    }).catch(() => { examSearch = undefined; });
    filter();
    returnFocus = document.activeElement;
    dialog.showModal();
    input.focus();
  }
  function keydown(e) {
    if (e.isComposing) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      open();
    }
    if (e.target !== input) return;
    const direction = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (direction && results.length) {
      e.preventDefault();
      active = Math.max(0, Math.min(results.length - 1, active + direction));
      if (active >= limit) { limit += batch; renderList(); }
      markActive(true);
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      list.children[active]?.click();
    }
  }
  trigger.addEventListener("click", open);
  document.addEventListener("keydown", keydown);
  input.addEventListener("input", filter);
  more.onclick = () => { limit += batch; renderList(); input.focus({ preventScroll: true }); };
  list.onclick = (e) => { if (e.target.closest("a")) dialog.close(); };
  dialog.querySelector("[data-search-close]").onclick = () => dialog.close();
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  dialog.addEventListener("close", () => {
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });
  return () => document.removeEventListener("keydown", keydown);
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
  root.insertAdjacentHTML("beforeend", searchMarkup);
  const q = (s) => root.querySelector(s);
  const panel = q("[data-focus-clock]").closest("section");
  const trigger = q("[data-study-focus]");
  const themeButton = q("[data-study-theme]");
  const dialog = q("dialog");
  const unbindSearch = bindSearch(root, dialog);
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
  function escape(e) {
    if (e.key === "Escape" && !panel.hidden && !dialog.open) { e.preventDefault(); setPanel(false, true); }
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
    if (dialog.open) dialog.close();
  }
  trigger.onclick = () => setPanel(panel.hidden);
  themeButton.onclick = () => cycleTheme();
  q("[data-focus-close]").onclick = () => setPanel(false, true);
  q("[data-focus-toggle]").onclick = () => update(state.endsAt ? "pause" : "start");
  q("[data-focus-reset]").onclick = () => update("reset");
  panel.querySelectorAll("[data-focus-duration]").forEach((b) => b.onclick = () => update("reset", Number(b.dataset.focusDuration)));
  document.addEventListener("pointerdown", outside);
  document.addEventListener("keydown", escape);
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
    unbindSearch();
    document.removeEventListener("pointerdown", outside);
    document.removeEventListener("keydown", escape);
    document.removeEventListener("visibilitychange", refreshClock);
    window.removeEventListener("appearancechange", renderTheme);
    window.removeEventListener("focuspreferencechange", applyDuration);
    window.removeEventListener("hashchange", onRoute);
    window.removeEventListener("storage", onStorage);
    if (dialog.open) dialog.close();
    root.replaceChildren();
  };
}
