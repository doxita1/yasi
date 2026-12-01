import assert from "node:assert/strict";
import test from "node:test";
import dictionaryEn from "dictionary-en";
import dictionaryGb from "dictionary-en-gb";
import nspell from "nspell";
import { bank } from "../public/core-word-bank.js";
import { grammarCategories, grammarPatterns } from "../public/grammar-cheatsheet.js";
import { buildMockCertificate } from "../public/mock-certificate.js";
import { mockKey } from "../public/mock-papers.js";
import { readingSets } from "../public/reading-lab.js";
import { buildMockPosterData, buildReportPosterData, posterStyleForTheme } from "../public/share-poster.js";
import { THEME_LABELS } from "../public/theme.js";
import { objectiveSubmission } from "./mock-attempt-fixture.mjs";

const now = new Date(2025, 9, 13, 23, 59);
const at = new Date(2025, 9, 13, 12).toISOString();
const submitted = { completed: true, completedAt: at };

test("all eight appearances select their matching poster style", () => {
  for (const theme of Object.keys(THEME_LABELS)) {
    const expected = ["miku", "miku-night"].includes(theme) ? theme : "academy";
    assert.equal(posterStyleForTheme(theme), expected, theme);
  }
  assert.equal(posterStyleForTheme(undefined), "academy");
});

test("an empty check-in contains only measured evidence and distinguishes a target from a score", () => {
  const report = buildReportPosterData({}, { now });
  assert.equal(report.mode, "report");
  assert.equal(report.displayName, "拾阶学习者");
  assert.equal(report.date, "2025-10-13");
  assert.equal(report.band, null);
  assert.equal(report.bandSource, null);
  for (const key of ["activeDays", "streak", "masteredWords", "practisedWords", "completedReadings", "completedMocks", "unlockedMilestones"])
    assert.equal(report[key], 0, key);
  assert.equal(report.totalMilestones, 8);
  assert.deepEqual(report.skills.map(({ id }) => id), ["listening", "reading", "writing", "speaking", "vocabulary", "grammar"]);
  assert.ok(report.skills.every(skill => skill.value === null));
  for (const placement of [undefined, { completed: false, answered: 20, estimatedBand: 7.5 },
    { ...submitted, answered: 0, total: 20, estimatedBand: 4.5 }]) {
    const store = { attempts: { "placement:latest": placement }, profile: { targetBand: "7.0" } };
    const result = buildReportPosterData(store, { now });
    assert.deepEqual([result.bandSource, result.band], ["target", 7]);
  }
  for (const targetBand of [null, "", "   ", 0, 10, "unavailable"]) {
    const result = buildReportPosterData({ profile: { targetBand } }, { now });
    assert.deepEqual([result.bandSource, result.band], [null, null]);
  }
});

test("study check-ins count distinct work beyond badge thresholds and preserve partial placement evidence", () => {
  const words = bank.slice(0, 103);
  const review = Object.fromEntries(words.map((word, i) => [word.reviewKey, {
    blockId: "vocab", word: word.term,
    corePractice: { at, total: 1, misses: 0, open: [], skills: i < 11 ? { recall: { right: 1 } } : {} },
  }]));
  const attempts = Object.fromEntries(readingSets.slice(0, 7).map(set => ["reading:" + set.id + ":1", {
    ...submitted, readingSet: set.id, labRoute: "reading/" + set.id,
    answers: { 0: { text: "answer", submitted: true, correct: false } }, correct: 0, graded: 13,
  }]));
  const first = Object.keys(attempts)[0];
  attempts[first + ":retry"] = { ...attempts[first] };
  attempts["placement:latest"] = { ...submitted, answered: 12, total: 20, estimatedBand: 6,
    sections: { grammar: { answered: 4, correct: 3, total: 5 } } };
  attempts["mock:2:academic:writing"] = { completed: false };
  const focusSessions = Object.fromEntries([11, 12].map(day => {
    const endsAt = new Date(2025, 9, day, 12).valueOf();
    return [endsAt, { endsAt, minutes: 25 }];
  }));
  const store = { profile: { targetBand: 8 }, attempts, review, focusSessions };
  const before = structuredClone(store);
  const report = buildReportPosterData(store, { now, displayName: "林青" });
  assert.equal(report.displayName, "林青");
  assert.deepEqual([report.bandSource, report.band, report.partial], ["estimated", 6, true]);
  assert.deepEqual([report.activeDays, report.streak], [3, 3]);
  assert.deepEqual([report.masteredWords, report.practisedWords, report.completedReadings, report.completedMocks], [11, 103, 7, 0]);
  assert.deepEqual([report.unlockedMilestones, report.totalMilestones], [4, 8]);
  assert.equal(report.skills.find(s => s.id === "grammar").value, 75);
  assert.equal(report.skills.find(s => s.id === "reading").value, 0);
  assert.equal(report.skills.find(s => s.id === "speaking").value, null);
  assert.deepEqual(store, before);
});

