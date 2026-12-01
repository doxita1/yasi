import { buildMatcher } from "../public/vocab-matcher.js";
export { buildMatcher, wordForms } from "../public/vocab-matcher.js";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { bank } from "../public/core-word-bank.js";
import { skills, paperRoute } from "../public/real-exams-index.js";
import { answerVariants } from "../public/real-exams-grader.js";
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
const exerciseKeys = questions => texts(questions.map(q => [q.answer, q.alternatives]))
  .filter(answer => !/^(?:TRUE|FALSE|YES|NO|NOT GIVEN|[A-Z]|x{0,3}(?:ix|iv|v?i{0,3}))$/i.test(answer.trim()));

// Mirrored form controls replace printed question numbers with blanks and flatten line breaks.
const comparisonText = text => " " + (text.toLowerCase().match(/[a-z]+/g) || []).join(" ") + " ";
function questionCopies(paper) {
  return paper.groups.map(group => {
    const controls = paper.questions.filter(q => q.part === group.part && q.group === group.id);
    const instruction = comparisonText(group.instruction);
    const prompts = texts(controls.map(q => q.prompt)).filter(p => !instruction.includes(comparisonText(p)));
    const options = dedup(texts(controls.map(q => q.options))).filter(p => !instruction.includes(comparisonText(p)));
    return [
      texts(group.text),
      texts(group.instruction, prompts, options),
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
      exerciseKeys(set.groups.flatMap(g => g.questions)));
  }
  for (const [i, set] of listeningSets.entries()) {
    const questions = set.questions.map(q => [q.prompt, q.options || q.answer, q.alternatives]);
    add("listening/" + canonicalInputUnit("listening", i),
      (set.collection === "ted" ? "TED 精听 #" : "听力训练 #") + (i + 1), "exercise",
      [set.turns.map(([, speech]) => speech), questions, set.ted?.vocab.map(item => item.term)], true,
      exerciseKeys(set.questions));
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
            const text = page.text;
            if (!text) throw Error("Missing indexed original page: " + page.figure);
            return text;
          }), skill === "listening" && Object.values(test.audioscripts || {}).map(speech))
          : texts((paper.tasks || paper.parts).map(p => [p.prompt, p.sample, p.comment]));
        const groups = paper && reverse ? questionCopies(paper) : [];
        // Some matching questions use real words. Exclude answer codes
        // (single letters, uppercase initials, Roman numerals and verdicts).
        const answerGroups = (paper?.questions || []).filter(q => q.type === "fill" ||
          (q.type === "matching" && /[a-z]{2}/.test(q.answer) && !/^[ivxlcdm /]+$/.test(q.answer)))
          .map(q => answerVariants(q.answer));
        sources.push({ route: paperRoute(book, test.number, skill),
          label: `剑 ${book.number}${book.category} T${test.number} ${skills[skill]}`,
          kind: "real-exam", exam: true, reverse, body: fields, groups, texts: [...fields, ...groups.flat(2)],
          answerGroups, answers: answerGroups.flat() });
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
function selectPaperWords(counts, answerIds, vocabulary, documentFrequency, paperCount) {
  const ranked = [...counts].map(([id, { total }]) => {
    const word = vocabulary.get(id);
    // Repetition in this paper and rarity across the other papers both make
    // a term worth studying. Damp raw frequency so long transcripts do not dominate.
    const rarity = 1 + Math.log((1 + paperCount) / (1 + documentFrequency.get(id)));
    const salience = Math.log2(1 + total) * rarity;
    const difficult = word.tier === "advanced" || word.tier === "trap";
    return { id, word, answer: answerIds.has(id), salience, difficult };
  });
  const examTerms = ranked.filter(row => row.word.tier).length;
  // A short review samples 9% of ordinary matches and 15% of exam-tier
  // matches. Every attested answer is retained even beyond the review budget.
  const studySize = Math.min(44, Math.max(10, Math.round((counts.size - examTerms) * 0.09 + examTerms * 0.15)));
  ranked.sort((a, b) => Number(b.answer) - Number(a.answer) ||
    Number(!!b.word.tier) - Number(!!a.word.tier) ||
    b.salience - a.salience || Number(b.difficult) - Number(a.difficult) || a.word.index - b.word.index);
  return ranked.slice(0, Math.max(studySize, answerIds.size)).map(row => row.id);
}

export function buildIndex(vocabulary, sources) {
  const words = {}, paperWords = {}, paperAnswers = {};
  const papers = [], documentFrequency = new Map();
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
    // The typeset question group and its answer controls share stems and
    // option pools. Count each printed occurrence only once.
    for (const copies of source.groups || []) {
      const best = new Map();
      for (const copy of copies) {
        const local = new Map();
        for (const text of copy) match(text, id => local.set(id, (local.get(id) || 0) + 1));
        for (const [id, n] of local) best.set(id, Math.max(n, best.get(id) || 0));
      }
      for (const [id, n] of best) record(id, false, n);
    }
    // Optional parts and alternate spellings are valid answers to one question.
    // Credit each headword once for that question, regardless of variant count.
    for (const variants of source.answerGroups || source.answers.map(text => [text])) {
      const inQuestion = new Set();
      for (const text of variants) match(text, id => inQuestion.add(id));
      for (const id of inQuestion) record(id, true);
    }
    const answerIds = new Set([...counts].filter(([, count]) => count.answers).map(([id]) => id));
    for (const text of source.exerciseAnswers || []) match(text, id => {
      answerIds.add(id);
      // Exercise keys usually already occur in the displayed question. Include
      // answer-only alternatives without crediting them as official Cambridge keys.
      if (!counts.has(id)) record(id, false);
    });
    for (const [id, count] of counts) {
      const entry = words[id];
      entry.total += count.total;
      entry.examCount += Number(source.exam) * count.total;
      entry.answerCount += count.answers;
      entry.refs.push({ source, count, priority: sourcePriority(vocabularyById.get(id), source) });
    }
    if (source.reverse) {
      papers.push({ route: source.route, counts, answerIds });
      for (const id of counts.keys()) documentFrequency.set(id, (documentFrequency.get(id) || 0) + 1);
    }
  }
  for (const { route, counts, answerIds } of papers) {
    paperWords[route] = selectPaperWords(counts, answerIds, vocabularyById, documentFrequency, papers.length);
    paperAnswers[route] = paperWords[route].filter(id => answerIds.has(id));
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
