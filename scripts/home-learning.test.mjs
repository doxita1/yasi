import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dailyDiscoveries, gradeWarmup, pickWarmup, stageProgress } from "../public/home-learning.js";
import { cet4GrammarUnits } from "../public/cet4-grammar.js";
import { byId, topics } from "../public/core-word-bank.js";
import { listeningSets } from "../public/input-listening.js";
import { canonicalInputUnit, setIndex } from "../public/input-routes.js";
import { units } from "../public/material-lessons.js";
import { mockKey } from "../public/mocks.js";
import { readingSets } from "../public/reading-lab.js";
import { idioms } from "../public/real-english-data.js";
import { sentences, sentencePatterns } from "../public/sentence-data.js";
import { translations } from "../public/translation-data.js";

const day = "2028-02-29";
const sampleIndex = { books: [{ id: "cam1-a", tests: [
  { number: 1, counts: { reading: 0, writing: 2 }, readOnly: { reading: {} } },
  { number: 2, counts: { reading: 40, listening: 40 } },
] }] };
const completed = { completed: true };
const friendlyIdx = listeningSets.findIndex(s => s.ted?.level.includes("CET-4"));
const reference = new Date(day + "T12:00:00");
function dateAfter(days) {
  const d = new Date(reference);
  d.setDate(d.getDate() + days);
  return d;
}

test("four stages count distinct submitted units and current-track mock sections, excluding opens, drafts and read-only papers", () => {
  const blank = stageProgress({}, sampleIndex);
  assert.deepEqual(blank.map(s => s.href), ["#/accuracy/cet4-1", "#/sentences", "#/reading", "#/pastpapers"]);
  assert.deepEqual(blank.map(s => s.percent), [0, 0, 0, 0]);
  const cet = topics.find(t => t.kind === "四级夯基").words.map(id => byId.get(id));
  const core = byId.get(topics.find(t => t.kind === "词头").words[0]);
  const type = sentences.filter(s => s.pattern === sentencePatterns[0].id);
  const state = { profile: { track: "academic" }, attempts: {
    "accuracy:cet4-1": completed, "accuracy:cet4-2": { completed: false },
    ["translation:" + translations.find(s => s.level === "L0").id]: completed,
    ["translation:" + translations.find(s => s.level === "L2").id]: completed,
    ["sentence-studio:" + type[0].id]: completed, ["sentence-studio:" + type[1].id]: completed,
    listen: { completed: true, labMode: "listening", labIndex: friendlyIdx, consultedTranscript: true },
    repeat: { completed: true, labRoute: "listening/" + canonicalInputUnit("listening", friendlyIdx), consultedTranscript: true },
    reading: { ...completed, readingSet: readingSets[0].id },
    speaking: { ...completed, outputMode: "speaking", followIds: [0] },
    writingDraft: { outputMode: "writing", draft: "second" },
    reflection: { ...completed, labRoute: "writing/0/foo", planTransfer: true },
    ["material:" + units[0].id]: completed,
    "pastpaper:cam1-a:1:reading": completed, "pastpaper:cam1-a:1:writing": completed,
    "pastpaper:cam1-a:2:reading": { deadline: 10 }, "pastpaper:missing:2:listening": completed,
    [mockKey(0, "reading", "academic")]: completed, [mockKey(1, "reading", "general")]: completed,
    [mockKey(0, "speaking", "academic")]: completed,
  }, review: {
    [cet[0].reviewKey]: { corePractice: { total: 1 } },
    [cet[1].reviewKey]: { lastQuickGrade: "hit" }, [cet[2].reviewKey]: { word: cet[2].term },
    [core.reviewKey]: { tiers: { 用得出: "practised" } },
  } };
  const snapshot = structuredClone(state);
  const [s1, s2, s3, s4] = stageProgress(state, sampleIndex);
  const counts = s => s.parts.map(p => [p.done, p.total]);
  const wordTotal = kind => new Set(topics.filter(t => t.kind === kind).flatMap(t => t.words)).size;
  assert.deepEqual(counts(s1), [[2, wordTotal("四级夯基")], [1, 12], [1, 16]]);
  assert.deepEqual(counts(s2), [[1, wordTotal("词头")], [1, 12], [1, 3]]);
  assert.deepEqual(counts(s3), [[1, 1], [0, 1], [0, 1], [1, 1], [1, 1]]);
  assert.deepEqual(counts(s4), [[1, 3], [2, 12]]);
  assert.deepEqual([s1.percent, s2.percent, s3.percent, s4.percent], [5, 14, 60, 25]);
  assert.deepEqual(state, snapshot);
});

