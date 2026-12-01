import { icon } from "./icons.js";
import { gradeInput } from "./input-listening-questions.js";
import { gradeExam } from "./real-exams-grader.js";
import { loadShard } from "./real-exams-index.js";
import { loadRealExamIndex } from "./training-catalog.js";
import { readingSets } from "./reading-lab.js";
import { evaluateReading } from "./reading-model.js";
import { listeningSets } from "./input-listening.js";
import { mockSections, rounds } from "./mock-papers.js";
import { isCorrect } from "./mock-format.js";
import { setIndex } from "./input-routes.js";

const types = [
  ["reading-truth", "判断正误", "T-F-NG & Y-N-NG", "#/reading/ac-01-beyond-the-counter/q1",
    "先定位题干涉及的信息，再区分原文明确反驳与原文没有说明。"],
  ["reading-matching", "段落标题 / 信息匹配", "Matching & Headings", "#/reading/ac-02-bell-and-clock/q1",
    "配标题时先概括整段主旨，匹配具体信息时再寻找题干的同义表达。"],
  ["reading-choice", "单项 / 多项选择", "Multiple Choice", "#/reading/ac-06-the-earliest-quotation/q6",
    "圈出每个选项的限定词，逐一对照原文确认对象、范围和因果关系。"],
  ["reading-completion", "填空 / 摘要补全", "Summary & Note Completion", "#/reading/ac-01-beyond-the-counter/q10",
    "先读空格两侧判断词性，再按题目要求选词并核对字数。"],
  ["listening-completion", "表格与笔记填空", "Form & Note Completion", "#/listening/set-17/q1",
    "听前从表头和单位预测答案类型，听后核对拼写、单复数与字数限制。"],
  ["listening-choice", "听辨单选与多选", "Multiple Choice", "#/listening/3/q1",
    "先读选项之间的差异，听到转折或自我纠正时再确认说话人的最终意思。"],
  ["listening-matching", "地图 / 信息配对", "Matching", "#/listening/set-7/q3",
    "听前确认地图的起点与朝向，听时沿地标和方向词追踪路线。"],
  ["listening-part1", "Part 1 速记专项", "数字 · 日期 · 邮编 · 拼写", "#/dictation/part1",
    "按听到的顺序分组记录字母与数字，遇到改口时以最后确认的内容为准。"],
];

// A paper may use a letter picker for a summary word bank, or a text field
// for matching a paragraph. The printed task takes precedence over its widget.
export function classifyQuestionType(skill, question, group = {}) {
  if (!question || (skill !== "reading" && skill !== "listening")) return null;
  const kind = question.kind || question.type || group.type;
  const title = group.title || "";
  const instruction = group.instruction || "";
  const stem = question.prompt || "";
  const options = question.choices || question.options || group.choices || [];
  if (skill === "reading" && (["tfng", "ynng"].includes(kind) ||
      /^Identifying (information|the writer)/i.test(title) ||
      options.some(option => /^not given$/i.test(option)))) return "reading-truth";
  if (skill === "listening" && (kind === "map" || /\blabel (?:the |each ).*(map|plan|diagram)|\blabel the diagrams?\b/i.test(instruction)))
    return "listening-matching";
  if (/\bcomplete the (?:summary|flow[- ]chart|notes)\b/i.test(instruction) ||
      (skill === "reading" && /\bcomplete the table\b/i.test(instruction)) ||
      (skill === "reading" && /\blabel the (?:diagram|tunnels)|\blabel\b.*\bfor each figure/i.test(instruction)))
    return skill + "-completion";
  if (["match", "matching", "headings"].includes(kind) || /^matching\b/i.test(title) ||
      /^(?:match\b|which (?:notice|paragraph)\b|choose the (?:best|correct) heading)/i.test(stem))
    return skill + "-matching";
  if (["choice", "multiple-choice", "mcq"].includes(kind) || options.length)
    return skill + "-choice";
  if (["fill", "text", "gap", "completion"].includes(kind) || (stem && typeof question.answer === "string"))
    return skill + "-completion";
  return null;
}

function pastPaperInfo(key, record) {
  const match = /^pastpaper:(cam[1-9]\d*-[ag]):([1-9]\d*):(reading|listening)$/.exec(key) ||
    /^pastpapers\/(cam[1-9]\d*-[ag])\/([1-9]\d*)\/(reading|listening)$/.exec(record.labRoute);
  if (!match) return null;
  const [, book, test, skill] = match;
  return { key: `pastpaper:${book}:${test}:${skill}`, book, test: Number(test), skill };
}

