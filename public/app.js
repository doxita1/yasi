import { icon, esc } from "./icons.js";
import { getDay, weekTitles } from "./curriculum.js";
import {
  getAccountInfo,
  getState,
  initSync,
  refreshSync,
  subscribe,
} from "./sync.js";
import { isSharedBlock } from "./shared-blocks.js";
import { mountAccountSwitcher, chatGPTLoginLink } from "./account-switcher.js";
import { createAdminShell } from "./admin-shell.js";
import {
  deskHtml,
  bindDesk,
  mountStudyDay,
  labReportHtml,
  isDayDone,
  currentStudyDay,
  trainingOverviewHtml,
  studyDays,
} from "./exam-desk.js";
import { trainingCounts, studioSections } from "./training-catalog.js";
import { bindHomeLibrary } from "./home-library.js";
import { minutesFor } from "./pacing.js";
import { buildSmartPlan } from "./smart-planner.js";
import { cycleTheme, getAppearance, syncAppearance, THEME_LABELS } from "./theme.js";
import { mountStudyToolbar } from "./study-toolbar-mount.js";
import { mountSettingsNav } from "./settings-nav.js";
import { mobileNavigationHtml, mobileTabForRoute } from "./mobile-navigation.js";

const BASE = {
  vocab: ["单词", "words", "vocab"],
  grammar: ["语法", "grammar", "grammar"],
  exam: ["雅思专项", "headphones", "exam"],
  work: ["职场对话", "chat", "work"],
};
const TABS = [
  [
    "学习空间",
    [
      ["home", "home", "学习工作台"],
      ["guide", "compass", "新手指南"],
      ["placement", "flag", "定级测试"],
      ["plan", "target", "智能计划"],
      ["coach", "spark", "AI 私教工坊"],
      ["words", "words", "雅思核心词汇"],
      ["courses", "layers", "全部课程"],
      ["quickreview", "review", "每日复习"],
      ["mistakes", "review", "雅思错题本"],
      ["report", "chart", "学习报告"],
      ["materials", "layers", "资料精练"],
    ],
  ],
  [
    "雅思训练",
    [
      ["pastpapers", "book", "剑雅真题库"],
      ["reading", "book", "限时阅读"],
      ["listening", "headphones", "听力精练"],
      ["writing", "pen", "写作批改"],
      ["speaking", "mic", "口语考场"],
      ["lexis", "words", "学术搭配"],
      ["synonyms", "layers", "同义替换"],
      ["dictation", "headphones", "词汇听写"],
      ["accuracy", "grammar", "语法与改写"],
      ["mocks", "flag", "模拟考试"],
    ],
  ],
  ["通识与深度精进", Object.entries(studioSections).map(([path, [label, sym]]) => [path, sym, label])],
];
const DAYS = studyDays;
const state = () => getState();
const curTrack = () => state().profile.track || "undecided";
const section = (name, action = "") =>
  '<div class="sectionTop"><h2>' + name + "</h2>" + action + "</div>";
const link = (path, contents, cls = "") =>
  '<a href="#/' + path + '" class="' + cls + '">' + contents + "</a>";
const btn = (path, text, kind = "", sym = "arrow") =>
  link(path, esc(text) + icon(sym, 15), "btn " + kind);
const glyph = (id) =>
  '<span class="tileIcon ' +
  BASE[id][2] +
  '">' +
  icon(BASE[id][1], 22) +
  "</span>";
const cleanDay = (n) => Math.max(1, Math.min(DAYS, parseInt(n, 10) || 1));
const monthDay = (date, long = false) =>
  new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    ...(long ? { weekday: "long" } : {}),
  }).format(date);
const labelDate = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
let attemptRows = [],
  attemptsByBlock = new Map(),
  indexedAttempts,
  indexedAt;
