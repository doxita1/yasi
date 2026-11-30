import { byId, optionsFor, topics, wordStatus } from "./core-word-bank.js";
import { cet4GrammarUnits } from "./cet4-grammar.js";
import { listeningSets } from "./input-listening.js";
import { canonicalInputUnit, setIndex } from "./input-routes.js";
import { units } from "./material-lessons.js";
import { mockRounds } from "./mock-production.js";
import { idioms } from "./real-english-data.js";
import { readingSets } from "./reading-lab.js";
import { paperKey, skills } from "./real-exams-index.js";
import { sentences, sentencePatterns } from "./sentence-data.js";
import { translations } from "./translation-data.js";

const mod = (n, length) => ((n % length) + length) % length;
// Give a local calendar day one ordinal, including on daylight-saving transitions.
function dayNumber(value) {
  if (typeof value === "string") return Date.parse(value + "T00:00:00Z") / 86400000;
  return Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()) / 86400000;
}

function wordsOf(kind) {
  const ids = new Set(topics.filter(t => t.kind === kind).flatMap(t => t.words));
  return Array.from(ids, id => byId.get(id));
}
const foundationWords = wordsOf("四级夯基"), headwords = wordsOf("词头");
const foundationTranslations = translations.filter(t => t.level === "L0");
const readingsByPattern = sentencePatterns.map(p => sentences.filter(s => s.pattern === p.id));
const representatives = readingsByPattern.map(rows => rows.filter(s => s.representative)
  .sort((a, b) => a.representativeOrder - b.representativeOrder));
const readingIds = new Set(readingSets.map(s => s.id));

function talk(set, mode, path) {
  const { speaker, talkTitle, zhTitle, topic, level } = set.ted;
  return { id: set.id, speaker, talkTitle, zhTitle, topic, level, mode, href: "#/" + path + "/study" };
}
const tedListening = listeningSets.flatMap((set, index) => set.ted
  ? [talk(set, "listening", "listening/" + canonicalInputUnit("listening", index))] : []);
const tedReading = readingSets.filter(set => set.ted).map(set => talk(set, "reading", "reading/" + set.id));
const talks = Array.from({ length: Math.max(tedListening.length, tedReading.length) }, (_, i) =>
  [tedListening[i], tedReading[i]].filter(Boolean)).flat();
const friendlyTalks = talks.filter(t => t.level.includes("CET-4"));
const britishExpressions = idioms.filter(item => item.scene.includes("英式"));

function listeningId(record) {
  if (record.labMode === "listening" && Number.isInteger(record.labIndex))
    return listeningSets[record.labIndex]?.id;
  const route = /^listening\/([^/]+)$/.exec(record.labRoute || "");
  return route && listeningSets[setIndex("listening", route[1], listeningSets.length)]?.id;
}

function practised(word, review) {
  return word.reviewKeys.some(key => {
    const card = review[key];
    return card && (card.corePractice?.total > 0 || card.lastQuickGrade || card.lastDictation ||
      Object.values(card.tiers || {}).some(status => status === "practised" || status === "learning"));
  });
}

const part = (label, done, total) => ({ label, done, total });
function stage(id, title, href, parts) {
  // Each skill carries equal weight so hundreds of words do not hide the other work.
  const progress = parts.reduce((sum, p) => sum + (p.total ? p.done / p.total : 0), 0) / parts.length;
  const percent = parts.every(p => p.total && p.done === p.total) ? 100 :
    progress > 0 ? Math.min(99, Math.max(1, Math.round(100 * progress))) : 0;
  return { id, title, href, percent, parts };
}
const examSkills = Object.keys(skills);
function examParts(attempts, index, track) {
  let papers = 0, finished = 0;
  for (const book of index?.books || []) {
    for (const test of book.tests) {
      for (const skill of examSkills) {
        if (!(test.counts[skill] > 0)) continue;
        papers++;
        if (attempts[paperKey(book.id, test.number, skill)]?.completed) finished++;
      }
    }
  }
  let mockDone = 0;
  for (const round of mockRounds) {
    for (const skill of examSkills) {
      const paperTrack = ["reading", "writing"].includes(skill) ? track : "shared";
      if (attempts[`mock:${round + 1}:${paperTrack}:${skill}`]?.completed) mockDone++;
    }
  }
  return [part("剑雅分科真题", finished, papers), part("三轮模考分科", mockDone, mockRounds.length * examSkills.length)];
}

export function stageProgress(state = {}, examIndex = null) {
  const { attempts = {}, review = {}, profile = {} } = state;
  const finished = Object.values(attempts).filter(a => a?.completed && !a.planTransfer);
  const doneListening = new Set(finished.map(listeningId).filter(Boolean));
  const submitted = mode => finished.some(a => a.outputMode === mode ||
    a.labRoute?.startsWith(mode + "/"));
  const once = (label, achieved) => part(label, Number(achieved), 1);
  const friendlyListening = friendlyTalks.filter(t => t.mode === "listening");
  return [
    stage(1, "四级夯基", "#/accuracy/cet4-1", [
      part("四级词汇", foundationWords.filter(w => practised(w, review)).length, foundationWords.length),
      part("基础语法单元", cet4GrammarUnits.filter(g => attempts["accuracy:" + g.id]?.completed).length, cet4GrammarUnits.length),
      part("L0 汉译英", foundationTranslations.filter(t => attempts["translation:" + t.id]?.completed).length,
        foundationTranslations.length),
    ]),
    stage(2, "6.0 稳固", "#/sentences", [
      part("雅思核心词头", headwords.filter(w => practised(w, review)).length, headwords.length),
      part("长难句结构", readingsByPattern.filter(rows => rows.some(s => attempts["sentence-studio:" + s.id]?.completed)).length,
        sentencePatterns.length),
      part("友好级 TED 精听", friendlyListening.filter(t => doneListening.has(t.id)).length, friendlyListening.length),
    ]),
    stage(3, "6.5–7.0 突破", "#/reading", [
      once("限时阅读", finished.some(a => readingIds.has(a.readingSet || /^reading\/([^/]+)$/.exec(a.labRoute)?.[1]))),
      once("限时听力", finished.some(a => listeningId(a) && !a.consultedTranscript)),
      once("写作二稿", submitted("writing")), once("口语追问", submitted("speaking")),
      once("资料精练", units.some(u => attempts["material:" + u.id]?.completed)),
    ]),
    stage(4, "真题实战通关", "#/pastpapers", examParts(attempts, examIndex, profile.track === "general" ? "general" : "academic")),
  ];
}

