import assert from "node:assert/strict";
import test from "node:test";
import { bank } from "../public/core-word-bank.js";
import { getState, saveReview } from "../public/sync.js";
import { fixture } from "../server/test-fixture.mjs";
import { rawScoreToBand } from "../public/guide-data.js";
import { evaluateMilestones } from "../public/milestones.js";
import { collectMistakes, filterMistakes, mistakeCategory } from "../public/mistake-data.js";
import { buildMockCertificate, mockCertificateSummary } from "../public/mock-certificate.js";
import { mockKey } from "../public/mocks.js";
import { readingSets } from "../public/reading-lab.js";
import { objectiveSubmission } from "./mock-attempt-fixture.mjs";

const now = new Date(2026, 1, 18, 12);
const at = new Date(2025, 9, 13, 12).toISOString();
const submitted = { completed: true, completedAt: at };
const routes = ["placement", "words", "plan", "words", "reading", "listening", "writing", "mocks"];
const badges = store => Object.fromEntries(evaluateMilestones(store, now).map(row => [row.id, row]));

function readings(count) {
  return Object.fromEntries(readingSets.slice(0, count).map(set => {
    const questions = set.groups.flatMap(group => group.questions);
    return ["reading:" + set.id + ":1", {
      ...submitted, readingSet: set.id, labRoute: "reading/" + set.id, correct: 0, total: questions.length, graded: questions.length,
      answers: Object.fromEntries(questions.map((_, i) => [i, { text: "wrong", submitted: true, correct: false }])),
    }];
  }));
}
function reviewedWords(count) {
  return Object.fromEntries(bank.slice(0, count).map(word => [word.reviewKey, {
    blockId: "vocab", word: word.term, flashcard: { at, rating: "good", streak: 1 },
    corePractice: { at, total: 1, misses: 0, open: [] },
  }]));
}
function focused(...dates) {
  return Object.fromEntries(dates.map(date => {
    const endsAt = new Date(2025, 9, date, 12).valueOf();
    return [endsAt, { endsAt, minutes: 25 }];
  }));
}
function blind(count) {
  return { sentenceCount: 22, sentences: Object.fromEntries(Array.from({ length: count }, (_, i) =>
    [i, { typed: "library", matched: 1, totalRefWords: 6, updatedAt: at }])) };
}

test("eight milestones start locked, have valid studio links, and ignore autosaves and empty work", () => {
  const empty = evaluateMilestones({}, now);
  assert.deepEqual(empty.map(row => row.href), routes.map(route => "#/" + route));
  assert.deepEqual(empty.map(row => row.title), ["定级启程", "闪卡初成", "三日连胜", "百词筑基", "精读五篇", "精听磨耳", "二稿打磨", "考场实战"]);
  assert.ok(empty.every(row => !row.unlocked && row.current === 0));
  const store = {
    attempts: {
      "placement:latest": { ...submitted, answered: 0, total: 20 },
      "flashcard-round:open": { flashcardRound: true, completed: false, wordCount: 2 },
      "lab:writing:0:w1": { outputMode: "writing", draft: "second", completed: false },
      "mock:1:shared:listening": { mock: true, completed: false, correct: 32, graded: 40 },
      "blind:listening/1": { sentenceCount: 2, sentences: { 0: { typed: "", matched: 0, totalRefWords: 4 } } },
    },
    review: { [bank[0].reviewKey]: { savedPaperWord: true, word: bank[0].term, due: at } },
  };
  assert.ok(Object.values(badges(store)).every(row => !row.unlocked));
});

