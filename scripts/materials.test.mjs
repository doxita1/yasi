import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { units, materialCategories } from "../public/material-lessons.js";
import { mountMaterials } from "../public/materials.js";
import { dayPlan, deskHtml, isDayDone, labReportHtml } from "../public/exam-desk.js";
import { cleanAnswer } from "../public/mock-format.js";
import { esc } from "../public/icons.js";
import { getState } from "../public/sync.js";

const originalIds = ["evidence", "rates", "clauses", "forms", "scope", "work"];
const addedIds = [
  "paraphrase-listen", "corpus-spelling", "reading-headings", "reading-synonym",
  "writing-ideas", "writing-collocations", "speaking-fluency", "band-criteria",
];
const newIds = [
  "sentence-core", "grammar-inversion", "listen-distractors", "reading-tfng-traps",
  "writing-process-flow", "speaking-part-three",
];
const levels = ["四级夯基", "雅思 6.0–6.5", "雅思 7.0+ 冲刺"];
const bookTags = new Set([
  "刘洪波真经", "王陆语料库", "顾家北词伙", "Simon 写作", "黑眼睛听力",
  "基础语法精讲", "官方评分标准", "口语场景习语", "核心词表精练",
]);

test("The catalogue offers 20 workshops across the five subjects and three levels", () => {
  assert.deepEqual(materialCategories, [
    "词汇与听写", "语法与长难句", "阅读策略", "写作与口语", "评分与备考",
  ]);
  assert.equal(units.length, 20);
  assert.deepEqual(units.map((u) => u.id), [...originalIds, ...addedIds, ...newIds]);
  assert.deepEqual(new Set(units.map((u) => u.category)), new Set(materialCategories));
  assert.deepEqual(new Set(units.map((u) => u.level)), new Set(levels));
});

test("The published 14 scenarios, task slots, transfer prompts and models retain their original content", () => {
  const published = units.slice(0, 14).map(u => [u.id, u.text, u.tasks, u.transfer, u.model]);
  assert.equal(createHash("sha256").update(JSON.stringify(published)).digest("hex"),
    "f1f1bf63593c417dda1027a9cad62cc5d6cf68f0298238e907f30cb1b11f6aa3");
});

test("Each task has a literal passage excerpt, and each workshop has an actionable teaching and transfer sequence", () => {
  const destinations = new Set(["accuracy", "listening", "reading", "writing", "speaking", "pastpapers", "mocks", "words", "dictation"]);
  assert.ok(new Set(units.map(u => u.minutes)).size >= 4);
  for (const u of units) {
    assert.ok(Number.isInteger(u.minutes) && u.minutes >= 6 && u.minutes <= 16, u.id);
    assert.equal(u.duration, u.minutes + " 分钟");
    assert.ok(bookTags.has(u.bookTag), u.id);
    for (const item of [u.summary, u.method.rule, u.method.pitfall]) assert.match(item, /\p{Script=Han}/u, u.id);
    for (const items of [u.method.steps, u.rubric]) {
      assert.equal(items.length, 3, u.id);
      assert.equal(new Set(items).size, 3, u.id);
      assert.ok(items.every(item => /\p{Script=Han}/u.test(item)), u.id);
    }
    assert.equal(u.evidence.length, u.tasks.length, u.id);
    for (const excerpt of u.evidence) {
      assert.ok(excerpt.trim() && u.text.toLowerCase().includes(excerpt.toLowerCase()), u.id + " " + excerpt);
    }
    assert.ok([3, 4].includes(u.vocabCards.length), u.id);
    assert.equal(new Set(u.vocabCards.map(card => card.term.toLowerCase())).size, u.vocabCards.length, u.id);
    for (const card of u.vocabCards) {
      for (const key of ["term", "paraphrase"]) assert.match(card[key], /[A-Za-z]/, u.id + " " + key);
      for (const key of ["zh", "note"]) assert.match(card[key], /\p{Script=Han}/u, u.id + " " + key);
    }
    assert.ok([2, 3].includes(u.relatedRoutes.length), u.id);
    for (const [route, label] of u.relatedRoutes) assert.ok(destinations.has(route) && label.trim(), u.id);
  }
});