function indexAttempts() {
  const { attempts, savedAt } = state();
  if (attempts === indexedAttempts && savedAt === indexedAt) return;
  indexedAttempts = attempts;
  indexedAt = savedAt;
  attemptRows = Object.values(attempts).filter(
    (a) =>
      Number.isInteger(a.day) && a.day >= 1 && a.day <= DAYS && BASE[a.blockId],
  );
  attemptsByBlock = new Map();
  for (const a of attemptRows) {
    const key = a.day + "/" + a.blockId;
    if (!attemptsByBlock.has(key)) attemptsByBlock.set(key, []);
    attemptsByBlock.get(key).push(a);
  }
}
const sessionLines = () => attemptRows;
function chooseAttempt(day, id) {
  const possible = (attemptsByBlock.get(day + "/" + id) || []).filter(
    (a) => a.track === curTrack() || isSharedBlock(day, id),
  );
  return possible.sort(
    (a, b) =>
      Number(!!b.completed) - Number(!!a.completed) ||
      String(b.updatedAt || "").localeCompare(a.updatedAt || ""),
  )[0];
}
function incomplete() {
  return sessionLines()
    .filter(
      (a) =>
        (!a.completed || a.activeRepeat) &&
        (a.track === curTrack() || isSharedBlock(a.day, a.blockId)),
    )
    .sort((a, b) => String(b.updatedAt || "").localeCompare(a.updatedAt || ""));
}
function completeBlocks(day) {
  return Object.keys(BASE).filter((k) => chooseAttempt(day, k)?.completed)
    .length;
}
function nextUnit(day) {
  const pending = getDay(day, curTrack()).blocks.find(
    (b) => !chooseAttempt(day, b.id)?.completed,
  );
  return pending?.id || "vocab";
}
function current() {
  const paused = incomplete()[0];
  if (paused)
    return {
      day: paused.day,
      id: paused.blockId,
      paused: true,
      item: (paused.itemIndex || 0) + 1,
    };
  for (let d = 1; d <= DAYS; d++)
    if (completeBlocks(d) < Object.keys(BASE).length)
      return { day: d, id: nextUnit(d), paused: false, item: 1 };
  return { day: DAYS, id: "work", paused: false, item: 1 };
}
function getSummary() {
  const rows = Object.values(state().attempts),
    seen = new Set(
      sessionLines()
        .filter((a) => a.completed)
        .map((a) => a.day + ":" + a.blockId),
    );
  const actual = {};
  for (const a of rows) {
    if (a.studyDate) actual[a.studyDate] ??= 0;
    for (const [d, s] of Object.entries(a.activity || {}))
      actual[d] = (actual[d] || 0) + (Number(s) || 0);
  }
  return {
    finished: seen.size,
    actual,
    studied: Object.keys(actual).length,
  };
}
function barStatus() {
  const s = state().syncStatus;
  return (
    '<span class="dot ' +
    (["synced", "local"].includes(s) ? "" : "pending") +
    '"></span>' +
    ({
      synced: "进度已同步",
      pending: "等待同步",
      offline: "待联网同步",
      local: "暂存于浏览器",
      "storage-error": "存储异常",
    }[s] || "正在同步")
  );
}
function weekStrip(week, sel) {
  return (
    '<div class="weekStrip">' +
    Array.from({ length: 6 }, (_, i) => {
      const d = (week - 1) * 6 + i + 1;
      return link(
        "day/" + d,
        "<span>Day</span><i>" + String(d).padStart(2, "0") + "</i>",
        (d === sel ? "sel " : "") + (isDayDone(d) ? "learned" : ""),
      );
    }).join("") +
    "</div>"
  );
}
const pageHead = (title, desc = "", over = "", extra = "") =>
  '<header class="pageHead"><div>' +
  (over ? '<span class="eyebrow">' + esc(over) + "</span>" : "") +
  "<h1>" +
  esc(title) +
  "</h1>" +
  (desc ? "<p>" + esc(desc) + "</p>" : "") +
  "</div>" +
  extra +
  "</header>";