test("full accounts can finish all four stages and a single remaining word never rounds up to complete", () => {
  const state = { attempts: {}, review: {} }, { attempts, review } = state;
  for (const t of topics.filter(t => ["四级夯基", "词头"].includes(t.kind))) {
    for (const id of t.words) review[byId.get(id).reviewKey] = { corePractice: { total: 2 } };
  }
  for (const unit of cet4GrammarUnits) attempts["accuracy:" + unit.id] = completed;
  for (const t of translations.filter(t => t.level === "L0")) attempts["translation:" + t.id] = completed;
  for (const p of sentencePatterns) attempts["sentence-studio:" + sentences.find(s => s.pattern === p.id).id] = completed;
  listeningSets.forEach((s, i) => {
    if (s.ted?.level.includes("CET-4")) attempts[s.id] = { ...completed, labMode: "listening", labIndex: i };
  });
  for (const mode of ["writing", "speaking"]) attempts[mode] = { ...completed, outputMode: mode };
  attempts.reading = { ...completed, readingSet: readingSets[0].id };
  attempts["material:" + units[0].id] = completed;
  for (const t of sampleIndex.books[0].tests) {
    for (const [skill, count] of Object.entries(t.counts)) {
      if (count > 0) attempts[`pastpaper:cam1-a:${t.number}:${skill}`] = completed;
    }
  }
  for (let r = 0; r < 3; r++) {
    for (const s of ["listening", "reading", "writing", "speaking"]) attempts[mockKey(r, s, "academic")] = completed;
  }
  assert.deepEqual(stageProgress(state, sampleIndex).map(s => s.percent), [100, 100, 100, 100]);
  delete review[byId.get(topics.find(t => t.kind === "四级夯基").words[0]).reviewKey];
  assert.equal(stageProgress(state, sampleIndex)[0].percent, 99);
});

test("warmups rotate four question types by local date, grade exactly one option, and link to the real source", () => {
  const kinds = new Set();
  for (let turn = 0; turn < 36; turn++) {
    const q = pickWarmup({}, day, turn);
    assert.deepEqual(q, pickWarmup({}, reference, turn));
    assert.deepEqual(q, pickWarmup({}, dateAfter(turn)));
    assert.notEqual(pickWarmup({}, day, turn + 1).id, q.id);
    assert.ok(q.prompt && q.explanation);
    assert.equal(new Set(q.options).size, q.options.length);
    assert.deepEqual(q.options.map((_, i) => gradeWarmup(q, i)), q.options.map((_, i) => i === q.answer));
    for (const invalid of [null, undefined, -1, q.options.length, String(q.answer)]) assert.equal(gradeWarmup(q, invalid), false);
    const [, section, id, question] = q.href.split("/");
    if (q.kind === "grammar") {
      const unit = cet4GrammarUnits.find(u => u.id === id);
      const source = unit.questions[Number(question.slice(1)) - 1];
      assert.equal(section, "accuracy");
      assert.ok(source.answers.includes(q.options[q.answer]));
    } else if (q.kind === "vocabulary") {
      assert.equal(section + "/" + id, "words/card");
      assert.equal(q.options[q.answer], byId.get(question).gloss);
    } else {
      assert.equal(section + "/" + id, "sentences/read");
      const sentence = sentences.find(s => s.id === question);
      assert.equal(q.context, sentence.text);
      assert.equal(q.answer, sentence.quiz[q.kind === "structure" ? 0 : 1].answer);
    }
    if (turn < 4) kinds.add(q.kind);
  }
  assert.deepEqual(kinds, new Set(["grammar", "vocabulary", "synonym", "structure"]));
});

test("the same date prioritises each account’s actual mistakes and leaves other accounts’ picks unchanged", () => {
  const turnFor = kind => [0, 1, 2, 3].find(i => pickWarmup({}, day, i).kind === kind);
  const turn = turnFor("grammar"), baseline = pickWarmup({}, day, turn);
  const wanted = cet4GrammarUnits.find(u => !baseline.href.includes(u.id + "/"));
  const student = { attempts: { ["accuracy:" + wanted.id]: { drills: { q1: { checked: true, correct: false } } } } };
  assert.equal(pickWarmup(student, day, turn).href, "#/accuracy/" + wanted.id + "/q1");
  assert.deepEqual(pickWarmup({}, day, turn), baseline);
  const word = byId.get(topics.find(t => t.kind === "词头").words[0]);
  const review = { [word.reviewKey]: { corePractice: { open: ["meaning"], total: 1 } } };
  assert.equal(pickWarmup({ review }, day, turnFor("vocabulary")).id, word.id);
});

