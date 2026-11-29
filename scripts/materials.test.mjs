import test from "node:test";
import assert from "node:assert/strict";
import { units, materialCategories } from "../public/material-lessons.js";
import { mountMaterials } from "../public/materials.js";
import { dayPlan, deskHtml, isDayDone, labReportHtml } from "../public/exam-desk.js";
import { cleanAnswer } from "../public/mock-format.js";
import { getState } from "../public/sync.js";

const originalIds = ["evidence", "rates", "clauses", "forms", "scope", "work"];
const addedIds = [
  "paraphrase-listen", "corpus-spelling", "reading-headings", "reading-synonym",
  "writing-ideas", "writing-collocations", "speaking-fluency", "band-criteria",
];

test("The catalogue offers the 14 workshops across all five subject filters", () => {
  assert.deepEqual(materialCategories, [
    "词汇与听写", "语法与长难句", "阅读策略", "写作与口语", "评分与备考",
  ]);
  assert.equal(units.length, 14);
  assert.deepEqual(new Set(units.map((u) => u.id)), new Set([...originalIds, ...addedIds]));
  assert.deepEqual(new Set(units.map((u) => u.category)), new Set(materialCategories));
});

test("Every materials workshop has an original case, four usable tasks and a separate production task", () => {
  const ids = new Set(),
    questions = new Set();
  for (const unit of units) {
    assert.match(unit.id, /^[a-z][a-z0-9-]+$/);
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
    assert.ok(unit.text.split(/\s+/).length >= 30);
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
    if (oddWeek < originalIds.length) assert.equal(route, legacy);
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
  for (const id of originalIds) {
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