function taskRow(day, b) {
  const a = chooseAttempt(day, b.id),
    done = !!a?.completed;
  const sub = done
    ? "已完成 · 可再次练习"
    : a
      ? "从第 " + ((a.itemIndex || 0) + 1) + " 题继续"
      : {
          vocab: "发音、搭配与主动回忆",
          grammar: "语境判断与造句",
          exam: "按题型练习与订正",
          work: "情境表达与追问",
        }[b.id];
  return link(
    "learn/" + day + "/" + b.id,
    glyph(b.id) +
      '<span><span class="taskName">' +
      esc(b.title) +
      '</span><span class="taskDesc">' +
      esc(sub) +
      '</span></span><span class="taskEnd"><span>' +
      b.minutes +
      ' 分钟</span><span class="circleArrow">' +
      icon(done ? "check" : "right", 13) +
      "</span></span>",
    "task",
  );
}
function resumePanel() {
  const pending = incomplete().slice(0, 3);
  if (!pending.length) return "";
  return (
    '<section class="panel">' +
    section("未完成的练习") +
    '<div class="taskList">' +
    pending
      .map((a) =>
        taskRow(a.day, {
          ...getDay(a.day, curTrack()).blocks.find((b) => b.id === a.blockId),
          title: "第 " + a.day + " 天 · " + BASE[a.blockId][0],
        }),
      )
      .join("") +
    "</div></section>"
  );
}
const phases = [
  [1, 2, "起点诊断"],
  [3, 8, "打牢基础"],
  [9, 16, "专项提升"],
  [17, 22, "限时训练"],
  [23, 26, "模拟与复测"],
];
function courses(filter) {
  let idx = Number(filter) || 0;
  let show = idx ? phases[idx - 1] : [1, 26, "全部"];
  if (!show) show = [1, 26, "全部"];
  return (
    pageHead(
      "全部课程",
      weekTitles.length + " 周 · " + DAYS + " 个学习日。每一天都可提前进入，完成专项后用一道迁移任务订正。",
      "COURSE LIBRARY",
    ) +
    trainingOverviewHtml() +
    '<div class="filters">' +
    ["全部阶段", ...phases.map((p) => p[2])]
      .map((x, i) =>
        link("courses/" + i, x, "pill " + (idx === i ? "active" : "")),
      )
      .join("") +
    link("mocks", trainingCounts.mocks + " 轮模拟考试 " + icon("right", 14), "miniAction") +
    '</div><div class="weeksGrid">' +
    weekTitles
      .map((name, i) => {
        const w = i + 1;
        if (w < show[0] || w > show[1]) return "";
        return (
          '<article class="panel weekCard"><div class="sectionRow"><span class="roundNum">WEEK ' +
          String(w).padStart(2, "0") +
          '</span><span class="mutedRow">' +
          phases.find((p) => w >= p[0] && w <= p[1])[2] +
          "</span></div><h3>" +
          esc(name) +
          "</h3>" +
          weekStrip(w, currentStudyDay()) +
          "</article>"
        );
      })
      .join("") +
    "</div>"
  );
}
function subject(id, rawWeek) {
  if (!BASE[id]) return courses();
  const w = Math.min(
    26,
    Math.max(1, Number(rawWeek) || Math.ceil(current().day / 6)),
  );
  return (
    pageHead(BASE[id][0] + "练习", weekTitles[w - 1], "PRACTICE ROOM") +
    '<div class="sectionRow filters"><div class="dateNav">' +
    (w > 1 ? link("subject/" + id + "/" + (w - 1), icon("left", 14)) : "") +
    "<b>第 " +
    w +
    " 周</b>" +
    (w < 26 ? link("subject/" + id + "/" + (w + 1), icon("right", 14)) : "") +
    "</div>" +
    link("courses", "全部学习日 " + icon("right", 14), "miniAction") +
    '</div><section class="panel"><div class="taskList">' +
    Array.from({ length: 6 }, (_, i) => {
      const d = (w - 1) * 6 + i + 1,
        b = getDay(d, curTrack()).blocks.find((x) => x.id === id);
      return taskRow(d, { ...b, title: "第 " + d + " 天 · " + b.title });
    }).join("") +
    "</div></section>"
  );
}
function report(plannerReportHtml) {
  const sum = getSummary(),
    pending = incomplete(),
    days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i - 6);
      const date = labelDate(d);
      return [date, sum.actual[date]];
    }),
    max = Math.max(...days.map(([, seconds]) => seconds || 0), 60);
  const mockRecords = Object.values(state().attempts).filter((a) => a.mock);
  const mockDone = mockRecords.filter((a) => a.completed).length;
  return (
    pageHead(
      "学习报告",
      "查看各项训练的积累，找到下一步值得花时间的练习。",
      "LEARNING REPORT",
      link("plan/calculator", "打开四科算分与提分路径 " + icon("right", 14), "miniAction"),
    ) +
    plannerReportHtml(buildSmartPlan(state())) +
    '<div class="dashboard"><div class="column">' + labReportHtml() +
    '<details class="panel panelBody" data-report-foundation><summary>基础补练诊断与作品</summary></details>' +
    '<section class="panel panelBody"><h2 class="cardTitle">最近七天的计时练习</h2><p class="pageNote">仅汇总练习中记录的时长。有学习记录但没有累计时长的日期标为「未计时」。</p><div class="barGrid">' +
    days
      .map(([d, seconds]) => {
        let label = "无记录";
        if (seconds === 0) label = "未计时";
        if (seconds > 0) label = seconds < 60 ? "不足 1 分" : Math.round(seconds / 60) + " 分";
        const height = seconds ? Math.max(3, Math.round((seconds / max) * 57)) : 0;
        return "<div><small>" + label + '</small><i style="min-height:0;height:' +
          height + 'px"></i><span>' + esc(d.slice(5)) + "</span></div>";
      })
      .join("") +
    "</div></section>" +
    resumePanel() +
    '</div><aside class="column"><section class="panel sideCard"><h2 class="cardTitle">学习记录</h2><div class="ringInfo"><p><b>' +
    sum.finished +
    " / " + (DAYS * Object.keys(BASE).length) + "</b>已完成基础补练</p><p><b>" +
    pending.length +
    " 项</b>进行中的基础补练</p><p><b>" +
    sum.studied +
    ' 天</b>有练习记录</p></div></section><section class="panel sideCard"><h2 class="cardTitle">阶段模拟</h2><p class="pageNote">' +
    trainingCounts.mocks + ' 轮独立试题，听、说、读、写分科作答。已交 ' + mockDone +
    ' 场，' + (mockRecords.length - mockDone) + ' 场进行中。</p>' +
    btn("mocks", "进入模拟考试", "green") +
    "</section></aside></div>" + trainingOverviewHtml()
  );
}
const route = () =>
  location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
