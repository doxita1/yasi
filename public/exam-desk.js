import { pacingHtml, bindPacing } from "./pacing.js";
import { icon, esc } from "./icons.js";
import { getDay, weekTitles } from "./curriculum.js";
import { readingSets } from "./reading-lab.js";
import { grammarUnits } from "./advanced-grammar.js";
import { units } from "./material-lessons.js";
import { trainingCounts, outputTitle, studioSections } from "./training-catalog.js";
import { scenarios } from "./lesson-scenarios.js";
import { getAccountScope, getState, saveAttempt, saveDraft, getDraft, saveReview, subscribe } from "./sync.js";
import { buildSmartPlan, objectiveScore } from "./smart-planner.js";
export { objectiveScore };
export const studyDays = weekTitles.length * 6;
const LIMIT = studyDays;
const now = () => new Date().toISOString();
const sortRecent = (a, b) =>
  String(b.updatedAt || b.startedAt || "").localeCompare(
    a.updatedAt || a.startedAt || "",
  );
const attempts = () => Object.values(getState().attempts || {});
const siteTrack = () =>
  getState().profile.track === "general" ? "general" : "academic";
const actions = [
  ["reading", "book", "阅读", "A / G 类限时阅读 · " + trainingCounts.tedReading + " 篇 TED 双语精读", "exam"],
  [
    "listening",
    "headphones",
    "听力",
    "Part 1–4 听力精练 · " + trainingCounts.tedListening + " 场 TED 演讲精听",
    "vocab",
  ],
  ["writing", "pen", "写作", "Task 1 / 2 · 图表、书信与议论文二稿", "grammar"],
  ["speaking", "mic", "口语", "Part 1–3 · 录音、临场追问与回听", "work"],
];
const aLink = (route, txt, css = "") =>
  '<a href="#/' + esc(route) + '" class="' + css + '">' + txt + "</a>";
const button = (route, label, main = false) =>
  aLink(
    route,
    esc(label) + " " + icon("arrow", 15),
    "btn " + (main ? "green" : ""),
  );