test("a complete mock on the study poster requires all four subjects from a compatible round and track", () => {
  const full = Object.fromEntries(["listening", "reading"].map(s => objectiveSubmission(s, i => i < 32, 0, "general")));
  const writing = mockKey(0, "writing", "general");
  const productive = { ...submitted, mock: true, answers: { 0: { text: "An answer", submitted: true } } };
  full[mockKey(0, "writing", "academic")] = productive;
  full[mockKey(0, "speaking", "general")] = productive;
  const count = () => buildReportPosterData({ attempts: full }, { now }).completedMocks;
  assert.equal(count(), 0);
  full[writing] = { ...productive, completed: false };
  assert.equal(count(), 0);
  full[writing] = productive;
  assert.equal(count(), 1);
});

test("mock posters distinguish an absent score, a real zero and a legacy score with no question detail", () => {
  const empty = buildMockPosterData(null, { now });
  assert.equal(empty.mode, "mock");
  for (const field of ["round", "track", "listening", "reading", "band", "strongest", "weakest"])
    assert.equal(empty[field], null, field);
  const [key, attempt] = objectiveSubmission("reading", () => false, 0, "general");
  delete attempt.answers;
  const result = buildMockPosterData(buildMockCertificate({ [key]: attempt }, 0, "general"), { now });
  assert.deepEqual([result.round, result.track, result.listening, result.reading, result.band], [1, "general", null, 0, null]);
  assert.deepEqual([result.strongest, result.weakest], [null, null]);
  assert.deepEqual([result.writing, result.speaking], ["未交卷", "未交卷"]);
});

test("mock posters carry the selected TRF's two real bands, work status and question-type results", () => {
  const attempts = Object.fromEntries([
    objectiveSubmission("listening", (_, q) => q.kind !== "matching"),
    objectiveSubmission("reading", i => i < 30, 2, "general"),
    objectiveSubmission("reading", () => true, 2, "academic"),
  ]);
  attempts[mockKey(2, "writing", "general")] = { ...submitted, answers: { 0: { text: "A response." } } };
  attempts[mockKey(2, "speaking", "general")] = { completed: false, startedAt: at };
  const trf = buildMockCertificate(attempts, 2, "general");
  const poster = buildMockPosterData(trf, { now, displayName: "Mira" });
  assert.deepEqual([poster.displayName, poster.round, poster.track, poster.listening, poster.reading, poster.band],
    ["Mira", 3, "general", 7.5, 6, 7]);
  assert.deepEqual([poster.writing, poster.speaking], ["已交卷", "作答中"]);
  assert.ok(trf.breakdown.some(row => row.type === poster.strongest.type && row.correct === poster.strongest.correct));
  assert.equal(poster.strongest.percent, Math.max(...trf.breakdown.map(row => row.percent)));
  assert.equal(poster.weakest.type, trf.weakest.type);
});

test("perfect question-type results do not invent a weakness", () => {
  const attempts = Object.fromEntries([objectiveSubmission("reading", () => true, 1, "academic")]);
  const poster = buildMockPosterData(buildMockCertificate(attempts, 1, "academic"));
  assert.equal(poster.reading, 9);
  assert.equal(poster.band, null);
  assert.equal(poster.strongest.percent, 100);
  assert.equal(poster.weakest, null);
});

test("the grammar reference has twelve distinct, highlighted worked examples across the four requested filters", () => {
  assert.deepEqual(grammarCategories.map(c => c.label), ["强调与倒装", "从句与精简", "让步与对比", "学术客观表达"]);
  const categories = new Set(grammarCategories.map(c => c.id));
  assert.equal(categories.size, 4);
  assert.deepEqual(new Set(grammarPatterns.map(p => p.category)), categories);
  assert.equal(grammarPatterns.length, 12);
  assert.deepEqual(new Set(grammarPatterns.map(p => p.id)), new Set([
    "negative-inversion", "not-until", "participle-clause", "relative-clause", "it-cleft", "what-clause",
    "whereas-contrast", "compact-concession", "conditional-inversion", "impersonal-evaluation",
    "passive-process", "dash-appositive",
  ]));
  for (const p of grammarPatterns) {
    for (const field of ["id", "title", "formula", "basic", "upgraded", "scene"])
      assert.ok(p[field]?.trim(), p.id + " " + field);
    assert.match(p.basic, /[.!?]$/, p.id);
    assert.match(p.upgraded, /[.!?]$/, p.id);
    assert.notEqual(p.basic, p.upgraded);
    assert.ok(["Task 1 流程", "Task 2 论证", "阅读长难句"].includes(p.scene), p.id);
    assert.ok(p.highlights.length && p.highlights.every(part => part.length && p.upgraded.includes(part)), p.id);
  }
});

test("every English word shown or copied by the twelve grammar cards passes nspell", () => {
  const dictionaries = [nspell(dictionaryEn), nspell(dictionaryGb)];
  const typos = [];
  for (const pattern of grammarPatterns) {
    for (const [field, value] of Object.entries(pattern)) {
      if (field === "id" || field === "category") continue;
      for (const line of [value].flat()) {
        for (const [token] of line.matchAll(/\p{Script=Latin}+(?:['’]\p{Script=Latin}+)*/gu)) {
          if (!dictionaries.some(dict => dict.correct(token.replaceAll("’", "'"))))
            typos.push(pattern.id + " / " + field + " / " + token);
        }
      }
    }
  }
  assert.deepEqual(typos, []);
});
