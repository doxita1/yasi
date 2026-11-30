import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { cet4GrammarUnits } from "../public/cet4-grammar.js";
import {
  grammarCategories,
  grammarUnits,
  isGrammarAnswerCorrect,
} from "../public/advanced-grammar.js";
import {
  grammarDrills, drillLevels, drillScore, isDrillAnswerCorrect,
} from "../public/grammar-drills.js";

test("legacy accuracy routes keep their original sixteen units and answer keys", () => {
  const digest = createHash("sha256")
    .update(JSON.stringify(grammarUnits.slice(0, 16)))
    .digest("hex");
  assert.equal(digest, "6a17c14e48165312a0e5c1211121b140b265510aab2c65a63c92a71ca85d5a84");
  assert.deepEqual(grammarUnits.slice(16).map(([title]) => title), [
    "主干识别与后置定语", "被动语态与流程描述", "情态动词与委婉建议",
    "名词性从句与形式主语", "介词前置定语从句", "分词作结果与伴随状语",
    "条件、目的与结果状语", "否定倒装与句首强调", "强调句与信息焦点",
    "逗号拼接与连写句排错", "同位语与学术信息压缩", "长难句拆解与重组",
  ]);
});

test("each complete nine-field grammar unit accepts its listed forms and rejects blanks and wrong answers", () => {
  assert.equal(grammarUnits.length, 28);
  for (const unit of grammarUnits) {
    const [title, label, context, gap, forms, error, revision, explanation, transfer] = unit;
    assert.equal(unit.length, 9, title);
    for (const field of [title, label, context, gap, error, revision, explanation, transfer])
      assert.ok(typeof field === "string" && field.trim(), title);
    assert.match(title, /\p{Script=Han}/u);
    assert.match(explanation, /\p{Script=Han}/u);
    assert.match(gap, /___/);
    assert.notEqual(error, revision, title);
    assert.ok(Array.isArray(forms) && forms.length > 0, title);
    for (const form of forms) {
      assert.ok(typeof form === "string" && form.trim(), title);
      assert.ok(isGrammarAnswerCorrect(unit, form), title);
      assert.ok(isGrammarAnswerCorrect(unit, "  " + form.toUpperCase() + "  "), title);
    }
    assert.equal(isGrammarAnswerCorrect(unit, "   "), false, title);
    assert.equal(isGrammarAnswerCorrect(unit, "no matching expression"), false, title);
  }
  assert.equal(isGrammarAnswerCorrect(grammarUnits[17], "presses"), false);
  assert.equal(isGrammarAnswerCorrect(grammarUnits[23], "had"), false);
});

test("the four grammar filters partition all 28 original route indices", () => {
  assert.deepEqual(Object.keys(grammarCategories), [
    "基础与语态", "从句与非谓语", "高分句式与排错", "论证与数据精度",
  ]);
  for (const indices of Object.values(grammarCategories))
    assert.ok(indices.length > 0);
  assert.deepEqual(
    Object.values(grammarCategories).flat().sort((a, b) => a - b),
    [...grammarUnits.keys()],
  );
});

test("all 28 legacy nine-field records retain their complete pre-drill digest", () => {
  const digest = createHash("sha256").update(JSON.stringify(grammarUnits)).digest("hex");
  assert.equal(digest, "1311b91fd099e463b4288eaaad38c876ce3e6578bdaa347d5b7668b0b3dda773");
});