test("partial milestone counts deduplicate repeated passages, words and focus dates", () => {
  const attempts = readings(2);
  const first = Object.keys(attempts)[0];
  const store = { attempts: { ...attempts, [first + "-retry"]: { ...attempts[first] },
    "blind:listening/1": blind(4) }, review: reviewedWords(7), focusSessions: focused(12, 13) };
  const actual = badges(store);
  for (const [id, current, target] of [["reading", 2, 5], ["streak", 2, 3], ["core-words", 7, 100],
    ["flashcards", 7, 15], ["listening", 4, 10]]) {
    assert.deepEqual([actual[id].current, actual[id].target, actual[id].unlocked], [current, target, false], id);
  }
  const before = structuredClone(store);
  assert.deepEqual(badges(store), actual);
  assert.deepEqual(store, before);
});

test("all milestones unlock from completed work, retaining a historical three-day streak", () => {
  const attempts = { ...readings(5), ...Object.fromEntries([objectiveSubmission("listening", i => i < 22)]),
    "placement:latest": { ...submitted, answered: 20, total: 20, timestamp: +new Date(at) },
    "blind:listening/1": blind(10),
    "lab:writing:0:essay": { ...submitted, outputMode: "writing", labRoute: "writing/0/essay" } };
  const actual = badges({ attempts, review: reviewedWords(100), focusSessions: focused(11, 12, 13) });
  assert.deepEqual(Object.values(actual).filter(row => !row.unlocked).map(row => row.id), []);
});

test("short flashcard rounds and three different listening sets qualify independently", () => {
  const attempts = { "flashcard-round:one": { ...submitted, flashcardRound: true, wordCount: 2 } };
  for (let i = 0; i < 3; i++) attempts["input:listening:" + i + ":1"] = {
    ...submitted, labArea: "listening", labMode: "listening", labIndex: i, labRoute: "listening/" + (i + 1),
    labAnswers: { 0: "Monday" }, correct: 1, graded: 10,
  };
  const actual = badges({ attempts });
  assert.ok(actual.flashcards.unlocked);
  assert.ok(actual.listening.unlocked);
  assert.equal(actual["core-words"].current, 0);
});

test("fifteen reviewed words in the standard notebook count once each and saved-only words do not count", () => {
  const review = Object.fromEntries(bank.slice(0, 15).map(word => [word.reviewKey, {
    blockId: "vocab", word: word.term, lastAnswer: word.term, streak: 1,
    lastReviewedAt: at, tiers: { 用得出: "practised" },
  }]));
  assert.ok(badges({ review }).flashcards.unlocked);
  const word = bank[0];
  review[word.reviewKey] = { blockId: "vocab", word: word.term, savedPaperWord: "pastpapers/cam10-a/1/reading", due: at };
  assert.deepEqual([badges({ review }).flashcards.current, badges({ review }).flashcards.unlocked], [14, false]);
});

test("reviewed calendar days survive later ratings, bookmark edits and a second device", async () => {
  const day = n => new Date(2025, 9, n, 12).toISOString();
  const grades = [
    n => ({ lastReviewedAt: day(n), lastAnswer: "answer" }),
    n => ({ flashcard: { at: day(n), rating: "good" } }),
    n => ({ corePractice: { at: day(n), total: 1 } }),
  ];
  for (const [i, grade] of grades.entries()) {
    const key = "streak-test:" + i;
    getState().review[key] = { word: "evidence", blockId: "vocab", ...grade(11) };
    saveReview(key, grade(12));
    saveReview(key, grade(13));
    saveReview(key, grade(28));
    const record = saveReview(key, { savedPaperWord: "pastpapers/cam17-a/1/reading" });
    assert.deepEqual(record.reviewDays, ["2025-10-11", "2025-10-12", "2025-10-13", "2025-10-28"]);
    assert.ok(badges({ review: { [key]: record } }).streak.unlocked);
  }
  const bookmark = saveReview("bookmark-only", { word: "focus", savedPaperWord: "pastpapers/cam17-a/1/reading" });
  assert.equal(bookmark.reviewDays, undefined);
  assert.equal(badges({ review: { bookmark } }).streak.current, 0);

  const { call, sql } = fixture();
  try {
    // A stale offline device uploads last. Its actual review still belongs to the history.
    const url = "progress/review.core:evidence";
    const save = value => call(url, "PUT", { value });
    await save({ lastReviewedAt: day(13), updatedAt: day(13), reviewDays: ["2025-10-12", "2025-10-13"] });
    const result = await (await save({ lastReviewedAt: day(11), updatedAt: day(11), reviewDays: ["2025-10-11"] })).json();
    assert.deepEqual(result.value.reviewDays, ["2025-10-11", "2025-10-12", "2025-10-13"]);
    assert.equal(result.value.lastReviewedAt, day(13));
  } finally { sql.close(); }
});

