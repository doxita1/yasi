import { bank, topics, wordStatus } from "./core-word-bank.js";
import { cet4GrammarUnits } from "./cet4-grammar.js";
import { getDay, weekTitles } from "./curriculum.js";
import { readingsForTrack } from "./reading-lab.js";
import { listeningSets } from "./input-listening.js";
import { lexisModules } from "./input-lexis.js";
import { gradeInput, lexicalQuestions } from "./input-lab.js";
import { canonicalInputUnit, setIndex } from "./input-routes.js";
import { grammarUnits, isGrammarAnswerCorrect } from "./advanced-grammar.js";
import { drillScore } from "./grammar-drills.js";
import { speakingBank, writingBank } from "./output-content.js";
import { sentences, rootFamilies } from "./sentence-data.js";
import { debates, idioms, dialogues } from "./real-english-data.js";
import { translations } from "./translation-data.js";
import { minutesFor } from "./pacing.js";

const DAY = 86400000;
const modeDays = { sprint30: 30, boost60: 60, steady90: 90, full26w: 182, lifelong: 28, cet4_to_ielts: 120 };
const stageNames = ["诊断", "筑基", "专项突破", "冲刺模考"];
const cetStages = ["四级夯基", "6.0 稳固", "6.5–7.0 突破", "冲刺模考"];
// Relative minutes for the priority skill, a second skill, and an extension.
const practiceWeights = {
  sprint30: [7, 3, 2], boost60: [5, 4, 2], steady90: [4, 3, 3],
  full26w: [4, 4, 3], lifelong: [3, 2, 5],
};
const sessionCaps = { reading: 24, listening: 25, writing: 40, speaking: 20, grammar: 20,
  vocabulary: 15, review: 15, realenglish: 20, mock: 60 };
const skillNames = {
  vocabulary: "词汇", listening: "听力", reading: "阅读", writing: "写作",
  speaking: "口语", grammar: "语法", realenglish: "真实英语拓展",
};
const coreSkills = ["reading", "listening", "writing", "speaking", "grammar"];
const vocabularyReviewKeys = new Set(bank.flatMap((word) => word.reviewKeys));
const aliases = {
  accuracy: "grammar", words: "vocabulary", vocab: "vocabulary", lexis: "vocabulary",
  dictation: "vocabulary", quickreview: "vocabulary", sentences: "realenglish",
  translation: "realenglish", conversation: "realenglish",
};
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const mod = (value, limit) => ((value % limit) + limit) % limit;

// Ordinals are local calendar labels on a UTC scale, so a DST day still advances by one.
export function ordinal(date) {
  if (typeof date !== "string" || !datePattern.test(date)) return null;
  const ms = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === date ? ms / DAY : null;
}
export function dateLabel(time, formatter) {
  if (time == null || time === "") return "";
  if (typeof time === "string" && datePattern.test(time)) return ordinal(time) === null ? "" : time;
  const date = new Date(time);
  if (!Number.isFinite(date.getTime())) return "";
  if (formatter) return formatter.format(date);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")].join("-");
}
export const fromOrdinal = (value) => new Date(value * DAY).toISOString().slice(0, 10);

export function planTimeline(profile = {}, now = new Date()) {
  const mode = Object.hasOwn(modeDays, profile.planMode) ? profile.planMode : "full26w";
  const durationDays = modeDays[mode], today = ordinal(dateLabel(now));
  const exam = ordinal(profile.examDate), start = ordinal(profile.planStartDate) ?? ordinal(profile.startDate) ?? today;
  const daysToExam = exam === null ? null : Math.max(0, exam - today);
  const elapsed = Math.max(0, today - start);
  const elapsedDays = daysToExam !== null ? Math.max(0, durationDays - 1 - daysToExam)
    : mode === "lifelong" ? elapsed % durationDays : Math.min(elapsed, durationDays - 1);
  const cet = mode === "cet4_to_ielts";
  const ends = cet ? [30, 60, 95, 120] : [0.1, 0.4, 0.8, 1].map((fraction) => Math.round(durationDays * fraction));
  const milestones = (cet ? cetStages : stageNames).map((name, i) => ({
    name: mode === "lifelong" && i === 3 ? "场景实练" : name,
    startDay: i ? ends[i - 1] + 1 : 1, endDay: ends[i],
  }));
  const stageIndex = milestones.findIndex((item) => elapsedDays < item.endDay);
  return { mode, durationDays, elapsedDays, daysToExam, examPassed: exam !== null && exam < today,
    stageIndex, stage: milestones[stageIndex].name, milestones };
}

