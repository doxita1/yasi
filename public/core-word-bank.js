import { headwordTopics, legacyHeadwordTopicCount } from "./core-headwords.js";
import { cet4Topics } from "./cet4-words.js";
import { examVocabTopics, publishedExamVocabTopics } from "./exam-vocab.js";
import { foundationMoves, foundationAdditions } from "./foundation-vocabulary.js";
import { academicAdditions } from "./academic-collocations-extra.js";
import { courseWordLinks } from "./course-word-links.js";
import { dictationCards, dictationVerdict } from "./input-dictation.js";
import { weekTitles } from "./curriculum.js";
import { lexisModules } from "./input-lexis.js";

export const modes = ["meaning", "recall", "audio"];
export const modeLabels = {
  meaning: "语境辨义",
  recall: "闭卷提取",
  audio: "盲听拼写",
};
export const dimensions = {
  meaning: "看得懂",
  recall: "用得出",
  audio: "听得出",
};
export const topics = [],
  bank = [],
  byId = new Map();
const canonical = new Map();
const norm = (t) => t.toLowerCase().trim().replace(/\s+/g, " ");
export const findTopic = (id) => topics.find((t) => t.id === id);
export const findWordByTerm = (term) => canonical.get(norm(term));

function registerWord(topic, data) {
  let word = findWordByTerm(data.term);
  if (!word) {
    const id = "w-" + norm(data.term).replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    if (byId.has(id)) throw Error("Duplicate word identifier " + id);
    word = { ...data, id, topic, index: bank.length, reviewKeys: [] };
    bank.push(word);
    byId.set(id, word);
    canonical.set(norm(word.term), word);
  }
  if (!word.reviewKeys.includes(data.reviewKey)) word.reviewKeys.push(data.reviewKey);
  return word;
}
function append(id, title, kind, focus, terms) {
  const words = [...new Set(terms.map(data => registerWord(id, data).id))];
  topics.push({ id, title, kind, focus, words });
}
function headwordData(w, directory) {
  return { ...w, reviewKey: "core:" + w.term, url: w.url || "/" + directory + "/" + w.term + ".mp3" };
}
function appendHeadwords(t, kind = "词头", audioDirectory = "core-audio") {
  append(
    t.id,
    t.title,
    kind,
    t.focus,
    t.rows.map(w => headwordData(w, audioDirectory)),
  );
}
function appendAcademic(t, i) {
  append(
    "academic-" + (i + 1),
    t.title,
    "学术搭配",
    t.focus,
    dictationCards(i + 27).map((w, j) => ({ ...w, ...t.terms[j] })),
  );
}

// Saved runs use word.index to order meaning choices. Append new material only
// after the original headwords, academic modules and 26 weeks of course words.
const legacyAcademicCount = 6;
for (const t of headwordTopics.slice(0, legacyHeadwordTopicCount))
  appendHeadwords(t);
lexisModules.slice(0, legacyAcademicCount).forEach(appendAcademic);
for (const [i, title] of weekTitles.entries())
  append(
    "week-" + (i + 1),
    title,
    "场景表达",
    "日常生活、学习与职场情境",
    Array.from({ length: 6 }, (_, j) => dictationCards(i + 1, j + 1)).flat(),
  );
for (const t of headwordTopics.slice(legacyHeadwordTopicCount))
  appendHeadwords(t);
for (let i = legacyAcademicCount; i < lexisModules.length; i++)
  appendAcademic(lexisModules[i], i);
for (const t of cet4Topics)
  appendHeadwords(t, "四级夯基", "cet4-audio");
for (const t of publishedExamVocabTopics)
  appendHeadwords(t, t.kind, "exam-vocab-audio");

// All published indices and review aliases have now been registered. A book
// can change its membership without renumbering cards or migrating saved runs.
for (const [term, destination] of Object.entries(foundationMoves)) {
  const word = findWordByTerm(term);
  const old = findTopic(word.topic);
  old.words = old.words.filter(id => id !== word.id);
  word.topic = destination;
  findTopic(destination).words.push(word.id);
}
for (const { id, rows } of [...foundationAdditions, ...academicAdditions]) {
  const topic = findTopic(id);
  for (const row of rows) topic.words.push(registerWord(id, { ...row, reviewKey: "core:" + row.term }).id);
}
for (const { id, rows } of examVocabTopics) {
  findTopic(id).words = rows.map(row => {
    const word = findWordByTerm(row.term) || registerWord(id, headwordData(row, "exam-vocab-audio"));
    word.topic = id;
    return word.id;
  });
}
for (const [id, terms] of Object.entries(courseWordLinks)) {
  const topic = findTopic(id);
  const supportingIds = terms.split(" ").map(term => findWordByTerm(term).id);
  topic.words = [...new Set([...topic.words, ...supportingIds])];
}

