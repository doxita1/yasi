import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { paperShortcuts, trainingOverviewHtml } from "../public/home-library.js";
import { summarizeExamIndex } from "../public/real-exams-index.js";
import { trainingCounts } from "../public/training-catalog.js";

const read = file => JSON.parse(readFileSync(new URL("../public/real-exams/" + file, import.meta.url), "utf8"));
const index = read("index.json");

test("home totals count imported books and writable tests, and keep objective questions separate from speaking parts and essays", () => {
  assert.deepEqual(summarizeExamIndex(index), {books: 26, tests: 104, questions: 7280, essays: 281});
  const sample = {books: [{tests: [
    {counts: {}, readOnly: {reading: true}},
    {counts: {reading: 5, listening: 8, writing: 2, speaking: 3}},
    {counts: {writing: 1}},
  ]}], essays: {count: 9}};
  assert.deepEqual(summarizeExamIndex(sample), {books: 1, tests: 2, questions: 13, essays: 9});
});

test("paper shortcuts open answerable, track-appropriate papers and suggest a fresh paper after an attempt", () => {
  for (const [track, category] of [["academic", "A"], ["general", "G"]]) {
    const state = {profile: {track}, attempts: {}};
    const shortcuts = paperShortcuts(index, state);
    assert.equal(shortcuts.recent, undefined);
    for (const skill of ["reading", "listening"]) {
      const [,, id, number, routeSkill] = shortcuts[skill].href.split("/");
      const book = index.books.find(book => book.id === id);
      assert.equal(routeSkill, skill);
      assert.equal(book.category, category);
      assert.equal(book.tests.find(test => test.number === Number(number)).counts[skill], 40);
      state.attempts[shortcuts[skill].key] = {completed: true};
      assert.notEqual(paperShortcuts(index, state)[skill].href, shortcuts[skill].href);
    }
  }
});

test("resume resolves against the current catalogue and account, using essay draft edits and completed reviews", () => {
  const essays = read(index.essays.shard).essays;
  const essay = essays[0], essayKey = "pastpaper:essay:" + essay.id;
  const state = {attempts: {
    [essayKey]: {updatedAt: "2026-02-02"},
    "pastpaper:cam17-a:2:speaking": {updatedAt: "2026-02-03"},
    "pastpaper:missing:1:reading": {updatedAt: "2026-03-02"},
    "pastpaper:cam1-a:1:reading": {updatedAt: "2026-03-03"},
    "pastpaper:essay:withdrawn": {updatedAt: "2026-03-04"},
  }, drafts: {[essayKey + ":task2"]: {text: "My second draft", updatedAt: "2026-02-05"}}};
  assert.equal(paperShortcuts(index, state, essays).recent.href, "#/pastpapers/essays/" + essay.id);
  state.attempts["pastpaper:cam17-a:1:reading"] = {updatedAt: "2026-02-07", completed: true};
  const recent = paperShortcuts(index, state, essays).recent;
  assert.equal(recent.href, "#/pastpapers/cam17-a/1/reading");
  assert.equal(recent.completed, true);
  assert.equal(paperShortcuts(index, {}, essays).recent, undefined);
});

test("overview links the TED listening and reading catalogues and shows the source counts for both", () => {
  const html = trainingOverviewHtml();
  assert.match(html, new RegExp(trainingCounts.tedListening + trainingCounts.tedReading + " 场 TED 精听精读"));
  assert.match(html, /data-training="tedListening" href="#\/listening\/ted"/);
  assert.match(html, /data-training="tedReading" href="#\/reading\/ted"/);
  assert.match(html, new RegExp(trainingCounts.sentencePatterns + " 类长难句"));
});
