import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { build } from "esbuild";
import { parseFragment } from "parse5";
import nspell from "nspell";
import british from "dictionary-en-gb";
import american from "dictionary-en";
import { classifyQuestionType, computeQuestionTypeMastery, mountQuestionTypeMastery } from "../public/question-type-analytics.js";
import { createFocusAudio } from "../public/focus-audio.js";
import { restoreFocus, updateFocus } from "../public/study-toolbar-mount.js";
import { readingSets } from "../public/reading-lab.js";
import { listeningSets } from "../public/input-listening.js";
import { setIndex } from "../public/input-routes.js";
import { mockSections, mockKey } from "../public/mock-papers.js";
import { part1Items } from "../public/part1-drill-data.js";
import { essaySupport } from "../public/output-essay-topics.js";
import { countWords, writingBank } from "../public/output-content.js";
import { writingExamples } from "../public/output-examples.js";
import { annotateModelParagraph } from "../public/writing-diagnostics.js";
import { buildStudyIndex, searchStudyIndex } from "../public/study-toolbar.js";

const archive = JSON.parse(await readFile(new URL("../public/real-exams/cam12-a.json", import.meta.url)));
const pastPapers = Object.fromEntries(["reading", "listening"].map(skill =>
  ["pastpaper:cam12-a:" + archive.tests[0].number + ":" + skill, archive.tests[0][skill]]));
const catalogs = { readingSets, listeningSets, mockSections, pastPapers, part1Items };
const mastery = attempts => computeQuestionTypeMastery({ attempts }, catalogs);
const rows = result => [...result.reading, ...result.listening];
const marked = (text, correct) => ({ text, correct, submitted: true });

