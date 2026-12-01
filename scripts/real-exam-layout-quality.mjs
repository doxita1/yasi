import assert from "node:assert/strict";
import { parseFragment } from "parse5";
import { renderObjectiveGroup } from "../public/real-exams-layout.js";
import { gapPattern } from "../public/real-exams-print.js";
import { answerVariants, gradeExam } from "../public/real-exams-grader.js";

const attr = (n, name) => n.attrs?.find(a => a.name === name)?.value;
const hasClass = (n, name) => (attr(n, "class") || "").split(/\s+/).includes(name);
function* walk(root) {
  yield root;
  for (const child of root.childNodes || []) yield* walk(child);
}
const visibleText = node => [...walk(node)].filter(n => n.nodeName === "#text").map(n => n.value).join(" ");
const words = s => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function verifyRenderedGroup(group, rows, html = renderObjectiveGroup(group, rows)) {
  const dom = [...walk(parseFragment(html))];
  const attributes = name => dom.map(node => attr(node, name)).filter(v => v !== undefined);
  const expected = rows.map(q => q.number).sort((a,b) => a-b);
  const gaps = new Set([...group.text.matchAll(gapPattern(expected))].map(m => Number(m[1] || m[2])));
  const fullInline = rows.every(q => ["fill","matching"].includes(q.type) && gaps.has(q.number));
  assert.deepEqual(attributes("data-paper-answer").map(Number).sort((a,b) => a-b), expected, "Every question needs exactly one response control");
  assert.deepEqual(attributes("id").filter(v => v.startsWith("paper-question-")).map(v => Number(v.slice(15))).sort((a,b) => a-b), expected, "Every question needs exactly one location");
  const context = words(dom.filter(n => hasClass(n, "re-group-text")).map(visibleText).join(" "));
  for (const node of dom.filter(n => hasClass(n, "re-question-stem"))) {
    const stem = words(visibleText(node));
    // Cover punctuation drift and a dropped opening word in copied source rows.
    const tokens = stem.split(" ");
    if (tokens.length >= 5) {
      const copy = tokens.length >= 8 ? tokens.slice(1, -1).join(" ") :
        ["the","for"].includes(tokens[0]) ? tokens.slice(1).join(" ") : stem;
      assert.ok(!(" "+context+" ").includes(" "+copy+" "), "Stem printed above its own row: " + stem);
    }
  }
  const cardNumbers = [];
  for (const groupNode of dom.filter(n => attr(n, "data-re-members") !== undefined)) {
    const ids = attr(groupNode, "data-re-members").split(",").map(Number);
    cardNumbers.push(...ids);
    const q = rows.find(item => item.number === ids[0]);
    const cards = [...walk(groupNode)].filter(n => n.tagName === "button" && attr(n, "data-re-option") !== undefined);
    assert.ok(q, "Unknown response card group");
    if (q.unorderedGroup) {
      assert.deepEqual(ids, rows.filter(r => r.unorderedGroup === q.unorderedGroup).map(r => r.number),
        "Choose-multiple questions must share a single option pool");
    }
    assert.deepEqual(cards.map(n => attr(n,"data-re-option")), q.options, "Missing or reordered response cards at Q"+q.number);
    if (q.type === "choice" && !group.hasGraphic) {
      for (const card of cards) {
        assert.ok([...walk(card)].some(n => hasClass(n,"re-choice-text") && visibleText(n).trim()), "Missing printed option text at Q"+q.number);
      }
    }
  }
  for (const q of rows) {
    const control = dom.find(n => attr(n,"data-paper-answer") === String(q.number));
    if (fullInline) {
      const ancestors = [];
      for (let parent = control.parentNode; parent; parent = parent.parentNode) ancestors.push(parent);
      assert.ok(ancestors.some(n => hasClass(n,"re-inline-question") && attr(n,"id") === "paper-question-"+q.number), "Answer outside its inline gap at Q"+q.number);
      assert.ok(ancestors.some(n => hasClass(n,"re-group-text")), "Inline answer detached from the printed question at Q"+q.number);
    }
    if (["choice","tfng","ynng"].includes(q.type)) {
      assert.ok(cardNumbers.includes(q.number), "Missing clickable options at Q"+q.number);
    } else if (q.type === "fill") {
      assert.ok(control.tagName === "input" && attr(control,"type") === "text", "Missing fill-in box at Q"+q.number);
    }
  }
}

export function verifyGradedGroup(group, rows) {
  const responses = Object.fromEntries(rows.map((q,i) => [q.number, [answerVariants(q.answer)[0], "incorrect entry", ""][i % 3]]));
  const {results} = gradeExam(rows,responses);
  const html = renderObjectiveGroup(group,rows,{submitted:true,responses,results});
  const dom = [...walk(parseFragment(html))];
  for (const [index,q] of rows.entries()) {
    const location = dom.find(n => attr(n,"id") === "paper-question-"+q.number);
    const badges = [...walk(location)].filter(n => hasClass(n,"re-feedback"));
    assert.equal(badges.length,1,"Missing local graded verdict at Q"+q.number);
    assert.equal(attr(badges[0],"data-verdict"),results[index].correct ? "right" : "wrong");
    const official = q.unorderedGroup ? rows.filter(r => r.unorderedGroup === q.unorderedGroup).map(r => r.answer).join(" / ") : q.answer;
    const printed = [...walk(badges[0])].find(n => n.tagName === "strong");
    assert.equal(printed && visibleText(printed),official,"Missing local official answer at Q"+q.number);
  }
  const strips = dom.filter(n => hasClass(n,"re-group-key"));
  assert.equal(strips.length,1,"Missing group answer comparison");
  const keys = [...walk(strips[0])].filter(n => n.tagName === "strong").map(visibleText);
  const expected = rows.filter((q,i) => !q.unorderedGroup || rows.findIndex(r => r.unorderedGroup === q.unorderedGroup) === i)
    .map(q => q.unorderedGroup ? rows.filter(r => r.unorderedGroup === q.unorderedGroup).map(r => r.answer).join(" / ") : q.answer);
  assert.deepEqual(keys,expected,"The group comparison must show every official answer and each unordered set once");
}
