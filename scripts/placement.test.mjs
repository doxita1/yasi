import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { placementPassage, placementQuestions, placementSections } from "../public/placement-data.js";
import { scorePlacement } from "../public/placement-engine.js";
import { skillRadar, studyHeatmap } from "../public/report-analytics.js";
import { listeningSets } from "../public/input-listening.js";
import { lexisModules } from "../public/input-lexis.js";
import { canonicalInputUnit } from "../public/input-routes.js";
import { cet4GrammarUnits } from "../public/cet4-grammar.js";
import { readingSets } from "../public/reading-lab.js";
import { units as materials } from "../public/material-lessons.js";
import { fixture } from "../server/test-fixture.mjs";

const answers = {
  v1: "conduct",
  v2: "Repeated rises and falls",
  v3: "Further evidence in support of the findings",
  v4: "Even the most favourable interpretation gives a weak link.",
  g1: "includes",
  g2: "which",
  g3: "Sealed",
  g4: "Not until the records were digitised did the discrepancy become apparent.",
  r1: "False — the cards moved while the books stayed in place.",
  r2: "Not Given — the parents’ share of borrowers is unknown.",
  r3: "The same title remained available to the next visitor.",
  r4: "Taken together, the novels were borrowed more often when shown with extracts.",
  l1: "September",
  l2: "The returned bike is inspected.",
  l3: "They combined trips they would usually make separately.",
  l4: "Their accounts all derived from a single source.",
};
const correctAnswers = Object.fromEntries(placementQuestions.map(q => [q.id, q.options.indexOf(answers[q.id])]));
const noon = day => new Date(day + "T12:00:00");
const now = noon("2028-03-01");

test("sixteen distinct graded items match the audited answer key and reading evidence", () => {
  assert.deepEqual(placementSections.map(s => s.id), ["vocabulary", "grammar", "reading", "listening"]);
  assert.deepEqual(placementQuestions.map(q => q.id).sort(), Object.keys(answers).sort());
  for (const { id } of placementSections) {
    assert.deepEqual(placementQuestions.filter(q => q.section === id).map(q => q.band), [5, 6, 6.5, 7.5]);
  }
  const reading = placementQuestions.filter(q => q.section === "reading");
  assert.deepEqual(reading.map(q => q.kind), ["tfng", "tfng", "choice", "choice"]);
  assert.ok(placementPassage.split(/\s+/).length >= 220 && placementPassage.split(/\s+/).length <= 260);
  const sentences = placementPassage.split(/(?<=[.!?])\s+/);
  for (const q of placementQuestions) {
    assert.ok(q.prompt.trim() && q.evidence.trim(), q.id);
    assert.equal(q.options.length, 4, q.id);
    assert.equal(new Set(q.options.map(o => o.trim())).size, 4, q.id);
    assert.ok(q.options.every(o => typeof o === "string" && o.trim()), q.id);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, q.id);
    assert.equal(q.options[q.answer], answers[q.id], q.id);
    assert.match(q.explanation, /\p{Script=Han}/u, q.id);
    if (q.section === "reading") assert.ok(sentences.includes(q.evidence), q.id);
    if (q.kind === "tfng") {
      assert.deepEqual(new Set(q.options.map(o => o.split(" — ")[0])), new Set(["True", "False", "Not Given"]));
    }
  }
});

