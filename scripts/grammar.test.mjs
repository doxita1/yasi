import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  grammarCategories,
  grammarUnits,
  isGrammarAnswerCorrect,
} from "../public/advanced-grammar.js";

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
