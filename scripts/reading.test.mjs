import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readingSets, readingsForTrack, readingFormatTags, readingCatalogueProgress } from "../public/reading-lab.js";
import { estimateReadingMinutes } from "../public/reading-model.js";
import { evaluateReading } from "../public/reading-room.js";
import { mockSections } from "../public/mocks.js";

const words = (text) => text.trim().split(/\s+/);
const flatten = (set) =>
  set.groups.flatMap((group) =>
    group.questions.map((question) => ({ ...question, group })),
  );

const wave39 = new Map([
  ["ac-17-tidal-silt-harbours", [720, 760]],
  ["ac-18-archival-pigments", [720, 760]],
  ["gt-05-co-working-membership", [530, 590]],
  ["gt-06-apprenticeship-handbook", [540, 600]],
]);
const wave43 = new Map([
  ["ted-r13-procrastination", ["判断题", "段落定位", "填空"]],
  ["ted-r14-urban-trees", ["标题匹配", "判断题", "单选", "填空"]],
  ["ted-r15-gut-microbiome", ["段落定位", "判断题", "单选", "填空"]],
  ["ted-r16-sleep-memory", ["标题匹配", "观点判断题", "单选", "填空"]],
]);

test("The original 36 passages retain their content and order and filters cover all 520 questions", () => {
  assert.deepEqual(readingSets.slice(0, 8).map((s) => s.id), [
    "ac-01-beyond-the-counter", "ac-02-bell-and-clock", "ac-03-what-a-pot-remembers",
    "ac-04-the-life-of-a-sail", "ac-05-queue-that-disappeared", "ac-06-the-earliest-quotation",
    "gt-01-stitch-exchange", "gt-02-relief-rota",
  ]);
  assert.equal(readingSets[0].id, "ac-01-beyond-the-counter");
  const content = readingSets.slice(0, 14).map(({ id, title, subtitle, track, paragraphs, groups }) =>
    ({ id, title, subtitle, track, paragraphs, groups }));
  assert.equal(createHash("sha256").update(JSON.stringify(content)).digest("hex"),
    "ef3287bd32bc8d927822dad49fd0e9a25de357ef131682936782ad976064098f");
  assert.equal(readingSets.slice(0, 14).flatMap(flatten).length, 182);
  assert.equal(createHash("sha256").update(JSON.stringify(readingSets.slice(0, 32))).digest("hex"),
    "6fb8282a781a7e54393d5edbb174fbf570e132b165a1da0b28723fa2b4fe33bd");
  assert.equal(createHash("sha256").update(JSON.stringify(readingSets.slice(0, 36))).digest("hex"),
    "311244e6c31e04e3defb28c325c57364d586cb6dc01760ea08236b63d2ec3045");
  assert.deepEqual(readingSets.slice(32).map(s => s.id), [...wave39.keys(), ...wave43.keys()]);
  assert.equal(readingSets.length, 40);
  assert.equal(new Set(readingSets.map((s) => s.id)).size, 40);
  assert.equal(readingSets.flatMap(flatten).length, 520);
  const ted = readingSets.filter(s => s.collection === "ted");
  assert.equal(ted.length, 16);
  assert.deepEqual(readingsForTrack("ted"), ted);
  const tedContent = ted.slice(0, 6).map(({ wordCount, difficulty, minutes, ...content }) => content);
  assert.equal(createHash("sha256").update(JSON.stringify(tedContent)).digest("hex"),
    "b029276eedb31c760cd05626ea7c95cbe6ad3e58c64383e996aa19e111fd6f1c");
  const deep = readingSets.filter(s => s.track === "academic" && !s.ted);
  assert.equal(deep.length, 18);
  assert.deepEqual(readingsForTrack("deep"), deep);
  assert.deepEqual(readingSets.slice(14, 32), [...deep.slice(10, 16), ...ted.slice(0, 12)]);
  assert.deepEqual(readingsForTrack("all"), readingSets);
  for (const [track, count] of [["academic", 34], ["general", 6]]) {
    const filtered = readingsForTrack(track);
    assert.equal(filtered.length, count);
    assert.deepEqual(filtered, readingSets.filter((s) => s.track === track));
  }
  for (const set of readingSets) {
    const tags = readingFormatTags(set);
    assert.equal(tags.length, new Set(set.groups.map((g) => g.title)).size);
    assert.ok(tags.every((tag) => /\p{Script=Han}/u.test(tag)));
  }
  for (const [id, tags] of [
    ["ac-07-courtyard-microclimates", ["标题匹配", "判断题", "填空"]],
    ["ac-08-portolan-charts", ["段落定位", "观点判断题", "单选"]],
    ["ac-09-sleep-and-consolidation", ["判断题", "段落定位", "填空"]],
    ["ac-10-underwater-soundscapes", ["标题匹配", "观点判断题", "单选", "填空"]],
    ["ac-11-soil-mycelium-networks", ["标题匹配", "判断题", "填空"]],
    ["ac-12-roman-marine-concrete", ["段落定位", "观点判断题", "单选"]],
    ["ac-13-algorithmic-friction", ["判断题", "段落定位", "填空"]],
    ["ac-14-glacial-ice-cores", ["标题匹配", "观点判断题", "单选", "填空"]],
    ["ac-15-bilingual-executive-control", ["判断题", "段落定位", "填空"]],
    ["ac-16-urban-cooling-corridors", ["段落定位", "观点判断题", "单选", "填空"]],
    ["ac-17-tidal-silt-harbours", ["标题匹配", "观点判断题", "单选", "摘要填空"]],
    ["ac-18-archival-pigments", ["段落定位", "判断题", "单选", "填空"]],
  ]) {
    const set = readingSets.find((s) => s.id === id);
    assert.equal(set?.track, "academic", id);
    assert.deepEqual(new Set(readingFormatTags(set)), new Set(tags), id);
  }
  for (const id of ["gt-03-community-allotment", "gt-04-remote-equipment-policy"]) {
    assert.equal(readingSets.find((s) => s.id === id)?.track, "general", id);
  }
});

