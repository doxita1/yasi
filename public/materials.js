import { materialCategories, units } from "./material-lessons.js";
import { esc, icon } from "./icons.js";
import {
  getState,
  saveAttempt,
  saveDraft,
  getDraft,
  saveReview,
} from "./sync.js";
import { cleanAnswer } from "./mock-format.js";

import { openStudioCoach } from "./studio-tools.js";
import { renderStudyLinks } from "./study-links.js";

const refs = [
  {
    title: "雅思语法",
    files: "「01.雅思语法（推荐）」内有 12 讲视频和《雅思基础语法配套课程讲义》。「07.书籍+资料」收录 Grammar in Use 系列和 Collins Grammar for IELTS。",
    practice: "先跟第 2 讲在简单句里找主语和谓语，再用第 11 讲拆长难句。到站内改写同一意思，遇到反复出错的结构再回 Grammar in Use 找相应单元。",
    links: [["accuracy", "练语法与改写"]],
  },
  {
    title: "雅思词汇",
    files: "「02.雅思词汇」有 11 个视频单元。「雅思词汇课程配套电子讲义」内有《雅思核心词表list》自测与答案、《雅思精准词汇讲义》和单元词汇 list。「07.书籍+资料」另有《570 个英语学术核心词汇（AWL）》。",
    practice: "先遮住答案做自测，把读得懂却拼不出的词圈出来。按单元查讲义、听写并核对词尾，再从 AWL 选一个同词族词写句子。",
    links: [["words", "查练核心词表"], ["dictation", "做词汇听写"]],
  },
  {
    title: "听力精听与语料库",
    files: "「07.书籍+资料」中的「4.王陆语料库pdf＋自动改错excel」含《剑18雅思王听力真题语料库》、听写模板和音频。「2.精选单词书」收录《179同替=〈剑桥雅思听力考点词真经〉》，「黑眼睛系列」有听力教程及录音。",
    practice: "先听王陆音频，用 Excel 核对拼写与复数。再从 179 同替摘一组“题干用词—录音用词”，用黑眼睛或站内整段练习听出改口后的最终答案。",
    links: [["dictation", "复练拼写"], ["listening", "做分段听力"]],
  },
  {
    title: "阅读真经与技巧",
    files: "「07.书籍+资料」的「1.刘洪波雅思真经必修八本书籍高清（重点）」含《雅思阅读真经总纲》《雅思阅读考点词真经》。「2.精选单词书」有《阅读考点词真经538》，教主阅读公开课第 1 次课配有 List of headings 策略课件和录音。",
    practice: "先看教主第 1 课，给每段写一句主旨，再按总纲做标题配对。对错题标出支持标题的句子，用 538 回查题干和原文的同义对应。",
    links: [["reading", "做限时阅读"]],
  },
  {
    title: "写作 · Simon 与顾家北",
    files: "「07.书籍+资料」的「Simon 写作视频+资料」含 Task 1、Task 2 和 Ideas_for_IELTS_topics_（simon）.pdf。「顾家北系列」内有《顾家北手把手教你雅思词伙 2.0版》和《顾家北手把手教你雅思写作剑11》。",
    practice: "先用 Simon 的 Task 2 题目写出自己的立场，再用 Ideas 核查分论点是否切题。展开一个具体例子，最后按顾家北词伙逐项检查动词和宾语，保存二稿。",
    links: [["writing", "进入写作训练"]],
  },
  {
    title: "口语场景与习语",
    files: "「07.书籍+资料」有《口语场景图文学习教科书》、「雅思口语备考」中的 Golden-Idioms-for-Speaking.pdf，以及「Collins 系列」中的 Speaking for IELTS。",
    practice: "先看一张场景图，限时描述一段亲历。挑一个适合这段经历的短语重说一次，再借 Collins 的题型练 Part 3，用理由和例子解释一个社会现象。",
    links: [["speaking", "练口语与追问"]],
  },
  {
    title: "剑雅真题 1–20、9 分达人与官方评分标准",
    files: "「05.剑雅真题（含视频讲解）」收录剑雅 1–20，A 类、G 类另有分目录，剑 19 有 A+G，剑 20 抢先版含四套题。另有真题精讲 PDF、新东方 4–18 视频解析和「9分达人系列」听说读写资料。「07.书籍+资料」下的「雅思官方文档」与「雅思考试答题卡」供评阅和誊写使用。",
    practice: "先按自己的考试类别选一套未做过的真题，配答题卡计时作答。交卷后看对应卷次的精讲或视频，用 9 分达人专项复练错题，再按 WritingT1、WritingT2 或 Speaking band descriptors 核查自己的输出。下一轮用站内模考记录变化。",
    links: [["pastpapers", "进入剑雅真题库"], ["mocks", "进入模拟考试"]],
  },
];