test("listening uses exactly the decoded source files, canonical transcript turns and cue boundaries", () => {
  // SHA-256 pins the specific MP3s whose selected cue ranges were independently
  // transcribed with Whisper base.en. Re-audit the spoken words if a file changes.
  const recordings = {
    homestay: "05bd4d0b2c47bf7f37ee26ca9b31580773a15d5b7dfaaca6967885e4afe4d280",
    "cycle-hire": "3aed2c05f8f5cf7481d1e5b5394c5aee607b3fb7473462583c344e2b8851956f",
    commuter: "8f116079291d2e13a795f4babeb0adbaf4c12576991e9592bb8e7402d7c3c9ea",
    "street-names": "3acb16970f6aa474749e330fad4ae41a9eb2a9029a0b904587a5361f48ccf66a",
  };
  const marks = JSON.parse(readFileSync(new URL("../public/input-audio/marks.json", import.meta.url), "utf8"));
  const clips = placementQuestions.filter(q => q.section === "listening");
  assert.deepEqual(clips.map(q => q.sourceId).sort(), Object.keys(recordings).sort());
  for (const q of clips) {
    const source = listeningSets.find(s => s.id === q.sourceId);
    assert.equal(q.audio, "/input-audio/" + source.id + ".mp3");
    const bytes = readFileSync(new URL("../public" + q.audio, import.meta.url));
    assert.ok(bytes.length > 1024, q.audio);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), recordings[source.id], q.audio);
    assert.equal(q.transcript, source.turns[q.sourceTurn][1], q.id);
    assert.ok(q.transcript.split(/(?<=[.!?])\s+/).includes(q.evidence), q.id);
    const timing = marks[source.id];
    assert.equal(q.start, timing.marks[q.sourceTurn]);
    assert.equal(q.end, timing.marks[q.sourceTurn + 1] ?? timing.duration);
    assert.ok(q.end > q.start && q.end <= timing.duration);
  }
});

const practiceRoutes = new Set([
  ...lexisModules.map((_, i) => "#/lexis/" + canonicalInputUnit("lexis", i)),
  ...listeningSets.map((_, i) => "#/listening/" + canonicalInputUnit("listening", i)),
  ...cet4GrammarUnits.map(unit => "#/accuracy/" + unit.id),
  ...materials.map(unit => "#/materials/" + unit.id),
  ...readingSets.map(set => "#/reading/" + set.id),
]);

test("every additional correct answer strictly improves the weighted score and never lowers the displayed half-band", () => {
  // All 65,536 possible correctness patterns and all single-answer improvements.
  // Seventeen correct-count levels share seven displayed half-bands.
  const patternCount = 2 ** placementQuestions.length;
  const weighted = new Float64Array(patternCount);
  const bands = new Float64Array(patternCount);
  const seen = new Set();
  const scores = {};
  const weights = { 5: 100, 6: 104, 6.5: 106, 7.5: 110 };
  const totalWeight = placementQuestions.reduce((sum, q) => sum + weights[q.band], 0);
  const ranges = Array.from({ length: placementQuestions.length + 1 }, () => ({ min: Infinity, max: -Infinity }));
  for (let mask = 0; mask < patternCount; mask++) {
    let expectedWeight = 0, count = 0;
    for (const [i, q] of placementQuestions.entries()) {
      const correct = mask & (1 << i);
      scores[q.id] = correct ? correctAnswers[q.id] : (correctAnswers[q.id] + 1) % 4;
      if (correct) {
        expectedWeight += weights[q.band];
        count++;
      }
    }
    const result = scorePlacement(scores);
    weighted[mask] = result.weightedAccuracy;
    bands[mask] = result.estimatedBand;
    assert.equal(result.correct, count);
    assert.equal(result.weightedAccuracy, expectedWeight / totalWeight);
    ranges[count].min = Math.min(ranges[count].min, result.weightedAccuracy);
    ranges[count].max = Math.max(ranges[count].max, result.weightedAccuracy);
    assert.equal(result.recommendation.targetBand, Math.min(7.5, Math.max(6, result.estimatedBand + 1)));
    assert.ok(practiceRoutes.has(result.recommendation.route), result.recommendation.route);
    assert.ok(result.recommendation.dailyMinutes > 0);
    seen.add(result.estimatedBand);
    for (let i = 0; i < placementQuestions.length; i++) {
      const bit = 1 << i;
      if (!(mask & bit)) continue;
      assert.ok(weighted[mask] > weighted[mask ^ bit]);
      assert.ok(bands[mask] >= bands[mask ^ bit]);
    }
  }
  for (let count = 1; count < ranges.length; count++) {
    assert.ok(ranges[count].min > ranges[count - 1].max, count + " correct must beat every lower raw score");
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), [4.5, 5, 5.5, 6, 6.5, 7, 7.5]);
  assert.equal(bands[0], 4.5);
  assert.equal(bands.at(-1), 7.5);
});

