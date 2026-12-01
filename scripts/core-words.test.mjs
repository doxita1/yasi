import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dictationCards } from "../public/input-dictation.js";
import { verifyBankAudio } from "./verify-word-audio.mjs";
import {
  bank,
  topics,
  findTopic,
  findWordByTerm,
  byId,
  audioUrl,
  optionsFor,
  maskedSentence,
  wordStatus,
  checkAnswer,
  sequence,
  selectWords,
  wordApplications,
  seenLegacy,
} from "../public/core-word-bank.js";

test("paper rounds rotate through indexed words in three modes and cite shared sources", () => {
  const index = JSON.parse(readFileSync(new URL("../public/exam-word-index.json", import.meta.url)));
  for (const [route, words] of Object.entries(index.paperWords)) {
    const scope = "paper:" + route;
    const ids = selectWords(scope, {}, 3, index);
    assert.deepEqual(ids, words.slice(0, 3));
    assert.deepEqual(sequence(scope, ids, {}).map(row => row.mode),
      ["meaning", "meaning", "meaning", "recall", "recall", "recall", "audio", "audio", "audio"]);
    const review = Object.fromEntries(ids.map(id => [byId.get(id).reviewKey, { corePractice: {total: 3} }]));
    assert.deepEqual(selectWords(scope, review, 3, index), words.slice(3, 6));
    const applications = wordApplications(ids, index);
    assert.ok(applications.length >= 2 && applications.length <= 3);
    assert.equal(applications[0].direct, true);
    assert.ok(ids.every(id => applications[0].terms.includes(byId.get(id).term)));
    const extensions = wordApplications(ids, index, route);
    assert.ok(extensions.length >= 2 && extensions.length <= 3, route);
    assert.ok(extensions.every(hit => hit.route.replace(/^transcript\//, "") !== route));
    for (const item of applications.filter(item => item.direct)) {
      const key = item.route.replace(/^transcript\//, "");
      for (const term of item.terms) {
        const id = findWordByTerm(term).id;
        assert.ok(index.paperWords[key]?.includes(id) || index.words[id].refs.some(([ref]) => ref === key));
      }
    }
  }
  assert.deepEqual(selectWords("paper:__proto__", {}, 3, index), []);
});

const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");

test("all 2,717 published cards retain their indices, spelling, review identities and original audio routes", () => {
  const manifest = JSON.parse(readFileSync(new URL("../public/audio/manifest.json", import.meta.url)));
  const original = bank.slice(0, 2717).map(w => [
    w.id, w.index, w.term, w.reviewKey, w.reviewKeys, w.url || "/audio/" + manifest[w.term],
  ]);
  // Fingerprints sampled from the published bank before regrouping the books.
  assert.equal(digest(original.slice(0, 1089)), "f87fe6bdf98caf6dc4e8c1921fb707bce0799c36451c6e37b6e3042f8eccb817");
  assert.equal(digest(original.slice(0, 1245)), "a7cb63cff32b41ba9c53f2c4c10cfcdea64d5c74ab9eb0d0784f2ba2196bda26");
  assert.equal(digest(original), "26321150a0f13b8298e3c315a0ff565edec2ccfe86ae511a2d18dab4a3f25799");
  assert.equal(topics.length, 106);
  assert.equal(digest(topics.map(t => t.id)), "62d7720065e4ba4b54c28de715892c02c24fe5e141feb2ea2eddecf3c12ef347");
  assert.equal(byId.size, bank.length);
  assert.equal(new Set(bank.map(w => w.term.toLowerCase())).size, bank.length);
  for (const [i, w] of bank.entries()) {
    assert.equal(w.index, i);
    assert.ok(findTopic(w.topic).words.includes(w.id), w.term);
    assert.equal(findWordByTerm(" " + w.term.toUpperCase() + " "), w);
    assert.ok(w.reviewKeys.includes(w.reviewKey) && w.gloss && w.example, w.term);
    const choices = optionsFor(w, 39);
    assert.equal(choices.length, 4, w.term);
    assert.equal(new Set(choices).size, 4, w.term);
    assert.ok(choices.includes(w.gloss), w.term);
  }
});

test("all six tiers have topic-specific sizes and enough distinct meanings for recall", () => {
  // Book counts, expected reach of the shortest and longest books, distinct sizes.
  const ranges = [
    ["四级夯基", 12, 11, 28, 8], ["词头", 16, 8, 21, 9], ["学术搭配", 12, 10, 19, 7],
    ["场景表达", 26, 36, 50, 10], ["真题高频", 24, 18, 50, 14], ["题目疑难", 16, 16, 46, 10],
  ];
  for (const [kind, count, shortest, longest, variety] of ranges) {
    const books = topics.filter(t => t.kind === kind);
    const sizes = books.map(t => t.words.length);
    assert.equal(books.length, count);
    assert.ok(Math.min(...sizes) <= shortest && Math.max(...sizes) >= longest, kind + " " + sizes);
    assert.ok(new Set(sizes).size >= variety, kind + " " + sizes);
    for (const t of books) {
      assert.equal(new Set(t.words).size, t.words.length, t.id);
      assert.ok(new Set(t.words.map(id => byId.get(id).gloss)).size >= 8, t.id);
      assert.equal(sequence(t.id, selectWords(t.id, {}), {}).length, 9, t.id);
    }
  }
});

test("academic and scenario books retain every original drill in course order", () => {
  const drillAudio = createHash("sha256");
  for (let week = 1; week <= 26; week++) {
    const cards = Array.from({length: 6}, (_, day) => dictationCards(week, day + 1)).flat();
    assert.equal(cards.length, 36);
    assert.deepEqual(findTopic("week-" + week).words.slice(0, 36), cards.map(w => findWordByTerm(w.term).id));
  }
  for (let module = 1; module <= 12; module++) {
    const cards = dictationCards(module + 26);
    assert.equal(cards.length, 10);
    assert.deepEqual(findTopic("academic-" + module).words.slice(0, 10), cards.map(w => findWordByTerm(w.term).id));
    for (const card of cards) drillAudio.update(readFileSync(new URL("../public" + card.url, import.meta.url)));
  }
  assert.equal(drillAudio.digest("hex"), "7544ab2b04dda386c68c99d78ef122e61de4fecaaee8b0ffad6d19d98f467382");
  for (const [week, terms] of [[3, ["route", "platform"]], [7, ["lease", "deposit"]], [11, ["proportion", "decline"]], [18, ["budget", "emission"]]]) {
    const book = findTopic("week-" + week);
    for (const term of terms) {
      const w = findWordByTerm(term);
      assert.ok(book.words.slice(36).includes(w.id));
      const review = { [w.reviewKey]: { corePractice: {total: 2} } };
      assert.ok(selectWords(book.id, review, bank.length).at(-1) === w.id);
    }
  }
});

test("headwords and new collocations have distinct definitions, masked cues and playable audio", async () => {
  const index = JSON.parse(readFileSync(new URL("../public/exam-word-index.json", import.meta.url)));
  for (const w of bank.filter(w => w.url?.startsWith("/cet4-audio/") || w.url?.startsWith("/core-audio/") || w.index >= 2717)) {
    assert.ok(w.pos && w.collocation, w.term);
    assert.deepEqual(w.reviewKeys, ["core:" + w.term]);
    const headword = new RegExp("\\b" + w.term + "\\b", "i");
    assert.match(w.collocation, headword);
    assert.doesNotMatch(w.gap, headword, w.term);
    assert.deepEqual(w.gap.match(/_+/g), ["____"], w.term);
    assert.match(w.gap, /[.!?]$/, w.term);
    assert.equal(maskedSentence(w), w.gap);
    assert.equal(w.example, w.gap.replace("____", w.term));
    assert.ok(checkAnswer(w, "recall", w.term, 1).right);
    assert.ok(checkAnswer(w, "audio", w.term, 1).right);
    if (w.index >= 2717) {
      assert.match(w.term, /^[a-z]+(?:[ -][a-z]+)*$/);
      assert.ok(index.words[w.id]?.examCount >= 1, w.term + " lacks a Cambridge occurrence");
      assert.match(await audioUrl(w), /\.mp3$/);
      assert.equal(findTopic(w.topic).words.filter(id => byId.get(id).gloss === w.gloss).length, 1, w.term);
    }
  }
  assert.ok(checkAnswer(findWordByTerm("neighbour"), "audio", "neighbor", 1).right);
  const audio = await verifyBankAudio();
  assert.equal(audio.files, bank.length);
  assert.equal(audio.wav, 96);
  assert.equal(audio.legacy64, 60);
});

test("active recall, close spelling distinctions, due times and missing dimensions drive selection", () => {
  const sample = byId.get(findTopic("evidence").words[0]),
    ids = selectWords("evidence", {});
  assert.equal(ids.length, 3);
  assert.equal(sequence("evidence", ids, {}).length, 9);
  assert.equal(sequence("errors", ids, {}).length, 0);
  assert.equal(checkAnswer(sample, "recall", " EVIDENCE  ", 0).right, true);
  assert.equal(checkAnswer(sample, "recall", "evident", 0).right, false);
  const enrol = bank.find((w) => w.term === "enrolment");
  assert.equal(checkAnswer(enrol, "audio", "enrollment", 1).right, true);
  assert.equal(checkAnswer(byId.get("w-artefact"), "audio", "artifact", 1).right, true);
  const row = {
    word: sample.term,
    meaning: sample.gloss,
    blockId: "vocab",
    due: "2020-01-01T00:00:00Z",
    corePractice: {
      at: "2020-01-01T00:00:00Z",
      total: 1,
      misses: 1,
      open: ["audio"],
    },
  };
  const reviews = { [sample.reviewKey]: row };
  assert.deepEqual(selectWords("errors", reviews), [sample.id]);
  assert.deepEqual(selectWords("due", reviews), [sample.id]);
  assert.deepEqual(sequence("errors", [sample.id], reviews), [
    { id: sample.id, mode: "audio" },
  ]);
  row.due = "2099-02-01T00:00:00Z";
  assert.deepEqual(selectWords("due", reviews), []);
  assert.ok(!selectWords("evidence", reviews).includes(sample.id));
});
test("a legacy dictation miss can be corrected without losing its history or reopening it on the next render", () => {
  const w = bank.find((w) => w.reviewKey.startsWith("vocab-")),
    key = w.reviewKey;
  const row = {
    lastDictation: "漏写复数",
    lastSpelling: "old response",
    blockId: "vocab",
    updatedAt: "2026-01-02T00:00:00Z",
  };
  const reviews = { [key]: row };
  assert.deepEqual(wordStatus(w, reviews).open, ["audio"]);
  row.corePractice = {
    at: "2026-01-03T00:00:00Z",
    total: 1,
    misses: 1,
    open: [],
    event: "first",
  };
  row.corePractice.seenLegacy = seenLegacy(w, reviews, key, row);
  row.updatedAt = "2026-01-03T00:00:00.001Z";
  assert.deepEqual(wordStatus(w, reviews).open, []);
  assert.equal(wordStatus(w, reviews).ever, true);
  row.lastSpelling = "another spelling";
  row.updatedAt = "2026-01-05T00:00:00Z";
  assert.deepEqual(wordStatus(w, reviews).open, ["audio"]);
});