const levels = ["四级夯基", "雅思 6.0–6.5", "雅思 7.0+ 冲刺"];
const shelfStages = ["语法基础", "词汇积累", "听力专项", "阅读专项", "写作输出", "口语输出", "考前复盘"];
const subjectIcons = ["headphones", "grammar", "book", "pen", "target"];
const keyFor = (u) => "material:" + u.id;
const routeFor = (u) => "#/materials/" + u.id;
const wordCount = (s) => (String(s || "").match(/[a-z]+(?:['’\-][a-z]+)*/gi) || []).length;
const countLabel = (text) => `已写 ${wordCount(text)} 词 · 至少 6 词`;
const statusOf = (rec) => rec?.completed ? "已完成" : rec ? "进行中" : "未开始";
const tag = (value, kind = "") => `<span class="matTag ${kind}">${esc(value)}</span>`;
const subjectTag = (u) => `<span class="matTag matSubject">${icon(subjectIcons[materialCategories.indexOf(u.category)], 14)}${esc(u.category)}</span>`;
const linkPills = (links) => links.map(([path, label]) =>
  `<a class="matLinkPill" href="#/${esc(path)}">${esc(label)} ${icon("right", 13)}</a>`).join("");

function scoreFor(u, rec) {
  const submitted = u.tasks.map((_, i) => rec?.answers?.[i]).filter(a => a?.submitted);
  if (rec?.completed && !submitted.length) {
    return { checked: rec.graded ?? u.tasks.length, correct: rec.correct || 0 };
  }
  return { checked: submitted.length, correct: submitted.filter(a => a.correct).length };
}

function workshopCard(u, rec) {
  const { checked } = scoreFor(u, rec);
  const total = u.tasks.length;
  const firstPending = u.tasks.findIndex((_, j) => !rec?.answers?.[j]?.submitted);
  const status = rec ? `${statusOf(rec)} ${checked}/${total}` : `约 ${u.duration}`;
  const cta = rec?.completed ? "查看订正与再练" : !rec ? "开始精练"
    : firstPending < 0 ? "继续迁移改写" : `继续第 ${firstPending + 1} 题`;
  return `<a class="panel paperCard matCard" data-unit="${esc(u.id)}" href="${routeFor(u)}">
    <div class="matCardHead">${subjectTag(u)}<span class="matStatus">${!rec ? icon("clock", 13) : ""}${esc(status)}</span></div>
    <div class="matCardTags">${tag(u.level, "matLevel")}${tag(u.bookTag, "matBook")}</div>
    <h2>${esc(u.name)}</h2><p>${esc(u.summary)}</p>
    <div class="matKeywords" lang="en">${u.words.split("·").map(word => tag(word.trim())).join("")}</div>
    <div class="matCardFoot"><span>${cta} →</span><progress aria-label="已核对题数" value="${checked}" max="${total}"></progress></div></a>`;
}

function catalogHero(attempts) {
  const completed = units.filter(u => attempts[keyFor(u)]?.completed);
  const active = units.filter(u => attempts[keyFor(u)] && !attempts[keyFor(u)].completed)
    .sort((a, b) => String(attempts[keyFor(b)].updatedAt || attempts[keyFor(b)].startedAt)
      .localeCompare(String(attempts[keyFor(a)].updatedAt || attempts[keyFor(a)].startedAt)));
  const last = active[0];
  const recommended = last || units.find(u => !attempts[keyFor(u)]?.completed && u.level === levels[0]) || units[0];
  const results = units.map(u => scoreFor(u, attempts[keyFor(u)]));
  const answered = results.reduce((n, result) => n + result.checked, 0);
  const correct = results.reduce((n, result) => n + result.correct, 0);
  const accuracy = answered ? Math.round(correct * 100 / answered) + "%" : "—";
  return `<header class="matHero">
    <div class="matHeroIntro"><span class="eyebrow">RESOURCE WORKSHOP</span><h1>资料精炼</h1>
      <p>读一段原创情境，核对四道题，再把书里的技法写进自己的英文。</p>
      <div class="matActions"><a class="btn matHeroPrimary" data-unit="${recommended.id}" href="${routeFor(recommended)}">${last ? "继续上次精练" : "开始推荐工作坊"} ${icon("arrow", 16)}</a>
      <button type="button" class="matHeroGuide" data-guide>${icon("book", 16)} 书架指南</button></div></div>
    <section class="matMastery" aria-label="学习进度">
      <div class="matStats"><div><span>已完成</span><strong>${completed.length}<small> / ${units.length} 组</small></strong></div>
      <div><span>客观题首次正确率</span><strong${!answered ? ' aria-label="暂无首次作答记录"' : ""}>${accuracy}</strong></div></div>
      <progress aria-label="工作坊完成进度" max="${units.length}" value="${completed.length}"></progress>
      <div class="matLevelProgress">${levels.map(level => `<span>${esc(level.replace("雅思 ", ""))} <b>${completed.filter(u => u.level === level).length}/${units.filter(u => u.level === level).length}</b></span>`).join("")}</div>
    </section></header>`;
}

function bookshelf() {
  return `<section class="materialGuide" aria-labelledby="mat-guide-title"><h2 id="mat-guide-title" tabindex="-1">${icon("book", 23)} 经典备考资料书架与联动路线</h2>
    <div class="sourceGrid">${refs.map(({ title, files, practice, links }, i) => `<details class="sourceItem"><summary>
      ${tag(shelfStages[i], "matBook")}<span>${esc(title)}</span>${icon("down", 16)}</summary>
      <dl><dt>书目与讲义</dt><dd>${esc(files)}</dd><dt>如何练习</dt><dd>${esc(practice)}</dd></dl>
      <div class="matActions">${linkPills(links)}</div></details>`).join("")}</div></section>`;
}

function mountCatalogue(el, attempts) {
  let category = "全部";
  el.innerHTML = catalogHero(attempts) + `<section class="matCatalogue" aria-labelledby="mat-list-title">
    <div class="matSectionTitle"><h2 id="mat-list-title">工作坊目录</h2><span role="status" data-material-count></span></div>
    <div class="matFilterBar"><div class="matCategories" role="group" aria-label="按科目筛选工作坊">
    ${["全部", ...materialCategories].map(c => `<button type="button" data-material-category="${esc(c)}" aria-pressed="${c === category}" aria-controls="material-grid">${esc(c)}</button>`).join("")}</div>
    <div class="matFacets"><label class="matSearch">${icon("search", 17)}<input type="search" data-material-search aria-label="搜索工作坊" placeholder="搜索考点、书目或英文词"></label>
      <select aria-label="按难度筛选" data-material-level><option value="">全部难度</option>${levels.map(l => `<option>${esc(l)}</option>`).join("")}</select>
      <select aria-label="按状态筛选" data-material-status><option value="">全部状态</option>${["未开始", "进行中", "已完成"].map(s => `<option>${s}</option>`).join("")}</select>
    </div></div><div id="material-grid" class="matGrid"></div></section>` + bookshelf();
  const search = el.querySelector("[data-material-search]");
  const level = el.querySelector("[data-material-level]");
  const status = el.querySelector("[data-material-status]");
  function refresh() {
    const query = search.value.trim().toLowerCase();
    const matches = units.filter(u => (category === "全部" || category === u.category) &&
      (!level.value || level.value === u.level) && (!status.value || status.value === statusOf(attempts[keyFor(u)])) &&
      [u.name, u.source, u.bookTag, u.words, u.summary, u.category, u.level, ...u.vocabCards.map(v => v.term)].join(" ").toLowerCase().includes(query));
    el.querySelector("#material-grid").innerHTML = matches.map(u => workshopCard(u, attempts[keyFor(u)])).join("") ||
      '<div class="matEmpty">没有符合条件的工作坊。<button type="button" data-reset-filters>清除筛选</button></div>';
    el.querySelector("[data-material-count]").textContent = `${matches.length} 组工作坊`;
    el.querySelectorAll("[data-material-category]").forEach(b =>
      b.setAttribute("aria-pressed", String(b.dataset.materialCategory === category)));
  }
  function click(e) {
    const b = e.target.closest("button, a");
    if (!b) return;
    if (b.hasAttribute("data-guide")) el.querySelector("#mat-guide-title").focus();
    if (b.hasAttribute("data-reset-filters")) {
      category = "全部";
      search.value = level.value = status.value = "";
      refresh();
      search.focus();
    }
    if (b.dataset.materialCategory) {
      category = b.dataset.materialCategory;
      refresh();
    }
    // Direct links from the mistake notebook retain their explicit question.
    if (b.dataset.unit && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      const u = units.find(item => item.id === b.dataset.unit);
      const rec = attempts[keyFor(u)];
      const pending = u.tasks.findIndex((_, i) => !rec?.answers?.[i]?.submitted);
      if (rec && !rec.completed && pending >= 0) saveAttempt(keyFor(u), { itemIndex: pending });
    }
  }
  refresh();
  const events = new AbortController();
  el.addEventListener("click", click, { signal: events.signal });
  search.addEventListener("input", refresh, { signal: events.signal });
  level.addEventListener("change", refresh, { signal: events.signal });
  status.addEventListener("change", refresh, { signal: events.signal });
  return () => events.abort();
}

function passageMarkup(text, evidence) {
  const start = evidence ? text.toLowerCase().indexOf(evidence.toLowerCase()) : -1;
  if (start < 0) return esc(text);
  const end = start + evidence.length;
  return esc(text.slice(0, start)) + '<mark class="matEvidence">' +
    esc(text.slice(start, end)) + "</mark>" + esc(text.slice(end));
}

function roomHeader(u, count) {
  const current = count === u.tasks.length ? 2 : count > 0 ? 1 : 0;
  const steps = ["技法与情境", `客观题诊断 (${count}/${u.tasks.length})`, "迁移改写与对照"];
  return `<header class="matRoomHeader"><a class="matBack" href="#/materials">← 全部资料精练</a>
    <div class="matBadges">${subjectTag(u)}${tag(u.level, "matLevel")}${tag(u.bookTag, "matBook")}<span class="matStatus">${icon("clock", 14)}${esc(u.duration)}</span></div>
    <h1>${esc(u.name)}</h1><p class="matSource">${icon("book", 15)} <span>${esc(u.source)}</span></p>
    <nav class="matFlow" aria-label="工作坊步骤">${steps.map((step, i) => `<button type="button" data-step="${i}" ${current === i ? 'aria-current="step"' : ""}>
      <span aria-hidden="true">0${i + 1}</span> ${esc(step)}</button>`).join("")}</nav></header>`;
}

function methodCard(u, open) {
  return `<details class="matMethodCard"${open ? " open" : ""}>
    <summary><span class="matMethodIcon">${icon("layers", 23)}</span><span><span class="matMethodTitle">核心技法与避坑口诀</span>
      <strong>${esc(u.method.rule)}</strong></span>${icon("down", 18)}</summary>
    <div class="matMethodBody"><ol>${u.method.steps.map(step => `<li>${esc(step)}</li>`).join("")}</ol>
      <p>${icon("flag", 16)} <span><b>失分雷区</b>　${esc(u.method.pitfall)}</span></p></div></details>`;
}

const vocabKey = (u, v) => keyFor(u) + ":vocab:" + v.term;

function contextPane(u, evidence) {
  const vocab = u.vocabCards.map((v, j) => {
    const saved = Boolean(getState().review[vocabKey(u, v)]);
    return `<li><div class="matVocabPair" lang="en"><b>${esc(v.term)}</b><span>→ ${esc(v.paraphrase)}</span></div><p>${esc(v.zh)} · ${esc(v.note)}</p>
      <button type="button" data-material-vocab="${j}"${saved ? " disabled" : ""}>${saved ? "已收藏" : "收藏到复习本"}</button></li>`;
  }).join("");
  return `<aside class="matContext"><section class="panel matPassageCard"><h2>${icon("book", 20)} 原创练习情境</h2>
      <p lang="en" class="materialPassage">${passageMarkup(u.text, evidence)}</p></section>
    <section class="panel matVocabCard"><h2>${icon("words", 20)} 本课考点词 &amp; 同替卡</h2><ul class="matVocabList">${vocab}</ul></section></aside>`;
}

function questionPane(u, i, rec) {
  const [prompt, accepted, reason, choices] = u.tasks[i];
  const record = rec.answers?.[i];
  const checked = Boolean(record?.submitted);
  const count = u.tasks.length;
  const next = Array.from({ length: count - 1 }, (_, j) => (i + 1 + j) % count)
    .find(j => !rec.answers?.[j]?.submitted);
  const type = !choices ? "填空" : /^(TRUE|FALSE|YES|NO|NOT GIVEN)$/i.test(choices.split("|")[0]) ? "判断" : "单选";
  const response = choices ? `<div class="matChoices" role="radiogroup" aria-labelledby="mat-question">
    ${choices.split("|").map(option => `<label class="answerRadio"><input type="radio" name="mat" value="${esc(option)}"
      ${record?.text === option ? "checked" : ""} ${checked ? "disabled" : ""}><span>${esc(option)}</span></label>`).join("")}</div>`
    : `<label class="matAnswerField">填写答案<input type="text" data-material-answer value="${esc(record?.text || "")}"
      autocomplete="off" spellcheck="false" ${checked ? "readonly" : ""}></label>`;
  return `<section class="panel matQuestionCard"><div class="matQuestionHead"><h2>客观题诊断</h2><div class="numberGrid" role="group" aria-label="选择题号">
    ${u.tasks.map((_, j) => {
      const answered = rec.answers?.[j]?.submitted;
      const miss = answered && !rec.answers[j].correct;
      return `<button type="button" data-jump="${j}" class="${i === j ? "current " : ""}${answered ? "answered" : ""}${miss ? " miss" : ""}"
        aria-label="第 ${j + 1} 题，${miss ? "需要订正" : answered ? "答对" : "待作答"}"${i === j ? ' aria-current="true"' : ""}>${j + 1}</button>`;
    }).join("")}</div></div>
    <div class="matQuestionBody"><div class="matBadges"><span class="matQuestionLabel">QUESTION ${i + 1} / ${count}</span>${tag(type, "matLevel")}</div>
    <h3 id="mat-question" tabindex="-1" class="materialPrompt">${esc(prompt)}</h3>${response}
    ${checked ? `<div class="readFeedback ${record.correct ? "correct" : ""}" tabindex="-1" data-feedback>
      <b>${record.correct ? "答对" : "需要订正"}</b><p>参考答案　${esc(accepted.split("|").join(" / "))}</p><p>${esc(reason)}</p>
      ${next === undefined ? '<button type="button" data-step="2">去迁移改写 →</button>' : `<button type="button" data-next="${next}">下一题 →</button>`}</div>`
      : '<button type="button" class="btn green" data-act="check">核对答案</button>'}</div></section>`;
}

function transferStudio(u, rec, draft, message) {
  const next = units[(units.indexOf(u) + 1) % units.length];
  return `<section class="panel taskCard matTransferCard"><h2>${icon("pen", 21)} 迁移表达与 AI 深度精批</h2>
    <label class="matTransferPrompt" for="material-rewrite">${esc(u.transfer)}</label>
    <textarea id="material-rewrite" data-material-draft rows="4" placeholder="写下你的英文表达" aria-describedby="mat-word-count">${esc(draft)}</textarea>
    <div class="matDraftFoot"><span>草稿自动保存</span><span id="mat-word-count" data-material-word-count>${countLabel(draft)}</span></div>
    <fieldset class="matRubric"><legend>提交前自查</legend>${u.rubric.map((item, j) => `<label><input type="checkbox" data-rubric="${j}"
      ${rec.rubric?.[j] ? "checked" : ""}>${esc(item)}</label>`).join("")}</fieldset>
    <div class="matActions"><button type="button" class="btn green" data-act="finish">${rec.completed ? "保存修订" : "提交改写并看参考"}</button>
      <button type="button" class="btn" data-act="coach">交给 AI 私教精批 ↗</button></div>
    <p role="status" data-msg>${esc(message)}</p>
    ${rec.completed ? `<div class="readFeedback correct" tabindex="-1" data-comparison><b>客观题首次作答　${esc(rec.correct ?? scoreFor(u, rec).correct)} / ${u.tasks.length}</b>
      <div class="matComparison"><div><h3>你的改写</h3><p lang="en" data-compared-draft>${esc(draft)}</p></div>
      <div><h3>参考范文</h3><p lang="en">${esc(u.model)}</p></div></div><a class="matNext" href="${routeFor(next)}">下一组工作坊 →</a>
      </div><div class="matRelated">${linkPills(u.relatedRoutes)}</div>` : ""}</section>`;
}

export function mountMaterials(el, { unit, question } = {}) {
  const u = units.find(item => item.id === unit);
  const attempts = getState().attempts;
  if (!u) return mountCatalogue(el, attempts);
  const key = keyFor(u);
  const draftKey = key + ":rewrite";
  let rec = attempts[key] || {};
  let i = Math.max(0, Math.min(u.tasks.length - 1, rec.itemIndex || 0));
  let message = "";
  if (/^q\d+$/.test(question || "")) i = Math.min(u.tasks.length - 1, Math.max(0, Number(question.slice(1)) - 1));

  function save(patch = {}) {
    rec = saveAttempt(key, {
      labArea: "materials", labTitle: u.name, labRoute: "materials/" + u.id,
      startedAt: rec.startedAt || new Date().toISOString(), ...patch,
    });
  }
  function render() {
    const open = el.querySelector?.(".matMethodCard")?.open;
    const evidence = rec.answers?.[i]?.submitted ? u.evidence[i] : "";
    el.innerHTML = roomHeader(u, scoreFor(u, rec).checked) + methodCard(u, open) +
      `<div class="matRoomBody"><div class="readSplit matWorkspace">${contextPane(u, evidence)}${questionPane(u, i, rec)}</div>
      ${transferStudio(u, rec, getDraft(draftKey) || "", message)}</div>` +
      (rec.completed ? renderStudyLinks({ page: "materials", unit: u.id, text: u.name }) : "");
  }
  function notice(text) {
    message = text;
    el.querySelector("[data-msg]").textContent = message;
  }
  function checkAnswer() {
    if (rec.answers?.[i]?.submitted) return;
    const text = rec.answers?.[i]?.text?.trim();
    if (!text) {
      el.querySelector('[data-act="check"]').textContent = "请先作答，再核对";
      el.querySelector("[data-material-answer], input[name=mat]")?.focus();
      return;
    }
    const [prompt, accepted, why] = u.tasks[i];
    const correct = accepted.split("|").some(a => cleanAnswer(a) === cleanAnswer(text));
    save({ itemIndex: i, answers: { ...rec.answers, [i]: { text, submitted: true, correct, submittedAt: new Date().toISOString() } } });
    if (!correct) saveReview(key + ":" + i, {
      word: prompt, meaning: why, example: u.text, labRoute: "materials/" + u.id,
      labQuestion: i, category: "materials", due: new Date(Date.now() + 86400000).toISOString(),
    });
    render();
    el.querySelector("[data-feedback]").focus();
  }
  function change(e) {
    const input = e.target;
    if (input.matches("[data-material-draft]")) {
      saveDraft(draftKey, input.value);
      showDraftCount(input.value);
    } else if (input.matches("[data-rubric]")) {
      save({ rubric: { ...rec.rubric, [input.dataset.rubric]: input.checked } });
    } else if (input.matches("[data-material-answer], input[name=mat]") && !rec.answers?.[i]?.submitted) {
      save({ answers: { ...rec.answers, [i]: { text: input.value } } });
      el.querySelector('[data-act="check"]').textContent = "核对答案";
    }
  }
  function showDraftCount(text) {
    el.querySelector("#mat-word-count").textContent = countLabel(text);
    const compared = el.querySelector("[data-compared-draft]");
    if (compared) compared.textContent = text;
  }
  function click(e) {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.step !== undefined) {
      if (b.dataset.step === "0") {
        const details = el.querySelector(".matMethodCard");
        details.open = true;
        details.querySelector("summary").focus();
        details.scrollIntoView({ block: "start" });
      } else {
        const target = el.querySelector(b.dataset.step === "1" ? "#mat-question" : "#material-rewrite");
        target.focus();
        target.scrollIntoView({ block: "center" });
      }
      return;
    }
    if (b.dataset.jump !== undefined || b.dataset.next !== undefined) {
      i = Number(b.dataset.jump ?? b.dataset.next);
      save({ itemIndex: i });
      message = "";
      render();
      el.querySelector("#mat-question").focus();
      return;
    }
    if (b.dataset.materialVocab !== undefined) {
      const v = u.vocabCards[Number(b.dataset.materialVocab)];
      if (!getState().review[vocabKey(u, v)]) saveReview(vocabKey(u, v), {
        word: v.term, meaning: `${v.zh} · ${v.paraphrase}`, example: u.text,
        category: "materials", blockId: "vocab", topic: u.name, savedExpression: true,
        labRoute: "materials/" + u.id, due: new Date().toISOString(),
      });
      b.textContent = "已收藏";
      b.disabled = true;
      return;
    }
    const draft = getDraft(draftKey) || "";
    if (b.dataset.act === "check") checkAnswer();
    if (b.dataset.act === "coach") {
      if (!draft.trim()) {
        notice("请先写下想让私教点评的英文表达。");
        el.querySelector("[data-material-draft]").focus();
        return;
      }
      openStudioCoach("polish", draft, `${u.name}\n练习情境：${u.text}\n迁移要求：${u.transfer}\n请逐项反馈：${u.rubric.join("；")}`, undefined, "materials");
    }
    if (b.dataset.act === "finish") {
      if (!u.tasks.every((_, j) => rec.answers?.[j]?.submitted)) {
        notice(`请先核对上面的 ${u.tasks.length} 道题。`);
        return;
      }
      if (wordCount(draft) < 6) {
        notice("请写出一句完整的英文表达（至少 6 个词）。");
        return;
      }
      save({ completed: true, completedAt: rec.completedAt || new Date().toISOString(),
        correct: scoreFor(u, rec).correct, graded: u.tasks.length });
      message = "改写已保存。";
      render();
      el.querySelector("[data-comparison]").focus();
    }
  }
  const events = new AbortController();
  const options = { signal: events.signal };
  el.addEventListener("click", click, options);
  el.addEventListener("input", change, options);
  el.ownerDocument?.defaultView?.addEventListener("remotesync", () => {
    const field = el.querySelector("[data-material-draft]");
    const text = getDraft(draftKey) || "";
    if (el.ownerDocument.activeElement === field || field.value === text) return;
    field.value = text;
    showDraftCount(text);
  }, options);
  el.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.isComposing && e.target.matches("[data-material-answer]")) {
      e.preventDefault();
      checkAnswer();
    }
  }, options);
  if (!rec.startedAt && !rec.completed) save();
  render();
  return () => events.abort();
}
