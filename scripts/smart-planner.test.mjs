import { fixture } from '../server/test-fixture.mjs';
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

import { buildSmartPlan, dailyQuote, isOpenMistake, planTimeline } from "../public/smart-planner.js";
import { bank, seenLegacy } from "../public/core-word-bank.js";
import { grammarUnits } from "../public/advanced-grammar.js";
import { listeningSets } from "../public/input-listening.js";
import { lexisModules } from "../public/input-lexis.js";
import { lexicalQuestions } from "../public/input-lab.js";
import { sentences } from "../public/sentence-data.js";
import { idioms } from "../public/real-english-data.js";
import { readingSets } from "../public/reading-lab.js";
import { handleApi } from "../server/api.js";

const noon = (day) => new Date(day + "T12:00:00");
const now = noon("2028-02-29");
const plan = (state, options) => buildSmartPlan(state, { now, ...options });

test("timelines use calendar days, real leap dates and consecutive milestones for all modes", () => {
  for (const [planMode, duration] of Object.entries({ sprint30: 30, boost60: 60, steady90: 90, full26w: 182, lifelong: 28 })) {
    const t = planTimeline({ planMode, startDate: "2028-02-29" }, now);
    assert.equal(t.mode, planMode);
    assert.equal(t.durationDays, duration);
    assert.equal(t.daysToExam, null);
    assert.equal(t.stageIndex, 0);
    assert.deepEqual(t.milestones.map((m) => m.name), ["诊断", "筑基", "专项突破", planMode === "lifelong" ? "场景实练" : "冲刺模考"]);
    let first = 1;
    for (const m of t.milestones) {
      assert.equal(m.startDay, first);
      assert.ok(m.endDay >= first);
      const boundary = noon("2028-02-29");
      boundary.setDate(boundary.getDate() + m.startDay - 1);
      assert.equal(planTimeline({ planMode, startDate: "2028-02-29" }, boundary).stage, m.name);
      first = m.endDay + 1;
    }
    assert.equal(first, duration + 1);
  }
  assert.equal(planTimeline({}, now).mode, "full26w");
  assert.equal(planTimeline({ planMode: "old-client", examDate: "2028-02-30" }, now).daysToExam, null);
  assert.equal(planTimeline({ planMode: "lifelong", startDate: "2028-02-01" }, now).stageIndex, 0);
  const old = { planMode: "sprint30", startDate: "2026-02-01" };
  assert.equal(planTimeline(old, now).stage, "冲刺模考");
  assert.equal(planTimeline({ ...old, planStartDate: "2028-02-29" }, now).stage, "诊断");
  for (const [examDate, expected] of [["2028-03-01", 1], ["2028-02-29", 0], ["2028-02-28", 0]]) {
    const t = planTimeline({ planMode: "boost60", examDate }, new Date("2028-02-29T23:59:58"));
    assert.equal(t.daysToExam, expected);
    assert.equal(t.stageIndex, 3);
    assert.equal(t.examPassed, examDate === "2028-02-28");
  }
  // A daylight-saving transition may have only 23 hours between midnights.
  assert.equal(planTimeline({ examDate: "2028-03-13" }, noon("2028-03-11")).daysToExam, 2);
});