test("Every materials workshop has an original case, four usable tasks and a separate production task", () => {
  const ids = new Set(),
    questions = new Set();
  for (const unit of units) {
    assert.match(unit.id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(!ids.has(unit.id));
    ids.add(unit.id);
    for (const field of [
      "name",
      "source",
      "category",
      "text",
      "transfer",
      "words",
      "model",
    ])
      assert.ok(unit[field]?.trim(), unit.id + " " + field);
    assert.ok(unit.text.split(/\s+/).length >= (newIds.includes(unit.id) ? 45 : 30));
    assert.equal(unit.tasks.length, 4);
    assert.ok(
      unit.tasks.some((task) => task[3]) && unit.tasks.some((task) => !task[3]),
      unit.id,
    );
    assert.ok(unit.model.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)?.length >= 6);
    for (const [prompt, accepted, reason, opts] of unit.tasks) {
      assert.ok(prompt.trim() && reason.trim() && accepted.trim());
      assert.match(reason, /\p{Script=Han}/u, prompt);
      assert.ok(!questions.has(prompt));
      questions.add(prompt);
      const answers = accepted.split("|").map(cleanAnswer);
      assert.ok(answers.every(Boolean), prompt);
      assert.equal(answers.length, new Set(answers).size);
      if (!opts) continue;
      const options = opts.split("|").map(cleanAnswer);
      assert.equal(new Set(options).size, options.length);
      assert.ok(options.length >= 2);
      assert.equal(
        options.filter((choice) => answers.includes(choice)).length,
        1,
        prompt,
      );
    }
  }
});

test("All 13 odd-week fifth days have distinct workshops, link every case and retain their original bindings", () => {
  const primary = new Set();
  const linked = new Set();
  for (let w = 1; w <= 26; w += 2) {
    const { route, materialRoutes } = dayPlan((w - 1) * 6 + 5);
    const oddWeek = (w - 1) / 2;
    const legacy = "materials/" + originalIds[oddWeek % originalIds.length];
    assert.equal(materialRoutes[0], route);
    assert.ok(materialRoutes.includes(legacy), "Week " + w + " originally linked to " + legacy);
    assert.equal(route, "materials/" + [...originalIds, ...addedIds][oddWeek]);
    for (const path of materialRoutes) linked.add(path);
    primary.add(route);
  }
  assert.equal(primary.size, 13);
  for (const id of originalIds) assert.ok(primary.has("materials/" + id));
  assert.deepEqual(linked, new Set(units.map((unit) => "materials/" + unit.id)));
});

test("Original attempt and rewrite keys reopen answers, feedback and private drafts", (t) => {
  const state = getState();
  const { attempts, drafts } = state;
  state.attempts = {};
  state.drafts = {};
  t.after(() => Object.assign(state, { attempts, drafts }));
  for (const id of [...originalIds, ...addedIds]) {
    const key = "material:" + id;
    state.attempts[key] = {
      startedAt: "2026-01-01T10:00:00Z", itemIndex: 1,
      answers: { 1: { text: "previous answer", submitted: true, correct: false } },
    };
    const text = "My previously saved rewrite for " + id;
    state.drafts[key + ":rewrite"] = { revision: 1, text };
    const el = new EventTarget();
    const unmount = mountMaterials(el, { unit: id });
    assert.ok(el.innerHTML.includes("QUESTION 2 / 4"));
    assert.ok(el.innerHTML.includes("需要订正"));
    assert.ok(el.innerHTML.includes(text));
    unmount();
  }
});

