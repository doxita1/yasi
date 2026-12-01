import { buildMatcher } from "../public/vocab-matcher.js";
export { buildMatcher, wordForms } from "../public/vocab-matcher.js";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { bank } from "../public/core-word-bank.js";
import { skills, paperRoute } from "../public/real-exams-index.js";
import { readingSets } from "../public/reading-lab.js";
import { listeningSets } from "../public/input-listening.js";
import { canonicalInputUnit } from "../public/input-routes.js";
import { sentences } from "../public/sentence-data.js";
import { translations } from "../public/translation-data.js";
import { units } from "../public/material-lessons.js";
import { grammarUnits } from "../public/advanced-grammar.js";
import { grammarDrills } from "../public/grammar-drills.js";
import { cet4GrammarUnits } from "../public/cet4-grammar.js";

const directory = new URL("../public/real-exams/", import.meta.url);
const json = async name => JSON.parse(await readFile(new URL(name, directory), "utf8"));
const texts = (...values) => values.flat(Infinity).filter(v => typeof v === "string" && /[a-z]/i.test(v));
const dedup = values => [...new Set(values)];

// Mirrored form controls replace printed question numbers with blanks and flatten line breaks.
const comparisonText = text => " " + (text.toLowerCase().match(/[a-z]+/g) || []).join(" ") + " ";
function questionCopies(paper, archivePages) {
  return paper.groups.map(group => {
    const controls = paper.questions.filter(q => q.part === group.part && q.group === group.id);
    const instruction = comparisonText(group.instruction);
    const prompts = texts(controls.map(q => q.prompt)).filter(p => !instruction.includes(comparisonText(p)));
    const options = dedup(texts(controls.map(q => q.options))).filter(p => !instruction.includes(comparisonText(p)));
    return [
      texts(group.text),
      texts(group.instruction, prompts, options),
      texts(group.figures.map(figure => archivePages[figure])),
    ].filter(copy => copy.length);
  });
}