test("activity uses dated study, untimed answers and completed focus, ignoring idle opens and bookmarks", () => {
  const attempts = {
    reading: { labArea: "reading", labRoute: "reading/ac", activity: { "2028-02-26": 900, "2028-02-29": 601 },
      elapsedSeconds: 1501, answers: { 0: { submitted: true, correct: true, submittedAt: "2028-02-27T11:00:00" } } },
    quick: { quickSession: true, labArea: "quickreview", labRoute: "quickreview", completed: true,
      completedAt: now.toISOString(), answers: { 0: { submitted: true, submittedAt: now.toISOString(), mode: "word", correct: true } } },
    opened: { startedAt: "2028-02-25", studyDate: "2028-02-25", activity: { "2028-02-25": 0 } },
    legacy: { completed: true, completedAt: "2028-02-28T15:00:00", elapsedSeconds: 420 },
  };
  const state = { profile: { dailyMinutes: 30 }, attempts, review: {
    card: { lastReviewedAt: now.toISOString(), lastQuickEvent: "quick:0" },
    bookmark: { updatedAt: "2028-02-25", word: "word" },
  }, focusSessions: { session: { endsAt: +now - 60000, minutes: 25 }, future: { endsAt: +now + 60000, minutes: 45 } } };
  const original = structuredClone(state);
  const p = plan(state);
  assert.deepEqual(state, original);
  assert.equal(p.streak, 4);
  assert.equal(p.todayMinutes, 25);
  assert.equal(p.goalPercent, 83);
  assert.equal(p.activity.length, 14);
  assert.deepEqual(p.activity.slice(-5).map((r) => [r.minutes, r.tasks]), [[0, 0], [15, 1], [0, 1], [7, 1], [25, 2]]);
  assert.deepEqual(p.completedTodayHrefs, ["#/quickreview"]);
  assert.equal(plan({ ...state, focusSessions: {} }).todayMinutes, 10);
  assert.equal(plan({ ...state, profile: { dailyMinutes: 5 } }).goalPercent, 100);
});

