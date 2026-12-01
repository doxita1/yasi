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
      texts: ["The clinics stored the figures in archives. Crop yields grew."],
      answerGroups: [["wall", "walls"]], answers: ["wall", "walls"]},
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

test("answer coverage overrides the drawer budget, including exercise-only alternatives", () => {
  const vocabulary = Array.from({ length: 60 }, (_, index) => {
    const term = "item" + index;
    return { id: term, term, pos: "n.", tier: "high-freq", index, topic: "exam-listening-01" };
  });
  const terms = vocabulary.map(w => w.term);
  const source = { route: "test", label: "test", kind: "exercise", reverse: true, exam: false,
    texts: [terms.slice(0, 55).join(" ")], answers: terms.slice(0, 45), exerciseAnswers: terms.slice(55) };
  const { words, paperAnswers, paperWords } = buildIndex(vocabulary, [source]);
  const expected = [...source.answers, ...source.exerciseAnswers];
  assert.deepEqual(new Set(paperAnswers.test), new Set(expected));
  assert.deepEqual(new Set(paperWords.test), new Set(expected));
  assert.equal(words.item59.total, 1);
  assert.equal(words.item59.answerCount, 0);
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
    "real-exam": 400, essay: 281, exercise: 68, sentence: 108, translation: 80, material: 20, grammar: 40,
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
  const {words, paperWords, paperAnswers} = rebuilt;
  // "(carbon) emissions" is one printed answer. "Reduces disturbance" is
  // the correct matching option in the listening exercise.
  assert.ok(paperAnswers["pastpapers/cam15-a/2/reading"].includes("w-carbon-emissions"));
  assert.ok(paperAnswers["listening/1"].includes("w-disturbance"));
  for (const [unit, word] of [[25, "booking"], [26, "archivist"], [27, "tide"], [28, "string"]]) {
    const route = "listening/set-" + unit;
    assert.ok(paperAnswers[route].includes("w-" + word), route + " indexed worked answer");
  }
  assert.deepEqual(Object.keys(paperWords), sources.filter(s => s.reverse).map(s => s.route));
  assert.equal(Object.keys(paperWords).length, 104 + 96 + 40 + 28);
  const matcher = buildMatcher(bank);
  for (const source of sources.filter(s => s.reverse)) {
    const { route } = source;
    const ids = paperWords[route];
    const allAnswers = new Set();
    for (const text of [...source.answers, ...(source.exerciseAnswers || [])]) matcher(text, id => allAnswers.add(id));
    assert.deepEqual(new Set(paperAnswers[route]), allAnswers, route + ": all attested answers");
    assert.ok([...allAnswers].every(id => ids.includes(id)), route + ": missing answer");
    assert.ok(ids.length >= 10 && ids.length <= Math.max(44, allAnswers.size), route);
    assert.equal(new Set(ids).size, ids.length, route);
    assert.ok(ids.every(id => Object.hasOwn(words, id)), route);
  }
  const sizes = pattern => Object.entries(paperWords).filter(([route]) => pattern.test(route)).map(([, ids]) => ids.length);
  const exercises = sizes(/^(reading|listening)\//);
  const listeningPapers = sizes(/^pastpapers\/.+\/listening$/);
  const academicReading = sizes(/^pastpapers\/cam\d+-a\/\d+\/reading$/);
  assert.ok(new Set(sizes(/./)).size >= 10);
  assert.ok(Math.min(...exercises) === 10 && Math.max(...exercises) >= 16 && Math.max(...exercises) <= 21);
  assert.ok(Math.min(...listeningPapers) <= 20 && Math.max(...listeningPapers) >= 28 && Math.max(...listeningPapers) <= 35);
  assert.ok(Math.min(...academicReading) >= 22 && Math.max(...academicReading) >= 38);
  const median = group => group.toSorted((a, b) => a - b)[Math.floor(group.length / 2)];
  assert.ok(median(exercises) < median(listeningPapers) && median(listeningPapers) < median(academicReading));
  const published = await readFile(new URL("../public/exam-word-index.json", import.meta.url), "utf8");
  assert.ok(Buffer.byteLength(published) <= 1_500_000);
  assert.ok(published === JSON.stringify(rebuilt) + "\n", "Run node scripts/build-exam-word-index.mjs");
});