const hasResponse = value => typeof value === "string" && value.trim() !== "";

function countPaper(paper, skill, record, add) {
  if (!paper?.questions) return;
  const questions = new Map(paper.questions.map(q => [q.number, q]));
  const buckets = new Map(paper.questions.map(q => {
    const group = paper.groups?.find(g => g.id === q.group && g.part === q.part);
    return [q.number, classifyQuestionType(skill, q, group)];
  }));
  function countRound(items, responses) {
    if (!responses || !items.length) return;
    // The official grader allocates marks across unordered multi-answer groups.
    for (const result of gradeExam(items, responses).results)
      if (hasResponse(result.response)) add(buckets.get(result.number), result.correct);
  }
  countRound(paper.questions, record.responses);
  for (const retry of Array.isArray(record.retryHistory) ? record.retryHistory : []) {
    if (!Array.isArray(retry?.numbers)) continue;
    const items = [...new Set(retry.numbers)].map(n => questions.get(n)).filter(Boolean);
    countRound(items, retry.responses);
  }
}

export function computeQuestionTypeMastery(state = {}, catalogs = {}) {
  const rows = types.map(([id, label, english, href, tip]) => ({
    id, label, english, href, tip, answered: 0, correct: 0, accuracy: null, status: "待练习",
  }));
  const buckets = new Map(rows.map(row => [row.id, row]));
  const readings = new Map((catalogs.readingSets || []).map(set => [set.id, set]));
  const listening = catalogs.listeningSets || [];
  function add(id, correct) {
    const row = buckets.get(id);
    if (!row || typeof correct !== "boolean") return;
    row.answered++;
    if (correct) row.correct++;
  }
  for (const [key, record] of Object.entries(state.attempts || {})) {
    if (!record || record.planTransfer) continue;
    if (record.part1Drill || record.labRoute === "dictation/part1") {
      for (const [i, answer] of Object.entries(record.answers || {}))
        if (record.sequence?.[i] && answer?.submitted && hasResponse(answer.text))
          add("listening-part1", answer.correct);
      continue;
    }
    if (!record.completed) continue;
    const paper = pastPaperInfo(key, record);
    if (paper) {
      countPaper(catalogs.pastPapers?.[paper.key], paper.skill, record, add);
      continue;
    }
    if (record.mock || key.startsWith("mock:")) {
      const [, round, track, skill] = key.split(":");
      const index = Number(record.round ?? round) - 1;
      const subject = record.skill || skill;
      if (!rounds.includes(index) || !["reading", "listening"].includes(subject)) continue;
      const questions = catalogs.mockSections?.(index, subject, record.track || track)?.flatMap(section => section.questions);
      for (const [i, answer] of Object.entries(record.answers || {})) {
        const q = questions?.[i];
        if (q && hasResponse(answer?.text)) add(classifyQuestionType(subject, q),
          typeof answer.correct === "boolean" ? answer.correct : isCorrect(q, answer.text));
      }
      continue;
    }
    const [, unit] = String(record.labRoute || "").split("/");
    const set = readings.get(record.readingSet || (record.labRoute?.startsWith("reading/") ? unit : null));
    if (set) {
      let index = 0;
      for (const group of set.groups) for (const question of group.questions) {
        const answer = record.answers?.[index++];
        if (hasResponse(answer?.text)) add(classifyQuestionType("reading", question, group),
          typeof answer.correct === "boolean" ? answer.correct : evaluateReading({ ...question, group }, answer.text).correct);
      }
      continue;
    }
    if (record.labMode === "listening" || record.labRoute?.startsWith("listening/") || key.startsWith("input:listening:")) {
      const index = record.labIndex ?? setIndex("listening", unit, listening.length);
      const set = listening[index];
      if (!set || set.ted) continue;
      for (const [i, response] of Object.entries(record.labAnswers || {})) {
        const question = set.questions[i];
        if (question && hasResponse(response)) add(classifyQuestionType("listening", question), gradeInput(question, response));
      }
    }
  }
  let weakest = null, total = 0;
  for (const row of rows) {
    if (!row.answered) continue;
    total += row.answered;
    const percent = 100 * row.correct / row.answered;
    row.accuracy = Math.round(percent);
    row.status = percent >= 80 ? "优势" : percent >= 65 ? "稳固" : "薄弱";
    const difference = weakest && row.correct * weakest.answered - weakest.correct * row.answered;
    if (!weakest || difference < 0 || (difference === 0 && row.answered > weakest.answered)) weakest = row;
  }
  return { reading: rows.slice(0, 4), listening: rows.slice(4), weakest, total };
}

