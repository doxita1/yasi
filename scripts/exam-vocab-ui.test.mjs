import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { bank, byId, wordBankCounts } from "../public/core-word-bank.js";
import { selectCatalogueWords } from "../public/core-word-catalog.js";
import { drawerAudioUrl, isPaperAnswer } from "../public/exam-vocab-drawer.js";
import { loadExamWordIndex } from "../public/exam-vocab-lookup.js";
import { canonicalInputUnit } from "../public/input-routes.js";
import { listeningSets } from "../public/input-listening.js";
import { readingSets } from "../public/reading-lab.js";

const json = async path => JSON.parse(await readFile(new URL("../public/" + path, import.meta.url), "utf8"));
const index = await json("exam-word-index.json");
const ids = rows => rows.map(w => w.id);

test("every playable Cambridge paper, facsimile, reading and listening route has a complete drawer", async () => {
  const { books } = await json("real-exams/index.json");
  const playable = [], archives = [];
  for (const book of books) {
    for (const paper of book.tests) {
      for (const skill of ["listening", "reading"]) {
        const route = `pastpapers/${book.id}/${paper.number}/${skill}`;
        if (paper.counts[skill]) playable.push(route);
        else if (paper.readOnly?.[skill]) archives.push(route);
      }
    }
  }
  const reading = readingSets.map(s => "reading/" + s.id);
  const listening = listeningSets.map((_, i) => "listening/" + canonicalInputUnit("listening", i));
  assert.deepEqual([playable.length, archives.length, reading.length, listening.length], [182, 18, 40, 24]);
  const routes = [...playable, ...archives, ...reading, ...listening];
  assert.deepEqual(Object.keys(index.paperWords).sort(), routes.sort());
  for (const route of routes) {
    const words = index.paperWords[route];
    assert.ok(words.length >= 10 && words.length <= Math.max(44, index.paperAnswers[route].length), route);
    assert.equal(new Set(words).size, words.length, route);
    assert.ok(words.every(id => byId.has(id) && index.words[id]?.total > 0), route);
    for (const id of index.paperAnswers[route] || []) assert.ok(words.includes(id), route + ": " + id);
  }
});

test("catalogue tiers intersect text search and stable frequency sorting without changing the bank", () => {
  const original = ids(bank);
  const membership = {
    "全部": () => true,
    "题目疑难": w => ["trap", "advanced"].includes(w.tier),
    "真题高频": w => ["answer-key", "high-freq"].includes(w.tier),
    "真题答案词": w => index.words[w.id].answerCount > 0,
    "四级夯基": w => w.topic.startsWith("cet4-"),
    "雅思核心": w => !w.tier && !w.topic.startsWith("cet4-"),
  };
  for (const [tier, belongs] of Object.entries(membership)) {
    const expected = bank.filter(belongs);
    assert.deepEqual(ids(selectCatalogueWords({tier, index})), ids(expected), tier);
    const sorted = expected.toSorted((a, b) => index.words[b.id].examCount - index.words[a.id].examCount);
    assert.deepEqual(ids(selectCatalogueWords({tier, index, sort: "frequency"})), ids(sorted), tier);
  }
  assert.deepEqual(ids(selectCatalogueWords({tier: "题目疑难", index, query: " YIELD "})), ["w-yield"]);
  assert.deepEqual(selectCatalogueWords({tier: "真题答案词", index, query: "yield"}), []);
  assert.equal(selectCatalogueWords({tier: "题目疑难", index: null}).length, wordBankCounts.difficult);
  assert.deepEqual(ids(bank), original);
});

test("answer badges require submission and the current paper's answer key", () => {
  const route = "pastpapers/cam17-a/1/reading";
  const answers = index.paperAnswers[route];
  assert.ok(answers.includes("w-suburb"));
  const belongsElsewhere = index.paperWords[route].find(id => !answers.includes(id) && index.words[id].answerCount > 0);
  assert.ok(belongsElsewhere, "Need a globally attested answer absent from this paper's key");
  assert.equal(isPaperAnswer(index, route, belongsElsewhere, true), false);
  assert.equal(isPaperAnswer(index, route, "w-suburb", false), false);
  assert.equal(isPaperAnswer(index, route, "w-suburb", true), true);
  assert.equal(isPaperAnswer(null, route, "w-suburb", true), false);
});

test("every lens and drawer pronunciation resolves to a nonempty local MP3, including older headwords and phrases", async t => {
  const manifest = await json("audio/manifest.json");
  t.mock.method(globalThis, "fetch", async path => {
    assert.equal(path, "/audio/manifest.json");
    return Response.json(manifest);
  });
  for (const word of bank) {
    const { id } = word;
    const url = await drawerAudioUrl(word);
    assert.match(url, /^\/(core-audio|cet4-audio|audio|input-audio|exam-vocab-audio)\/[^/]+\.mp3$/, id);
    const expected = word.url ? word.url.replace(/\.wav$/, ".mp3") : "/audio/" + manifest[word.term];
    assert.equal(url, expected, id);
    assert.ok((await stat(new URL("../public" + url, import.meta.url))).size > 0, id);
  }
});

test("index failures leave the catalogue usable and a successful retry is shared", async t => {
  let loads = 0;
  t.mock.method(globalThis, "fetch", async path => {
    assert.equal(path, "/exam-word-index.json");
    return ++loads === 1 ? new Response(null, {status: 503}) : Response.json(index);
  });
  assert.equal(await loadExamWordIndex(), null);
  assert.ok(selectCatalogueWords({query: "bedsit"}).length);
  const [recovered, concurrent] = await Promise.all([loadExamWordIndex(), loadExamWordIndex()]);
  assert.strictEqual(recovered, concurrent);
  assert.equal(Object.keys(recovered.words).length, bank.length);
  assert.strictEqual(await loadExamWordIndex(), recovered);
  assert.equal(loads, 2);
});