test("All 80 question views highlight their own literal evidence only after a check", t => {
  const state = getState();
  const previous = state.attempts;
  state.attempts = {};
  t.after(() => { state.attempts = previous; });
  for (const u of units) {
    const key = "material:" + u.id;
    const el = new EventTarget();
    for (const [i, excerpt] of u.evidence.entries()) {
      const route = { unit: u.id, question: "q" + (i + 1) };
      const before = mountMaterials(el, route);
      assert.doesNotMatch(el.innerHTML, /<mark\b/);
      before();
      state.attempts[key] = { answers: { [i]: { text: u.tasks[i][1].split("|")[0], submitted: true, correct: true } } };
      const after = mountMaterials(el, route);
      const passage = el.innerHTML.match(/<p\b[^>]*class="materialPassage"[^>]*>([\s\S]*?)<\/p>/)?.[1];
      const highlight = passage?.match(/<mark class="matEvidence">([\s\S]*?)<\/mark>/);
      assert.ok(highlight, u.id + " task " + (i + 1));
      assert.equal(highlight[1].toLowerCase(), esc(excerpt).toLowerCase());
      assert.equal(passage.replace(highlight[0], highlight[1]), esc(u.text));
      after();
    }
  }
});

test("An existing week-13 reflection keeps its workshop while a new week-13 reflection requires the new one", (t) => {
  const state = getState();
  const { attempts, drafts } = state;
  state.attempts = { "material:evidence": { completed: true, labRoute: "materials/evidence" } };
  state.drafts = {};
  t.after(() => Object.assign(state, { attempts, drafts }));
  const day = (13 - 1) * 6 + 5;
  const key = "examday:" + day;
  const newRoute = dayPlan(day).route;
  assert.equal(newRoute, "materials/paraphrase-listen");
  assert.equal(isDayDone(day), false);

  state.drafts[key + ":response"] = { text: "My old reflection", revision: 1 };
  assert.equal(dayPlan(day).route, "materials/evidence");
  state.attempts[key] = { transferDone: true, completed: false };
  assert.equal(isDayDone(day), true);

  state.attempts[key] = { transferDone: true, completed: false, linkedRoute: newRoute };
  assert.equal(dayPlan(day).route, newRoute);
  assert.equal(isDayDone(day), false);
  state.attempts["material:paraphrase-listen"] = { completed: true, labRoute: newRoute };
  assert.equal(isDayDone(day), true);
});

test("The chart workshop distinguishes headcounts, proportions and percentage points", () => {
  const unit = units.find((u) => u.id === "rates");
  const numbers = [...unit.text.matchAll(/\d+%?/g)].map((match) => match[0]);
  for (const value of ["200", "300", "30%", "26%", "20%", "32%"])
    assert.ok(numbers.includes(value));
  const headcount = unit.tasks.find(([p]) => p.includes("How many more"));
  assert.equal(Number(headcount[1]), 300 * 0.26 - 200 * 0.3);
  assert.equal(unit.tasks[0][1], "points");
  assert.ok(unit.tasks[3][1].split("|").includes("share"));
});

test("Workshop totals count submitted work once and combine correctly with checked grammar answers", (t) => {
  const state = getState();
  const { attempts } = state;
  state.attempts = {};
  t.after(() => { state.attempts = attempts; });
  for (const [i, unit] of units.entries()) {
    state.attempts["material:" + unit.id] = {
      labRoute: "materials/" + unit.id, labTitle: unit.name,
      completed: i !== 0, correct: 3, graded: 4,
    };
  }
  const completed = units.length - 1;
  const report = labReportHtml();
  assert.ok(report.includes("已完成 " + completed + " / " + units.length + " 组工作坊，1 组进行中"));
  assert.ok(report.includes("首次答对 " + completed * 3 + " / " + completed * 4));

  const grammar = { labArea: "grammar", labRoute: "accuracy/1", completed: true, checked: true };
  state.attempts = { "accuracy:0": { ...grammar, correct: false } };
  assert.match(deskHtml(), /<b>0%<\/b>/);
  state.attempts["accuracy:0"].correct = true;
  assert.match(deskHtml(), /<b>100%<\/b>/);
  state.attempts["material:rates"] = { labRoute: "materials/rates", completed: true, correct: 3, graded: 4 };
  assert.match(deskHtml(), /<b>80%<\/b>/);
});