test("a timed passage hand-in and an entirely answered Cambridge passage count independently of accuracy", () => {
  const set = readingSets[0], key = "pastpaper:cam10-a:1:reading";
  const timed = { ...submitted, readingSet: set.id, correct: 0, graded: 13,
    answers: { 0: { submitted: true, text: "incorrect", correct: false } } };
  const sparse = { 1: "attempt", 15: "attempt", 30: "attempt" };
  const attempts = { timed, [key]: { ...submitted, responses: sparse, score: 0, total: 40 } };
  assert.equal(badges({ attempts }).reading.current, 1);
  Object.assign(attempts[key].responses, Object.fromEntries(Array.from({ length: 13 }, (_, i) => [i + 1, "attempt"])));
  assert.equal(badges({ attempts }).reading.current, 2);
});

test("every objective mark agrees with the guide across Listening, Academic and General Reading", () => {
  for (const [skill, track, table] of [["listening", "academic", "listening"], ["reading", "academic", "reading_a"], ["reading", "general", "reading_g"]]) {
    for (let raw = 0; raw <= 40; raw++) {
      const attempt = objectiveSubmission(skill, i => i < raw, 2, track);
      const report = buildMockCertificate(Object.fromEntries([attempt]), 2, track);
      assert.equal(report[skill].correct, raw);
      assert.equal(report[skill].band, rawScoreToBand(table, raw));
      assert.equal(report[skill === "reading" ? "listening" : "reading"], null);
      assert.equal(report.overall, null);
    }
  }
});

test("partial papers, productive submissions, other rounds and other reading tracks never supply missing bands", () => {
  const [key, record] = objectiveSubmission("reading", i => i < 30, 1, "general");
  const productive = { [mockKey(1, "writing", "general")]: { ...submitted, mock: true, answers: { 0: { text: "A response" } } } };
  for (const state of [{}, productive, { [key]: { ...record, completed: false } }, { [key]: { ...record, graded: 13 } }])
    assert.equal(buildMockCertificate(state, 1, "general"), null);
  assert.equal(buildMockCertificate({ [key]: record }, 1, "academic"), null);
  assert.equal(buildMockCertificate({ [key]: record }, 0, "general"), null);
  const report = buildMockCertificate({ ...productive, [key]: record }, 1, "general");
  assert.equal(report.overall, null);
  assert.equal(report.listening, null);
  assert.equal(report.reading.band, 6);
  const summary = mockCertificateSummary(report);
  assert.match(summary, /写作[^\n·]*(?:已交|已提交|已完成)/);
  assert.match(summary, /口语[^\n·]*(?:未交|未提交|未完成)/);
});

test("two objective bands round upward at .25 and .75", () => {
  for (const [listening, reading, expected] of [[23, 27, 6.5], [26, 30, 7], [0, 0, 0], [40, 40, 9]]) {
    const state = Object.fromEntries([objectiveSubmission("listening", i => i < listening), objectiveSubmission("reading", i => i < reading)]);
    const report = buildMockCertificate(state, 2);
    assert.equal(report.overall, expected);
    assert.match(mockCertificateSummary(report), /基于已完成科目估算/);
  }
});