test("partial answers give evidence only for measured skills, and the weakest skill gets a live practice route", () => {
  const partial = { v1: correctAnswers.v1, g2: -1, r1: "0", l1: 22 };
  const before = structuredClone(partial);
  const result = scorePlacement(partial);
  assert.deepEqual(scorePlacement(partial), result);
  assert.deepEqual(partial, before);
  assert.equal(result.answered, 1);
  assert.equal(result.correct, 1);
  assert.deepEqual(result.sections.vocabulary, { answered: 1, correct: 1, accuracy: 100, total: 4 });
  assert.equal(result.sections.grammar.answered, 0);
  assert.equal(result.sections.reading.answered, 0);
  assert.equal(result.sections.listening.answered, 0);
  for (const { id } of placementSections) {
    const missed = { ...correctAnswers };
    for (const q of placementQuestions.filter(q => q.section === id)) missed[q.id] = (q.answer + 1) % 4;
    const score = scorePlacement(missed);
    assert.equal(score.recommendation.skill, id);
    assert.equal(score.sections[id].accuracy, 0);
    assert.ok(practiceRoutes.has(score.recommendation.route));
  }
});

function snapshot(day, choices) {
  const ended = noon(day);
  return { ...scorePlacement(choices), answers: choices, completed: true, completedAt: ended.toISOString(), timestamp: +ended };
}

test("radar distinguishes missing, partially measured, objectively scored and ungraded completed skills", () => {
  const empty = skillRadar({}, now);
  assert.deepEqual(empty.map(s => s.id), ["listening", "reading", "writing", "speaking", "vocabulary", "grammar"]);
  assert.ok(empty.every(s => s.source === "none" && s.value === null && !s.attempts && !s.total));
  const placement = snapshot("2028-02-28", { v1: correctAnswers.v1, v2: 0, r1: correctAnswers.r1, l1: 0 });
  const store = { attempts: {
    "placement:latest": placement,
    ["placement:" + placement.timestamp]: placement,
    "pastpaper:cam5-a:1:reading": {
      labRoute: "pastpapers/cam5-a/1/reading", completed: true, score: 20, total: 40,
      completedAt: "2028-02-28", retryHistory: [{ at: "2028-02-29", numbers: [3, 5], score: 1 }],
    },
    listening: {
      labArea: "listening", completed: true, graded: 4, correct: 3,
      retries: [{ completedAt: "2028-03-01", answers: { 0: { submitted: true, correct: false } } }],
    },
    writing: { labArea: "writing", completed: true, completedAt: "2028-02-29" },
    speaking: { labArea: "speaking", completed: false, graded: 4, correct: 4 },
    future: { labArea: "grammar", completed: true, completedAt: "2028-03-02", correct: 3, graded: 3 },
  } };
  const before = structuredClone(store);
  const rows = skillRadar(store, now);
  assert.deepEqual(rows.map(s => [s.id, s.source, s.value, s.total]), [
    ["listening", "module", 60, 5], ["reading", "module", 50, 42], ["writing", "unscored", null, 0],
    ["speaking", "none", null, 0], ["vocabulary", "placement", 50, 2], ["grammar", "none", null, 0],
  ]);
  assert.equal(rows[4].sectionSize, 4);
  assert.equal(rows[0].attempts, 2);
  assert.equal(rows[1].attempts, 2);
  assert.deepEqual(before, store);
});