test("empty, draft, abandoned and score-only records never create question-type scores", () => {
  const empty = computeQuestionTypeMastery({}, {});
  assert.equal(empty.total, 0);
  assert.equal(empty.weakest, null);
  assert.equal(rows(empty).length, 8);
  for (const row of rows(empty)) {
    assert.equal(row.answered, 0);
    assert.equal(row.accuracy, null);
    assert.equal(row.status, "待练习");
    assert.match(row.href, /^#\//);
  }
  const attempts = {
    summary: { completed: true, correct: 36, graded: 40 },
    read: { readingSet: readingSets[0].id, completed: false, answers: { 0: { text: "TRUE" } } },
    listen: { labMode: "listening", labIndex: 0, completed: false, labAnswers: { 0: "water" } },
    drill: { part1Drill: true, sequence: [part1Items[0].id], answers: { 0: { text: "123" } } },
    "pastpaper:cam12-a:5:reading": { completed: false, responses: { 1: "TRUE" } },
  };
  assert.equal(mastery(attempts).total, 0);
});

test("the empty report invites practice, and an unavailable Cambridge paper never erases verified results", async t => {
  const retry = {};
  const host = { isConnected: true, innerHTML: "", querySelector() {
    return this.innerHTML.includes("data-qtype-retry") ? retry : null;
  } };
  mountQuestionTypeMastery(host, {});
  assert.match(host.innerHTML, /先完成 1 组阅读或听力训练，即可解锁题型诊断/);
  assert.doesNotMatch(host.innerHTML, /data-qtype-priority|<b>0%/);
  const index = JSON.parse(await readFile(new URL("../public/real-exams/index.json", import.meta.url)));
  let available = false, paperRequests = 0;
  t.mock.method(globalThis, "fetch", async url => {
    if (url.startsWith("/real-exams/index.json")) return Response.json(index);
    assert.match(url, /^\/real-exams\/cam12-a\.json/);
    paperRequests++;
    return available ? Response.json(archive) : new Response(null, { status: 503 });
  });
  mountQuestionTypeMastery(host, { attempts: {
    timed: { readingSet: readingSets[0].id, completed: true, answers: { 0: marked("TRUE", true) } },
    "pastpaper:cam12-a:5:reading": { completed: true, responses: { 1: archive.tests[0].reading.questions[0].answer } },
  } });
  await new Promise(resolve => setImmediate(resolve));
  assert.match(host.innerHTML, /当前统计仅含已核对的作答/);
  assert.match(host.innerHTML, /已答 1 题/);
  assert.doesNotMatch(host.innerHTML, /即可解锁题型诊断/);
  assert.equal(typeof retry.onclick, "function");
  available = true;
  await retry.onclick();
  assert.equal(paperRequests, 2);
  assert.doesNotMatch(host.innerHTML, /data-qtype-retry/);
  assert.match(host.innerHTML, /已答 2 题/);
});

test("question metadata identifies the response task even when several kinds share the same choice widget", () => {
  const [truth, matching, completion] = readingSets[0].groups;
  assert.equal(classifyQuestionType("reading", truth.questions[0], truth), "reading-truth");
  assert.equal(classifyQuestionType("reading", matching.questions[0], matching), "reading-matching");
  assert.equal(classifyQuestionType("reading", completion.questions[0], completion), "reading-completion");
  const market = listeningSets.find(s => s.id === "market-hall");
  for (const [index, bucket] of [[0, "completion"], [1, "choice"], [2, "matching"]])
    assert.equal(classifyQuestionType("listening", market.questions[index]), "listening-" + bucket);
  const questions = mockSections(2, "reading").flatMap(s => s.questions);
  for (const [index, bucket] of [[0, "truth"], [4, "completion"], [7, "choice"], [13, "matching"]])
    assert.equal(classifyQuestionType("reading", questions[index]), "reading-" + bucket);
  for (const [key, paper] of Object.entries(pastPapers)) {
    const skill = key.split(":").at(-1);
    for (const q of paper.questions) {
      const group = paper.groups.find(g => g.id === q.group);
      const types = { tfng: "truth", ynng: "truth", fill: "completion", choice: "choice", matching: "matching" };
      assert.equal(classifyQuestionType(skill, q, group), skill + "-" + types[q.type], key + " Q" + q.number);
    }
  }
});

test("mastery combines real timed reading, listening, completed mocks and graded items in a partial drill", () => {
  const set = readingSets[0], questions = set.groups.flatMap(g => g.questions);
  const labIndex = listeningSets.findIndex(s => s.id === "market-hall");
  const listens = listeningSets[labIndex].questions;
  const mock = mockSections(2, "listening").flatMap(s => s.questions);
  const attempts = {
    ["reading:" + set.id + ":1"]: { readingSet: set.id, completed: true, answers: {
      0: marked(questions[0].answer, true), 1: marked("other", false), 2: marked("", false),
      5: marked(questions[5].answer, true), 9: marked(questions[9].answer, true),
    } },
    listening: { labMode: "listening", labArea: "listening", labIndex, completed: true,
      labAnswers: { 0: listens[0].answer.toUpperCase(), 1: "other", 2: listens[2].answer, 3: "other" } },
    [mockKey(2, "listening")]: { round: 3, skill: "listening", mock: true, completed: true, answers: {
      10: marked(mock[10].answer, true), 11: marked(mock[11].answer, true), 14: marked("other", false) } },
    "part1:session": { part1Drill: true, part1Mode: "mixed", completed: false,
      sequence: part1Items.slice(0, 3).map(x => x.id), answers: { 0: marked(part1Items[0].answer, true),
        1: { text: "draft" } } },
  };
  const original = structuredClone(attempts);
  const result = mastery(attempts);
  assert.deepEqual(rows(result).map(r => [r.id, r.answered, r.correct, r.accuracy, r.status]), [
    ["reading-truth", 2, 1, 50, "薄弱"], ["reading-matching", 1, 1, 100, "优势"],
    ["reading-choice", 0, 0, null, "待练习"], ["reading-completion", 1, 1, 100, "优势"],
    ["listening-completion", 1, 1, 100, "优势"], ["listening-choice", 3, 2, 67, "稳固"],
    ["listening-matching", 3, 1, 33, "薄弱"], ["listening-part1", 1, 1, 100, "优势"],
  ]);
  assert.equal(result.total, 12);
  assert.equal(result.weakest.id, "listening-matching");
  assert.deepEqual(mastery(Object.fromEntries(Object.entries(attempts).reverse())), result);
  assert.deepEqual(attempts, original);
});

test("Cambridge unordered selections use the paper grader and submitted retries are counted once", () => {
  const key = "pastpaper:cam12-a:5:listening", paper = pastPapers[key];
  const answer = n => paper.questions[n - 1].answer;
  const result = mastery({ [key]: { completed: true, labRoute: "pastpapers/cam12-a/5/listening",
    responses: { 1: "wrong", 15: answer(16), 16: answer(15), 17: answer(17) },
    retryNumbers: [1], retrySubmitted: true, retryResponses: { 1: answer(1) },
    retryHistory: [{ at: "2026-01-01T00:10:00Z", numbers: [1], responses: { 1: answer(1) }, correctNumbers: [1] }],
  } });
  assert.equal(result.total, 5);
  assert.deepEqual(result.listening.slice(0, 3).map(r => [r.answered, r.correct]), [[2, 1], [2, 2], [1, 1]]);
});

test("each practice link opens the exact question type advertised", () => {
  for (const row of rows(mastery({}))) {
    const [, skill, unit, number] = row.href.split("/");
    if (skill === "dictation") {
      assert.equal(row.id, "listening-part1");
      assert.equal(unit, "part1");
      continue;
    }
    assert.match(number, /^q[1-9]\d*$/);
    const index = Number(number.slice(1)) - 1;
    if (skill === "reading") {
      const { q, g } = readingSets.find(s => s.id === unit).groups.flatMap(g => g.questions.map(q => ({ q, g })))[index];
      assert.equal(classifyQuestionType(skill, q, g), row.id);
    } else {
      const q = listeningSets[setIndex(skill, unit, listeningSets.length)].questions[index];
      assert.equal(classifyQuestionType(skill, q), row.id);
    }
  }
});

test("completed older rows can use the original reading and mock graders when no verdict was stored", () => {
  const set = readingSets[0], questions = mockSections(2, "reading", "general").flatMap(g => g.questions);
  const result = mastery({
    legacyReading: { labRoute: "reading/" + set.id, completed: true, answers: {
      0: { text: set.groups[0].questions[0].answer.toLowerCase() },
      1: marked(set.groups[0].questions[1].answer, false),
    } },
    [mockKey(2, "reading", "general")]: { completed: true, answers: Object.fromEntries(
      questions.map((q, n) => [n, { text: q.answer }])) },
  });
  assert.equal(result.total, 42);
  assert.equal(result.reading.reduce((n, row) => n + row.correct, 0), 41);
});

test("badge cutoffs and weakest rankings use exact fractions before display rounding", () => {
  const attempts = {};
  function record(group, correct, answered) {
    const set = readingSets[0], i = group === "truth" ? 0 : 5;
    for (let n = 0; n < answered; n++) attempts[group + n] = { readingSet: set.id, completed: true,
      answers: { [i]: marked(n < correct ? set.groups[group === "truth" ? 0 : 1].questions[0].answer : "other", n < correct) } };
  }
  record("truth", 13, 20);
  record("matching", 20, 31);
  const result = mastery(attempts);
  assert.deepEqual(result.reading.slice(0, 2).map(r => [r.accuracy, r.status]), [[65, "稳固"], [65, "薄弱"]]);
  assert.equal(result.weakest.id, "reading-matching");
  assert.equal(mastery({ one: { readingSet: readingSets[0].id, completed: true, answers:
    Object.fromEntries(Array.from({ length: 5 }, (_, i) => [i, marked(i < 4 ? readingSets[0].groups[0].questions[i].answer : "other", i < 4)])) } }).reading[0].status, "优势");
});

const essayIds = ["e-ai-classroom", "e-urban-parks-housing", "e-remote-early-career", "e-fast-fashion-waste"];
const spells = [nspell(british), nspell(american)];
const index = buildStudyIndex();
for (const id of essayIds) test(id + " has a complete bilingual response, exact four-colour anatomy and clean spelling", () => {
  const task = writingBank("all").find(t => t.id === id), support = essaySupport[id];
  const model = writingExamples.find(m => m.id === id);
  assert.ok(task && model && support, id);
  assert.equal(support.essayType, task.essayType);
  assert.equal(support.ideas.length, 2);
  for (const idea of support.ideas) {
    assert.match(idea.join(" "), /\p{Script=Han}/u);
    assert.match(idea.join(" "), /[A-Za-z]+\s+[A-Za-z]+/);
  }
  assert.equal(support.collocations.length, 4);
  assert.equal(new Set(support.collocations.map(([en]) => en)).size, 4);
  for (const [en, zh] of support.collocations) {
    assert.match(en, /[A-Za-z].* [A-Za-z]/);
    assert.match(zh, /\p{Script=Han}/u);
  }
  const fields = ["prompt", "overview", "weak", "issue", "strong", "annotation", "revision"];
  for (const field of fields) assert.ok(task[field]?.trim(), id + " " + field);
  assert.ok(searchStudyIndex(index, task.title).slice(0, 10).some(row => row.href === "#/writing/0/" + id));
  assert.equal(model.paras.length, 4);
  const words = countWords(model.paras.map(([p]) => p).join(" "));
  assert.ok(words >= 270 && words <= 315, id + " " + words + " words");
  const types = new Set(), lexicon = new Set();
  for (const [i, [source, note]] of model.paras.entries()) {
    assert.match(note, /\p{Script=Han}/u);
    const fragment = parseFragment(annotateModelParagraph(model, i));
    function textOf(node) {
      if (node.nodeName === "#text") return node.value;
      const text = node.childNodes.map(textOf).join("");
      const type = node.attrs?.find(a => a.name === "data-anatomy")?.value;
      if (type) {
        assert.ok(text && source.includes(text), id + " " + type);
        types.add(type);
        if (type === "lexical") lexicon.add(text.toLowerCase());
        if (type === "thesis") assert.equal(i, 0);
        if (type === "topic") assert.ok(i === 1 || i === 2);
      }
      return text;
    }
    assert.equal(textOf(fragment), source);
  }
  assert.deepEqual(types, new Set(["thesis", "topic", "cohesion", "lexical"]));
  for (const [en] of support.collocations) assert.ok(lexicon.has(en.toLowerCase()), id + " " + en);
  const copy = [...fields.map(f => task[f]), ...model.paras.flat(), ...support.ideas.flat(), ...support.collocations.flat()].join(" ");
  const tokens = new Set(copy.replaceAll("’", "'").match(/[A-Za-z]+(?:'[A-Za-z]+)*/g));
  assert.deepEqual([...tokens].filter(w => !spells.some(s => s.correct(w))), [], id + " US/UK nspell");
});

test("cold home and search have no static import path to the focus sound engine", async () => {
  const { metafile } = await build({ entryPoints: ["public/app.js"], bundle: true, write: false,
    format: "esm", metafile: true, splitting: true, outdir: "dist-test" });
  function staticImports(entry) {
    const seen = new Set([entry]);
    for (const file of seen)
      for (const edge of metafile.inputs[file]?.imports || [])
        if (edge.kind === "import-statement" && !edge.external) seen.add(edge.path);
    return seen;
  }
  for (const entry of ["public/app.js", "public/study-toolbar-mount.js", "public/study-toolbar.js"])
    assert.ok(!staticImports(entry).has("public/focus-audio.js"), entry);
  assert.ok(metafile.inputs["public/study-toolbar-mount.js"].imports.some(
    edge => edge.path === "public/focus-audio.js" && edge.kind === "dynamic-import"));
  assert.ok(!staticImports("public/app.js").has("public/question-type-analytics.js"));
});

test("all four focus presets preserve pause, resume and single completion accounting", () => {
  for (const duration of [15, 25, 45, 60]) {
    const state = restoreFocus({ duration });
    assert.equal(state.remainingMs, duration * 60000);
    const started = updateFocus(state, "start", 1000);
    const paused = updateFocus(started, "pause", 1300);
    assert.equal(paused.remainingMs, state.remainingMs - 300);
    const resumed = updateFocus(paused, "start", 5000);
    const ended = updateFocus(resumed, "tick", resumed.endsAt);
    assert.equal(ended.totalMinutes, duration);
    assert.deepEqual(updateFocus(ended, "tick", resumed.endsAt + 10), ended);
  }
});

test("all 40 reading passages and 20 IELTS listening sets resolve to their recorded task types", () => {
  const readingTypes = {
    "Identifying information": "truth", "Identifying the writer's claims": "truth",
    "Matching headings": "matching", "Matching information": "matching", "Multiple choice": "choice",
    "Sentence completion": "completion", "Summary completion": "completion",
  };
  assert.equal(readingSets.length, 40);
  for (const passage of readingSets) for (const group of passage.groups) for (const q of group.questions) {
    assert.equal(classifyQuestionType("reading", q, group), "reading-" + readingTypes[group.title], passage.id);
  }
  const listening = listeningSets.filter(s => !s.ted);
  assert.equal(listening.length, 20);
  const kinds = { gap: "completion", choice: "choice", match: "matching", map: "matching" };
  for (const set of listening) for (const q of set.questions) {
    assert.equal(classifyQuestionType("listening", q), "listening-" + kinds[q.kind], set.id + " " + q.prompt);
  }
});

test("Cambridge word-bank summaries, flow charts, sentence endings and written map labels follow their instructions", async () => {
  const directory = new URL("../public/real-exams/", import.meta.url);
  const seen = new Set();
  for (const file of (await readdir(directory)).filter(f => /^cam\d+-[ag]\.json$/.test(f))) {
    const { tests } = JSON.parse(await readFile(new URL(file, directory)));
    for (const paper of tests) for (const skill of ["reading", "listening"]) {
      const section = paper[skill];
      if (!section) continue;
      for (const q of section.questions) {
        const group = section.groups.find(g => g.id === q.group);
        const rule = [
          ["reading", "matching", /^Complete the summary using/i, "completion"],
          ["reading", "matching", /^Complete each sentence with the correct ending/i, "matching"],
          ["listening", "matching", /^Complete the flow[- ]chart/i, "completion"],
          ["listening", "fill", /^Label the rooms on the map/i, "matching"],
        ].find(([section, type, pattern]) => skill === section && q.type === type && pattern.test(group.instruction));
        if (!rule) continue;
        seen.add(String(rule[2]));
        assert.equal(classifyQuestionType(skill, q, group), skill + "-" + rule[3], file + " T" + paper.number + " Q" + q.number);
      }
    }
  }
  assert.equal(seen.size, 4);
});

function audioHarness() {
  const saved = new Map(), contexts = [], events = [];
  const storage = { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) };
  function param() {
    return { value: 0, targets: [],
      setTargetAtTime(value) { this.targets.push(value); },
      setValueAtTime(value) { this.value = value; }, exponentialRampToValueAtTime(value) { this.value = value; } };
  }
  function node() {
    return { frequency: param(), gain: param(), Q: param(),
      connect(next) { return next; }, disconnect() { this.disconnected = true; },
      start() { this.started = true; }, stop(when) { this.stopped = when ?? 0; } };
  }
  class Context {
    constructor() {
      this.state = "suspended"; this.sampleRate = 8000; this.currentTime = 0;
      this.destination = node(); this.sources = []; this.filters = []; this.gains = [];
      contexts.push(this);
    }
    async resume() { this.state = "running"; this.onstatechange?.(); }
    async close() { this.state = "closed"; }
    createGain() { const gain = node(); this.gains.push(gain); return gain; }
    createBiquadFilter() { const filter = node(); this.filters.push(filter); return filter; }
    createBuffer(_, length) { const pcm = new Float32Array(length); return { getChannelData: () => pcm }; }
    createBufferSource() { const source = node(); this.sources.push(source); return source; }
    createOscillator() { const osc = node(); this.sources.push(osc); return osc; }
  }
  return { contexts, saved, events, options: { storage, storageKey: "account-a", AudioContext: Context,
    onPlayingChange: value => events.push(value) } };
}

test("ambient preferences survive reloads and validate corrupt, out-of-range and unavailable storage", () => {
  const { options, saved, contexts } = audioHarness();
  const first = createFocusAudio(options);
  assert.deepEqual(first.config, { soundscape: "off", volume: 40, chime: false });
  first.configure({ soundscape: "library", volume: 51, chime: true });
  first.dispose();
  assert.deepEqual(createFocusAudio(options).config, { soundscape: "library", volume: 51, chime: true });
  assert.equal(createFocusAudio({ ...options, storageKey: "account-b" }).config.soundscape, "off");
  saved.set("account-a", "{");
  const repaired = createFocusAudio(options);
  assert.equal(repaired.config.soundscape, "off");
  repaired.configure({ soundscape: "unknown", volume: 501 });
  assert.equal(repaired.config.volume, 100);
  assert.equal(repaired.config.soundscape, "off");
  const unavailable = createFocusAudio({ ...options, AudioContext: null, storage: {
    getItem() { throw Error("disabled"); }, setItem() { throw Error("disabled"); },
  } });
  unavailable.configure({ soundscape: "rain", chime: true });
  unavailable.setRunning(true);
  unavailable.playCompletionChime();
  assert.equal(unavailable.playing, false);
  unavailable.dispose();
  assert.equal(contexts.length, 0);
});

test("ambient graphs start on demand, synthesize distinct sounds, ramp volume and release every source", () => {
  const { options, contexts, events } = audioHarness();
  const audio = createFocusAudio(options);
  audio.setRunning(true);
  assert.equal(contexts.length, 0);
  for (const scene of ["rain", "library", "waves"]) {
    const previous = contexts.at(-1);
    audio.configure({ soundscape: scene });
    const context = contexts.at(-1);
    assert.equal(context.state, "running");
    assert.equal(audio.playing, true);
    assert.ok(context.sources.every(source => source.started));
    assert.ok(context.sources[0].loop && context.sources[0].buffer.getChannelData(0).some(sample => Math.abs(sample) > .01));
    assert.ok(context.filters.some(filter => filter.type === "lowpass"));
    if (scene === "rain") assert.ok(context.filters.some(filter => filter.type === "bandpass"));
    if (scene === "waves") assert.ok(context.sources.some(source => source.frequency.value === .12));
    if (previous) assert.equal(previous.state, "closed");
  }
  const waves = contexts.at(-1), before = waves.gains[0].gain.targets.at(-1);
  audio.configure({ volume: 22 });
  assert.equal(contexts.at(-1), waves);
  assert.ok(waves.gains[0].gain.targets.at(-1) < before);
  audio.configure({ volume: 0 });
  assert.equal(waves.state, "closed");
  assert.equal(audio.playing, false);
  audio.configure({ volume: 55 });
  audio.setRunning(false);
  assert.equal(contexts.at(-1).state, "closed");
  audio.setRunning(true);
  audio.configure({ soundscape: "off" });
  assert.equal(contexts.at(-1).state, "closed");
  audio.configure({ soundscape: "rain" });
  audio.dispose();
  assert.equal(audio.playing, false);
  assert.ok(contexts.every(c => c.state === "closed" && c.sources.every(s => s.disconnected && s.stopped === 0)));
  assert.deepEqual([...new Set(events)], [true, false]);
});

test("the optional bell has finite harmonic envelopes and closes its context after the last note", () => {
  const { options, contexts } = audioHarness();
  const audio = createFocusAudio(options);
  audio.playCompletionChime();
  assert.equal(contexts.length, 0);
  audio.configure({ chime: true });
  audio.playCompletionChime();
  const bell = contexts.at(-1);
  assert.deepEqual(bell.sources.map(n => n.frequency.value), [523.25, 1046.5, 1569.75]);
  assert.ok(bell.sources.every(n => n.started && n.stopped > 0 && n.stopped <= 2));
  bell.sources.find(n => n.onended).onended();
  assert.equal(bell.state, "closed");
  audio.configure({ volume: 0 });
  audio.playCompletionChime();
  assert.equal(contexts.length, 1);
});
