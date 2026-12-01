import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  bank, byId, topics, findTopic, findWordByTerm, optionsFor, audioUrl, maskedSentence,
} from "../public/core-word-bank.js";
import { trainingCounts } from "../public/training-catalog.js";
import { buildMatcher, loadSources } from "./build-exam-word-index.mjs";
import { prepareDrawerAudio, verifyExamVocabAudio } from "./generate-exam-vocab-audio.mjs";

const groups = [
  ["listening", 8, "真题高频", ["answer-key", "high-freq"]],
  ["reading", 12, "真题高频", ["high-freq"]],
  ["writing", 4, "真题高频", ["high-freq"]],
  ["advanced", 10, "题目疑难", ["advanced"]],
  ["exercise", 4, "题目疑难", ["advanced"]],
  ["trap", 2, "题目疑难", ["trap"]],
];
const books = groups.flatMap(([prefix, count, kind, tiers]) =>
  Array.from({ length: count }, (_, i) => ({
    id: "exam-" + prefix + "-" + String(i + 1).padStart(2, "0"), kind, tiers,
  })),
);
const stopwords = new Set(("a an the and or as at by for from in into of on to with without " +
  "be is am are was were been being do does did have has had i me my you your he him his she " +
  "her it its we our they their them this that these those who what which when where why how people").split(" "));
const partsOfSpeech = new Set(["n.", "v.", "adj.", "adv.", "conj.", "prep."]);
const examWords = bank.filter(w => w.topic.startsWith("exam-"));
const routeFormats = {
  "real-exam": /^pastpapers\/cam[1-9]\d*-[ag]\/[1-9]\d*\/(reading|listening|writing|speaking)$/,
  essay: /^pastpapers\/essays\/essay-\d{4}-(?:\d\d-\d\d(?:-\d+)?|undated)$/,
  exercise: /^(?:reading\/[a-z0-9]+(?:-[a-z0-9]+)*|listening\/(?:[1-4]|set-[1-9]\d*))$/,
  sentence: /^sentences\/read\/s\d{2,3}$/,
  translation: /^translation\/tr-\d{2}$/,
  material: /^materials\/[a-z]+(?:-[a-z]+)*$/,
  grammar: /^accuracy\/(?:cet4-)?[1-9]\d*$/,
};

test("each exam card has one primary book, its own review identity and a playable pronunciation", async () => {
  assert.equal(trainingCounts.words, bank.length);
  assert.ok(examWords.length >= 1280 + 40 && examWords.length <= 1280 + 60);
  assert.equal(byId.size, bank.length);
  assert.equal(new Set(bank.map(w => w.term.toLowerCase())).size, bank.length);
  assert.deepEqual(topics.filter(t => ["真题高频", "题目疑难"].includes(t.kind)).map(t => t.id),
    books.map(b => b.id));
  assert.deepEqual(topics.slice(-40).map(t => t.id), books.map(b => b.id));

  assert.deepEqual(books.flatMap(b => findTopic(b.id).words).sort(), examWords.map(w => w.id).sort());
  for (const book of books) {
    const topic = findTopic(book.id);
    assert.equal(topic.kind, book.kind);
    const cards = topic.words.map(id => byId.get(id));
    assert.equal(new Set(cards.map(w => w.gloss)).size, cards.length, topic.id);
    for (const word of cards) {
      const { id, term, pos, gloss, collocation, gap, example } = word;
      assert.equal(word.topic, topic.id);
      assert.equal(bank[word.index], word);
      assert.equal(id, "w-" + term);
      assert.equal(byId.get(id), word);
      assert.equal(findWordByTerm(" " + term.toUpperCase() + " "), word);
      assert.deepEqual(word.reviewKeys, ["core:" + term]);
      assert.match(term, /^[a-z]+(?:-[a-z]+)*$/);
      assert.ok(!stopwords.has(term), term);
      assert.ok(partsOfSpeech.has(pos), term + " " + pos);
      assert.ok(book.tiers.includes(word.tier), term + " " + word.tier);
      assert.match(gloss, /\p{Script=Han}/u, term);
      assert.doesNotMatch(gloss + collocation + gap, /\uFFFD|[\u0000-\u001f]/u, term);
      assert.doesNotMatch(collocation + gap, /\p{Script=Han}/u, term);
      const headword = new RegExp("\\b" + term + "\\b", "i");
      assert.match(collocation, headword, term);
      assert.deepEqual(gap.match(/_+/g), ["____"], term);
      assert.doesNotMatch(gap, headword, term);
      assert.match(gap, /[.!?]$/, term);
      assert.equal(maskedSentence(word), gap);
      assert.equal(example, gap.replace("____", term));
      const choices = optionsFor(word, 39);
      assert.equal(choices.length, 4, term);
      assert.equal(new Set(choices).size, 4, term);
      assert.ok(choices.includes(gloss), term);
      assert.equal(await audioUrl(word), "/exam-vocab-audio/" + term + ".mp3");
    }
  }
  assert.deepEqual(new Set(examWords.map(w => w.tier)), new Set(["answer-key", "high-freq", "advanced", "trap"]));
});