function rowHtml(row) {
  const percent = row.accuracy === null ? "—" :
    (row.accuracy === 80 && row.status === "稳固" ? "&lt;80" : row.accuracy === 65 && row.status === "薄弱" ? "&lt;65" : row.accuracy) + "%";
  return `<li class="qtRow" data-qtype="${row.id}">
    <div class="qtRowTitle"><strong>${row.label}</strong><span class="qtBadge" data-status="${row.status}">${row.status}</span></div>
    <small class="qtEnglish" lang="${row.id === "listening-part1" ? "zh" : "en"}">${row.english}</small>
    <div class="qtScore"><b>${percent}</b><span class="qtTrack" aria-hidden="true"><i style="width:${row.answered ? 100 * row.correct / row.answered : 0}%"></i></span>
    <span class="qtSample" title="答对 ${row.correct} 题">已答 ${row.answered} 题</span></div>
    <a class="qtPractice" href="${row.href}" aria-label="去练${row.label}">去练此题型 →</a></li>`;
}

function panelHtml(result, pending, loading) {
  const { weakest } = result;
  const priority = weakest ? `<div class="qtPriority" data-qtype-priority>
    <div><small>当前最高优先攻克项</small><h3>${weakest.id.startsWith("reading") ? "阅读" : "听力"} · ${weakest.label}</h3>
    <p>${weakest.tip}</p></div><a href="${weakest.href}">去练此题型 →</a></div>` : pending ? "" :
    `<div class="qtPriority qtEmpty"><div><h3>先完成 1 组阅读或听力训练，即可解锁题型诊断</h3></div>
    <a href="#/reading">开始阅读 →</a><a href="#/listening">开始听力 →</a></div>`;
  const column = (label, symbol, rows) => `<div class="qtColumn"><h3>${icon(symbol, 17)} ${label}</h3>
    <ul>${rows.map(rowHtml).join("")}</ul></div>`;
  const notice = pending ? `<div class="qtNotice" role="status"><span>${loading ?
    "正在核对 " + pending + " 份剑雅试卷。" : pending + " 份剑雅试卷暂时无法核对。"}${result.total ?
    "当前统计仅含已核对的作答。" : "核对作答后会显示正确率。"}</span>
    ${loading ? "" : '<button class="btn" type="button" data-qtype-retry>重新核对</button>'}</div>` : "";
  const columns = result.total || !pending ? `<div class="qtColumns">${column("阅读题型", "book", result.reading)}${column("听力题型", "headphones", result.listening)}</div>` : "";
  return `<section class="panel reportCard qtPanel" data-question-type-mastery aria-labelledby="qt-title">
    <header class="reportCardHead"><span class="reportSymbol">${icon("compass",21)}</span><h2 id="qt-title">听读题型诊断与薄弱项雷达</h2></header>
    <p class="qtNote">按已作答并批改的题目统计，重复练习按次计入。优势 ≥80% · 稳固 65% 至不足 80% · 薄弱 &lt;65%</p>
    ${notice}${priority}${columns}</section>`;
}

export function mountQuestionTypeMastery(host, state, jump = false) {
  const attempted = new Map();
  for (const [key, record] of Object.entries(state.attempts || {})) {
    if (!record?.completed) continue;
    const paper = pastPaperInfo(key, record);
    if (paper && (record.responses || record.retryHistory?.length)) attempted.set(paper.key, paper);
  }
  const pastPapers = {};
  function draw(loading = false) {
    if (!host.isConnected) return;
    const result = computeQuestionTypeMastery(state, { readingSets, listeningSets, mockSections, pastPapers });
    host.innerHTML = panelHtml(result, attempted.size, loading);
    const retry = host.querySelector("[data-qtype-retry]");
    if (retry) retry.onclick = loadPapers;
  }
  async function loadPapers() {
    draw(true);
    try {
      const index = await loadRealExamIndex();
      await Promise.allSettled([...attempted.values()].map(async paper => {
        const book = index.books.find(b => b.id === paper.book);
        if (!book?.tests.some(t => t.number === paper.test && t.counts[paper.skill])) return;
        const shard = await loadShard(book.shard);
        const sheet = shard.tests.find(t => t.number === paper.test)?.[paper.skill];
        if (sheet?.questions) { pastPapers[paper.key] = sheet; attempted.delete(paper.key); }
      }));
    } catch {
      // The index can be retried with the same outstanding papers.
    }
    draw();
  }
  if (attempted.size) void loadPapers();
  else draw();
  if (jump) host.scrollIntoView({ block: "start" });
}