const unit = (href, title, practiceMinutes) => ({ href: "#/" + href, title, ...(practiceMinutes ? { practiceMinutes } : {}) });
const expansion = [
  sentences.map((s) => unit("sentences/read/" + s.id, s.title)),
  debates.map((d) => unit("realenglish/debates/" + d.id, d.title)),
  translations.map((t) => unit("translation/" + t.id, t.zh)),
];
const friendlyTed = {
  listening: listeningSets.flatMap((s, i) => s.ted?.level.includes("CET-4")
    ? [unit("listening/" + canonicalInputUnit("listening", i), "TED 精听 · " + s.ted.zhTitle, s.minutes)] : []),
  reading: readingsForTrack("academic").filter(s => s.ted?.level.includes("CET-4"))
    .map(s => unit("reading/" + s.id, "TED 精读 · " + s.ted.zhTitle, s.minutes)),
};
// Monday to Sunday. The extra listening and reading days share the learner's daily time budget.
const weeklyExtension = [...expansion, friendlyTed.listening, friendlyTed.reading, expansion[0], expansion[1]];
function catalogue(track) {
  const writing = new Map();
  for (let week = 0; week <= weekTitles.length; week++) {
    for (const item of writingBank(track, week)) {
      if (!writing.has(item.id)) writing.set(item.id, unit("writing/" + week + "/" + item.id, item.title));
    }
  }
  return {
    reading: readingsForTrack(track).map((s) => unit("reading/" + s.id, s.title, s.minutes)),
    listening: listeningSets.map((s, i) => unit("listening/" + canonicalInputUnit("listening", i), s.title, s.minutes)),
    writing: [...writing.values()],
    speaking: speakingBank().map((s) => unit("speaking/0/" + s.id, s.title)),
    grammar: grammarUnits.map(([title], i) => unit("accuracy/" + (i + 1), title)),
    realenglish: [...expansion.flat(), ...rootFamilies.map((r) => unit("sentences/roots/" + r.id, r.name)),
      ...idioms.map((i) => unit("realenglish/idioms/" + i.id, i.native)),
      ...dialogues.map((d) => unit("realenglish/dialogues/" + d.id, d.title))],
  };
}
const catalogues = { academic: catalogue("academic"), general: catalogue("general") };
const foundationTranslations = translations.filter(t => t.level === "L0").map(t => unit("translation/" + t.id, t.zh));
const bridgeSentences = sentences.filter(s => s.topic === "四级衔接阶梯").map(s => unit("sentences/read/" + s.id, s.title));
const essays = writingBank("all").filter(w => w.kind === "essay").map(w => unit("writing/0/" + w.id, w.title));
const foundationGrammar = cet4GrammarUnits.map(lesson => unit("accuracy/" + lesson.id, lesson.title));
const foundationWords = topics.filter(topic => topic.kind === "四级夯基")
  .map(topic => unit("words/" + topic.id + "/train", topic.title));