function sourceFamilies(source) {
  if (source.exam) {
    const skill = source.route.split("/").at(-1);
    return ["reading", "listening"].includes(skill) ? [skill, "advanced"] : ["writing"];
  }
  if (source.kind === "essay") return ["writing"];
  const exerciseBook = source.kind === "exercise" ? (source.route.startsWith("reading/") ? "01" : "02")
    : source.kind === "sentence" ? "03" : "04";
  return ["exercise-" + exerciseBook];
}

test("every reference and reverse-list word occurs at its clickable source, and every new book has its own evidence", async () => {
  const file = await readFile(new URL("../public/exam-word-index.json", import.meta.url));
  assert.ok(file.length <= 1_500_000, "Oversized index: " + file.length);
  const { words, paperWords, paperAnswers } = JSON.parse(file);
  assert.deepEqual(Object.keys(words).sort(), [...byId.keys()].sort());
  const sources = await loadSources();
  const routes = new Map(sources.map(s => [s.route, s]));
  const claims = new Map(sources.map(s => [s.route, new Set()]));
  const publishedAnswers = new Map(sources.map(s => [s.route, new Set()]));
  for (const { route, kind } of sources) assert.match(route, routeFormats[kind], kind);
  assert.deepEqual(Object.keys(paperWords).sort(), sources.filter(s => s.reverse).map(s => s.route).sort());

  for (const [id, entry] of Object.entries(words)) {
    for (const count of [entry.total, entry.examCount, entry.answerCount]) {
      assert.ok(Number.isSafeInteger(count) && count >= 0, id);
    }
    assert.ok(entry.answerCount <= entry.examCount && entry.examCount <= entry.total, id);
    assert.ok(Array.isArray(entry.refs) && entry.refs.length <= 5, id);
    assert.equal(entry.refs.length > 0, entry.total > 0, id);
    assert.equal(new Set(entry.refs.map(ref => ref[0])).size, entry.refs.length, id);
    for (const ref of entry.refs) {
      assert.ok(Array.isArray(ref), id);
      assert.equal(ref.length, 3, id);
      const [route, label, kind] = ref;
      const source = routes.get(route);
      assert.ok(source, id + " " + route);
      assert.equal(kind, source.kind);
      if (label === source.label + " · 答案") publishedAnswers.get(route).add(id);
      else assert.equal(label, source.label);
      claims.get(route).add(id);
    }
  }
  for (const [route, ids] of Object.entries(paperWords)) {
    assert.ok(Array.isArray(ids) && ids.length >= 10 && ids.length <= Math.max(44, paperAnswers[route].length), route);
    assert.equal(new Set(ids).size, ids.length, route);
    for (const id of ids) {
      assert.ok(byId.has(id), route + " " + id);
      claims.get(route).add(id);
    }
  }

  const match = buildMatcher(bank);
  const families = new Map();
  const examPapers = new Map();
  const listeningAnswers = new Set();
  for (const source of sources) {
    const answers = new Set();
    for (const text of source.answers) match(text, id => answers.add(id));
    if (source.reverse) {
      const drawerAnswers = new Set(answers);
      for (const text of source.exerciseAnswers || []) match(text, id => drawerAnswers.add(id));
      assert.deepEqual(new Set(paperAnswers[source.route]), drawerAnswers, source.route);
      assert.deepEqual(paperAnswers[source.route], paperWords[source.route].filter(id => drawerAnswers.has(id)), source.route);
    }
    const present = new Set(answers);
    for (const text of source.texts) match(text, id => present.add(id));
    if (source.exam) {
      for (const id of present) examPapers.set(id, 1 + (examPapers.get(id) || 0));
    }
    for (const id of claims.get(source.route)) assert.ok(present.has(id), source.route + " lacks " + id);
    for (const id of publishedAnswers.get(source.route)) assert.ok(answers.has(id), source.route + " has no answer " + id);
    if (source.route.endsWith("/listening")) for (const id of answers) listeningAnswers.add(id);
    for (const family of sourceFamilies(source)) {
      if (!families.has(family)) families.set(family, new Set());
      const attested = families.get(family);
      for (const id of present) attested.add(id);
    }
  }
  for (const { id, topic, tier } of examWords) {
    assert.ok(words[id].total >= 1, id);
    if (byId.get(id).index >= 2717) {
      assert.ok(words[id].examCount >= 3 && examPapers.get(id) >= 3, id + " lacks three Cambridge papers");
    }
    if (tier === "answer-key") {
      assert.ok(listeningAnswers.has(id) && words[id].answerCount > 0, id + " lacks an official listening answer");
    }
    if (tier === "trap") {
      assert.ok(examPapers.has(id), id + " lacks a Cambridge source");
      continue;
    }
    const family = topic.startsWith("exam-exercise-") ? topic.slice(5) : topic.split("-")[1];
    assert.ok(families.get(family)?.has(id), id + " lacks evidence in " + topic);
  }
});

test("all exam card and paper drawer MP3 files contain complete local recordings", async () => {
  const result = await verifyExamVocabAudio();
  assert.equal(result.files, examWords.length);
  assert.ok(result.bytes <= 16_000_000);
  const { paperWords } = JSON.parse(await readFile(new URL("../public/exam-word-index.json", import.meta.url)));
  assert.equal(await prepareDrawerAudio(true), new Set(Object.values(paperWords).flat()).size);
});