const nav = (path) => {
  location.hash = path.startsWith("#") ? path : "#/" + path.replace(/^\//, "");
};
function shell() {
  const items = TABS.map(
    ([title, tabs]) =>
      '<div class="navGroup"><div class="navCaption">' +
      title +
      "</div>" +
      tabs
        .map(
          ([path, sym, label]) =>
            '<a class="navLink" data-nav="' +
            path +
            '" href="#/' +
            path +
            '">' +
            icon(sym, 18) +
            label +
            "</a>",
        )
        .join("") +
      "</div>",
  ).join("");
  document.querySelector("#shell").innerHTML =
    '<div class="shell"><button class="shade" aria-label="关闭导航" tabindex="-1"></button><aside class="sidebar" id="study-nav">' +
    link(
      "home",
      '<img src="/assets/mark.svg" alt=""><span><strong>拾阶英语</strong><small>IELTS STUDIO</small></span>',
      "brand",
    ) +
    '<nav aria-label="学习导航">' +
    items +
    '</nav><div class="sideFoot"><a class="navLink" data-nav="settings" href="#/settings">' +
    icon("settings", 18) +
    '学习设置</a><button type="button" class="sideTheme" disabled>' +
    icon("leaf", 15) +
    '<span></span><small>切换</small></button></div></aside><div class="mainarea"><header class="topbar"><button class="menuToggle" aria-label="展开导航" aria-controls="study-nav" aria-expanded="false">' +
    icon("menu") +
    '</button><span class="mobileBrand">拾阶英语</span><div class="crumb">' +
    icon("book", 15) +
    " 学习空间 " +
    icon("right", 11) +
    '<b id="crumb"></b></div><div class="timebar"><div data-study-toolbar></div><span class="calendarDate">' +
    monthDay(new Date(), true) +
    "</span>" +
    '<div data-account-switcher></div>' +
    '</div></header><main class="content" id="main" tabindex="-1"></main><footer class="studioFooter">拾阶英语 · IELTS Studio</footer>' +
    mobileNavigationHtml() + '</div></div>';
  const sideTheme = document.querySelector(".sideTheme");
  function updateThemeLabel() {
    const label = THEME_LABELS[getAppearance().theme];
    sideTheme.querySelector("span").textContent = label;
    sideTheme.setAttribute("aria-label", "切换护眼主题，当前为" + label);
  }
  updateThemeLabel();
  window.addEventListener("appearancechange", updateThemeLabel);
  sideTheme.onclick = () => cycleTheme();
  const toggle = document.querySelector(".menuToggle");
  const narrow = matchMedia("(max-width: 768px)");
  function setDrawer(open, restoreFocus = false) {
    document.querySelector(".shell").classList.toggle("open", open);
    document.querySelector(".sidebar").inert = narrow.matches && !open;
    document.querySelector(".mainarea").inert = open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) (document.querySelector(".sidebar [aria-current]") || document.querySelector(".sidebar .brand")).focus();
    else if (restoreFocus) toggle.focus();
  }
  toggle.onclick = () => setDrawer(true);
  document.querySelector(".shade").onclick = () => setDrawer(false, true);
  document.querySelector(".sidebar").addEventListener("click", (event) => {
    if (narrow.matches && event.target.closest("a")) setDrawer(false, true);
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true")
      setDrawer(false, true);
  });
  narrow.addEventListener("change", () => setDrawer(false));
  window.addEventListener("hashchange", () => setDrawer(false));
  setDrawer(false);
}
let dispose = () => {},
  version = 0,
  suspended = false,
  pendingSummary;