export function dailyDiscoveries(state = {}, date = new Date()) {
  const day = dayNumber(date);
  const patternIndex = mod(day, sentencePatterns.length), group = representatives[patternIndex];
  const selected = group[mod(Math.floor(day / sentencePatterns.length), group.length)];
  const pool = state.profile?.planMode === "cet4_to_ielts" ? friendlyTalks : talks;
  const expression = britishExpressions[mod(day, britishExpressions.length)];
  return {
    sentence: { id: selected.id, patternName: sentencePatterns[patternIndex].name, text: selected.text,
      formula: selected.formula, audio: selected.audio, href: "#/sentences/read/" + selected.id },
    ted: pool[mod(day, pool.length)],
    expression: { id: expression.id, text: expression.example, example: expression.example, meaning: expression.meaning,
      word: expression.native, literal: expression.literal, audio: expression.audio,
      href: "#/realenglish/idioms/" + expression.id, reviewKey: "realenglish:" + expression.id, source: "地道表达" },
  };
}

// Keep short questions from the actual lessons so a saved mistake links back to its source.
const grammarChoices = cet4GrammarUnits.flatMap(unit => unit.questions.flatMap((q, index) =>
  q.type === "choice" ? [{ id: unit.id + "-q" + (index + 1), unit, q, index }] : []));
const shortSentences = sentences.filter(s => s.text.length <= 200);
const clauseChoices = shortSentences.filter(s => /主干|主句|主语|谓语/.test(s.quiz[0].prompt)
  && s.quiz[0].options.every(o => o.length < 40));
const synonymChoices = shortSentences.filter(s => s.quiz[1].options.every(o => o.length < 40));
const warmupLabels = { grammar: "四级基础语法", vocabulary: "雅思词义辨析", synonym: "同义替换", structure: "长难句主干" };
const warmupKinds = Object.keys(warmupLabels);

// Cycle within the weakest group: previous misses, followed by unseen items, then reviewed material.
function pickPriority(pool, offset, rank) {
  let highest = -1, candidates = [];
  for (const item of pool) {
    const priority = rank(item);
    if (priority > highest) {
      highest = priority;
      candidates = [];
    }
    if (priority === highest) candidates.push(item);
  }
  return candidates[mod(offset, candidates.length)];
}
const firstSentence = text => text.split(/(?<=。)/u)[0];
export function pickWarmup(state = {}, date = new Date(), turn = 0, savedId) {
  const cursor = dayNumber(date) + turn, kind = warmupKinds[mod(cursor, warmupKinds.length)];
  const offset = Math.floor(cursor / warmupKinds.length);
  const { attempts = {}, review = {} } = state;
  const base = { kind, label: warmupLabels[kind], context: "" };
  // A daily answer belongs to its question even after another exercise changes the learner's priorities.
  const choose = (pool, idOf, rank) =>
    (savedId && pool.find(item => idOf(item) === savedId)) || pickPriority(pool, offset, rank);
  if (kind === "grammar") {
    const { id, unit, q, index } = choose(grammarChoices, item => item.id, item => {
      const attempt = attempts["accuracy:" + item.unit.id];
      const answer = attempt?.drills?.["q" + (item.index + 1)];
      return answer?.checked ? Number(!answer.correct) * 2 : Number(!attempt?.completed);
    });
    return { ...base, id, prompt: q.prompt, options: q.options,
      answer: q.options.indexOf(q.answers[0]), explanation: firstSentence(q.explanation),
      href: "#/accuracy/" + unit.id + "/q" + (index + 1) };
  }
  if (kind === "vocabulary") {
    const word = choose(headwords, w => w.id, w => {
      const status = wordStatus(w, review);
      return status.open.length ? 2 : Number(!practised(w, review));
    });
    const options = optionsFor(word, mod(offset, 256));
    return { ...base, id: word.id, prompt: "这里的 “" + word.term + "” 是什么意思？", context: word.example,
      options, answer: options.indexOf(word.gloss), explanation: word.collocation + " 中的 " + word.term + " 表示“" + word.gloss + "”。",
      href: "#/words/card/" + word.id };
  }
  const quizIndex = kind === "structure" ? 0 : 1;
  const idOf = s => kind + "-" + s.id;
  const item = choose(kind === "structure" ? clauseChoices : synonymChoices, idOf, s => {
    const attempt = attempts["sentence-studio:" + s.id];
    const answer = attempt?.answers?.[quizIndex + 1];
    return answer?.submitted ? Number(!answer.correct) * 2 : Number(!attempt?.completed);
  });
  const q = item.quiz[quizIndex];
  return { ...base, id: idOf(item), prompt: q.prompt, context: item.text, options: q.options,
    answer: q.answer, explanation: firstSentence(q.explanation), href: "#/sentences/read/" + item.id };
}

export function gradeWarmup(question, index) {
  return Number.isInteger(index) && index >= 0 && index < question.options.length && index === question.answer;
}