function addCetPractice(add, timeline, library, attempts, done, variant, hasReview, goalMinutes) {
  const offset = timeline.elapsedDays - timeline.milestones[timeline.stageIndex].startDay + 1 + variant;
  // Rotate the original sequence before skipping completed items so a finished
  // first lesson does not push the second day's starting point past lesson two.
  function sequence(items, finished) {
    const start = offset % items.length;
    const ordered = [...items.slice(start), ...items.slice(0, start)];
    return ordered.find(item => !finished(item)) ?? ordered[0];
  }
  if (timeline.stageIndex === 0) {
    const lesson = sequence(cet4GrammarUnits, item =>
      drillScore(attempts["accuracy:" + item.id]?.drills, item.questions.length) === item.questions.length);
    add("grammar", unit("accuracy/" + lesson.id, lesson.title), "读正误对照，完成 4 道选择与 4 道填空", 5);
    add("vocabulary", foundationWords[offset % foundationWords.length], "练四级主题词，听发音并拼写", 4);
    add("realenglish", sequence(foundationTranslations, item => done.has(item.href)), "L0 汉译英 · 先写准主干，再核对词伙", 3);
    if (goalMinutes >= 15 && offset % 3 === 2) {
      const skill = Math.floor(offset / 3) % 2 ? "reading" : "listening";
      add(skill, choose(friendlyTed[skill], skill, done, Math.floor(offset / 6)),
        skill === "reading" ? "四级衔接 · 读一段英文，再核对译文" : "四级衔接 · 盲听后逐句核对", 2);
    }
  } else if (timeline.stageIndex === 1) {
    add("realenglish", sequence(bridgeSentences, item => done.has(item.href)), "四级衔接 · 圈出主干并完成三题微测", 5);
    const readings = library.reading.filter(item => !item.href.startsWith("#/reading/ted-"));
    const pool = offset % 5 === 0 && library === catalogues.academic ? friendlyTed.reading : readings;
    add("reading", choose(pool, "reading", done, offset), "逐段概括大意，标出支持答案的句子", 4);
    add("vocabulary", unit("dictation/" + (offset % 26 + 1), "日常听写"), "听写后核对拼写和词尾", 3);
  } else if (timeline.stageIndex === 2) {
    const listen = offset % 2 === 1;
    const input = listen ? "listening" : "reading";
    const output = listen ? "speaking" : "writing";
    add(input, unit(listen ? "materials/paraphrase-listen" : "materials/reading-synonym", listen ? "听力同替定位" : "阅读同义定位"),
      "对照题干和原文，找出同义表达", 3);
    add(input, choose(library[input], input, done, Math.floor(offset / 2)), listen ? "限时听力" : "限时阅读", 5);
    add(output, choose(listen ? library.speaking : essays, output, done, Math.floor(offset / 2)),
      listen ? "录下第一遍，听回放后重答" : "写出大作文二稿，检查观点与例证", 5);
  } else {
    const round = Math.min(3, Math.floor((timeline.elapsedDays - 95) / 8) + 1);
    add("mock", unit("mocks/" + round, "第 " + round + " 轮全真模考"), "分科限时完成听、读、写、说，回看本轮答案", 7);
    if (!hasReview) add("review", unit("mistakes", "检查错题本"), "逐项核对错因与原题依据", 2);
    add("grammar", choose(library.grammar, "grammar", done, offset), "回到阶梯题检验订正效果", 3);
  }
}

export function dailyQuote(now = new Date()) {
  const day = ordinal(dateLabel(now)), index = Math.floor(day / 2);
  if (mod(day, 2) === 0) {
    const item = idioms[mod(index, idioms.length)];
    return { id: item.id, text: item.example, meaning: item.meaning, word: item.native, example: item.example,
      audio: item.audio, href: "#/realenglish/idioms/" + item.id, reviewKey: "realenglish:" + item.id, source: "地道表达" };
  }
  const item = sentences[mod(index, sentences.length)];
  return { id: item.id, text: item.text, meaning: item.translation, word: item.text, example: item.text,
    audio: item.audio, href: "#/sentences/read/" + item.id, reviewKey: "sentence-studio:" + item.id + ":sentence", source: "长难句精读" };
}