const routeStyles = new Map();
function loadRouteStyles(href) {
  if (!routeStyles.has(href)) routeStyles.set(href, new Promise(resolve => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = resolve;
    link.onerror = () => {
      link.remove();
      routeStyles.delete(href);
      resolve();
    };
    document.head.append(link);
  }));
  return routeStyles.get(href);
}
async function render({ navigation = false, remote = false } = {}) {
  if (suspended) return;
  pendingSummary = undefined;
  const run = ++version;
  const [raw, a, b, attemptId] = route(),
    page = raw || "home",
    main = document.querySelector("#main");
  const path = route().join("/") || "home";
  const resetScroll = !remote && (window.scrollY !== 0 || window.scrollX !== 0);
  if (navigation && page === "admin" && dispose?.selectTab && getAccountInfo().isSuperAdmin) {
    main.dataset.route = path;
    dispose.selectTab(a);
    return;
  }
  const openDetails = remote ? [...main.querySelectorAll("details")].map(el => el.open) : [];
  dispose?.();
  dispose = () => {};
  indexAttempts();
  const name =
    {
      admin: "管理后台",
      home: "学习工作台",
      guide: "雅思新手指南",
      placement: "5 分钟雅思定级测试",
      plan: "智能计划",
      coach: "AI 私教工坊",
      courses: "全部课程",
      review: "复习本",
      report: "学习报告",
      mocks: "模拟考试",
      pastpapers: "剑雅真题库",
      settings: "学习设置",
      day: "学习日",
      learn: "课程练习",
      subject: BASE[a]?.[0],
      reading: "阅读训练",
      transcript: "听力原文复盘",
      listening: "听力精练",
      writing: "写作批改",
      speaking: "口语考场",
      words: b === "flashcards" || attemptId === "flashcards" ? "沉浸闪卡" : a === "errors" ? "单词错题本" : "四级夯基 → 雅思核心词汇",
      quickreview: "每日复习",
      materials: "资料精练",
      dictation: a === "part1" ? "Part 1 速记专项" : "词汇听写",
      lexis: "学术词汇",
      synonyms: "高频同义替换库",
      accuracy: "语法与改写",
      mistakes: "雅思错题本",
    }[page] || studioSections[page]?.[0] || "学习工作台";
  document.title = name + " · 拾阶英语";
  document.querySelector("#crumb").textContent = name;
  const selected =
    page === "subject"
      ? "subject/" + a
      : page === "learn"
        ? "subject/" + b
        : page === "day"
          ? "courses"
          : page === "transcript" ? (a === "pastpapers" ? "pastpapers" : "listening") : page;
  const mobileTab = mobileTabForRoute(path);
  document.querySelectorAll("[data-nav], [data-mobile-nav]").forEach((el) => {
    const active = el.dataset.nav ? el.dataset.nav === selected : el.dataset.mobileNav === mobileTab;
    el.classList.toggle("active", active);
    if (active) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  if (!remote) {
    main.replaceChildren();
    if (resetScroll) window.scrollTo(0, 0);
  }
  main.dataset.route = path;
  try {
    const info = getAccountInfo();
    const foot = document.querySelector(".sideFoot");
    const adminLink = foot.querySelector('[data-nav="admin"]');
    if (!info.isSuperAdmin) adminLink?.remove();
    else if (!adminLink)
      foot.insertAdjacentHTML(
        "afterbegin",
        `<a class="navLink ${page === "admin" ? "active" : ""}" data-nav="admin" href="#/admin">${icon("shield", 18)}管理后台</a>`,
      );
    document.body.classList.toggle("restricted", !!info.accessRestricted);
    if (info.accessRestricted) {
      main.innerHTML = `<section class="accessGate"><small>IELTS STUDIO　 /　 ACCESS</small>${icon("shield", 36)}<h1>白名单访问限制</h1><p>${esc(info.blockedMessage || "学习室目前仅向白名单成员开放。请使用已获准的账号登录。")}</p>${info.hostEmail ? `<p>${esc(info.hostEmail)}</p>` : ""}<div>${chatGPTLoginLink()}<button class="btn" id="gateLogin">登录站内账号</button></div></section>`;
      main.querySelector("#gateLogin").onclick = () => window.dispatchEvent(new Event("accountlogin"));
      return;
    }
    if (page === "admin") {
      if (!info.isSuperAdmin) {
        main.innerHTML = `<section class="accessGate">
          <small>IELTS STUDIO / ADMIN</small>
          ${icon("shield", 36)}
          <h1>仅限超级管理员访问</h1>
          <p>请使用已获超级管理员授权的 ChatGPT 账号登录管理后台。</p>
          ${info.hostEmail ? `<p>当前登录的 ChatGPT 账号是 ${esc(info.hostEmail)}。</p>` : ""}
          <div>${chatGPTLoginLink()}<a class="btn" href="#/home">返回学习工作台</a></div>
        </section>`;
        return;
      }
      const adminRoot = createAdminShell(main, a);
      const { mountAdmin } = await import("./admin.js");
      if (run === version) dispose = mountAdmin(main, a, adminRoot);
      return;
    }
    const week = Number(a) || undefined;
    if (page === "guide") {
      const [{ mountGuide }, calculator] = await Promise.all([
        import("./guide.js"), a === "scoring" && import("./band-calculator.js"),
        a === "scoring" && loadRouteStyles("/band-calculator.css"),
      ]);
      if (run === version) dispose = mountGuide(main, { section: a, item: b, mountBandCalculator: calculator?.mountBandCalculator });
      return;
    }
    if (page === "placement") {
      const { mountPlacement } = await import("./placement.js");
      if (run === version) dispose = mountPlacement(main, { retake: a === "retake" });
      return;
    }
    if (page === "transcript") {
      const { mountListeningTranscript } = await import("./listening-transcript.js");
      if (run !== version) return;
      dispose = mountListeningTranscript(main, route().slice(1));
      return;
    }
    if (page === "pastpapers") {
      const { mountRealExams } = await import("./real-exams.js");
      if (run === version) dispose = mountRealExams(main, route().slice(1));
      return;
    }
    if (page === "plan") {
      const [{ mountPlanView }] = await Promise.all([
        import("./plan-view.js"), loadRouteStyles("/band-calculator.css"),
      ]);
      if (run === version) dispose = mountPlanView(main, { section: a });
      return;
    }
    if (page === "sentences") {
      const { mountSentenceStudio } = await import("./sentence-studio.js");
      if (run === version) dispose = mountSentenceStudio(main, { section: a, item: b });
      return;
    }
    if (page === "realenglish") {
      const { mountRealEnglish } = await import("./real-english.js");
      if (run === version) dispose = mountRealEnglish(main, { tab: a, item: b });
      return;
    }
    if (page === "translation") {
      const { mountTranslationStudio } = await import("./translation-studio.js");
      if (run === version) dispose = mountTranslationStudio(main, { id: a });
      return;
    }
    if (page === "synonyms") {
      const [{ mountSynonymsStudio }] = await Promise.all([
        import("./synonyms-studio.js"), loadRouteStyles("/synonyms-studio.css"),
      ]);
      if (run === version) dispose = mountSynonymsStudio(main, { groupId: a });
      return;
    }
    if (page === "coach") {
      const { mountCoach } = await import("./ai-coach.js");
      if (run === version) dispose = mountCoach(main);
      return;
    }
    if (page === "reading") {
      const { mountReadingRoom } = await import("./reading-room.js");
      if (run === version)
        dispose = mountReadingRoom(main, {
          setId: a,
          question: b,
          attemptId,
          track: curTrack(),
          onNavigate: nav,
        });
      return;
    }
    if (page === "words") {
      const { mountCoreWords } = await import("./core-words.js");
      if (run === version)
        dispose = mountCoreWords(main, { unit: a, view: b, mode: attemptId, onNavigate: nav });
      return;
    }
    if (page === "quickreview") {
      const { mountQuickReview } = await import("./daily-review.js");
      if (run === version)
        dispose = mountQuickReview(main, {
          minutes: minutesFor(state().profile.dailyMinutes),
        });
      return;
    }
    if (page === "materials") {
      const { mountMaterials } = await import("./materials.js");
      if (run === version)
        dispose = mountMaterials(main, { unit: a, question: b });
      return;
    }
    if (page === "dictation" && a === "part1") {
      const [{ mountPart1Drill }] = await Promise.all([
        import("./part1-drill.js"), loadRouteStyles("/part1-drill.css"),
      ]);
      if (run === version) dispose = mountPart1Drill(main, {
        question: /^q\d+$/.test(b || "") ? Number(b.slice(1)) - 1 : undefined,
        attemptKey: attemptId ? decodeURIComponent(attemptId) : undefined,
      });
      return;
    }
    if (page === "listening" || page === "lexis" || page === "dictation") {
      const { mountInputLab } = await import("./input-lab.js");
      if (run === version)
        dispose = mountInputLab(main, {
          mode: page,
          week: a,
          study: b === "study",
          question: /^q\d+$/.test(b || "") ? Number(b.slice(1)) - 1 : undefined,
          attemptKey: attemptId ? decodeURIComponent(attemptId) : undefined,
          track: curTrack(),
          onNavigate: nav,
        });
      return;
    }
    if (page === "writing" || page === "speaking") {
      const [{ mountOutputLab }] = await Promise.all([
        import("./output-lab.js"),
        ...(page === "speaking" ? [loadRouteStyles("/speaking-pro.css")] :
          [loadRouteStyles("/writing-charts.css"), loadRouteStyles("/writing-phrases.css")]),
      ]);
      if (run === version)
        dispose = mountOutputLab(main, {
          mode: page,
          week,
          topic: b,
          startPart2: page === "speaking" && attemptId === "part2",
          track: curTrack(),
          onNavigate: nav,
        });
      return;
    }
    if (page === "accuracy") {
      const { mountGrammarRoom } = await import("./advanced-grammar.js");
      if (run === version)
        dispose = mountGrammarRoom(main, { unit: a, question: b, onNavigate: nav });
      return;
    }
    if (page === "day") {
      dispose = mountStudyDay(main, cleanDay(a));
      return;
    }
    if (page === "mistakes") {
      const { mountMistakeNotebook } = await import("./mistake-notebook.js");
      if (run === version) dispose = mountMistakeNotebook(main);
      return;
    }
    if (page === "learn") {
      const { mountPlayer } = await import("./player.js");
      if (run !== version) return;
      dispose = mountPlayer(main, {
        day: cleanDay(a),
        blockId: BASE[b] ? b : "vocab",
        track: curTrack(),
        onNavigate: nav,
        onUpdate: () => {},
      });
      return;
    }
    if (page === "review") {
      const { mountReview } = await import("./player.js");
      if (run !== version) return;
      dispose = mountReview(main, { itemKey: a === "item" && b ? decodeURIComponent(b) : "", onNavigate: nav, onUpdate: () => {} });
      return;
    }
    if (page === "settings") {
      const body = mountSettingsNav(main, a);
      const { mountSettings } = await import("./settings.js");
      if (run !== version) return;
      dispose = mountSettings(main, { section: a }, body);
      return;
    }
    if (page === "mocks") {
      let { mountMocks } = await import("./mocks.js");
      if (run === version)
        dispose = mountMocks(main, { onNavigate: nav, track: curTrack(), roundNumber: a });
      return;
    }
    if (page === "courses" || page === "subject") {
      const { resourcePanel } = await import("./resources.js");
      if (run !== version) return;
      main.innerHTML = page === "courses" ? courses(a) + resourcePanel() : subject(a, b) + resourcePanel(a);
      void bindHomeLibrary(main, getState);
    } else if (page === "report") {
      const [{ skillsPanel, bindEvidence, plannerReportHtml, bindActivityChart, mountQuestionTypeMastery }] = await Promise.all([
        import("./progress.js"),
        loadRouteStyles("/report-analytics.css"), loadRouteStyles("/question-type-analytics.css"),
      ]);
      if (run !== version) return;
      const restoreFoundation = remote && main.querySelector("[data-report-foundation][data-ready]");
      main.innerHTML = report(plannerReportHtml);
      void bindHomeLibrary(main, getState);
      const foundation = main.querySelector("[data-report-foundation]");
      function showFoundation() {
        foundation.insertAdjacentHTML("beforeend", skillsPanel(state(), getDay));
        foundation.dataset.ready = "";
        foundation.ontoggle = null;
      }
      if (restoreFoundation) showFoundation();
      else foundation.ontoggle = () => { if (foundation.open) showFoundation(); };
      const unbindEvidence = bindEvidence(main);
      const unbindChart = bindActivityChart(main, () => buildSmartPlan(state()));
      mountQuestionTypeMastery(main.querySelector("[data-qtype-slot]"), state(), a === "question-types" && !remote);
      dispose = () => { unbindEvidence(); unbindChart(); };
    } else {
      main.innerHTML = deskHtml();
      dispose = bindDesk(main);
    }
  } catch (error) {
    if (run !== version) return;
    console.error(error);
    main.innerHTML =
      '<section class="panel panelBody"><h2 class="cardTitle">这一页暂时无法载入</h2><p class="pageNote">请检查网络连接，再试一次。已保存的练习会保留。</p><div class="inlineBtns"><button class="btn green" type="button" data-retry-page>重新加载</button>' +
      btn("home", "返回工作台") +
      "</div></section>";
    main.querySelector("[data-retry-page]").onclick = () => location.reload();
  } finally {
    if (run === version && remote)
      main.querySelectorAll("details").forEach((el, index) => { if (openDetails[index]) el.open = true; });
    // Admin reads already validate the active account when they fetch their tab.
    if (run === version && navigation && page !== "admin") void refreshSync();
  }
}
shell();
document.querySelector("#main").innerHTML =
  '<p class="pageNote">正在打开学习工作台…</p>';
await initSync();
syncAppearance(state().profile);
document.querySelector(".sideTheme").disabled = false;
const toolbar = document.querySelector("[data-study-toolbar]");
let unbindToolbar = mountStudyToolbar(toolbar);
mountAccountSwitcher(document.querySelector("[data-account-switcher]"));
window.addEventListener("accountwillchange", () => {
  suspended = true;
  version++;
  const main = document.querySelector("#main");
  main.inert = true;
  // Closing a mounted lesson checkpoints debounced drafts, clocks and recorders.
  // The management form can stay mounted to show login/validation errors.
  if (main.dataset.route !== "settings/accounts") {
    dispose?.();
    dispose = null;
  }
  unbindToolbar();
});
function resumePage(event) {
  if (!suspended) {
    if (event.type === "accountchange") void render();
    return;
  }
  suspended = false;
  const main = document.querySelector("#main");
  main.inert = false;
  unbindToolbar = mountStudyToolbar(toolbar);
  if (event.type === "accountchange" || !dispose || main.dataset.route !== (route().join("/") || "home"))
    void render();
}
window.addEventListener("accountchange", resumePage);
window.addEventListener("accountchangecancel", resumePage);
// SPA links don't need the browser's native fragment-scroll pass. Keep a real
// history entry and notify the same listeners used by Back/Forward and scripted hashes.
document.addEventListener("click", event => {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest?.('a[href^="#/"]');
  if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self") || link.hash === location.hash) return;
  event.preventDefault();
  const oldURL = location.href;
  history.pushState(null, "", link.hash);
  window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: location.href }));
});
window.addEventListener("hashchange", () => {
  if (document.querySelector("#main").dataset.route !== (route().join("/") || "home"))
    void render({ navigation: true });
});
const summaries = new Set(["home", "day", "courses", "report", "subject"]);
function refreshSummary() {
  if (!pendingSummary || pendingSummary !== (route().join("/") || "home")) return;
  if (document.activeElement?.closest("input, textarea, select, [contenteditable]:not([contenteditable=false]), form, [role=dialog], dialog, #main button")) return;
  void render({ remote: true });
}
window.addEventListener("remotesync", () => {
  if (!summaries.has(route()[0] || "home")) return;
  pendingSummary = route().join("/") || "home";
  refreshSummary();
});
document.addEventListener("focusout", () => {
  if (pendingSummary) requestAnimationFrame(refreshSummary);
});
const appearanceFields = ["theme", "wallpaper", "wallpaperMode", "font", "density"];
let lastAppearance = state().profile.appearance;
let lastStatus = state().syncStatus;
subscribe(({ profile, syncStatus }) => {
  const next = profile.appearance;
  if (appearanceFields.some(key => next?.[key] !== lastAppearance?.[key])) syncAppearance(profile);
  lastAppearance = next;
  if (syncStatus === lastStatus) return;
  lastStatus = syncStatus;
  const tag = document.getElementById("syncStatus");
  if (tag) tag.innerHTML = barStatus();
});
await render();