const countTopicWords = (...kinds) =>
  new Set(topics.filter(t => kinds.includes(t.kind)).flatMap(t => t.words)).size;
export const wordBankCounts = {
  words: bank.length,
  books: topics.length,
  frequent: countTopicWords("真题高频"),
  difficult: countTopicWords("题目疑难"),
  headwords: countTopicWords("词头", "四级夯基", "真题高频", "题目疑难"),
};

export async function audioUrl(word) {
  if (word.url) return word.url;
  audioMap ??= fetch("/audio/manifest.json")
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    })
    .catch((e) => {
      audioMap = null;
      throw e;
    });
  const name = (await audioMap)[word.term];
  if (!name) throw Error("audio missing");
  return "/audio/" + name;
}
let audioMap;
export async function wordMp3Url(word) {
  return (await audioUrl(word)).replace(/\.wav$/, ".mp3");
}
export function maskedSentence(word) {
  if (word.gap?.includes("____")) return word.gap;
  const escaped = word.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("(?<![a-z])" + escaped + "(?![a-z])", "gi");
  return re.test(word.example || "") ? word.example.replace(re, "____") : "";
}
function stateFor(word, review) {
  return word.reviewKeys
    .map((k) => review[k])
    .filter(Boolean)
    .sort((a, b) => String(b.updatedAt || "").localeCompare(a.updatedAt || ""));
}
export function latestReview(word, review) {
  return stateFor(word, review)[0] || {};
}
// The shared SRS treats a saved row without a date as immediately due.
// An unsaved word has no schedule. Alias rows share the most recent schedule.
export function wordDueTime(word, review) {
  const row = word.reviewKeys.length === 1 ? review[word.reviewKey] : stateFor(word, review)[0];
  if (!row) return Infinity;
  return row.due ? +new Date(row.due) : 0;
}
function legacyMiss(r) {
  if (r.lastQuickGrade === "again") return "recall";
  if (r.lastDictation && !["一次听准", "重听后正确"].includes(r.lastDictation))
    return "audio";
  if (r.labRoute?.startsWith("lexis/") && r.streak === 0) return "meaning";
  if (
    r.blockId === "vocab" &&
    r.streak === 0 &&
    r.tiers &&
    !r.corePractice &&
    !r.lastDictation &&
    !r.lastQuickEvent
  )
    return modes.find((m) => r.tiers[dimensions[m]] === "learning");
}
export function wordStatus(word, review) {
  const rows = stateFor(word, review),
    core = rows.find((r) => r.corePractice)?.corePractice;
  const open = new Set(core?.open || []);
  let ever = Boolean(core?.misses);
  for (const key of word.reviewKeys) {
    const row = review[key];
    if (!row) continue;
    const miss = legacyMiss(row);
    if (!miss) continue;
    ever = true;
    if (!core || core.seenLegacy?.[key] !== legacySignature(row))
      open.add(miss);
  }
  return {
    core,
    open: [...open],
    ever,
    due: rows[0]?.due,
    attempted: core?.total || 0,
  };
}
// Legacy drills keep their last wrong answer even after a different drill is taken.
// Snapshot those markers so a corrected word stays corrected until a new error occurs.
function legacySignature(row) {
  return JSON.stringify([
    legacyMiss(row),
    row.lastQuickEvent,
    row.lastDictation,
    row.lastSpelling,
    row.labAttempt,
    row.labQuestion,
    row.streak,
  ]);
}
export function seenLegacy(word, review, key, next) {
  return Object.fromEntries(
    word.reviewKeys
      .filter((k) => k === key || review[k])
      .map((k) => [k, legacySignature(k === key ? next : review[k])]),
  );
}
export function optionsFor(word, salt) {
  const peers = findTopic(word.topic)
    .words.map((k) => byId.get(k))
    .filter((w) => w.gloss !== word.gloss);
  const shift = (word.index + salt) % peers.length,
    wrong = [];
  for (let j = 0; j < peers.length && wrong.length < 3; j++) {
    const v = peers[(j + shift) % peers.length].gloss;
    if (!wrong.includes(v)) wrong.push(v);
  }
  wrong.splice((word.index + salt) % 4, 0, word.gloss);
  return wrong;
}
const variants = (t) =>
  String(t || "")
    .replace(/\benrollment\b/gi, "enrolment")
    .replace(/\bneighbor\b/gi, "neighbour")
    .replace(/\bartifact\b/gi, "artefact");