function grammarVerdict(attempt, fallbackRoute) {
  if (!attempt?.checked) return null;
  const unitNumber = /^accuracy\/([1-9]\d*)$/.exec(attempt.labRoute || fallbackRoute || "")?.[1];
  if (attempt.labArea !== "grammar" && !unitNumber) return null;
  if (typeof attempt.correct === "boolean") return attempt.correct;
  // Older cloud merges replaced the Boolean verdict with a numeric zero.
  const unit = grammarUnits[Number(unitNumber) - 1];
  return attempt.correct === 0 && unit && typeof attempt.gap === "string" && attempt.gap.trim()
    ? isGrammarAnswerCorrect(unit, attempt.gap) : null;
}

function recoverInputScore(attempt) {
  if (!attempt.completed || attempt.correct !== 0 || !attempt.labAnswers) return null;
  const [section, unit] = String(attempt.labRoute || "").split("/");
  const mode = attempt.labMode || attempt.labArea || section;
  if (!["listening", "lexis"].includes(mode) || (section && section !== mode)) return null;
  const library = mode === "listening" ? listeningSets : lexisModules;
  const routeIndex = setIndex(mode, unit || attempt.labWeek, library.length);
  const index = attempt.labIndex ?? routeIndex;
  if (!Number.isInteger(index) || !library[index] || (routeIndex !== null && routeIndex !== index)) return null;
  if (mode === "lexis" && ![0, 1, 2].includes(attempt.offset)) return null;
  const questions = mode === "listening" ? library[index].questions : lexicalQuestions(library[index], attempt.offset);
  if (attempt.graded !== questions.length ||
      !questions.every((_, i) => typeof attempt.labAnswers[i] === "string" && attempt.labAnswers[i].trim())) return null;
  return { correct: questions.filter((q, i) => gradeInput(q, attempt.labAnswers[i])).length, graded: questions.length };
}

