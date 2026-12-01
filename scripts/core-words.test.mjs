import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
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

test("the expanded word bank retains the original headwords, collocations and course entries", () => {
  const base = fileURLToPath(new URL("../public/", import.meta.url)),
    manifest = JSON.parse(readFileSync(path.join(base, "audio/manifest.json")));
  const head = topics.filter((t) => t.kind === "词头"),
    phrases = topics.filter((t) => t.kind === "场景表达"),
    collocations = topics.filter((t) => t.kind === "学术搭配");
  assert.deepEqual(head.map((t) => t.id), [
    "evidence", "charts", "environment", "society", "policy", "workplace", "argument", "health",
    "health-medical", "history", "science", "economy", "media", "psychology", "law", "architecture",
  ]);
  assert.equal(head.flatMap((t) => t.words).length, 192);
  assert.equal(phrases.length, 26);
  assert.equal(phrases.flatMap((t) => t.words).length, 936);
  assert.equal(collocations.length, 12);
  assert.equal(collocations.flatMap((t) => t.words).length, 120);
  assert.equal(new Set(topics.map((t) => t.id)).size, topics.length);
  assert.equal(
    new Set(bank.map((w) => w.term.toLowerCase())).size,
    bank.length,
  );
  assert.equal(bank.length, 2717);
  assert.equal(byId.size, bank.length);
  for (const w of bank) {
    assert.ok(w.reviewKeys.length && w.example && w.gloss, w.term);
    const file = w.url
      ? path.join(base, w.url)
      : path.join(base, "audio", manifest[w.term]);
    assert.ok(statSync(file).size > 1100, w.term);
    const choices = optionsFor(w, 39);
    assert.equal(choices.length, 4, w.term);
    assert.ok(choices.includes(w.gloss));
    assert.equal(new Set(choices).size, 4);
  }
  for (const [i, topic] of head.entries()) {
    assert.equal(topic.words.length, 12, topic.id);
    for (const id of topic.words) {
      const w = byId.get(id);
      assert.equal(w.topic, topic.id);
      assert.ok(w.collocation && w.pos);
      assert.deepEqual(w.reviewKeys, ["core:" + w.term]);
      assert.equal(maskedSentence(w).match(/____/g)?.length, 1, w.term);
      assert.equal(w.example, w.gap.replace("____", w.term));
      const wav = i < 8;
      assert.equal(w.url, "/core-audio/" + w.term + (wav ? ".wav" : ".mp3"));
      if (wav) {
        const bytes = readFileSync(path.join(base, w.url));
        assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
        assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
      }
    }
  }
});
test("all original bank indices, card IDs, scopes and shared progress keys remain stable", () => {
  // Compare the identity and ordering fields used to resume a saved practice
  // session, including multiple review keys on the original shared entries.
  const oldIdentities = bank.slice(0, 1089).map(({ id, topic, index, reviewKeys }) =>
    [id, topic, index, ...reviewKeys],
  );
  const fingerprint = createHash("sha256").update(JSON.stringify(oldIdentities)).digest("hex");
  assert.equal(fingerprint, "0a681825b690a75a942f29654e44f0fbd8d0049dd1e6d2cc6c23ba8455b33f1e");
  const wave11Identities = bank.slice(0, 1245).map(({ id, topic, index, reviewKeys }) =>
    [id, topic, index, ...reviewKeys],
  );
  assert.equal(createHash("sha256").update(JSON.stringify(wave11Identities)).digest("hex"),
    "44bbe5bf8179776e40112b6791c2148438262650112ec554efc027011b24fc99");
  const manifest = JSON.parse(readFileSync(new URL("../public/audio/manifest.json", import.meta.url)));
  const preWave16 = bank.slice(0, 1437).map(({ id, term, topic, index, reviewKeys, url }) =>
    [id, term, topic, index, reviewKeys, url || "/audio/" + manifest[term]],
  );
  assert.equal(createHash("sha256").update(JSON.stringify(preWave16)).digest("hex"),
    "58bee5fb564ff6a6c8de610dd7d10c3b67eb81873948d1b1c32da3486770c987");
});
test("Wave 16 fixes the book and card order used to resume exam vocabulary practice", () => {
  const books = topics.filter(t => ["真题高频", "题目疑难"].includes(t.kind));
  const cards = bank.slice(1437, 2717);
  assert.equal(books.length, 40);
  assert.ok(books.every(t => t.words.length === 32));
  assert.deepEqual(books.flatMap(t => t.words), cards.map(w => w.id));
  const identities = cards.map(w => [w.id, w.topic, w.index, w.reviewKeys, w.url]);
  assert.equal(createHash("sha256").update(JSON.stringify(identities)).digest("hex"),
    "d1f46ed08cd324cc19ba368656a9783ba9369a377c191b881fb351245128de5c");
});
test("12 CET4 books append 16 unique headwords each with their own review and audio routes", async () => {
  const cet4 = topics.filter((t) => t.kind === "四级夯基");
  assert.deepEqual(cet4.map((t) => t.id), [
    "cet4-campus", "cet4-daily", "cet4-people", "cet4-lifestyle", "cet4-travel", "cet4-shopping",
    "cet4-career", "cet4-digital", "cet4-nature", "cet4-opinion", "cet4-action", "cet4-connectors",
  ]);
  assert.deepEqual(cet4.flatMap((t) => t.words), bank.slice(1245, 1437).map((w) => w.id));
  for (const [i, t] of cet4.entries()) {
    assert.equal(t.words.length, 16, t.id);
    assert.equal(sequence(t.id, selectWords(t.id, {}), {}).length, 9);
    for (const [j, id] of t.words.entries()) {
      const w = byId.get(id);
      assert.equal(w.index, 1245 + i * 16 + j);
      assert.equal(w.topic, t.id);
      assert.match(w.term, /^[a-z]+$/);
      assert.equal(w.id, "w-" + w.term);
      assert.deepEqual(w.reviewKeys, ["core:" + w.term]);
      assert.equal(findWordByTerm(" " + w.term.toUpperCase() + " "), w);
      assert.ok(w.pos && w.gloss && w.collocation, w.term);
      assert.equal(w.gap.match(/____/g)?.length, 1, w.term);
      const headword = new RegExp("\\b" + w.term + "\\b", "i");
      assert.match(w.collocation, headword);
      assert.doesNotMatch(w.gap, headword, "The recall prompt reveals " + w.term);
      assert.equal(maskedSentence(w), w.gap);
      assert.equal(w.example, w.gap.replace("____", w.term));
      assert.equal(await audioUrl(w), "/cet4-audio/" + w.term + ".mp3");
      for (const mode of ["recall", "audio"]) assert.ok(checkAnswer(w, mode, w.term, 1).right);
    }
  }
  assert.ok(checkAnswer(findWordByTerm("neighbour"), "audio", "neighbor", 1).right);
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