test("older score-only records retain their band without assigning invented per-question marks", () => {
  const [key, submission] = objectiveSubmission("reading", i => i < 23);
  delete submission.answers;
  const report = buildMockCertificate({ [key]: submission }, 2);
  assert.equal(report.reading.band, 6);
  assert.deepEqual(report.breakdown, []);
  assert.equal(report.weakest, null);
});

test("question formats aggregate marks from both skills, including unanswered questions in the denominator", () => {
  // Third listening paper has 21 completions, 11 multiple-choice and 8 matching items.
  const attempt = objectiveSubmission("listening", (_, q) => q.kind !== "matching");
  const state = Object.fromEntries([attempt]);
  const report = buildMockCertificate(state, 2);
  const pairs = rows => Object.fromEntries(rows.map(row => [row.type, [row.correct, row.total]]));
  assert.deepEqual(pairs(report.breakdown), { completion: [21, 21], choice: [11, 11], matching: [0, 8] });
  assert.equal(report.weakest.type, "matching");
  assert.equal(report.weakest.route, "#/listening");
  const [key, read] = objectiveSubmission("reading", index => index < 4);
  const mixed = buildMockCertificate({ ...state, [key]: read }, 2);
  assert.equal(mixed.breakdown.reduce((n, row) => n + row.total, 0), 80);
  assert.equal(mixed.breakdown.reduce((n, row) => n + row.correct, 0), 36);
  assert.deepEqual(pairs(mixed.breakdown).tfng, [4, 4]);
  for (const row of mixed.breakdown) assert.equal(row.percent, Math.round(100 * row.correct / row.total));
});

test("mistakes use source routes and real correction evidence, with combined category, status and text filters", () => {
  const word = bank.find(row => row.term === "evidence");
  const review = {
    [word.reviewKey]: { word: word.term, meaning: word.gloss, blockId: "vocab",
      corePractice: { total: 1, misses: 1, open: ["audio"], lastMiss: { input: "evidance", label: "拼写偏差" } } },
    passage: { word: "Museum entry counts", meaning: "注意统计口径", labRoute: "reading/" + readingSets[0].id, labQuestion: 2, labAttempt: "reading:paper:1" },
    audio: { word: "Meeting room", meaning: "辨别方位", labRoute: "listening/1", blockId: "exam", labQuestion: 1, lastQuickGrade: "self" },
    grammar: { word: "主谓一致", labRoute: "accuracy/1", problem: { prompt: "The research findings …", userAnswer: "suggests", correctAnswer: "suggest" } },
    paper: { word: "Cambridge Reading · Q2", meaning: "timber", labRoute: "pastpapers/cam10-a/1/reading/q2", category: "剑雅真题" },
    saved: { word: "A favourite expression", labRoute: "writing/1", savedExpression: true },
  };
  assert.equal(mistakeCategory(review.audio), "listening");
  const items = collectMistakes(review);
  assert.equal(items.length, 5);
  assert.deepEqual(new Set(items.map(item => item.category)), new Set(["vocab", "reading", "listening", "grammar", "exam"]));
  const filtered = options => filterMistakes(items, options).map(item => item.key);
  assert.deepEqual(filtered({ status: "resolved" }), ["audio"]);
  assert.deepEqual(filtered({ status: "open", category: "vocab", query: "  EVIDANCE  " }), [word.reviewKey]);
  assert.deepEqual(filtered({ category: "reading", query: "口径" }), ["passage"]);
  assert.deepEqual(filtered({ query: "SUGGESTS" }), ["grammar"]);
  assert.deepEqual(filtered({ category: "exam", status: "resolved" }), []);
  assert.equal(items.find(item => item.key === "passage").href,
    "#/reading/" + readingSets[0].id + "/q3/reading%3Apaper%3A1");
  const annotated = collectMistakes(review, { "reading:paper:1": {
    notes: { 2: "Only count entries at the gallery door." }, answers: { 2: { text: "TRUE", correct: false } },
  } });
  assert.deepEqual(filterMistakes(annotated, { query: "gallery door" }).map(item => item.key), ["passage"]);
});
