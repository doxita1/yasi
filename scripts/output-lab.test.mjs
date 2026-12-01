import test from "node:test";
import assert from "node:assert/strict";
import {
  writingBank,
  speakingBank,
  criteria,
  aiContext,
  countWords,
} from "../public/output-content.js";
import { workedExamples, writingExamples } from "../public/output-examples.js";
import { writingBands } from "../public/output-writing.js";
import { speakingBands } from "../public/output-speaking.js";
import { labKey } from "../public/output-lab.js";
import { marketMap, harbourMap, mapExample } from "../public/output-map.js";

test("38 independent writing topics retain the original IDs and cover all task types", () => {
  const academic = writingBank("academic"),
    general = writingBank("general"),
    all = writingBank("all"),
    byId = new Map(all.map((t) => [t.id, t]));
  assert.equal(all.length, 38);
  assert.equal(byId.size, 38);
  assert.equal(academic.filter((t) => t.kind !== "essay").length, 10);
  assert.equal(academic.filter((t) => t.kind === "chart").length, 6);
  assert.equal(academic.filter((t) => t.kind === "process").length, 2);
  assert.equal(academic.filter((t) => t.kind === "map").length, 2);
  assert.equal(general.filter((t) => t.kind === "letter").length, 8);
  assert.deepEqual(new Set(all.filter((t) => t.kind === "letter").map((t) => t.register)), new Set(["Formal", "Semi-formal", "Informal"]));
  const essays = academic.filter((t) => t.kind === "essay");
  assert.equal(essays.length, 20);
  assert.deepEqual(general.filter((t) => t.kind === "essay"), essays);
  assert.deepEqual(new Set(essays.map((t) => t.essayType)), new Set(["Agree/Disagree", "Discuss Both Views", "Advantages/Disadvantages", "Advantages Outweigh Disadvantages", "Problem/Solution", "Causes/Solutions", "Two-part Question"]));
  for (const id of ["a-transport-shares", "a-library-visits", "a-training-budgets", "a-clinic-waits", "a-map-market",
    "g-refund", "g-handover", "g-visitor", "g-facility", "e-efficiency", "e-employer-training", "e-commute-pricing",
    "e-short-week", "e-repair", "e-online-teaching"]) assert(byId.has(id), id);
  assert(academic.includes(marketMap));
  assert(academic.includes(harbourMap));
  assert.equal(harbourMap.id, "a-map-harbour");
  assert.equal(harbourMap.maps.length, 2);
  assert(harbourMap.maps.every((p) => p.cells.length === 9));
  assert(aiContext(harbourMap, "初稿").includes(harbourMap.proposal));
  assert.equal(marketMap.maps.length, 2);
  assert(marketMap.maps.every((plan) => plan.cells.length === 9));
  assert.equal(marketMap.maps[0].cells[4], marketMap.maps[1].cells[4]);
  assert(aiContext(marketMap, "二稿").includes("2028 proposal only"));
  assert(countWords(mapExample.paras.map((row) => row[0]).join(" ")) >= 150);
  for (const item of all) {
    assert(
      item.prompt.length > 75 && item.strong.length > 105 && item.revision,
    );
    assert.equal(criteria[item.kind].length, 4);
    if (item.table) {
      const rows = [item.table, item.secondTable].filter(Boolean).flatMap((t) => t.slice(1));
      assert(rows.reduce((n, row) => n + row.slice(1).length, 0) >= 6);
    }
    if (item.kind === "process") {
      assert(item.steps.length >= 5);
      assert(item.steps.every(([title, detail]) => title && aiContext(item, "二稿").includes(detail)));
      assert.match(item.strong, /\b(?:is|are|been) \w+(?:ed|en)\b/i);
    }
    if (item.kind === "essay") checkEssaySupport(item);
  }
  const mixed = all.find((t) => t.secondTable);
  assert(mixed?.tableTitle && mixed.secondTableTitle);
  assert(aiContext(mixed, "二稿").includes(JSON.stringify(mixed.secondTable)));
});
function checkEssaySupport(item) {
  assert(item.ideas.length >= 2, item.id);
  assert(item.ideas.every(([side, point]) => side && /\p{Script=Han}/u.test(point)));
  assert(item.collocations.length >= 4 && item.collocations.length <= 6, item.id);
  assert(item.collocations.every(([en, zh]) => /[a-z]/i.test(en) && /\p{Script=Han}/u.test(zh)));
}
test("twelve full-length annotated model answers match real tasks and rubric bands have four distinct criteria", () => {
  assert.equal(writingExamples.length, 12);
  assert.equal(new Set(writingExamples.map((e) => e.id)).size, 12);
  for (const example of writingExamples) {
    assert(writingBank("all").some((t) => t.id === example.id && t.kind === example.kind));
    assert(example.paras.length >= 3);
    assert(example.paras.every(([paragraph, annotation]) => paragraph && /\p{Script=Han}/u.test(annotation)));
    assert(countWords(example.paras.map(([paragraph]) => paragraph).join(" ")) >= (example.kind === "essay" ? 250 : 150), example.id);
  }
  assert(workedExamples.speaking.paras.length);
  const types = new Set(writingExamples.map((x) => x.kind));
  assert.deepEqual(types, new Set(["chart", "letter", "essay", "map", "process"]));
  for (const rubric of [...Array.from(types, writingBands), speakingBands]) {
    assert.deepEqual(Object.keys(rubric), ["6", "7", "8"]);
    for (const descriptions of Object.values(rubric)) assert.equal(descriptions.length, 4);
    assert.equal(new Set(Object.values(rubric).flat()).size, 12);
  }
});
test("36 complete speaking cards cover six categories with topic-specific bilingual expressions", () => {
  const cards = speakingBank();
  const weeklyIds = [
    "s-new-team", "s-appointments", "s-directions", "s-customer", "s-experience", "s-handover",
    "s-housing", "s-clarify", "s-locker", "s-complaint", "s-figures", "s-error", "s-position",
    "s-price", "s-survey", "s-priority", "s-feedback", "s-environment", "s-transfer", "s-pressure",
    "s-sources", "s-evidence", "s-interview", "s-recommend", "s-review", "s-decision",
  ];
  assert.deepEqual(cards.slice(0, 26).map((card) => card.id), weeklyIds);
  assert.equal(cards.length, 36);
  assert.equal(new Set(cards.map((c) => c.id)).size, 36);
  assert.equal(new Set(cards.map((c) => c.cue)).size, 36);
  assert.deepEqual(new Set(cards.map((c) => c.category)), new Set(["人物", "地点", "物品与技术", "经历与事件", "职场与学习", "社会与环境"]));
  for (const [i, card] of cards.entries()) {
    if (i < 26) assert.equal(card.week, i + 1);
    else assert(!card.week);
    assert(card.title && card.topic && card.warmups.length >= 2 && card.strong && card.annotation);
    assert.equal(card.bullets.length, 4);
    assert.equal(card.follow.length, 3);
    assert(card.idioms.length >= 3 && card.idioms.length <= 5);
    assert.equal(new Set(card.idioms.map(([en]) => en)).size, card.idioms.length);
    assert(card.idioms.every(([en, zh]) => /[a-z]/i.test(en) && /\p{Script=Han}/u.test(zh)));
  }
});
test("every week has an individual chart, letter, essay and timed three-part oral prompt", () => {
  const speaking = speakingBank(),
    questions = new Set(),
    letters = new Set(),
    charts = new Set(),
    essays = new Set();
  for (let i = 1; i <= 26; i++) {
    const [chart, essay] = writingBank("academic", i),
      [letter] = writingBank("general", i),
      oral = speaking[i - 1];
    assert.equal(chart.id, "week-" + i + "-chart");
    assert.equal(letter.id, "week-" + i + "-letter");
    assert.equal(essay.id, "week-" + i + "-essay");
    checkEssaySupport(essay);
    charts.add(chart.id);
    letters.add(letter.strong);
    essays.add(essay.prompt);
    assert(
      chart.table
        .slice(1)
        .flat()
        .filter((x) => typeof x === "number").length >= 6,
    );
    assert(
      oral.warmups.length >= 2 &&
        oral.bullets.length === 4 &&
        oral.follow.length === 3,
    );
    oral.follow.forEach((q) => questions.add(q));
    const context = aiContext(
      chart,
      "第二稿",
      "My first draft.",
      "Fix the percentage-point comparison",
    );
    assert(
      context.includes(JSON.stringify(chart.table)) &&
        context.includes("My first draft.") &&
        context.includes("percentage-point"),
    );
    assert(aiContext(oral, "Part 2").includes("发音无法由转写评定"));
  }
  assert.equal(charts.size, 26);
  assert.equal(letters.size, 26);
  assert.equal(essays.size, 26);
  assert.equal(questions.size, 78);
  assert.notEqual(
    labKey("writing", "a-library", 1),
    labKey("writing", "a-library", 2),
  );
});
