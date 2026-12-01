import assert from "node:assert/strict";
import test from "node:test";
import { parseFragment } from "parse5";
import {
  clampSplit, normalizeDeskPrefs, normalizeHighlights, optionEliminations,
  putHighlight, removeHighlight, renderHighlights, stepSplit,
} from "../public/exam-tools.js";

const marks = html => parseFragment(html).childNodes.filter(node => node.tagName === "mark");
const attribute = (node, name) => node.attrs.find(attr => attr.name === name)?.value;
const textContent = node => node.nodeName === "#text" ? node.value : node.childNodes.map(textContent).join("");

test("legacy text annotations keep their original words and migrate to yellow", () => {
  assert.deepEqual(normalizeHighlights(["  English text", { text: "second", color: "mint", scope: 1, start: 7 },
    { text: "third", color: "unknown" }, null, "   ", {}, 17]), [
    { text: "  English text", color: "yellow" }, { text: "second", color: "mint", scope: "1", start: 7 },
    { text: "third", color: "yellow" },
  ]);
  const html = renderHighlights("cat cat cat", ["cat", { text: "cat", color: "pink", scope: "A", start: 8 }], { scope: "A" });
  assert.deepEqual(marks(html).map(node => attribute(node, "data-color")), ["yellow", "pink"]);
  assert.equal(html.split(" cat ").length, 2);
  assert.deepEqual(normalizeHighlights({}), []);
});

test("overpainting preserves the surrounding notes, removes a single color, and leaves other paragraphs alone", () => {
  const original = [
    { scope: "A", start: 0, text: "abcdef", color: "yellow" },
    { scope: "B", start: 0, text: "abcdef", color: "pink" },
  ];
  const painted = putHighlight(original, { scope: "A", start: 2, text: "cd", color: "mint" });
  const html = renderHighlights("abcdef", painted, { scope: "A" });
  assert.deepEqual(marks(html).map(node => [textContent(node), attribute(node, "data-color")]),
    [["ab", "yellow"], ["cd", "mint"], ["ef", "yellow"]]);
  const middle = Number(attribute(marks(html)[1], "data-exam-note"));
  const cleared = removeHighlight(painted, middle);
  const result = renderHighlights("abcdef", cleared, { scope: "A" });
  assert.equal(textContent(parseFragment(result)), "abcdef");
  assert.deepEqual(marks(result).map(textContent), ["ab", "ef"]);
  assert.equal(attribute(marks(renderHighlights("abcdef", cleared, { scope: "B" }))[0], "data-color"), "pink");
  assert.deepEqual(putHighlight(painted, painted[middle]), painted);
  assert.equal(original.length, 2);
});

test("overlapping legacy strings and evidence render once with escaped passage text", () => {
  const source = "A < B & C > D";
  const html = renderHighlights(source, ["< B & C", "B & C > D"], { evidence: "B & C" });
  assert.equal(textContent(parseFragment(html)), source);
  assert.deepEqual(marks(html).map(textContent), ["< ", "B & C", " > D"]);
  const evidence = marks(html)[1];
  assert.equal(attribute(evidence, "id"), "reading-evidence");
  assert.equal(attribute(evidence, "tabindex"), "-1");
  assert.equal(attribute(evidence, "data-exam-note"), undefined);
  assert.match(html, /B &amp; C/);
  assert.equal(marks(html).every(note => note.childNodes.every(node => node.nodeName === "#text")), true);
  assert.equal(renderHighlights("word", [], { evidence: "missing" }), "word");
});

test("Cambridge annotations retain absolute offsets across printed paragraph and label boundaries", () => {
  const notes = [{ start: 7, scope: "3", text: "A pear", color: "mint" }];
  for (const [chunk, offset, expected] of [["A", 7, "A"], [" pear tree", 8, " pear"]]) {
    const html = renderHighlights(chunk, notes, { scope: "3", offset });
    assert.equal(textContent(marks(html)[0]), expected);
    assert.equal(attribute(marks(html)[0], "data-exam-note"), "0");
  }
  assert.equal(renderHighlights("Different", notes, { scope: "3", offset: 7 }), "Different");
});

test("split is clamped for dragging, keyboard nudges and untrusted saved preferences", () => {
  assert.deepEqual([0, 36, 52.123, 66, 100, NaN, Infinity].map(clampSplit), [36, 36, 52.1, 66, 66, 50, 50]);
  assert.equal(stepSplit(36, "ArrowLeft"), 36);
  assert.equal(stepSplit(65, "ArrowRight"), 66);
  assert.equal(stepSplit(50, "ArrowLeft"), 48);
  assert.equal(stepSplit(48, "ArrowRight"), 50);
  assert.equal(stepSplit(54, "ArrowDown"), 54);
  for (const fontScale of ["sm", "md", "lg"]) {
    assert.deepEqual(normalizeDeskPrefs({ fontScale, split: 45 }), { fontScale, split: 45 });
  }
  assert.deepEqual(normalizeDeskPrefs({ fontScale: "__proto__", split: -12 }), { fontScale: "md", split: 36 });
  assert.deepEqual(normalizeDeskPrefs(), { fontScale: "md", split: 50 });
});

test("elimination toggles per question and option, and choosing clears just that distractor", () => {
  const state = optionEliminations();
  assert.equal(state.toggle(1, "FALSE"), true);
  assert.equal(state.toggle(1, "FALSE"), false);
  state.toggle(1, "FALSE");
  state.toggle(1, "NOT GIVEN");
  state.toggle(2, "FALSE");
  state.select(1, "FALSE");
  assert.equal(state.has(1, "FALSE"), false);
  assert.equal(state.has(1, "NOT GIVEN"), true);
  assert.equal(state.has(2, "FALSE"), true);
  assert.equal(state.toggle(1, "TRUE", true), false);
  state.clear();
  assert.equal(state.has(1, "NOT GIVEN"), false);
  assert.equal(state.has(2, "FALSE"), false);
});
