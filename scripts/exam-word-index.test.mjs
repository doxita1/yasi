import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { bank } from "../public/core-word-bank.js";
import { buildMatcher, buildIndex, loadSources } from "./build-exam-word-index.mjs";

test("whole tokens, inflected lemmas and legacy phrases respect text boundaries", () => {
  const matcher = buildMatcher([
    ["study", "v."], ["box", "n."], ["apply", "v."], ["occur", "v."],
    ["happy", "adj."], ["thin", "adj."], ["hypothesis", "n."], ["write", "v."],
    ["cross-check", "v."], ["team leader"], ["allocate resources"], ["rebind", "v."],
  ].map(([term, pos]) => ({id: term, term, pos})));
  const hits = [];
  matcher("Studies, studied, studying. Boxes and applications. Applied; occurred; happily, thinnest. " +
    "Hypotheses written. Cross-checked. Team leaders allocated resources. Leaderboard, reapply, " +
    "team. Leader. _apply and apply2. The book was rebound. Prices may soon rebound.", id => hits.push(id));
  assert.deepEqual(hits, [
    "study", "study", "study", "box", "apply", "occur", "happy", "thin", "hypothesis",
    "write", "cross-check", "team leader", "allocate resources", "rebind",
  ]);
});

test("official keys count once in the totals and take precedence within their own paper", () => {
  const vocab = [
    ["archive", "n.", "advanced"], ["yield", "v.", "trap"], ["clinic", "n.", "high-freq"], ["wall", "n."],
  ].map(([term, pos, tier], index) => ({term, pos, tier, index, id: term, topic: ""}));
  const sources = [
    {route: "pastpapers/cam17-a/1/listening", label: "卷", kind: "real-exam", exam: true, reverse: true,
      texts: ["The clinics stored the figures in archives. Crop yields grew."], answers: ["wall"]},
    {route: "materials/rates", label: "练习", kind: "material", exam: false, reverse: false,
      texts: ["One clinic reported the yield."], answers: []},
  ];
  const {words, paperWords, paperAnswers} = buildIndex(vocab, sources);
  assert.deepEqual(words.wall, {total: 1, examCount: 1, answerCount: 1,
    refs: [["pastpapers/cam17-a/1/listening", "卷 · 答案", "real-exam"]]});
  assert.equal(words.clinic.total, 2);
  assert.equal(words.yield.examCount, 1);
  assert.equal(words.yield.answerCount, 0);
  assert.deepEqual(paperWords[sources[0].route], ["wall", "archive", "yield", "clinic"]);
  assert.deepEqual(paperAnswers[sources[0].route], ["wall"]);
});

test("all imported study routes have source text and the published index rebuilds byte for byte", async () => {
  const sources = await loadSources();
  const routes = new Set(sources.map(s => s.route));
  assert.equal(routes.size, sources.length);
  const sourcesOf = kind => sources.filter(s => s.kind === kind);
  const books = new Set(sourcesOf("real-exam").map(s => s.route.split("/")[1]));
  assert.equal(books.size, 26);
  assert.deepEqual(Object.fromEntries(["real-exam", "essay", "exercise", "sentence", "translation", "material", "grammar"]
    .map(kind => [kind, sourcesOf(kind).length])), {
    "real-exam": 400, essay: 281, exercise: 36, sentence: 108, translation: 80, material: 14, grammar: 40,
  });
  for (const source of sources) assert.ok(source.texts.some(line => /[A-Za-z]{2}/.test(line)), source.route);
  const find = route => sources.find(source => source.route === route);
  const early = find("pastpapers/cam2-a/1/reading");
  assert.match(early.texts[0], /airports on water/i);
  assert.equal(early.answers.length, 0);
  const listening = find("pastpapers/cam17-a/1/listening");
  assert.deepEqual(listening.answers.slice(0, 3), ["litter", "dogs", "insects"]);
  // A prompt appears in both the transcribed group and the answer control.
  const repeated = {term: "making sure the beach does not have", pos: "v.", id: "test-stem", topic: ""};
  assert.equal(buildIndex([repeated], [listening]).words[repeated.id].total, 1);
  assert.ok(listening.texts.some(line => /secretary/i.test(line)));
  const rebuilt = buildIndex(bank, sources);
  const {words, paperWords} = rebuilt;
  assert.deepEqual(Object.keys(paperWords), sources.filter(s => s.reverse).map(s => s.route));
  assert.equal(Object.keys(paperWords).length, 104 + 96 + 20 + 16);
  for (const [route, ids] of Object.entries(paperWords)) {
    assert.ok(ids.length >= 12 && ids.length <= 24, route);
    assert.equal(new Set(ids).size, ids.length, route);
    assert.ok(ids.every(id => Object.hasOwn(words, id)), route);
  }
  const published = await readFile(new URL("../public/exam-word-index.json", import.meta.url), "utf8");
  assert.ok(Buffer.byteLength(published) <= 1_500_000);
  assert.ok(published === JSON.stringify(rebuilt) + "\n", "Run node scripts/build-exam-word-index.mjs");
});