const fmt = (v) => String(v).padStart(2, "0");
const routeOf = (a) => String(a.labRoute || "").replace(/^#?\//, "");
function totalScore(records) {
  return records.reduce((total, record) => {
    const score = objectiveScore(record);
    total.correct += score.correct;
    total.graded += score.graded;
    return total;
  }, { correct: 0, graded: 0 });
}
const originalWorkshops = ["evidence", "rates", "clauses", "forms", "scope", "work"];
const oddWeekWorkshops = [
  ...originalWorkshops,
  "paraphrase-listen", "corpus-spelling", "reading-headings", "reading-synonym",
  "writing-ideas", "writing-collocations", "speaking-fluency",
];
const materialByRoute = new Map(units.map((u) => ["materials/" + u.id, u]));
function workshopRoutes(week, day) {
  const slot = (week - 1) / 2;
  const primary = "materials/" + oddWeekWorkshops[slot];
  const legacy = "materials/" + originalWorkshops[slot % originalWorkshops.length];
  const key = "examday:" + day;
  const entry = getState().attempts[key];
  // A pre-Wave-4 reflection already belonged to its original workshop.
  const useLegacy = entry?.linkedRoute
    ? entry.linkedRoute === legacy
    : Boolean(entry || getDraft(key + ":response"));
  const routes = [useLegacy ? legacy : primary, primary];
  if (slot === oddWeekWorkshops.length - 1) routes.push("materials/band-criteria");
  routes.push(legacy);
  return [...new Set(routes)];
}
export function dayPlan(n) {
  const day = Math.max(1, Math.min(LIMIT, Number(n) || 1)),
    w = Math.ceil(day / 6),
    i = (day - 1) % 6,
    topic = weekTitles[w - 1],
    scenario = scenarios[w - 1],
    isGT = siteTrack() === "general",
    setList = readingSets.filter((s) => s.track === siteTrack() && s.collection !== "ted");
  const passage =
    setList[(w - 1) % Math.max(1, setList.length)] || readingSets[0];
  const ac = grammarUnits[(w - 1) % grammarUnits.length];
  const materialRoutes = i === 4 && w % 2 ? workshopRoutes(w, day) : [];
  const workshop = materialByRoute.get(materialRoutes[0]);
  const options = [
    [
      "限时阅读与证据定位",
      "reading/" + passage.id,
      passage.title,
      "做完整篇并交卷。选一道判断题，写出题干与原文的同义表达，再解释最容易误选的答案。",
    ],
    [
      "听力精练与干扰项",
      "listening/" + w,
      "连续听辨 · 信息更正与干扰项",
      "做完限词填空和选择题，再写下两个“先提出、后否定或修正”的信息及最终答案。",
    ],
    [
      "真实口语与抽象追问",
      "speaking/" + w,
      "Speaking · Part 1 / 2 / 3",
      "保存一轮录音。针对这一周的话题，用英语概括自己的观点，再写一个可能使你改变看法的反例。",
    ],
    [
      "限时写作与二稿",
      "writing/" + w,
      "Writing · " + (isGT ? "General Training" : "Academic"),
      "完成写作任务并保留两稿。摘录你主动改过的一句话，用中文说明这次改动解决了哪个问题。",
    ],
    [
      workshop ? "资料精练与表达迁移" : "学术表达与准确性",
      workshop ? materialRoutes[0] : "accuracy/" + (((w - 1) % grammarUnits.length) + 1),
      workshop ? workshop.name : ac[0],
      workshop
        ? "从今天的工作坊选一道题，写下支持答案的词句，再说明你在改写时保留了哪一处意思。"
        : "完成句子纠错，把目标结构用于本周议题：" + scenario[2],
    ],
    [
      w >= 23 ? "阶段模拟与复盘" : "综合复测与迁移",
      w >= 23 ? "mocks" : "lexis/" + w,
      w >= 23 ? "完整模拟 · 按分科安排" : "搭配、改写与工作场景",
      "完成一项限时练习后，用两到三句英文回答：" +
        scenario[2] +
        " 加入一个具体条件或例外。",
    ],
  ];
  const [name, route, sub, transfer] = options[i];
  return { day, w, i, topic, name, route, sub, transfer, materialRoutes };
}
const actualDate = () => {
  const d = new Date();
  return [d.getFullYear(), fmt(d.getMonth() + 1), fmt(d.getDate())].join("-");
};
function sessionName(a) {
  return (
    a.labTitle ||
    a.title ||
    outputTitle(a.topicId) ||
    (a.blockId
      ? "第 " +
        a.day +
        " 天 · " +
        ({ vocab: "单词", grammar: "语法", exam: "雅思专项", work: "职场沟通" }[
          a.blockId
        ] || a.blockId)
      : "学习任务")
  );
}
function resumeList() {
  return Object.entries(getState().attempts)
    .filter(([, a]) => (!a.completed || a.activeRepeat) && !a.planTransfer && (a.labRoute || (a.day && a.blockId)))
    .sort(([, a], [, b]) => sortRecent(a, b))
    .map(([key, a]) => {
      const route = routeOf(a) || "learn/" + a.day + "/" + a.blockId;
      const href = /^(reading|listening|dictation|lexis)\//.test(route)
        ? route + "/q" + ((a.itemIndex || 0) + 1) + "/" + encodeURIComponent(key)
        : route;
      return { href: "#/" + href, title: sessionName(a) };
    });
}
function sectionCompleted(p) {
  return attempts().some(
    (a) =>
      a.completed &&
      !a.planTransfer &&
      (routeOf(a) === p.route ||
        routeOf(a).startsWith(p.route + "/") ||
        (p.route === "mocks" && a.mock)),
  );
}
export function isDayDone(n) {
  const entry = getState().attempts["examday:" + n];
  return (
    !!entry &&
    (entry.completed || (entry.transferDone && sectionCompleted(dayPlan(n))))
  );
}
export function currentStudyDay() {
  return (
    Array.from({ length: LIMIT }, (_, i) => i + 1).find((i) => !isDayDone(i)) ||
    LIMIT
  );
}
export function trainingOverviewHtml() {
  const c = trainingCounts;
  const metrics = [
    ["headwords", "words", "核心词头 / 总词库", c.headwords + " / " + c.words],
    ["listening", "listening", "听力套数", c.listening],
    ["reading", "reading", "阅读篇数", c.reading],
    ["grammar", "accuracy", "语法单元 / 阶梯题", c.grammar + " / " + c.grammarDrills],
    ["writing", "writing", "写作题数", c.writing],
    ["speaking", "speaking", "口语话题", c.speaking],
    ["materials", "materials", "资料工作坊", c.materials],
    ["mocks", "mocks", "模考轮数", c.mocks],
    ["pastpapers", "pastpapers", "剑雅真题套数", c.pastpapers ?? "…"],
    ["sentences", "sentences", "长难句精读", c.sentences],
    ["roots", "sentences/roots", "词根族谱", c.roots],
    ["debates", "realenglish/debates", "思辨议题", c.debates],
    ["idioms", "realenglish/idioms", "地道表达", c.idioms],
    ["dialogues", "realenglish/dialogues", "情景对话", c.dialogues],
    ["translation", "translation", "阶梯汉译英", c.translation],
  ];
  return '<section class="panel trainingInventory"><h2 class="cardTitle">站内训练资源总览</h2><div>' +
    metrics.map(([key, path, label, count]) =>
      '<a data-training="' + key + '" href="#/' + path + '"><span>' + label +
      '</span><b>' + count + '</b></a>'
    ).join("") + '</div><p>写作含 ' + c.independentWriting + ' 道独立题与 ' +
    (c.writing - c.independentWriting) + ' 道每周配题，A / G 类共用题只计一次。</p></section>';
}
const extensionPaths = [
  ["sentences", "layers", "长难句与词根", "拆解句法，在词根家族里记词。", "vocab"],
  ["realenglish", "globe", "真实英语思辨馆", "听对立观点，练习地道回应。", "exam"],
  ["translation", "pen", "汉译英词伙", "从中文出发，写出自然搭配。", "grammar"],
  ["coach", "spark", "AI 私教工坊", "带上自己的句子，一起改一稿。", "work"],
];

const deskSkills = {
  vocab: "词汇", vocabulary: "词汇", words: "词汇", review: "复习", listening: "听力",
  reading: "阅读", writing: "写作", speaking: "口语", grammar: "语法", accuracy: "语法",
  realenglish: "真实英语", sentences: "精读", translation: "翻译", mocks: "模考",
};
const memoryChoices = new Map();
const choiceKey = () => "yasi-desk-v1:" + getAccountScope();

function readChoices(date) {
  const key = choiceKey();
  let saved = memoryChoices.get(key);
  try {
    const value = localStorage.getItem(key);
    if (value) saved = JSON.parse(value);
  } catch {}
  return saved?.date === date && Number.isSafeInteger(saved.batch) && saved.batch >= 0
      && Array.isArray(saved.checked) && Array.isArray(saved.entered)
    ? saved : { date, batch: 0, checked: [], entered: [] };
}
function rememberChoices(choices) {
  const key = choiceKey();
  memoryChoices.set(key, choices);
  try { localStorage.setItem(key, JSON.stringify(choices)); } catch {}
}

function dailyDesk() {
  const choices = readChoices(actualDate());
  const plan = buildSmartPlan(getState(), { batch: choices.batch });
  const tasks = [...plan.tasks];
  // Keep a task the learner actually opened in its place after a successful submission.
  for (const entry of choices.entered) {
    const { slot, task } = entry || {};
    if (!Number.isInteger(slot) || slot < 0 || slot >= 5 || !Number.isInteger(task?.minutes)
        || task.minutes < 1 || task.minutes > 180 || !plan.completedTodayHrefs.includes(task.href)) continue;
    const existing = tasks.findIndex((row) => row.href === task.href);
    const like = tasks.findIndex((row) => row.skill === task.skill && !row.completed);
    const finished = { ...task, completed: true };
    if (existing >= 0) tasks[existing] = finished;
    else if (like >= 0) tasks[like] = finished;
    else if (tasks.length < 5) {
      const firstSlot = tasks[0]?.href === "#/quickreview" || tasks[0]?.href === "#/words/errors" ? 1 : 0;
      tasks.splice(Math.max(slot, firstSlot), 0, finished);
    }
  }
  return {
    plan, choices,
    tasks: tasks.map((task) => ({ ...task, done: task.completed || choices.checked.includes(task.id) })),
  };
}

function targetRing(plan) {
  const percent = Math.max(0, Math.min(100, plan.goalPercent));
  return `<div class="deskTarget">
    <div class="deskRing" role="img" aria-label="今日目标完成 ${percent}%">
      <svg viewBox="0 0 80 80" aria-hidden="true"><circle class="deskRingBase" cx="40" cy="40" r="34"/>
        <circle class="deskRingFill" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="${percent} 100"/></svg>
      <strong>${percent}<small>%</small></strong></div>
    <div><span>${percent === 100 ? "今日目标已达成" : "今日学习目标"}</span><b>${plan.todayMinutes}<small> / ${plan.goalMinutes} 分钟</small></b></div>
  </div>`;
}

function deskBanner({ plan, tasks }, pending) {
  const first = tasks.find((task) => !task.done);
  const resume = pending[0];
  const hour = new Date().getHours();
  const greeting = hour < 5 ? "夜深了" : hour < 11 ? "早上好" : hour < 14 ? "中午好" : hour < 18 ? "下午好" : "晚上好";
  const firstSkill = deskSkills[first?.skill];
  const heading = resume ? "接着上次的进度吧。" : !first ? "今天的清单完成了。" :
    firstSkill === "复习" ? "来温习一下吧。" : firstSkill ? "今天从" + firstSkill + "开始。" : "来练一会儿英语。";
  const profile = getState().profile;
  const exam = plan.daysToExam == null ? "持续精进" : plan.examPassed ? "考试日期已过" :
    plan.daysToExam === 0 ? "今天考试" : "距考试 " + plan.daysToExam + " 天";
  const completedReading = new Set(attempts().filter((a) => a.completed && a.readingSet).map((a) => a.readingSet));
  const firstReading = readingSets.find((set) => set.track === siteTrack() && !completedReading.has(set.id)) ||
    readingSets.find((set) => set.track === siteTrack());
  const primary = resume || first;
  const readingAction = !resume && first?.href.startsWith("#/reading/");
  const primaryLabel = resume ? "继续未完成练习" : readingAction ? "开始限时阅读" :
    first ? "开始今日首项任务" : "查看今日学习记录";
  const stat = (count, name, glyph, unit) => `<div><b>${count}<small>${unit}</small></b><span>${icon(glyph, 13)}${name}</span></div>`;
  return `<div class="deskWelcome">
    <img class="deskLondon" src="/assets/london.jpg" alt="" width="900" height="600">
    <div class="deskWelcomeText"><div class="deskBadges"><span>${icon("flag", 13)}目标 ${esc(profile.targetBand)} 分 · 单项 ${esc(profile.minBand)}</span>
      <span>${icon("calendar", 13)}${esc(exam)} · ${esc(plan.stage)}</span></div>
      <h2>${greeting}，${heading}</h2>
      <p>${primary ? (resume ? "上次练到" : "今日首项") + " · " + esc(primary.title) : "可以去看看今天的学习记录。"}</p>
      <div class="heroActions"><a class="btn green" href="${esc(primary?.href || "#/report")}" ${first && !resume ? 'data-enter-task="' + esc(first.id) + '"' : ""}>${primaryLabel} ${icon("arrow", 15)}</a>
        ${!readingAction && firstReading ? button("reading/" + firstReading.id, "开始限时阅读") : button("plan", "调整计划")}</div>
    </div></div>
    <div class="deskMetrics">${targetRing(plan)}
      <div class="deskTotals">${stat(plan.streak, "连续学习", "calendar", "天")}${stat(plan.masteredWords, "掌握词条", "words", "个")}${stat(plan.completedSpecialties, "已完成专项", "check", "项")}</div>
    </div>`;
}

function deskChecklist(tasks) {
  const finished = tasks.filter((t) => t.done).length;
  return `<div class="deskCardHead"><div><h2 class="cardTitle">今日智能任务清单</h2>
      <p class="deskMeta" aria-live="polite">已完成 ${finished} / ${tasks.length} 项 · 预计 ${tasks.reduce((n, t) => n + t.minutes, 0)} 分钟</p></div>
    <button class="deskShuffle" data-desk-shuffle type="button">${icon("review", 14)} 换一批今日建议</button></div>
    <ol class="deskTasks">${tasks.map((t) => `<li class="deskTask" data-complete="${Boolean(t.done)}">
      <input type="checkbox" class="deskCheck" data-desk-check="${esc(t.id)}" aria-label="${esc(t.title)}，标记完成" ${t.done ? "checked" : ""} ${t.completed ? "disabled" : ""}>
      <div class="deskTaskCopy"><a href="${esc(t.href)}" data-enter-task="${esc(t.id)}">${esc(t.title)}</a>
        <div class="deskTaskMeta"><span>${esc(deskSkills[t.href.split("/")[1]] || deskSkills[t.skill] || "专项")}</span><span class="deskReason">${esc(t.reason)}</span><span>${icon("clock", 12)} ${t.minutes} 分钟</span></div></div>
      <a class="deskTaskGo" href="${esc(t.href)}" data-enter-task="${esc(t.id)}" aria-label="进入${esc(t.title)}">${icon("arrow", 17)}</a>
    </li>`).join("")}</ol>`;
}

function deskQuote(quote) {
  const saved = Boolean(getState().review[quote.reviewKey]);
  return `<div class="deskQuoteTop"><h2 class="cardTitle">每日一句地道表达</h2>
      <span class="deskQuoteMark" aria-hidden="true">“</span></div>
    <blockquote><p lang="en">${esc(quote.text)}</p><footer>${quote.word !== quote.text ? '<b lang="en">' + esc(quote.word) + "</b> · " : ""}${esc(quote.meaning)}</footer></blockquote>
    <a class="deskQuoteSource" href="${esc(quote.href)}">${esc(quote.source)} · 去练习 ${icon("arrow", 13)}</a>
    <div class="deskQuoteActions"><button type="button" class="deskQuietBtn" data-desk-play aria-pressed="false">${icon("play", 12)} 播放朗读</button>
      <button type="button" class="deskQuietBtn" data-desk-save ${saved ? "disabled" : ""}>${icon(saved ? "check" : "stack", 14)} ${saved ? "已收藏到复习本" : "收藏到复习本"}</button>
      <audio preload="none" src="${esc(quote.audio)}" data-desk-audio></audio></div>
    <span class="deskAudioStatus" data-desk-audio-status role="status"></span>`;
}

function pathCards(paths) {
  return `<div class="deskPaths">${paths.map(([route, glyph, name, detail, tint]) =>
    `<a class="panel deskPath" href="#/${route}"><span class="tileIcon ${tint}">${icon(glyph, 20)}</span>
      <h3>${name}</h3>${icon("right", 14)}<p>${detail}</p></a>`).join("")}</div>`;
}

function weekCard(day) {
  const week = Math.ceil(day / 6);
  return `<section class="panel sideCard"><div class="sideCardHead"><h2 class="cardTitle">第 ${week} 周学习日</h2>
      ${aLink("courses", "全部课程 " + icon("right", 14), "miniAction")}</div>
    <div class="weekStrip">${Array.from({ length: 6 }, (_, i) => {
      const n = (week - 1) * 6 + i + 1;
      return aLink("day/" + n, "<span>Day</span><i>" + fmt(n) + "</i>",
        (n === day ? "sel " : "") + (isDayDone(n) ? "learned" : ""));
    }).join("")}</div>
    <p class="pageNote">第 ${day} 天 · ${esc(dayPlan(day).name)}</p>
    <div class="deskWeekActions">${aLink("day/" + day, "打开学习日 " + icon("arrow", 14), "miniAction")}
      ${aLink("day/" + Math.min(day + 1, LIMIT), "学习下一天 " + icon("right", 13), "miniAction")}</div></section>`;
}

export function deskHtml() {
  const snapshot = dailyDesk(), pending = resumeList(), store = getState();
  const day = currentStudyDay();
  const sync = { synced: "进度已同步", pending: "等待同步", offline: "待联网同步", local: "本机保存", "storage-error": "存储异常" }[store.syncStatus] || "正在同步";
  const cases = Object.values(store.review).filter((entry) => entry.labRoute && !entry.savedExpression).length;
  const submitted = attempts().filter((a) => a.labRoute && !a.planTransfer && a.completed);
  const { correct, graded } = totalScore(submitted);
  return `<header class="pageHead deskHeader"><div><span class="eyebrow">IELTS STUDY DESK</span><h1>雅思备考工作台</h1></div>
    <div class="deskHeaderActions">${aLink("plan", icon("settings", 15) + " 智能计划", "miniAction")}
      <span class="syncPill" id="syncStatus"><i class="dot"></i> ${sync}</span></div></header>
    <div class="deskLayout"><section class="deskBanner trainingHero" data-desk-banner>${deskBanner(snapshot, pending)}</section>
      <div class="deskDaily"><section class="panel deskTodo" data-desk-tasks>${deskChecklist(snapshot.tasks)}</section>
        <section class="panel deskQuote" data-desk-quote>${deskQuote(snapshot.plan.quote)}</section></div>
      <section><div class="deskSectionHead"><h2 class="cardTitle">雅思四科训练</h2>
        ${aLink("mocks", trainingCounts.mocks + " 轮模拟考试 " + icon("right", 14), "miniAction")}</div>${pathCards(actions)}</section>
      <section><div class="deskSectionHead"><h2 class="cardTitle">英语拓展与私教工坊</h2></div>${pathCards(extensionPaths)}</section>
      <div class="deskDaily"><section class="panel homeWords"><span class="tileIcon vocab">${icon("words", 22)}</span><div>
        <h2 class="cardTitle">${aLink("words", "四级夯基 → 雅思核心词汇")}</h2><p>从校园和生活词汇起步，练词义、听音拼写和语境用词。</p>
        <div class="paperOptions">${button("words/start", "开始练词", true)}${aLink("words/errors", "单词错题本 →", "miniAction")}${aLink("words/all", "浏览词库 →", "miniAction")}</div>
      </div></section><section class="panel sideCard"><div class="sideCardHead"><h2 class="cardTitle">错题与薄弱点</h2>${icon("target", 18)}</div>
        <p class="pageNote">专项客观题正确率 <b>${graded ? Math.round(100 * correct / graded) + "%" : "—"}</b> · 已交专项 ${submitted.length} 次</p>
        <p class="pageNote">${cases ? "已收录 " + cases + " 条待复盘的考点。" : "在读听练习中交卷后，可以回到原题核对证据。"}</p>
        <div class="deskWeekActions">${aLink("mistakes", "进入雅思错题本 " + icon("arrow", 14), "miniAction")}${aLink("report", "查看学习报告 " + icon("arrow", 14), "miniAction")}</div></section></div>
      <div class="deskDaily">${pacingHtml(day, dayPlan(day))}${weekCard(day)}</div>
      ${pending.length ? `<section class="panel sideCard"><h2 class="cardTitle">未完成的练习</h2>
        ${pending.slice(0, 4).map((p) => `<a href="${esc(p.href)}" class="resumeItem">${esc(p.title)} →</a>`).join("")}</section>` : ""}
      <nav class="deskExtra" aria-label="基础补练">${button("lexis", "学术词汇与搭配")}${button("dictation", "词汇听写")}
        ${button("accuracy", "语法与长难句")}${button("materials", "资料精练工作坊")}</nav>${trainingOverviewHtml()}</div>`;
}

export function bindDesk(container) {
  const unbindPacing = bindPacing(container, dayPlan);
  const events = new AbortController(), options = { signal: events.signal };
  const select = (s) => container.querySelector(s);
  let date = actualDate(), midnightTimer;
  const refresh = () => {
    const snapshot = dailyDesk();
    select("[data-desk-banner]").innerHTML = deskBanner(snapshot, resumeList());
    select("[data-desk-tasks]").innerHTML = deskChecklist(snapshot.tasks);
    if (date !== snapshot.plan.today) {
      select("[data-desk-audio]").pause();
      select("[data-desk-quote]").innerHTML = deskQuote(snapshot.plan.quote);
      date = snapshot.plan.today;
    }
  };
  const updateAudioButton = () => {
    const playing = !select("[data-desk-audio]").paused;
    const button = select("[data-desk-play]");
    button.setAttribute("aria-pressed", String(playing));
    button.innerHTML = icon(playing ? "headphones" : "play", 12) + (playing ? " 暂停朗读" : " 播放朗读");
  };
  const settingsKey = (p) => JSON.stringify([p.planMode, p.planStartDate, p.examDate, p.focusSkills, p.startDate, p.track, p.targetBand, p.minBand, p.dailyMinutes]);
  let profile = getState().profile, key = settingsKey(profile);
  const unsubscribe = subscribe((state) => {
    const nextKey = settingsKey(state.profile);
    if (nextKey === key) return;
    const pace = select("[data-pace-day]");
    if (profile.track !== state.profile.track || Number(pace.querySelector("[data-pace]").value) !== state.profile.dailyMinutes) {
      const day = Number(pace.dataset.paceDay);
      pace.outerHTML = pacingHtml(day, dayPlan(day));
    }
    profile = state.profile;
    key = nextKey;
    refresh();
  });
  function scheduleNextDay() {
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    midnightTimer = setTimeout(() => { refresh(); scheduleNextDay(); }, Math.max(1, midnight - Date.now()));
  }
  scheduleNextDay();
  for (const type of ["play", "pause", "ended"])
    container.addEventListener(type, (e) => {
      if (e.target.matches("[data-desk-audio]")) updateAudioButton();
    }, { signal: events.signal, capture: true });
  container.addEventListener("click", async (event) => {
    const control = event.target.closest("button, a");
    if (!control?.matches("[data-desk-shuffle], [data-enter-task], [data-desk-play], [data-desk-save]")) return;
    if (date !== actualDate()) refresh();
    const { tasks, plan, choices } = dailyDesk();
    if (control.hasAttribute("data-enter-task")) {
      const slot = tasks.findIndex((t) => t.id === control.dataset.enterTask);
      if (slot >= 0) {
        choices.entered = choices.entered.filter((item) => item?.slot !== slot);
        choices.entered.push({ slot, task: tasks[slot] });
        rememberChoices(choices);
      }
    } else if (control.hasAttribute("data-desk-shuffle")) {
      rememberChoices({ ...choices, batch: choices.batch + 1, entered: [] });
      refresh();
      select("[data-desk-shuffle]").focus({ preventScroll: true });
    } else if (control.hasAttribute("data-desk-save")) {
      const q = plan.quote;
      if (!getState().review[q.reviewKey]) saveReview(q.reviewKey, {
        word: q.word, meaning: q.meaning, example: q.example, category: q.source,
        blockId: "vocab", labRoute: q.href.slice(2), due: now(), savedExpression: true,
      });
      control.innerHTML = icon("check", 14) + " 已收藏到复习本";
      control.disabled = true;
      refresh();
    } else {
      const audio = select("[data-desk-audio]");
      const status = select("[data-desk-audio-status]");
      if (!audio.paused) { audio.pause(); return; }
      status.textContent = "";
      try { await audio.play(); }
      catch { if (audio.isConnected) status.textContent = "朗读暂时无法播放，请再试一次。"; }
    }
  }, options);
  container.addEventListener("change", (event) => {
    if (!event.target.matches("[data-desk-check]")) return;
    const choices = readChoices(actualDate()), id = event.target.dataset.deskCheck;
    choices.checked = choices.checked.filter((value) => value !== id);
    if (event.target.checked) choices.checked.push(id);
    rememberChoices(choices);
    refresh();
    Array.from(container.querySelectorAll("[data-desk-check]")).find((c) => c.dataset.deskCheck === id)?.focus({ preventScroll: true });
  }, options);
  window.addEventListener("studyfocuscomplete", refresh, options);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && date !== actualDate()) refresh();
  }, options);
  return () => {
    clearTimeout(midnightTimer);
    unsubscribe();
    events.abort();
    unbindPacing();
    select("[data-desk-audio]")?.pause();
  };
}
export function mountStudyDay(container, n) {
  const p = dayPlan(n),
    key = "examday:" + p.day,
    topicKey = key + ":response",
    state = getState(),
    a = state.attempts[key] || {},
    d = getDay(p.day, state.profile.track),
    date = actualDate();
  const existing = () => sectionCompleted(p);
  const extraDone = (id) =>
    attempts().some((a) => a.day === p.day && a.blockId === id && a.completed);
  container.innerHTML =
    '<header class="pageHead"><div><span class="eyebrow">WEEK ' +
    fmt(p.w) +
    " / DAY " +
    fmt(p.day) +
    "</span><h1>" +
    esc(p.name) +
    "</h1><p>本周迁移话题 · " +
    esc(p.topic) +
    '</p></div></header><div class="sectionRow"><div class="dateNav">' +
    (p.day > 1 ? aLink("day/" + (p.day - 1), icon("left", 14)) : "") +
    "<b>第 " +
    p.day +
    " / " + LIMIT + " 天</b>" +
    (p.day < LIMIT ? aLink("day/" + (p.day + 1), icon("right", 14)) : "") +
    "</div>" +
    aLink("courses", "全部课程 →", "miniAction") +
    "</div>" +
    pacingHtml(p.day, p) +
    '<section class="panel panelBody taskCard"><span class="eyebrow">01 · 专项训练</span><h2>' +
    esc(p.sub) +
    '</h2><p class="pageNote">按自己有空的时间练，可以分几天完成。重遇同一资料时，复核上一次的错误与证据。</p>' +
    button(p.route, existing() ? "重看已交专项" : "进入" + p.name, true) +
    p.materialRoutes.slice(1).map((r) =>
      '<p>' + aLink(r, "选练 · " + esc(materialByRoute.get(r).name) + " →", "miniAction") + '</p>'
    ).join("") +
    '</section><section class="panel panelBody taskCard"><span class="eyebrow">02 · 迁移与订正</span><h2>把今天的考点用一次</h2><p>' +
    esc(p.transfer) +
    '</p><textarea data-plan rows="4" class="planInputs" placeholder="写下证据、订正或自己的表达">' +
    esc(getDraft(topicKey) || "") +
    '</textarea><div class="sectionRow"><small class="mutedRow">输入时自动保存</small><button data-done class="btn green">完成今日复盘</button></div><p class="formStatus" data-message>' +
    (isDayDone(p.day)
      ? "专项与复盘均已完成。"
      : a.transferDone
        ? "复盘已保存，完成专项后计入学习日。"
        : "") +
    '</p></section><section class="panel panelBody"><details><summary>词汇、语法与职场基础补练</summary><div class="taskList">' +
    d.blocks
      .map((b) =>
        aLink(
          "learn/" + p.day + "/" + b.id,
          '<span class="taskName">' +
            esc(b.title) +
            '</span><span class="taskEnd">' +
            (extraDone(b.id) ? "已完成 · " : "") +
            b.minutes +
            " 分钟 " +
            icon("right", 14) +
            "</span>",
          "task",
        ),
      )
      .join("") +
    "</div></details></section>";
  const txt = container.querySelector("[data-plan]"),
    msg = container.querySelector("[data-message]");
  txt.addEventListener("input", () => {
    if (p.materialRoutes.length && !getState().attempts[key]?.linkedRoute)
      saveAttempt(key, { day: p.day, planTransfer: true, linkedRoute: p.route });
    saveDraft(topicKey, txt.value);
  });
  container.querySelector("[data-done]").onclick = () => {
    if (!txt.value.trim()) {
      msg.textContent = "先写下本次订正或迁移回答。";
      return;
    }
    saveAttempt(key, {
      day: p.day,
      labTitle: p.name,
      labRoute: "day/" + p.day,
      planTransfer: true,
      transferDone: true,
      completed: existing(),
      completedAt: existing() ? a.completedAt || now() : null,
      linkedSectionCompleted: existing(),
      linkedRoute: p.route,
      studyDate: date,
    });
    msg.textContent = existing()
      ? "专项与复盘均已完成。"
      : "复盘已保存，完成专项后计入学习日。";
  };
  return bindPacing(container, dayPlan);
}
export function mistakesHtml() {
  const store = getState(),
    items = Object.entries(store.review || {})
      .filter(([, a]) => a.labRoute && !a.savedExpression)
      .sort((a, b) =>
        String(b[1].updatedAt || "").localeCompare(a[1].updatedAt || ""),
      );
  return (
    '<header class="pageHead"><div><span class="eyebrow">ERROR LOG</span><h1>雅思错题本</h1><p>回到原题检查证据，再用新题验证同一个考点。</p></div><a class="btn green" href="#/words/errors">单词错题本 →</a></header>' +
    (items.length
      ? '<div class="rowSet">' +
        items
          .map(
            ([k, a]) =>
              '<section class="panel panelBody"><b>' +
              esc(a.word || a.labTitle || "专项错题") +
              '</b><p class="pageNote">' +
              esc(a.meaning || "") +
              "</p>" +
              (a.example
                ? '<blockquote lang="en">' + esc(a.example) + "</blockquote>"
                : "") +
              aLink(
                routeOf(a) +
                  (Number.isInteger(a.labQuestion)
                    ? "/q" +
                      (a.labQuestion + 1) +
                      (a.labAttempt
                        ? "/" + encodeURIComponent(a.labAttempt)
                        : "")
                    : ""),
                "回到原题 " + icon("right", 14),
                "miniAction",
              ) +
              "</section>",
          )
          .join("") +
        "</div>"
      : '<section class="panel panelBody"><h2 class="cardTitle">还没有已记录的错题</h2><p class="pageNote">先做一篇限时阅读，交卷后错题会出现在这里。</p>' +
        button("reading", "选择阅读材料", true) +
        "</section>")
  );
}
export function labReportHtml() {
  const all = Object.entries(getState().attempts)
    .filter(([, a]) => a.labRoute && !a.planTransfer)
    .sort(([, a], [, b]) => sortRecent(a, b));
  const month = all.map(([, a]) => a).filter(
    (a) =>
      Date.now() - Date.parse(a.completedAt || a.updatedAt) < 28 * 86400000,
  );
  const card = actions
    .map(([path, , name]) => {
      const done = month.filter(
        (a) => routeOf(a).split("/")[0] === path && a.completed,
      );
      const { correct, graded } = totalScore(done);
      return aLink(
        path,
        "<b>" +
          name +
          "</b><small>" +
          (done.length
            ? done.length +
              " 次提交" +
              (graded
                ? " · " + correct + "/" + graded + " 答对"
                : " · 可查看表达与修订记录")
            : "尚缺已交样本 · 进入训练") +
          "</small>",
        "resumeItem",
      );
    })
    .join("");
  const workshopAttempts = units.map((unit) => getState().attempts["material:" + unit.id]).filter(Boolean);
  const finished = workshopAttempts.filter((a) => a.completed);
  const { correct, graded } = totalScore(finished);
  const studioProgress = Object.entries(studioSections).map(([path, [label]]) => {
    const entries = all.filter(([, a]) => routeOf(a).startsWith(path + "/"));
    const completed = entries.filter(([, a]) => a.completed).length;
    return aLink(entries.length ? routeOf(entries[0][1]) : path,
      "<b>" + label + "</b><small>" + completed + " 项已完成 · " + (entries.length - completed) + " 项进行中</small>",
      "resumeItem");
  }).join("");
  return (
    '<section class="panel panelBody"><h2 class="cardTitle">最近四周 · 四科专项表现</h2><p class="pageNote">分科模考的提交记录见「阶段模拟」。</p>' +
    card +
    '</section><section class="panel panelBody"><h2 class="cardTitle">资料精练进度</h2><p class="pageNote">已完成 ' +
    finished.length + ' / ' + trainingCounts.materials + ' 组工作坊，' +
    (workshopAttempts.length - finished.length) + ' 组进行中。' +
    (graded ? '已交工作坊客观题首次答对 ' + correct + ' / ' + graded + '。' : '') +
    '</p>' + aLink("materials", "查看工作坊与改写 →", "miniAction") +
    '</section><section class="panel panelBody"><h2 class="cardTitle">通识与深度精进</h2>' + studioProgress +
    '</section><section class="panel panelBody"><h2 class="cardTitle">专项学习记录</h2>' +
    (all.length
      ? all
          .slice(0, 20)
          .map(([key, a]) => {
            const route = routeOf(a);
            const { correct, graded } = objectiveScore(a);
            // Readers and input labs retain separate runs for the same paper.
            const target = /^(reading|listening|dictation|lexis)\//.test(route)
              ? route + "/q" + ((a.itemIndex || 0) + 1) + "/" + encodeURIComponent(key)
              : route;
            return aLink(
              target,
              "<b>" +
                esc(sessionName(a)) +
                "</b><small>" +
                esc(a.completed ? "已完成" : "进行中") +
                (graded
                  ? " · 客观题 " + correct + " / " + graded
                  : "") +
                "</small>",
              "resumeItem",
            );
          })
          .join("")
      : '<p class="pageNote">首次限时作答后会记录材料、用时与提交结果。阅读单篇原始分不折算成雅思总分。</p>') +
    "</section>"
  );
}