// Ignore case and punctuation when checking for borrowed questions or stretches of prose.
const normalized = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function* phrases(text) {
  const tokens = words(normalized(text));
  for (let i = 0; i + 16 <= tokens.length; i++)
    yield tokens.slice(i, i + 16).join(" ");
}

test("Practice passages meet their word limits and neither prose nor questions repeat full papers", () => {
  const mocks = ["academic", "general"].flatMap((track) =>
    [0, 1, 2].flatMap((round) => mockSections(round, "reading", track)),
  );
  const mockPhrases = new Set(mocks.flatMap((s) => [...phrases(s.text)]));
  const mockPrompts = new Set(mocks.flatMap((s) => s.questions.map((q) => normalized(q.prompt))));
  for (const s of readingSets) {
    assert.equal(flatten(s).length, 13, s.title);
    // General notices start with a section heading in capitals.
    const body = s.paragraphs.map((p) => p.text.replace(/^[A-Z][A-Z ,'’-]+\.\s+/, ""));
    const length = words(body.join(" ")).length;
    if (wave43.has(s.id)) {
      assert.ok(length >= 690 && length <= 745, s.id + ": " + length + " words");
      assert.deepEqual(s.paragraphs.map(p => p.label), [..."ABCDEF"]);
      assert.deepEqual(new Set(readingFormatTags(s)), new Set(wave43.get(s.id)), s.id);
      assert.ok(s.ted.sentenceAudio);
      for (const q of flatten(s)) assert.match(q.paraphrase, /\p{Script=Han}/u, q.id);
      const claims = s.groups.find(g => g.title.startsWith("Identifying"));
      assert.deepEqual(new Set(claims.questions.map(q => q.answer)), new Set(claims.choices));
    } else if (wave39.has(s.id)) {
      const [min, max] = wave39.get(s.id);
      assert.ok(length >= min && s.wordCount <= max, s.id + " prose/total: " + length + "/" + s.wordCount);
      assert.deepEqual(s.paragraphs.map(p => p.label), [..."ABCDEF"]);
      assert.ok(s.groups.length >= 3 && s.groups.length <= 4);
      if (s.track === "general") assert.deepEqual(new Set(readingFormatTags(s)), new Set(["判断题", "段落定位", "填空"]));
      for (const q of flatten(s)) assert.match(q.paraphrase, /\p{Script=Han}/u, q.id);
    } else if (/^(ac-1[1-6]-|ted-r(?:[7-9]|1[0-2])-)/.test(s.id)) {
      assert.ok(length >= 690 && length <= 810, s.id + ": " + length + " words");
      assert.deepEqual(s.paragraphs.map(p => p.label), [..."ABCDEFG"]);
      assert.ok(s.groups.length >= 3 && s.groups.length <= 4);
      for (const q of flatten(s)) assert.match(q.paraphrase, /\p{Script=Han}/u, q.id);
    } else if (s.track === "academic")
      assert.ok(
        length >= 650 && length <= 850,
        s.title + " should contain a full-length original passage",
      );
    else
      assert.ok(
        length >= 450,
        s.title + " should offer substantial General Training material",
      );
    assert.equal(
      new Set(s.paragraphs.map((p) => p.label)).size,
      s.paragraphs.length,
    );
    for (const p of s.paragraphs) {
      for (const phrase of phrases(p.text))
        assert.ok(!mockPhrases.has(phrase), s.title + " repeats mock text: " + phrase);
    }
    for (const q of flatten(s))
      assert.ok(!mockPrompts.has(normalized(q.prompt)), q.id + " repeats a mock question");
  }
});

test("Passage estimates use the displayed word count, difficulty and question formats", () => {
  assert.ok(new Set(readingSets.map(s => s.minutes)).size >= 6);
  const mean = sets => sets.reduce((n, s) => n + s.minutes, 0) / sets.length;
  assert.ok(mean(readingsForTrack("general")) < mean(readingsForTrack("academic")));
  for (const set of readingSets) {
    assert.equal(set.wordCount, words(set.paragraphs.map(p => p.text).join(" ")).length);
    assert.equal(estimateReadingMinutes(set), set.minutes);
    assert.ok(Number.isInteger(set.minutes) && set.minutes >= 12 && set.minutes <= 24);
    const [low, high] = set.track === "general" ? [13, 15] : set.difficulty.startsWith("CET-4") ? [16, 18]
      : /^雅思 7/.test(set.difficulty) ? [21, 24] : [18, 20];
    assert.ok(set.minutes >= low && set.minutes <= high, set.id + ": " + set.minutes);
  }
  const sample = readingSets[0];
  const simple = { ...sample, groups: sample.groups.map(group => ({ ...group, title: "Sentence completion" })) };
  const complex = { ...sample, groups: sample.groups.map(group => ({ ...group, title: "Multiple choice" })) };
  assert.ok(estimateReadingMinutes(simple) < estimateReadingMinutes(complex));
});

test("Catalogue progress counts distinct completions and scores the most recent graded attempt per passage", () => {
  const [first, second] = readingSets;
  const attempts = {
    a: { readingSet: first.id, startedAt: "2026-01-01", completed: true, correct: 5, total: 13 },
    b: { readingSet: first.id, startedAt: "2026-01-02", completed: true, correct: 11, total: 13 },
    c: { readingSet: first.id, startedAt: "2026-01-03" },
    d: { labRoute: "reading/" + second.id, completed: true, correct: 7 },
    other: { readingSet: "unrelated", completed: true, correct: 13, total: 13 },
  };
  const progress = readingCatalogueProgress(attempts);
  assert.equal(progress.completed, 2);
  assert.equal(progress.accuracy, 69);
  assert.equal(progress.bySet.get(first.id).latest, attempts.c);
  assert.equal(progress.bySet.get(first.id).scored, attempts.b);
  assert.equal(readingCatalogueProgress({}).accuracy, null);
});

test("Each reading response has complete feedback and an exact highlight in its source paragraph", () => {
  const ids = new Set(),
    passages = new Set(),
    formats = new Set();
  for (const set of readingSets) {
    for (const g of set.groups) {
      if (g.title === "Matching headings") {
        assert.equal(new Set(g.questions.map(q => q.answer)).size, g.questions.length, set.id);
        assert.ok(g.choices.length > g.questions.length, set.id);
      }
      if (g.title === "Matching information") {
        assert.deepEqual(g.choices, set.paragraphs.map(p => p.label), set.id);
        assert.ok(g.questions.every(q => q.answer === q.paragraph), set.id);
      }
    }
    for (const paragraph of set.paragraphs) {
      assert.ok(!passages.has(paragraph.text));
      passages.add(paragraph.text);
    }
    for (const q of flatten(set)) {
      assert.ok(!ids.has(q.id));
      ids.add(q.id);
      formats.add(q.group.title);
      const paragraph = set.paragraphs.find((p) => p.label === q.paragraph);
      assert.ok(
        paragraph?.text.includes(q.evidence),
        q.id + " unavailable evidence",
      );
      assert.ok(
        q.evidence.trim().length >= 10 && /\p{Script=Han}/u.test(q.explanation) && q.paraphrase.trim(),
        q.id,
      );
      assert.ok(q.prompt.trim() && q.group.instruction.trim());
      assert.equal(evaluateReading(q, q.answer).correct, true, q.id);
      for (const alternative of q.alternatives || [])
        assert.equal(evaluateReading(q, alternative).correct, true, q.id);
      if (q.group.type === "text") {
        // Earlier passages allow an initial capital to differ. New keys are exact,
        // whole words in the highlighted quotation shown to the learner.
        const escaped = q.answer.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
        const sourcePhrase = "\\b" + escaped + "\\b";
        assert.match(paragraph.text, new RegExp(sourcePhrase, "i"), q.id);
        if (wave39.has(set.id) || wave43.has(set.id)) assert.match(q.evidence, new RegExp(sourcePhrase), q.id);
        for (const accepted of [q.answer, ...(q.alternatives || [])]) {
          const tokens = words(accepted);
          const numbers = q.group.allowNumber ? tokens.filter(t => /^\d+$/.test(t)).length : 0;
          assert.ok(numbers <= 1 && tokens.length - numbers <= q.group.maxWords, q.id + ": " + accepted);
        }
        const tooLong = [...Array(q.group.maxWords + 1)]
          .map(() => "additional")
          .join(" ");
        assert.deepEqual(evaluateReading(q, tooLong), {
          correct: false,
          reason: "超过题目限定词数",
        });
      } else {
        const options = q.choices || q.group.choices;
        assert.ok(options.includes(q.answer));
        assert.equal(options.length, new Set(options.map(normalized)).size, q.id);
        for (const wrong of options.filter((o) => o !== q.answer))
          assert.equal(evaluateReading(q, wrong).correct, false);
      }
      assert.equal(evaluateReading(q, "   ").correct, false);
    }
  }
  for (const format of [
    "Identifying information",
    "Identifying the writer's claims",
    "Matching information",
    "Matching headings",
    "Sentence completion",
    "Summary completion",
    "Multiple choice",
  ])
    assert.ok(formats.has(format), format);
});

test("Text entry accepts case and listed spelling variants; excessive words and different meanings are errors", () => {
  const first = flatten(readingSets[0]),
    q = first.find((q) => q.alternatives?.length);
  assert.equal(evaluateReading(q, "  ORGANIZED   VISITS  ").correct, true);
  assert.equal(evaluateReading(q, "visitors").correct, false);
  assert.equal(
    evaluateReading(q, "all organised visits").reason,
    "超过题目限定词数",
  );
  assert.equal(evaluateReading(first[0], "NOT GIVEN").correct, false);
});

test("Wave 39 completions enforce the word and number allowances stated to the learner", () => {
  const question = id => flatten(readingSets.find(s => s.id === id)).find(q => q.group.type === "text");
  const summary = question("ac-17-tidal-silt-harbours");
  assert.equal(summary.group.maxWords, 2);
  assert.match(summary.group.instruction, /NO MORE THAN TWO WORDS/);

  const workspace = question("gt-05-co-working-membership");
  assert.equal(workspace.group.maxWords, 1);
  assert.match(workspace.group.instruction, /ONE WORD AND\/OR A NUMBER/);
  assert.equal(evaluateReading(workspace, "room 4").reason, "选词或拼写需要复查");
  for (const response of ["two rooms", "4 5", "room 4 upstairs"])
    assert.equal(evaluateReading(workspace, response).reason, "超过题目限定词数");
  const handbook = question("gt-06-apprenticeship-handbook");
  assert.match(handbook.group.instruction, /ONE WORD ONLY/);
  assert.equal(evaluateReading(handbook, "room 4").reason, "超过题目限定词数");
});