test("the heatmap uses 84 consecutive local dates and no invented study activity", () => {
  const empty = studyHeatmap({}, now);
  assert.equal(empty.days.length, 84);
  assert.equal(empty.days[0].date, "2027-12-09");
  assert.equal(empty.days.at(-1).date, "2028-03-01");
  assert.equal(new Set(empty.days.map(d => d.date)).size, 84);
  assert.deepEqual([empty.activeDays, empty.streak, empty.totalRecords], [0, 0, 0]);
  assert.ok(empty.days.every(d => !d.level && !d.items && !d.focusMinutes));
  const latest = snapshot("2028-02-29", correctAnswers);
  const old = snapshot("2028-02-28", {});
  const state = {
    attempts: {
      ["placement:" + old.timestamp]: old,
      ["placement:" + latest.timestamp]: latest,
      "placement:latest": latest,
      first: { completed: true, completedAt: "2027-12-09" },
      beforeWindow: { completed: true, completedAt: "2027-12-08" },
      future: { completed: true, completedAt: "2028-03-02" },
      legacy: { completed: true, timestamp: +noon("2028-02-27") },
      missingDate: { completed: true, updatedAt: now.toISOString() },
      unfinished: { completed: false, updatedAt: now.toISOString() },
      invalid: { completed: true, completedAt: "2028-02-30" },
      lesson: { completed: true, completedAt: "2028-02-29", retries: [
        { completedAt: now.toISOString() }, { completedAt: "2028-03-02" }, {},
      ] },
      paper: { completed: true, completedAt: "2028-02-28", retryHistory: [{ at: "2028-02-29", numbers: [1, 3], score: 1 }] },
    },
    focusSessions: {
      a: { endsAt: +now - 7000, minutes: 25 },
      b: { endsAt: +now - 1000, minutes: 35 },
      c: { endsAt: +noon("2028-02-28"), minutes: 15 },
      future: { endsAt: +now + 1000, minutes: 5 },
      invalid: { endsAt: +now, minutes: -5 },
    },
  };
  const before = structuredClone(state);
  const result = studyHeatmap(state, now);
  assert.deepEqual(result.days.filter(d => d.level).map(d => [d.date, d.items, d.focusMinutes, d.level]), [
    ["2027-12-09", 1, 0, 1],
    ["2028-02-27", 1, 0, 1],
    ["2028-02-28", 2, 15, 2],
    ["2028-02-29", 3, 0, 3],
    ["2028-03-01", 1, 60, 4],
  ]);
  assert.deepEqual([result.activeDays, result.streak, result.totalRecords], [5, 4, 11]);
  const focusOnly = { focusSessions: { today: { endsAt: +now, minutes: 10 } } };
  assert.equal(studyHeatmap(focusOnly, noon("2028-03-02")).streak, 1);
  assert.equal(studyHeatmap(focusOnly, noon("2028-03-03")).streak, 0);
  assert.deepEqual(state, before);
});

test("out-of-order cloud writes keep the newest complete placement and both independent histories", async t => {
  const { sql, call } = fixture();
  t.after(() => sql.close());
  const old = snapshot("2028-02-28", correctAnswers);
  const latest = snapshot("2028-02-29", { v1: correctAnswers.v1, g2: 3 });
  async function put(key, value, expected) {
    const response = await call("progress/" + encodeURIComponent("attempt.placement:" + key), "PUT", { value });
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).value, expected);
  }
  await put(old.timestamp, old, old);
  await put("latest", old, old);
  await put(latest.timestamp, latest, latest);
  await put("latest", latest, latest);
  await put("latest", old, latest);
  await put("latest", latest, latest);
  const { progress } = await (await call("state")).json();
  assert.deepEqual(progress["attempt.placement:latest"], latest);
  assert.deepEqual(progress["attempt.placement:" + old.timestamp], old);
  assert.deepEqual(progress["attempt.placement:" + latest.timestamp], latest);
});