const speech = script => script?.replace(/^[\t ]*[\p{L}][\p{L}\p{M}.' -]{0,32}:[\t ]*/gmu, "");
function examPassages(paper, skill) {
  return skill === "listening"
    ? texts(paper.parts.map(p => speech(p.audioscript)))
    : texts(paper.parts.map(p => [p.title, p.text]));
}

function localSources() {
  const sources = [];
  function add(route, label, kind, fields, reverse = false, exerciseAnswers = []) {
    sources.push({ route, label, kind, texts: texts(fields), answers: [], exerciseAnswers, exam: false, reverse });
  }
  for (const [i, set] of readingSets.entries()) {
    const questions = set.groups.map(g => [
      g.instruction, g.choices,
      g.questions.map(q => [q.prompt, q.choices || q.answer, q.alternatives, q.paraphrase]),
    ]);
    add("reading/" + set.id, "阅读训练 #" + (i + 1), "exercise",
      [set.title, set.paragraphs.map(p => p.text), questions, set.ted?.keyExpressions.map(e => e.en)], true,
      texts(set.groups.filter(g => g.type === "text").flatMap(g => g.questions.map(q => [q.answer, q.alternatives]))));
  }
  for (const [i, set] of listeningSets.entries()) {
    const questions = set.questions.map(q => [q.prompt, q.options || q.answer, q.alternatives]);
    add("listening/" + canonicalInputUnit("listening", i),
      (set.collection === "ted" ? "TED 精听 #" : "听力训练 #") + (i + 1), "exercise",
      [set.turns.map(([, speech]) => speech), questions, set.ted?.vocab.map(item => item.term)], true,
      texts(set.questions.filter(q => q.kind === "gap").map(q => [q.answer, q.alternatives])));
  }
  for (const s of sentences) {
    add("sentences/read/" + s.id, "长难句 " + s.id, "sentence",
      [s.text, s.quiz.map(q => [q.prompt, q.options])]);
  }
  for (const t of translations) {
    add("translation/" + t.id, "汉译英 " + t.id.slice(3), "translation",
      [t.reference, t.review.upgrade, t.collocations.map(c => [c.en, c.alternatives])]);
  }
  for (const u of units) {
    add("materials/" + u.id, "资料工坊 · " + u.name, "material",
      [u.text, u.words, u.model, u.transfer, u.tasks.map(([prompt, answer, , choices]) => [prompt, choices || answer])]);
  }
  for (const [i, lesson] of [...grammarDrills, ...cet4GrammarUnits].entries()) {
    const primary = grammarUnits[i];
    add("accuracy/" + (lesson.id || (i + 1)), "语法 · " + lesson.title, "grammar",
      [primary?.slice(1, 7), primary?.[8], lesson.contrasts.map(pair => pair[1]),
        lesson.questions.map(q => [q.prompt, q.options || q.answers]), lesson.transfer?.example]);
  }
  return sources;
}

export async function loadSources() {
  const { books, essays } = await json("index.json");
  const archivePages = JSON.parse(gunzipSync(await readFile(new URL("./exam-word-archive-pages.json.gz", import.meta.url))));
  const sources = [];
  for (const book of books) {
    const shard = await json(book.shard);
    for (const test of shard.tests) {
      for (const skill of ["reading", "listening", "writing", "speaking"]) {
        const paper = test[skill];
        const reverse = skill === "reading" || skill === "listening";
        const archive = test.readOnly?.[skill];
        if (!paper && !archive) continue;
        const fields = paper && reverse ? examPassages(paper, skill)
          : archive ? texts(archive.pages.map(page => {
            const text = archivePages[page.figure];
            if (!text) throw Error("Missing indexed original page: " + page.figure);
            return text;
          }), skill === "listening" && Object.values(test.audioscripts || {}).map(speech))
          : texts((paper.tasks || paper.parts).map(p => /[a-z]/i.test(p.prompt) ? p.prompt : archivePages[p.figure]));
        const groups = paper && reverse ? questionCopies(paper, archivePages) : [];
        // Some matching questions use real words. Exclude answer codes
        // (single letters, uppercase initials, Roman numerals and verdicts).
        const answers = (paper?.questions || []).filter(q => q.type === "fill" ||
          (q.type === "matching" && /[a-z]{2}/.test(q.answer) && !/^[ivxlcdm /]+$/.test(q.answer))).map(q => q.answer);
        sources.push({ route: paperRoute(book, test.number, skill),
          label: `剑 ${book.number}${book.category} T${test.number} ${skills[skill]}`,
          kind: "real-exam", exam: true, reverse, body: fields, groups, texts: [...fields, ...groups.flat(2)], answers });
      }
    }
  }
  for (const essay of (await json(essays.shard)).essays) {
    sources.push({ route: "pastpapers/essays/" + essay.id, label: "大作文 " + essay.date,
      kind: "essay", exam: false, reverse: false, texts: texts(essay.prompt), answers: [] });
  }
  return [...sources, ...localSources()];
}

function sourcePriority(word, source) {
  if (/^exam-(listen|audio)/.test(word.topic)) return Number(source.route.endsWith("/listening"));
  if (/^exam-read/.test(word.topic)) return Number(source.route.endsWith("/reading"));
  if (/^exam-(writ|essay)/.test(word.topic)) return source.kind === "essay" ? 3 :
    source.route.endsWith("/writing") ? 2 : Number(source.route.endsWith("/speaking"));
  if (/^exam-exercise/.test(word.topic)) {
    const unit = word.topic.slice(-2);
    const moduleMatch = unit === "01" ? source.route.startsWith("reading/")
      : unit === "02" ? source.route.startsWith("listening/")
      : unit === "03" ? source.kind === "sentence"
      : ["material", "grammar", "translation"].includes(source.kind);
    return moduleMatch ? 2 : Number(!source.exam && source.kind !== "essay");
  }
  if (/^exam-advanced/.test(word.topic)) return Number(source.exam && source.reverse);
  if (/^exam-trap/.test(word.topic)) return Number(source.exam);
  return 0;
}
function paperRank(word, isAnswer) {
  if (isAnswer) return 5;
  if (word.tier === "advanced" || word.tier === "trap") return 4;
  if (word.tier === "high-freq" || word.tier === "answer-key") return 3;
  if (word.pos && !word.topic.startsWith("cet4-")) return 2;
  return word.pos ? 1 : 0;
}

export function buildIndex(vocabulary, sources) {
  const words = {}, paperWords = {}, paperAnswers = {};
  const vocabularyById = new Map(vocabulary.map(w => [w.id, w]));
  const match = buildMatcher(vocabulary);
  for (const {id} of vocabulary) words[id] = { total: 0, examCount: 0, answerCount: 0, refs: [] };
  for (const source of sources) {
    const counts = new Map();
    function record(id, answer, n = 1) {
      let count = counts.get(id);
      if (!count) counts.set(id, count = { total: 0, answers: 0 });
      count.total += n;
      if (answer) count.answers += n;
    }
    for (const text of source.body || source.texts) match(text, id => record(id, false));
    // A printed group, its input controls and the recovered question image
    // are parallel renditions. Reconcile per word so a spelling omitted by
    // OCR is still found in the control, without counting the same stem twice.
    for (const copies of source.groups || []) {
      const best = new Map();
      for (const copy of copies) {
        const local = new Map();
        for (const text of copy) match(text, id => local.set(id, (local.get(id) || 0) + 1));
        for (const [id, n] of local) best.set(id, Math.max(n, best.get(id) || 0));
      }
      for (const [id, n] of best) record(id, false, n);
    }
    for (const text of source.answers) match(text, id => record(id, true));
    for (const [id, count] of counts) {
      const entry = words[id];
      entry.total += count.total;
      entry.examCount += Number(source.exam) * count.total;
      entry.answerCount += count.answers;
      entry.refs.push({ source, count, priority: sourcePriority(vocabularyById.get(id), source) });
    }
    if (source.reverse) {
      // Local fill-in answers are already in the exercise text. They identify a
      // review badge without increasing occurrence totals or official exam-key counts.
      const answerIds = new Set([...counts].filter(([, count]) => count.answers).map(([id]) => id));
      for (const text of source.exerciseAnswers || []) match(text, id => answerIds.add(id));
      const ranked = [...counts].sort(([a, ca], [b, cb]) =>
        paperRank(vocabularyById.get(b), answerIds.has(b)) - paperRank(vocabularyById.get(a), answerIds.has(a)) ||
        cb.answers - ca.answers || cb.total - ca.total || vocabularyById.get(a).index - vocabularyById.get(b).index)
        .map(([id]) => id);
      // Keep both study filters useful on papers with many official fill-in keys.
      const reserved = new Set();
      for (const tiers of [["high-freq", "answer-key"], ["advanced", "trap"]]) {
        for (const id of ranked.filter(id => tiers.includes(vocabularyById.get(id).tier)).slice(0, 3)) reserved.add(id);
      }
      for (const id of ranked) {
        if (reserved.size >= 24) break;
        reserved.add(id);
      }
      const selected = ranked.filter(id => reserved.has(id));
      paperWords[source.route] = selected;
      paperAnswers[source.route] = selected.filter(id => answerIds.has(id));
    }
  }
  for (const entry of Object.values(words)) {
    entry.refs = entry.refs.sort((a, b) => b.priority - a.priority || Number(!!b.count.answers) - Number(!!a.count.answers) ||
      b.count.answers - a.count.answers || b.count.total - a.count.total)
      .slice(0, 5).map(({source, count}) => [source.route, source.label + (count.answers ? " · 答案" : ""), source.kind]);
  }
  return { words, paperWords, paperAnswers };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const index = buildIndex(bank, await loadSources());
  const missing = bank.filter(w => w.tier && !index.words[w.id].total);
  if (missing.length) throw Error("缺少真实语料出处：" + missing.map(w => w.term).join(", "));
  const content = JSON.stringify(index) + "\n";
  await writeFile(new URL("../public/exam-word-index.json", import.meta.url), content);
  console.log(`已索引 ${bank.length} 词、${Object.keys(index.paperWords).length} 卷，${Buffer.byteLength(content)} 字节。`);
}