test("the 120-day CET-4 pathway has contiguous stages and practice drawn from the correct libraries", () => {
  function day(n, extra = {}, batch = 0) {
    const date = noon("2028-02-29");
    date.setDate(date.getDate() + n - 1);
    return buildSmartPlan({ profile: { planMode: "cet4_to_ielts", planStartDate: "2028-02-29", dailyMinutes: 5 }, ...extra }, { now: date, batch });
  }
  assert.deepEqual(day(1).milestones.map(s => [s.name, s.startDay, s.endDay]), [
    ["四级夯基", 1, 30], ["6.0 稳固", 31, 60], ["6.5–7.0 突破", 61, 95], ["冲刺模考", 96, 120],
  ]);
  for (let n = 1; n <= 120; n++) {
    const p = day(n), urls = p.tasks.map(t => t.href);
    assert.equal(p.durationDays, 120);
    assert.equal(p.elapsedDays, n - 1);
    assert.equal(new Set(urls).size, urls.length);
    assert.ok(p.tasks.every(t => t.minutes >= 1) && p.tasks.reduce((a,t) => a + t.minutes, 0) <= 5);
    if (n <= 30) {
      assert.equal(p.stageIndex, 0);
      assert.equal(urls[0], "#/accuracy/cet4-" + ((n - 1) % 12 + 1));
      assert.match(urls[1], /^#\/words\/cet4-[a-z]+\/train$/);
      assert.match(urls[2], /^#\/translation\/tr-(49|5\d|6[0-4])$/);
    } else if (n <= 60) {
      assert.equal(p.stageIndex, 1);
      assert.match(urls[0], /^#\/sentences\/read\/s(4[1-9]|50)$/);
      assert.match(urls[1], /^#\/reading\//);
      assert.match(urls[2], /^#\/dictation\/\d+$/);
    } else if (n <= 95) {
      assert.equal(p.stageIndex, 2);
      assert.match(urls[0], /^#\/materials\/(reading-synonym|paraphrase-listen)$/);
      assert.match(urls[1], /^#\/(reading|listening)\//);
      assert.match(urls[2], /^#\/(speaking\/0\/|writing\/0\/e-)/);
    } else {
      assert.equal(p.stageIndex, 3);
      assert.equal(urls[0], "#/mocks/" + (n < 104 ? 1 : n < 112 ? 2 : 3));
      assert.ok(urls.includes("#/mistakes"));
    }
  }
  assert.equal(day(1).tasks[1].href, "#/words/cet4-campus/train");
  assert.equal(new Set(Array.from({length: 12}, (_, i) => day(i + 1).tasks[1].href)).size, 12);
  const drills = Object.fromEntries(Array.from({ length: 8 }, (_, i) => ["q" + (i + 1), { checked: true, correct: true, updatedAt: now.toISOString() }]));
  const finished = day(1, { attempts: { "accuracy:cet4-1": { drills } } });
  assert.equal(finished.tasks[0].href, "#/accuracy/cet4-2");
  assert.ok(finished.completedTodayHrefs.includes("#/accuracy/cet4-1"));
  const partial = day(1, { attempts: { "accuracy:cet4-1": { drills: { ...drills, q8: { ...drills.q8, correct: false } } } } });
  assert.equal(partial.tasks[0].href, "#/accuracy/cet4-1");
  assert.ok(!partial.completedTodayHrefs.includes("#/accuracy/cet4-1"));
  assert.notDeepEqual(day(1).tasks, day(1, {}, 1).tasks);
});

test("an unbroken streak survives until the next local day ends and can exceed the heatmap window", () => {
  const activity = Object.fromEntries(Array.from({ length: 20 }, (_, i) => ["2028-02-" + String(i + 9).padStart(2, "0"), 30]));
  const state = { attempts: { one: { activity } } };
  assert.equal(plan(state).streak, 20);
  assert.equal(buildSmartPlan(state, { now: noon("2028-03-01") }).streak, 0);
});

test("weak objective evidence ranks first and completed content aliases are skipped across weeks and tracks", () => {
  const gt = readingSets.filter((r) => r.track === "general");
  const state = { profile: { track: "general" }, attempts: {
    r: { labArea: "reading", labRoute: "reading/" + gt[0].id, correct: 3, graded: 12, completed: true, completedAt: now.toISOString() },
    repeat: { labArea: "reading", labRoute: "reading/" + gt[0].id, correct: 3, graded: 12, completed: true, completedAt: now.toISOString() },
  } };
  const p = plan(state), reading = p.abilities.find((s) => s.id === "reading");
  assert.equal(p.weakest.id, "reading");
  assert.equal(p.tasks[0].href, "#/reading/" + gt[1].id);
  assert.equal(p.weakest.href, p.tasks[0].href);
  assert.equal(reading.accuracy, 25);
  assert.equal(reading.completed, 1);
  assert.equal(reading.total, gt.length);
  assert.equal(p.completedSpecialties, 1);
  assert.equal(p.abilities.find((s) => s.id === "speaking").accuracy, null);
  const alternate = plan({ attempts: { alternate: {
    labArea: "listening", labRoute: "listening/9", labIndex: 0, completed: true,
    completedAt: now.toISOString(), graded: 10, correct: 1,
  } } });
  assert.equal(alternate.tasks[0].href, "#/listening/2");
  assert.equal(alternate.abilities.find((s) => s.id === "listening").completed, 1);
  const legacy = plan({ attempts: { lesson: {
    day: 2, blockId: "exam", track: "general",
    answers: { 0: { submitted: true, correct: true, firstCorrect: false, submittedAt: now.toISOString() } },
  } } });
  assert.equal(legacy.weakest.id, "listening");
  assert.equal(legacy.abilities.find((s) => s.id === "listening").accuracy, 0);
});

test("recency, selected skills, due cards and current word errors affect priority", () => {
  const attempts = Object.fromEntries(["writing", "reading", "speaking", "grammar", "listening"].map((id) =>
    [id, { labArea: id, completed: true, completedAt: id === "speaking" ? "2028-01-01" : now.toISOString() }]));
  assert.equal(plan({ attempts }).weakest.id, "speaking");
  const focus = plan({ profile: { focusSkills: ["writing"] } });
  assert.equal(focus.weakest.id, "writing");
  assert.match(focus.tasks[0].href, /^#\/writing\/\d+\/.+/);
  const key = bank[0].reviewKey;
  const words = { [key]: { word: bank[0].term, blockId: "vocab", due: "2028-03-01",
    corePractice: { open: ["recall"], total: 2, misses: 1 } } };
  assert.equal(plan({ review: words }).tasks[0].href, "#/words/errors");
  assert.equal(plan({ review: { ...words, miss: { word: "Which claim?", problem: {}, due: "2028-02-28" } } }).tasks[0].href, "#/quickreview");
  assert.equal(plan({ review: { legacy: { problem: { prompt: "Choose the correct claim" } } } }).tasks[0].href, "#/quickreview");
  const gradedError = { category: "reading", labQuestion: 0, labRoute: "reading/ac", word: "Question 1", due: "2028-03-01" };
  assert.equal(plan({ review: { miss: gradedError } }).tasks[0].href, "#/mistakes");
  assert.notEqual(plan({ review: { miss: { ...gradedError, lastQuickGrade: "self" } } }).tasks[0].href, "#/mistakes");
  const corrected = { [key]: { ...words[key], corePractice: { open: [], total: 3, skills: { recall: { right: true } } } } };
  assert.equal(plan({ review: corrected }).masteredWords, 1);
  assert.equal(plan({ review: words }).masteredWords, 0);

  const alias = bank.find((w) => w.reviewKeys.length > 1), [first, second] = alias.reviewKeys;
  const old = { word: alias.term, blockId: "vocab", lastDictation: "未听出", due: "2028-03-01" };
  const linked = { [first]: old, [second]: {
    word: alias.term, due: "2028-03-01", corePractice: { open: [], skills: { audio: { right: true } } },
  } };
  linked[second].corePractice.seenLegacy = seenLegacy(alias, linked, second, linked[second]);
  assert.equal(plan({ review: linked }).masteredWords, 1);
  assert.equal(plan({ review: linked }).tasks.some((t) => t.skill === "review" || t.href === "#/words/errors"), false);
});

test("recommendations rotate deterministically with bounded daily budgets and a concrete extension each day", () => {
  // Writing/speaking are flexible sessions; their split still varies by plan mode.
  const days = ["sprint30", "boost60", "steady90", "full26w", "lifelong"].map((planMode) =>
    plan({ profile: { planMode, dailyMinutes: 30, focusSkills: ["writing", "speaking"] } }).tasks.map((t) => t.minutes).join("/"));
  assert.equal(new Set(days).size, 5);
  for (const minutes of [5, 30, 45, 180]) {
    const state = { profile: { dailyMinutes: minutes, planMode: "sprint30", examDate: "2028-03-01" },
      review: { due: { word: "context", due: "2028-02-24" } } };
    const p = plan(state);
    assert.ok(p.tasks.length >= 3 && p.tasks.length <= 5);
    assert.equal(new Set(p.tasks.map((t) => t.href)).size, p.tasks.length);
    assert.ok(p.tasks.every((t) => Number.isInteger(t.minutes) && t.minutes > 0 && t.reason && t.title && t.href.startsWith("#/")));
    assert.ok(p.tasks.reduce((sum, t) => sum + t.minutes, 0) <= minutes);
    assert.deepEqual(p, plan(state));
    assert.notDeepEqual(p.tasks, plan(state, { batch: 1 }).tasks);
    assert.deepEqual(p.quote, plan(state, { batch: 1 }).quote);
  }
  const roots = ["2028-02-28", "2028-02-29", "2028-03-01"].map((date) =>
    buildSmartPlan({}, { now: noon(date) }).tasks.find((r) => r.skill === "realenglish").href.split("/")[1]);
  assert.deepEqual(new Set(roots), new Set(["sentences", "realenglish", "translation"]));
});

test("scheduled reading matches the selected passage and labels shorter daily sessions", () => {
  for (const track of ["academic", "general"]) {
    const library = readingSets.filter(s => s.track === track);
    const profile = { track, dailyMinutes: 60, focusSkills: ["reading"] };
    for (const [batch, set] of library.entries()) {
      const task = plan({ profile }, { batch }).tasks.find(t => t.skill === "reading");
      assert.equal(task.href, "#/reading/" + set.id);
      assert.equal(task.minutes, set.minutes);
    }
    const short = plan({ profile: { ...profile, dailyMinutes: 5 } });
    const task = short.tasks.find(t => t.skill === "reading");
    assert.ok(task.minutes < task.practiceMinutes && task.reason.includes(task.practiceMinutes + " 分钟"));
    assert.ok(short.tasks.reduce((sum, t) => sum + t.minutes, 0) <= 5);
  }
});

test("old output and grammar checkpoints resolve concrete recommendations and malformed attempts add no study days", () => {
  const first = plan({ profile: { focusSkills: ["speaking"] } }).weakest.href;
  const state = { profile: { focusSkills: ["speaking"] }, attempts: {
    speech: { outputMode: "speaking", topicId: first.split("/").at(-1), completed: true, completedAt: "2027-01-01" },
    "accuracy:0": { completed: true, completedAt: "2028-02-10" },
    stale: null, other: {}, missingDate: { answers: { 0: { submitted: true, history: [null] } } },
    future: { labArea: "reading", completed: true, completedAt: "2029-01-01", correct: 0, graded: 12 },
  } };
  const p = plan(state);
  assert.notEqual(p.weakest.href, first);
  assert.equal(p.weakest.id, "speaking");
  assert.equal(p.completedSpecialties, 2);
  assert.equal(p.abilities.find((s) => s.id === "speaking").completed, 1);
  assert.equal(p.abilities.find((s) => s.id === "grammar").completed, 1);
  assert.equal(p.streak, 0);
  assert.equal(p.abilities.find((s) => s.id === "reading").accuracy, null);
});

test("daily expressions alternate original Wave 6 entries, matching the exact audio and practice item", () => {
  const quotes = [dailyQuote(noon("2028-02-28")), dailyQuote(now)];
  assert.deepEqual(quotes[1], dailyQuote(new Date("2028-02-29T23:59:59")));
  assert.notEqual(quotes[0].id, quotes[1].id);
  for (const q of quotes) {
    const source = [...idioms, ...sentences].find((s) => s.id === q.id);
    assert.equal(q.text, source.text || source.example);
    assert.equal(q.audio, source.audio);
    assert.ok(q.href.endsWith("/" + source.id));
    assert.ok(q.meaning && q.reviewKey);
    assert.ok(existsSync(new URL("../public" + q.audio, import.meta.url)));
  }
  assert.deepEqual(new Set(quotes.map((q) => q.source)), new Set(["地道表达", "长难句精读"]));
});

function progressFixture(t) {
  const { sql, env } = fixture();
  t.after(() => sql.close());
  const put = (key, value, fields) => handleApi(new Request("https://study.test/api/progress/" + encodeURIComponent(key), {
    method: "PUT", headers: { "Content-Type": "application/json", Origin: "https://study.test", "oai-authenticated-user-id": "planner-user" },
    body: JSON.stringify({ value, fields }),
  }), env);
  const saved = (key) => JSON.parse(sql.prepare("SELECT value FROM progress WHERE owner=? AND k=?").get("planner-user", key).value);
  return { put, saved };
}

test("grammar checkpoint merges retain the checked verdict and old numeric zeros recover only from checked gap evidence", async (t) => {
  const db = progressFixture(t), key = "attempt.accuracy:0", gap = grammarUnits[0][4][0];
  const checked = { labArea: "grammar", labRoute: "accuracy/1", checked: true, correct: true,
    gap, completed: false, updatedAt: "2028-02-28" };
  for (const a of [checked, { ...checked, completed: true, completedAt: now.toISOString(), updatedAt: now.toISOString() }])
    assert.equal((await db.put(key, a)).status, 200);
  assert.equal(db.saved(key).correct, true);
  const miss = { labRoute: "accuracy/1", due: "2028-03-02" };
  function evaluate(fields) {
    const p = plan({ attempts: { "accuracy:0": { ...db.saved(key), correct: 0, ...fields } }, review: { "accuracy-0": miss } });
    return [p.abilities.find((s) => s.id === "grammar").accuracy, p.tasks.some((r) => r.href === "#/mistakes")];
  }
  assert.deepEqual(evaluate({}), [100, false]);
  assert.deepEqual(evaluate({ gap: "wrong answer" }), [0, true]);
  assert.deepEqual(evaluate({ gap: "" }), [null, true]);
  assert.deepEqual(evaluate({ checked: false }), [null, true]);
  assert.equal((await db.put(key, { ...checked, gap: "wrong answer", correct: false, updatedAt: "2028-03-01" })).status, 200);
  assert.equal(db.saved(key).correct, false);
});

test("input labs retain submitted scores and answers across device merges and can regrade complete legacy checkpoints", async (t) => {
  const db = progressFixture(t);
  for (const [mode, index, route, questions] of [
    ["listening", 4, "listening/set-5", listeningSets[4].questions],
    ["lexis", 0, "lexis/7", lexicalQuestions(lexisModules[0], 1)],
  ]) {
    const key = "attempt.input:" + mode + ":run";
    const answers = Object.fromEntries(questions.map((q, i) => [i, i === 0 ? "miss" : q.answer]));
    const pending = { labMode: mode, labArea: mode, labIndex: index, labRoute: route, offset: 1,
      completed: false, labAnswers: { 0: "draft" }, updatedAt: "2028-02-27" };
    const final = { ...pending, completed: true, completedAt: now.toISOString(), updatedAt: now.toISOString(),
      labAnswers: answers, correct: questions.length - 1, graded: questions.length };
    for (const value of [pending, final, { ...pending, updatedAt: "2028-03-02" }])
      assert.equal((await db.put(key, value)).status, 200);
    assert.equal(db.saved(key).correct, questions.length - 1);
    assert.deepEqual(db.saved(key).labAnswers, answers);
    const accuracy = (overrides) => plan({ attempts: { run: { ...db.saved(key), correct: 0, ...overrides } } })
      .abilities.find((a) => a.id === (mode === "lexis" ? "vocabulary" : mode)).accuracy;
    assert.equal(accuracy({}), 90);
    assert.equal(accuracy({ labAnswers: { 0: "draft" } }), 0);
    assert.equal(accuracy({ labIndex: index + 1 }), 0);
    assert.equal(accuracy({ labAnswers: Object.fromEntries(questions.map((_, i) => [i, "wrong"])) }), 0);
    if (mode === "lexis") assert.equal(accuracy({ offset: undefined }), 0);
  }
});

test("two devices can independently edit, check and retry drills without losing a legacy grammar verdict", async t => {
  const db = progressFixture(t), key = "attempt.accuracy:6";
  const at = day => "2028-02-" + day + "T10:00:00Z";
  const q1 = { value: "is", checked: true, correct: true, updatedAt: at(10) };
  const q2 = { value: "was", checked: true, correct: false, updatedAt: at(11) };
  const reset = { value: "", checked: false, correct: false, updatedAt: at(12) };
  const put = async (drills, timestamp) => assert.equal((await db.put(key, {
    labArea: "grammar", labRoute: "accuracy/7", drills, updatedAt: timestamp,
  })).status, 200);
  await db.put(key, { labArea: "grammar", labRoute: "accuracy/7", gap: "is", completed: true, checked: true, correct: true });
  await put({ q1 }, at(10));
  await put({ q2 }, at(11));
  const ability = () => plan({ attempts: { "accuracy:6": db.saved(key) } }).abilities.find(a => a.id === "grammar");
  assert.deepEqual(db.saved(key).drills, { q1, q2 });
  assert.equal(ability().accuracy, 67);
  await put({ q2: reset }, at(12));
  await put({ q1, q2 }, at(13));
  assert.deepEqual(db.saved(key).drills, { q1, q2: reset });
  assert.equal(db.saved(key).gap, "is");
  assert.equal(ability().accuracy, 100);
  await db.put(key, { labArea: "grammar", gap: "are", checked: true, correct: false, gapUpdatedAt: at(14), updatedAt: at(14) });
  await db.put(key, { labArea: "grammar", gap: "is", checked: true, correct: true, drills: { q1 }, updatedAt: at(15) });
  assert.equal(db.saved(key).gap, "are");
  assert.equal(db.saved(key).correct, false);
  assert.equal(db.saved(key).gapUpdatedAt, at(14));
});

test("CET-4 device merges preserve q7, q8 and a newer retry alongside the original numeric unit", async t => {
  const db = progressFixture(t), key = "attempt.accuracy:cet4-1", route = "accuracy/cet4-1";
  const answer = (value, day, correct) => ({ value, checked: Boolean(value), correct, updatedAt: "2028-02-" + day });
  const q7 = answer("first draft", 10, true), q8 = answer("needs work", 11, false);
  const put = async (drills, day) => assert.equal((await db.put(key, {
    labArea: "grammar", labRoute: route, drills, updatedAt: "2028-02-" + day,
  })).status, 200);
  assert.equal((await db.put("attempt.accuracy:0", { gap: "legacy", completed: true })).status, 200);
  await put({ q8 }, 11);
  await put({ q7 }, 10);
  assert.deepEqual(db.saved(key).drills, { q7, q8 });
  const open = () => isOpenMistake("accuracy-cet4-1-q8", { labRoute: route, drillId: "q8" }, { "accuracy:cet4-1": db.saved(key) });
  assert.equal(open(), true);
  const retry = answer("", 12, false);
  await put({ q8: retry }, 12);
  await put({ q7, q8 }, 13);
  assert.deepEqual(db.saved(key).drills, { q7, q8: retry });
  await put({ q8: answer("correction", 14, true) }, 14);
  assert.equal(open(), false);
  assert.deepEqual(db.saved("attempt.accuracy:0"), { gap: "legacy", completed: true });
});

test("partial sentence quizzes from two devices merge into a complete three-question score", async t => {
  const db = progressFixture(t), key = "attempt.sentence-studio:s41";
  for (const indices of [[0, 1], [2]]) {
    const answers = Object.fromEntries(indices.map(i => [i, { submitted: true, submittedAt: now.toISOString(), correct: i !== 1 }]));
    await db.put(key, { labArea: "sentences", labRoute: "sentences/read/s41", total: 3, answers, graded: indices.length });
  }
  const saved = db.saved(key);
  assert.equal(saved.graded, 3);
  assert.equal(saved.correct, 2);
  assert.equal(saved.completed, true);
});

test("Part 1 scores follow merged submitted answers across devices and stale cursors", async t => {
  const db = progressFixture(t), key = "attempt.part1:mix";
  const sequence = Array.from({ length: 10 }, (_, i) => "part1-phones-" + String(i + 1).padStart(2, "0"));
  const put = async (indices, day) => {
    const updatedAt = "2028-02-" + day;
    const answers = Object.fromEntries(indices.map(i => [i, { submitted: true, submittedAt: updatedAt, correct: i !== 3 }]));
    assert.equal((await db.put(key, { part1Drill: true, sequence, answers, updatedAt, graded: indices.length,
      total: 10, completed: false, correct: Object.values(answers).filter(a => a.correct).length })).status, 200);
  };
  await put([0, 1, 2, 3, 4], 12);
  await put([5, 6, 7], 11);
  assert.equal(db.saved(key).graded, 8);
  assert.equal(db.saved(key).correct, 7);
  await put([8, 9], 13);
  await put([], 15);
  const saved = db.saved(key);
  assert.equal(saved.completed, true);
  assert.equal(saved.completedAt, "2028-02-13");
  assert.equal(saved.graded, 10);
  assert.equal(saved.correct, 9);
});

test("profile API saves optional planning fields, preserves older-client changes, and rejects invalid writes atomically", async (t) => {
  const db = progressFixture(t);
  const put = (value, fields) => db.put("profile", value, fields);
  const saved = () => db.saved("profile");
  const legacy = { track: "general", targetBand: 7.5, dailyMinutes: 27 };
  assert.equal((await put(legacy)).status, 200);
  const focusSkills = ["listening", "writing", "realenglish"];
  for (const planMode of ["sprint30", "boost60", "steady90", "lifelong", "cet4_to_ielts", "full26w"]) {
    assert.equal((await put({ planMode, examDate: "2028-02-29", focusSkills })).status, 200);
    assert.deepEqual(saved(), { ...legacy, planMode, examDate: "2028-02-29", focusSkills });
  }
  assert.equal((await put({ dailyMinutes: 60 })).status, 200);
  assert.equal(saved().planMode, "full26w");
  assert.equal((await put({ ...saved(), dailyMinutes: 30, examDate: "" }, ["examDate"])).status, 200);
  assert.equal(saved().dailyMinutes, 60);
  assert.equal(saved().examDate, "");
  const prior = saved();
  for (const patch of [{ planMode: "fast" }, { planMode: null }, { examDate: "2027-02-29" }, { examDate: "2028-02-30" },
    { examDate: "2028-02-29T12:00:00Z" }, { examDate: 20280101 }, { focusSkills: ["grammar", "grammar"] },
    { focusSkills: "reading" }, { focusSkills: [null] }, { focusSkills: ["__proto__"] }, { focusSkills: Array(8).fill("reading") }]) {
    assert.equal((await put({ ...patch, dailyMinutes: 15 })).status, 400);
    assert.deepEqual(saved(), prior);
  }
});
