import assert from "node:assert/strict";
import test from "node:test";
import { textIssues } from "./real-exam-text-quality.mjs";
import { verifyRenderedGroup } from "./real-exam-layout-quality.mjs";
import { renderObjectiveGroup } from "../public/real-exams-layout.js";

test("the English gate rejects corrupt words, typography and horizontal column splices", () => {
  const label = "cam2-a T1 reading part 1 text";
  for (const copy of [
    "The usual visitrs travelled there.", "Many traveUers arrived before lunch.",
    "The portWatch was offered online.", "The funds were kept atOllantaytambo.",
    "That sug3ests a new idea.", "Study reached ¢ a conclusion.", "The | event.",
    "River deltas are difficult places The usual way to reclaim the seabed",
    "The robots can the press", "The LGVs The company has chosen",
    "[missing passage]", "The well goes beyond the edge of: the old city.",
    "A heading\n\n: Another example."
  ]) assert.ok(textIssues(label,copy).length, copy);
  assert.deepEqual(textIssues(label,"In the 1980s, many travellers carried 5kg of luggage."),[]);
  assert.deepEqual(textIssues(label,"You are required to: complete the task."),[]);
  assert.ok(textIssues("cam8-a T1 listening part 3 audioscript","How far is it? i\nSUE: Three miles.").length);
});

test("source-specific spelling exceptions do not escape a candidate's original answer", () => {
  const label = "cam13-g T3 writing 1 sample";
  const exceptions = {[label]:["deseeses"]};
  assert.deepEqual(textIssues(label,"They are dirty with deseeses.",exceptions),[]);
  assert.ok(textIssues("cam13-g T3 writing 1 comment","They are dirty with deseeses.",exceptions).length);
  assert.deepEqual(textIssues("cam10-a T1 reading group 1 text","| Name | Age |\n|---|---|\n| Anna | 17 |"),[]);
});

test("OCR checks catch dictionary words, border ink and damaged list markers", () => {
  const passage = "cam18-g T1 reading part 1 text";
  for (const copy of [
    "e All injuries", "e-If you paid", "e = The following", "You can apply: e you are employed",
    "Birthdays\n\ns\n\nAnother item.", "Modem glass plants.", "But 1 expect it to work.",
    "'l think we agree.'", "They don t happen.", "If s easy.", "They l give individual help.",
    "They studied maths j throughout.", "They left.\n\nT es t 1\n\nThe next day.",
    "They left.\n\nReading\n\nThe next day.", "'She said,,", "The answer,. Yes.",
    "The book,•", "A question?,", "They arrived.,", "The work they could do.1",
  ]) assert.ok(textIssues(passage, copy).length, copy);
  for (const copy of [
    "• If you paid by card, contact the bank.", "Use e-mail.",
    "Compare 32.1 with 45.1, etc., then try the next example.",
    "They measured it in the U.S., too.", "They arrived at 5 p.m., as agreed.",
    "What have Plants Ever Done for Us?, published in London.", "'[P]roviding support' is the phrase.",
  ]) assert.deepEqual(textIssues(passage, copy), [], copy);
  for (const label of ["cam18-g T1 speaking 1 prompt", "cam15-g T3 listening group 1 text"]) {
    assert.ok(textIssues(label, "Choices\ne driving in London").length, label);
  }
});

test("the passage gate distinguishes prose continuations from lists and new paragraphs", () => {
  const label = "cam10-a T1 reading part 2 text";
  const opening = "The number of visitors to the island increased over the summer because of";
  for (const second of ["the fine weather.", "- among other things - the weather."]) {
    assert.ok(textIssues(label, opening + "\n\n" + second).some(issue => issue.includes("split sentence")));
  }
  for (const value of [
    opening + " the fine weather.\n\nA second group arrived.",
    "The following things are important to remember when planning a visit:\n\ncheck the weather",
    "• check the number of visitors that the boats can carry during the summer\n\n• book ahead",
  ]) assert.deepEqual(textIssues(label, value), [], value);
});

test("the DOM release gate detects a duplicated answer, a copied statement and a missing choice", () => {
  const row = {number:1,group:"1",part:1,type:"tfng",answer:"TRUE",options:["TRUE","FALSE","NOT GIVEN"],prompt:"The first station opened on a Monday."};
  const group = {id:"1",part:1,first:1,last:1,hasGraphic:false,figures:[],text:"1 The first station opened on a Monday.",instruction:"Decide whether the statement agrees with the passage."};
  const html = renderObjectiveGroup(group,[row]);
  verifyRenderedGroup(group,[row],html);
  assert.throws(() => verifyRenderedGroup(group,[row],html+'<input data-paper-answer="1">'),/one response/);
  assert.throws(() => verifyRenderedGroup(group,[row],html+'<div class="re-group-text">First station opened on a Monday!</div>'),/Stem printed/);
  assert.throws(() => verifyRenderedGroup(group,[row],html.replace('data-re-option="FALSE"','')),/response cards/);
});