test("reopening a saved daily question preserves its choices and verdict after the learner trains elsewhere", () => {
  for (let turn = 0; turn < 4; turn++) {
    const original = pickWarmup({}, day, turn);
    const alternative = pickWarmup({}, day, turn + 4);
    assert.notEqual(original.id, alternative.id);
    const updated = { attempts: {}, review: {} };
    const [, , unit, question] = alternative.href.split("/");
    if (original.kind === "grammar") {
      updated.attempts["accuracy:" + unit] = { drills: { [question]: { checked: true, correct: false } } };
    } else if (original.kind === "vocabulary") {
      updated.review[byId.get(alternative.id).reviewKey] = { corePractice: { open: ["meaning"], total: 1 } };
    } else {
      const index = original.kind === "structure" ? 1 : 2;
      updated.attempts["sentence-studio:" + question] = { answers: { [index]: { submitted: true, correct: false } } };
    }
    const current = pickWarmup(updated, day, turn);
    assert.equal(current.id, alternative.id);
    assert.deepEqual(pickWarmup(updated, day, turn, original.id), original);
    assert.deepEqual(pickWarmup(updated, day, turn, "removed-lesson"), current);
    const otherKind = pickWarmup({}, day, turn + 1);
    assert.deepEqual(pickWarmup(updated, day, turn, otherKind.id), current);
  }
});

test("daily discovery cycles every pattern, representative and TED lesson with valid study routes, local audio and idiom contrasts", () => {
  const patterns = new Set(), seenSentences = new Set(), talks = new Set(), expressions = new Set(), friendly = new Set();
  for (let i = 0; i < 90; i++) {
    const date = dateAfter(i), row = dailyDiscoveries({}, date);
    const late = new Date(date);
    late.setHours(23, 59, 59);
    assert.deepEqual(row, dailyDiscoveries({}, late));
    const s = sentences.find(s => s.id === row.sentence.id);
    assert.ok(s.representative && s.formula);
    assert.equal(row.sentence.patternName, sentencePatterns.find(p => p.id === s.pattern).name);
    assert.equal(row.sentence.href, "#/sentences/read/" + s.id);
    assert.equal(row.sentence.formula, s.formula);
    assert.equal(row.sentence.text, s.text);
    assert.ok(row.sentence.audio.endsWith(".mp3") && existsSync(new URL("../public" + row.sentence.audio, import.meta.url)));
    if (i < 12) patterns.add(s.pattern);
    seenSentences.add(s.id);
    const [, section, id, view] = row.ted.href.split("/");
    const source = section === "reading" ? readingSets.find(s => s.id === id)
      : listeningSets[setIndex(section, id, listeningSets.length)];
    assert.equal(view, "study");
    assert.equal(section, row.ted.mode);
    assert.equal(row.ted.talkTitle, source.ted.talkTitle);
    assert.equal(row.ted.zhTitle, source.ted.zhTitle);
    assert.equal(row.ted.speaker, source.ted.speaker);
    if (i < 20) talks.add(source.id);
    const idiom = idioms.find(x => x.id === row.expression.id);
    assert.ok(idiom.scene.includes("英式") && idiom.literal && idiom.example !== idiom.literal);
    assert.equal(row.expression.href, "#/realenglish/idioms/" + idiom.id);
    assert.equal(row.expression.reviewKey, "realenglish:" + idiom.id);
    assert.equal(row.expression.literal, idiom.literal);
    assert.ok(existsSync(new URL("../public" + row.expression.audio, import.meta.url)));
    expressions.add(idiom.id);
    const cet = dailyDiscoveries({ profile: { planMode: "cet4_to_ielts" } }, date).ted;
    assert.match(cet.level, /CET-4/);
    friendly.add(cet.id);
  }
  assert.equal(patterns.size, 12);
  assert.equal(seenSentences.size, sentences.filter(s => s.representative).length);
  assert.equal(talks.size, 20);
  assert.ok(expressions.size > 1);
  assert.equal(friendly.size, 8);
});