export function objectiveScore(a, fallbackRoute) {
  const verdict = grammarVerdict(a, fallbackRoute);
  if (a.drills && (a.labArea === "grammar" || /^accuracy\//.test(a.labRoute || fallbackRoute))) {
    const checked = Object.values(a.drills).filter(q => q?.checked && typeof q.correct === "boolean");
    return { correct: Number(verdict === true) + checked.filter(q => q.correct).length,
      graded: Number(verdict !== null) + checked.length };
  }
  if (verdict !== null) return { correct: Number(verdict), graded: 1 };
  const recovered = recoverInputScore(a);
  if (recovered) return recovered;
  if (Number.isFinite(a.graded) && a.graded > 0 && Number.isFinite(a.correct))
    return { correct: Math.min(a.graded, Math.max(0, a.correct)), graded: a.graded };
  let correct = 0, graded = 0;
  for (const answer of Object.values(a.answers || {})) {
    if (!answer || (a.quickSession && answer.mode !== "word")) continue;
    const result = a.coreWordRun ? answer.right : answer.submitted ? (answer.firstCorrect ?? answer.correct) : null;
    if (typeof result !== "boolean") continue;
    correct += Number(result);
    graded++;
  }
  return { correct, graded };
}

export function isOpenMistake(key, card, attempts = {}) {
  if (!card || card.savedExpression) return false;
  if (Array.isArray(card.corePractice?.open)) return card.corePractice.open.length > 0;
  if (/^accuracy-\d+$/.test(key) && String(card.labRoute || "").startsWith("accuracy/")) {
    const attempt = attempts?.[key.replace("accuracy-", "accuracy:")];
    return grammarVerdict(attempt, card.labRoute) !== true;
  }
  if (card.lastQuickGrade === "again") return true;
  if (card.lastQuickGrade === "hit" || card.lastQuickGrade === "self") return false;
  const grammarRoute = /^accuracy\/(cet4-\d+|\d+)$/.exec(card.labRoute);
  if (card.drillId && grammarRoute) {
    const unit = grammarRoute[1];
    const key = "accuracy:" + (unit.startsWith("cet4-") ? unit : Number(unit) - 1);
    const record = attempts[key]?.drills?.[card.drillId];
    return !(record?.checked && record.correct);
  }
  if (card.lastDictation) return !["一次听准", "重听后正确"].includes(card.lastDictation);
  if (card.problem) return card.tiers?.掌握 !== "practised";
  if (card.blockId === "vocab") return card.streak === 0 && Object.values(card.tiers || {}).includes("learning");
  return ["reading", "materials"].includes(card.category) && Number.isInteger(card.labQuestion);
}

export function attemptInfo(a, key) {
  let route = String(a.labRoute || "").replace(/^#?\//, "");
  const output = a.outputMode || a.labArea || a.skill;
  if (!route && a.readingSet) route = "reading/" + a.readingSet;
  if (!route && ["writing", "speaking"].includes(output) && a.topicId)
    route = output + "/" + (a.contextWeek || 0) + "/" + a.topicId;
  if (!route && /^accuracy:\d+$/.test(key)) route = "accuracy/" + (Number(key.split(":")[1]) + 1);
  if (!route && /^accuracy:cet4-\d+$/.test(key)) route = key.replace(":", "/");
  const [section, unit, topic] = route.split("/");
  let skill = a.labArea || section || a.skill || a.outputMode;
  if (!route && Number.isInteger(a.day) && a.blockId)
    skill = getDay(a.day, a.track)?.blocks.find((b) => b.id === a.blockId)?.skill || skill;
  if (Object.hasOwn(aliases, skill)) skill = aliases[skill];
  const href = route ? "#/" + route : a.day && a.blockId ? "#/learn/" + a.day + "/" + a.blockId : "";
  // Numeric listening routes can refer to the same material in different course weeks.
  if (skill === "listening" && section === "listening") {
    const index = setIndex("listening", unit, listeningSets.length);
    if (index !== null) return { skill, href, identity: "#/listening/" + canonicalInputUnit("listening", index) };
  }
  if (["writing", "speaking"].includes(skill) && (a.topicId || topic))
    return { skill, href, identity: skill + ":" + (a.topicId || topic) };
  return { skill, href, identity: href };
}
function identityFor(skill, item) {
  return ["writing", "speaking"].includes(skill) ? skill + ":" + item.href.split("/").at(-1) : item.href;
}

function collectActivity(state, now, today, formatter) {
  const byDate = new Map(), done = new Set(), completedToday = new Set(), specialties = new Set();
  const stats = Object.fromEntries(Object.keys(skillNames).map((id) => [id, { correct: 0, graded: 0, last: "" }]));
  function dayRow(date) {
    if (ordinal(date) === null || date > today) return null;
    if (!byDate.has(date)) byDate.set(date, { seconds: 0, focus: 0, tasks: new Set() });
    return byDate.get(date);
  }
  for (const [key, a] of Object.entries(state.attempts || {})) {
    if (!a || typeof a !== "object") continue;
    if (key === "placement:latest" && state.attempts["placement:" + a.timestamp]) continue;
    const { skill, href, identity } = attemptInfo(a, key);
    const dates = new Set();
    const lastSave = dateLabel(a.studyDate || a.updatedAt, formatter);
    function mark(value) {
      const day = dateLabel(value, formatter);
      if (day && day <= today && (datePattern.test(value) || +new Date(value) <= +new Date(now))) dates.add(day);
    }
    const dailySeconds = Object.entries(a.activity || {});
    if (a.drills) {
      const drillDates = Object.values(a.drills).filter(q => q?.checked).map(q => q.updatedAt);
      drillDates.forEach(mark);
      const cet = href.startsWith("#/accuracy/cet4-");
      const count = cet ? 8 : 6;
      if (drillScore(a.drills, count) === count && dateLabel(drillDates.sort().at(-1), formatter) === today)
        completedToday.add(cet ? href : href + "/q1");
    }
    if (!dailySeconds.length && Number.isFinite(a.elapsedSeconds) && a.elapsedSeconds > 0) {
      const date = dateLabel(a.completedAt || lastSave || a.startedAt, formatter);
      const row = dayRow(date);
      if (row) { row.seconds += a.elapsedSeconds; mark(date); }
    }
    for (const [date, seconds] of dailySeconds) {
      if (!(Number.isFinite(seconds) && seconds > 0)) continue;
      const row = dayRow(date);
      if (row) { row.seconds += seconds; mark(date); }
    }
    for (const round of [a, ...(Array.isArray(a.retries) ? a.retries : []), a.activeRepeat]) {
      if (!round) continue;
      for (const ans of [...Object.values(round.answers || {}), ...Object.values(round.words || {})]) {
        if (!ans) continue;
        if (ans.submitted || typeof ans.right === "boolean") mark(ans.submittedAt || ans.at || round.completedAt || lastSave);
        if (ans.editedAt && typeof ans.text === "string" && ans.text.trim()) mark(ans.editedAt);
        if (Array.isArray(ans.history)) for (const submission of ans.history) mark(submission?.at);
      }
      if (round.completedAt) mark(round.completedAt);
    }
    const finishDate = dateLabel(a.completedAt || lastSave, formatter);
    const futureResult = a.completedAt && (finishDate > today ||
      (!datePattern.test(a.completedAt) && +new Date(a.completedAt) > +new Date(now)));
    const score = futureResult ? { graded: 0, correct: 0 } : objectiveScore(a, href.slice(2));
    if (a.completed && !futureResult) {
      mark(finishDate);
      if (identity) done.add(identity);
      if (href && finishDate === today) completedToday.add(href);
      if (!a.planTransfer && !a.quickSession && !a.coreWordRun && (skill || a.mock))
        specialties.add(identity || key);
    } else if (!a.completed && !dates.size && (score.graded || a.heard || a.checked || Object.keys(a.labAnswers || {}).length)) {
      mark(lastSave);
    }
    const s = Object.hasOwn(stats, skill) ? stats[skill] : null;
    for (const date of dates) {
      dayRow(date).tasks.add(key);
      if (s && date > s.last) s.last = date;
    }
    if (s) { s.graded += score.graded; s.correct += score.correct; }
  }
  // A saved bookmark by itself is not a study day. Quick-review answers normally
  // already belong to an attempt; their event key prevents a second task count.
  for (const [key, card] of Object.entries(state.review || {})) {
    if (!card?.lastReviewedAt || +new Date(card.lastReviewedAt) > +new Date(now)) continue;
    const runKey = typeof card.lastQuickEvent === "string" && card.lastQuickEvent.replace(/:\d+$/, "");
    dayRow(dateLabel(card.lastReviewedAt, formatter))?.tasks.add(runKey || "review:" + key);
  }
  for (const session of Object.values(state.focusSessions || {})) {
    if (!session || !Number.isFinite(session.endsAt) || session.endsAt > +new Date(now) ||
        !Number.isFinite(session.minutes) || session.minutes <= 0) continue;
    const row = dayRow(dateLabel(session.endsAt, formatter));
    if (row) row.focus += session.minutes;
  }
  return { byDate, done, completedToday, specialties, stats };
}

function wordEvidence(review) {
  let mastered = 0, open = 0;
  for (const word of bank) {
    const cards = word.reviewKeys.filter((key) => review[key]).map((key) => review[key]);
    if (!cards.length) continue;
    const status = wordStatus(word, review);
    if (status.open.length) open++;
    else if (status.core?.skills?.recall?.right || status.core?.skills?.audio?.right ||
      cards.some((c) => c.lastQuickGrade === "hit" || c.tiers?.用得出 === "practised" || c.tiers?.听得出 === "practised"))
      mastered++;
  }
  return { mastered, open };
}

function rankSkills(abilities, profile, today, timeline) {
  return coreSkills.map((id) => {
    const a = abilities.find((entry) => entry.id === id);
    const gap = a.last ? ordinal(today) - ordinal(a.last) : null;
    const focused = Array.isArray(profile.focusSkills) && profile.focusSkills.includes(id);
    const difficulty = a.accuracy === null ? 0 : (100 - a.accuracy) * 0.95;
    const recency = gap === null ? 34 : Math.min(45, gap * 1.5);
    const priority = difficulty + recency + (focused ? 35 : 0) + (timeline.mode === "lifelong" && id === "speaking" ? 14 : 0);
    const reason = a.accuracy !== null && a.accuracy < 75 ? "客观题正确率 " + a.accuracy + "%"
      : focused ? "你选的重点" : gap === null ? "建立专项基线" : gap > 1 ? gap + " 天未练" : "巩固近期所学";
    return { id, label: skillNames[id], priority, reason };
  }).sort((a, b) => b.priority - a.priority);
}
function choose(items, skill, done, offset) {
  const available = items.filter((item) => !done.has(identityFor(skill, item)));
  const pool = available.length ? available : items;
  return pool[mod(offset, pool.length)];
}
function distributeTime(tasks, goal) {
  // Reserve complete passages when the day has room. A shorter day gets an
  // explicitly labelled partial session and keeps at least a minute per task.
  const reserved = new Map();
  let left = goal;
  for (const task of tasks) {
    if (!task.practiceMinutes || task.practiceMinutes > left - (tasks.length - reserved.size - 1)) continue;
    reserved.set(task, task.practiceMinutes);
    left -= task.practiceMinutes;
  }
  const flexible = tasks.filter(task => !reserved.has(task));
  const pool = left, totalWeight = flexible.reduce((sum, task) => sum + task.weight, 0);
  let remaining = flexible.length;
  return tasks.map(task => {
    const { weight, ...entry } = task;
    if (reserved.has(task)) return { ...entry, minutes: reserved.get(task) };
    remaining--;
    const share = remaining ? Math.max(1, Math.min(left - remaining, Math.round(pool * weight / totalWeight))) : left;
    const minutes = Math.min(share, task.practiceMinutes || sessionCaps[task.skill]);
    left -= minutes;
    const reason = task.practiceMinutes && minutes < task.practiceMinutes
      ? task.reason + " · 分段练习，整组 " + task.practiceMinutes + " 分钟" : task.reason;
    return { ...entry, reason, minutes };
  });
}

export function buildSmartPlan(state = {}, { now = new Date(), batch = 0, timeZone } = {}) {
  // The browser uses the device calendar. A scheduled report uses its recipient's calendar.
  const formatter = timeZone ? new Intl.DateTimeFormat("sv-SE", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }) : null;
  const profile = state.profile || {}, today = dateLabel(now, formatter), day = ordinal(today);
  const timeline = planTimeline(profile, today), goalMinutes = minutesFor(profile.dailyMinutes);
  const library = catalogues[profile.track === "general" ? "general" : "academic"];
  const { byDate, done, completedToday, specialties, stats } = collectActivity(state, now, today, formatter);
  const review = state.review || {}, words = wordEvidence(review);
  const due = Object.values(review).filter((r) => (r?.word || r?.problem?.prompt) && (!r.due || Date.parse(r.due) <= +new Date(now))).length;
  const mistakes = Object.entries(review).filter(([key, r]) =>
    !vocabularyReviewKeys.has(key) && isOpenMistake(key, r, state.attempts));
  const abilities = Object.entries(stats).map(([id, s]) => {
    const vocabulary = id === "vocabulary";
    const items = id === "grammar" ? [...foundationGrammar, ...library.grammar] : library[id];
    const total = vocabulary ? bank.length : items.length;
    const completed = vocabulary ? words.mastered : items.filter((entry) => done.has(identityFor(id, entry))).length;
    return { id, label: skillNames[id], ...s, completed, total, percent: Math.round(100 * completed / total),
      accuracy: s.graded ? Math.round(100 * s.correct / s.graded) : null };
  });
  const ranked = rankSkills(abilities, profile, today, timeline);
  const variant = Number.isSafeInteger(batch) && batch >= 0 ? batch : 0;
  const tasks = [];
  function add(skill, item, reason, weight) {
    tasks.push({ id: item.href, skill, ...item, reason, weight, completed: completedToday.has(item.href) });
  }
  const first = ranked[0];
  const focus = Array.isArray(profile.focusSkills) ? profile.focusSkills : [];
  const reviewWeight = timeline.stageIndex === 1 ? 4 : 2;
  const target = choose(library[first.id], first.id, done, variant);
  const weakest = { id: first.id, label: first.label, reason: first.reason, href: target.href };
  if (due) add("review", unit("quickreview", "每日复习"), due + " 项已到期", reviewWeight);
  else if (words.open) add("vocabulary", unit("words/errors", "单词错题本"), words.open + " 个词待订正", reviewWeight);
  else if (mistakes.length) {
    const withRoute = mistakes.filter(([, r]) => r.labRoute).length;
    const destination = withRoute ? unit("mistakes", "雅思错题本") : unit("review", "课程错题复盘");
    add("review", destination, (withRoute || mistakes.length) + " 项待订正", reviewWeight);
  }
  if (timeline.mode === "cet4_to_ielts") {
    addCetPractice(add, timeline, library, state.attempts || {}, done, variant, tasks.length > 0, goalMinutes);
  } else {
    const [practiceWeight, secondaryWeight, extensionWeight] = practiceWeights[timeline.mode];
    add(first.id, target, first.reason, practiceWeight + (timeline.stageIndex >= 2 ? 2 : 0));
    if (tasks.length === 1 || goalMinutes >= 40) {
      const second = ranked[1 + mod(variant, ranked.length - 1)];
      if (focus.includes("vocabulary") && !words.open)
        add("vocabulary", unit("words", "核心词汇练习"), "你选的重点", secondaryWeight);
      else add(second.id, choose(library[second.id], second.id, done, variant), second.reason, secondaryWeight);
    }
    const group = weeklyExtension[mod(day + 3 + variant, 7)];
    const available = group.filter(item => !tasks.some(t => t.href === item.href));
    add("realenglish", choose(available.length ? available : expansion[0], "realenglish", done, Math.floor(day / 7) + variant),
      focus.includes("realenglish") ? "你选的重点" : "每日真实英语", extensionWeight);
    if (timeline.stageIndex === 3 && timeline.mode !== "lifelong" && goalMinutes >= 45)
      add("mock", unit("mocks", "阶段模拟与复盘"), "冲刺模考阶段", 4);
  }

  const activity = Array.from({ length: 14 }, (_, i) => {
    const date = fromOrdinal(day - 13 + i), row = byDate.get(date);
    // The independent timers can run together. Historical records have no interval
    // boundaries, so the larger daily total is the evidenced lower bound.
    const minutes = row ? Math.max(Math.floor(row.seconds / 60), row.focus) : 0, tasks = row?.tasks.size || 0;
    const level = minutes >= 45 || tasks >= 5 ? 4 : minutes >= 25 || tasks >= 3 ? 3
      : minutes >= 10 || tasks >= 2 ? 2 : minutes || tasks ? 1 : 0;
    return { date, minutes, tasks, level };
  });
  const todayMinutes = activity.at(-1).minutes;
  let streak = 0, cursor = day - (byDate.has(today) ? 0 : 1);
  while (byDate.has(fromOrdinal(cursor--))) streak++;
  return { ...timeline, today, streak, todayMinutes, goalMinutes, goalPercent: Math.min(100, Math.round(100 * todayMinutes / goalMinutes)),
    masteredWords: words.mastered, completedSpecialties: specialties.size, tasks: distributeTime(tasks, goalMinutes),
    quote: dailyQuote(today), abilities, activity, weakest, completedTodayHrefs: [...completedToday] };
}