export function checkAnswer(word, mode, answer, plays) {
  if (mode === "meaning")
    return {
      right: answer === word.gloss,
      label: answer === word.gloss ? "释义准确" : "语境辨义",
    };
  const result = dictationVerdict(variants(word.term), variants(answer), plays);
  return {
    right: result.right,
    label:
      mode === "audio"
        ? result.type
        : result.right
          ? "提取正确"
          : !answer
            ? "未想起"
            : result.type,
  };
}
export function wordScopeIds(scope, examIndex, review = {}) {
  if (scope === "starred") {
    return Object.entries(review).flatMap(([key, row]) => {
      if (row?.bookmarked !== true) return [];
      if (byId.has(key) || row.blindDictation && row.word) return [key];
      return row.word || row.term || row.problem?.prompt || row.labTitle ? ["mistake-word:" + key] : [];
    });
  }
  if (scope.startsWith("paper:")) {
    const paperWords = examIndex?.paperWords?.[scope.slice("paper:".length)];
    return Array.isArray(paperWords) ? paperWords.filter(id => byId.has(id)) : [];
  }
  return findTopic(scope)?.words || (byId.has(scope) ? [scope] : []);
}

export function selectWords(scope, review, limit = 3, examIndex) {
  let ids;
  if (scope === "errors" || scope === "due") {
    const now = Date.now();
    ids = bank
      .filter((w) => {
        const s = wordStatus(w, review);
        return scope === "errors"
          ? s.open.length
          : s.due && Date.parse(s.due) <= now;
      })
      .sort(
        (a, b) =>
          (Date.parse(wordStatus(a, review).due) || 0) -
          (Date.parse(wordStatus(b, review).due) || 0),
      )
      .map((w) => w.id);
  } else {
    const status = id => {
      const word = byId.get(id);
      if (word) return wordStatus(word, review);
      const core = review[id.replace(/^mistake-word:/, "")]?.corePractice;
      return { core, attempted: core?.total || 0 };
    };
    ids = [...wordScopeIds(scope, examIndex, review)].sort((a, b) => {
      const x = status(a), y = status(b);
      return (
        x.attempted - y.attempted ||
        String(x.core?.at || "").localeCompare(y.core?.at || "")
      );
    });
  }
  return ids.slice(0, limit);
}

export function paperLabel(route) {
  const [kind, id, test, skill] = route.split("/");
  if (kind === "pastpapers") return `剑雅 ${id.replace("cam", "").toUpperCase()} · Test ${test} · ${skill === "reading" ? "阅读" : "听力"}`;
  if (kind === "listening") return "听力原文 · " + id.replace("set-", "");
  return "阅读 · " + id.replace(/^(ac|gt)-\d+-/, "").replaceAll("-", " ");
}

// refs contain the strongest citations, while paperWords supplies additional
// papers shared by multiple words that missed the per-word citation cutoff.
export function wordApplications(ids, index, currentPaper = "") {
  if (!index) return [];
  const hits = new Map();
  function record(route, label, id) {
    if (route === currentPaper) return;
    if (!/^(?:pastpapers\/[^/]+\/\d+\/(?:reading|listening)$|(?:reading|listening|sentences\/read)\/)/.test(route)) return;
    if (!hits.has(route)) hits.set(route, { route, label, words: new Set() });
    hits.get(route).words.add(id);
  }
  const selected = new Set(ids);
  function collect(wordIds) {
    for (const id of wordIds) {
      for (const [route, label] of index.words[id]?.refs || []) record(route, label.replace(/ · 答案$/, ""), id);
    }
    for (const [route, words] of Object.entries(index.paperWords)) {
      for (const id of words) if (wordIds.has(id)) record(route, paperLabel(route), id);
    }
  }
  collect(selected);
  // Some older collocation books have no verbatim citations. Identify an
  // attested component of the learned expression and label it explicitly.
  if (hits.size < 3) {
    const components = new Set();
    for (const id of selected) {
      for (const token of byId.get(id)?.term.match(/[a-z]{3,}/gi) || []) {
        const word = findWordByTerm(token);
        if (word && !selected.has(word.id)) components.add(word.id);
      }
    }
    collect(components);
  }
  if (hits.size < 2) {
    const neighbours = new Set(ids.flatMap(id => findTopic(byId.get(id).topic).words));
    collect(neighbours);
  }
  const score = hit => [...hit.words].filter(id => selected.has(id)).length;
  return [...hits.values()].sort((a, b) => score(b) - score(a) ||
    b.words.size - a.words.size || a.route.localeCompare(b.route)).slice(0, 3).map(hit => ({
      route: hit.route.startsWith("listening/") ? "transcript/" + hit.route : hit.route,
      label: hit.label,
      terms: [...hit.words].filter(id => !score(hit) || selected.has(id)).slice(0, 3).map(id => byId.get(id).term),
      direct: score(hit) > 0,
    }));
}
export function sequence(scope, ids, review) {
  if (scope === "errors")
    return ids.flatMap((id) =>
      wordStatus(byId.get(id), review).open.map((mode) => ({ id, mode })),
    );
  return modes.flatMap((mode) => ids.map((id) => ({ id, mode })));
}