test("28 indexed micro-lessons carry 84 explained contrasts and 168 distinct graded questions", () => {
  assert.deepEqual(grammarDrills.map(lesson => lesson.title), grammarUnits.map(unit => unit[0]));
  assert.equal(drillLevels.length, 3);
  const prompts = new Set();
  for (const lesson of grammarDrills) {
    assert.match(lesson.rule, /\p{Script=Han}/u);
    assert.equal(lesson.contrasts.length, 3);
    for (const [wrong, right, note] of lesson.contrasts) {
      assert.ok(wrong.trim() && right.trim());
      assert.notEqual(wrong, right);
      assert.match(note, /\p{Script=Han}/u);
    }
    assert.deepEqual(lesson.questions.map(q => q.type), ["choice", "choice", "gap", "gap", "choice", "choice"]);
    for (const q of lesson.questions) {
      assert.ok(!prompts.has(q.prompt), q.prompt);
      prompts.add(q.prompt);
      assert.match(q.explanation, /\p{Script=Han}/u);
      assert.ok(q.answers.length);
      assert.equal(isDrillAnswerCorrect(q, ""), false);
      assert.equal(isDrillAnswerCorrect(q, "no matching answer"), false);
      if (q.type === "choice") {
        assert.equal(q.options.length, 4);
        assert.equal(new Set(q.options).size, 4);
        assert.equal(q.options.filter(option => isDrillAnswerCorrect(q, option)).length, 1);
      } else {
        assert.match(q.prompt, /___/);
        for (const answer of q.answers) {
          assert.ok(answer?.trim(), q.prompt);
          assert.ok(isDrillAnswerCorrect(q, "　" + answer.toUpperCase() + "　"), q.prompt);
        }
      }
    }
  }
  assert.equal(prompts.size, 168);
  const past = grammarDrills[10].questions[3];
  assert.ok(isDrillAnswerCorrect(past, "analysed") && isDrillAnswerCorrect(past, "analyzed"));
  const passive = grammarDrills[17].questions[3];
  assert.ok(isDrillAnswerCorrect(passive, "had been labelled") && isDrillAnswerCorrect(passive, "HAD BEEN LABELED"));
});

test("drill scores support old attempts, drafts, checked answers and individual retries", () => {
  assert.equal(drillScore(), 0);
  assert.equal(drillScore(null), 0);
  const drills = {
    q1: { value: "were", checked: true, correct: false },
    q2: { value: "have", checked: true, correct: true },
    q3: { value: "draft", checked: false, correct: false },
    q4: { value: "", checked: false, correct: false },
    q9: { checked: true, correct: true },
  };
  assert.equal(drillScore(drills), 1);
  drills.q1 = { value: "is", checked: true, correct: true };
  assert.equal(drillScore(drills), 2);
});

test("12 separately keyed CET-4 lessons have 96 distinct, explained and gradable questions", () => {
  const ids = Array.from({ length: 12 }, (_, i) => "cet4-" + (i + 1));
  assert.deepEqual(cet4GrammarUnits.map(lesson => lesson.id), ids);
  const prompts = new Set();
  for (const lesson of cet4GrammarUnits) {
    assert.match(lesson.title, /\p{Script=Han}/u);
    assert.match(lesson.rule, /\p{Script=Han}/u);
    assert.match(lesson.transfer.prompt, /\p{Script=Han}/u);
    assert.match(lesson.transfer.example, /[a-z]/i);
    assert.ok([3, 4].includes(lesson.contrasts.length));
    for (const [wrong, right, note] of lesson.contrasts) {
      assert.ok(wrong.trim() && right.trim() && wrong !== right);
      assert.match(note, /\p{Script=Han}/u);
    }
    assert.deepEqual(lesson.questions.map(q => q.type),
      ["choice", "choice", "choice", "choice", "gap", "gap", "gap", "gap"]);
    assert.ok(lesson.questions.some(q => q.answers.length > 1), lesson.title);
    const records = {};
    for (const [i, question] of lesson.questions.entries()) {
      assert.ok(!prompts.has(question.prompt));
      prompts.add(question.prompt);
      assert.match(question.explanation, /\p{Script=Han}/u);
      assert.equal(isDrillAnswerCorrect(question, ""), false);
      assert.equal(isDrillAnswerCorrect(question, "unrelated answer"), false);
      assert.ok(question.answers.length > 0);
      if (i < 4) {
        assert.equal(question.options.length, 4);
        assert.equal(new Set(question.options).size, 4);
        assert.deepEqual(question.options.filter(option => isDrillAnswerCorrect(question, option)), question.answers);
      } else {
        assert.match(question.prompt, /___/);
        for (const form of question.answers) {
          const value = "　" + form.toUpperCase().replaceAll("'", "’") + "　";
          assert.ok(isDrillAnswerCorrect(question, value), question.prompt + " / " + value);
        }
      }
      records["q" + (i + 1)] = { value: question.answers[0], checked: true, correct: isDrillAnswerCorrect(question, question.answers[0]) };
    }
    assert.equal(drillScore(records, 8), 8);
    records.q8 = { value: "", checked: false, correct: false };
    assert.equal(drillScore(records, 8), 7);
    assert.equal(drillScore(records), 6);
  }
  assert.equal(prompts.size, 96);
});
