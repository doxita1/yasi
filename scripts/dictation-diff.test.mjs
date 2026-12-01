import assert from "node:assert/strict";
import test from "node:test";
import { diffSentence, firstLetterHint } from "../public/dictation-diff.js";

const types = result => result.tokens.map(token => token.type);

test("identical words, highlights and accuracy retain reference spelling", () => {
  assert.deepEqual(diffSentence("Gallery hours", "Gallery hours"), {
    tokens: [
      { type: "match", reference: "Gallery", typed: "Gallery" },
      { type: "match", reference: "hours", typed: "hours" },
    ],
    matched: 2, totalRefWords: 2, accuracy: 100, reviewWords: [],
  });
});

test("capitalisation, quotes, dashes and smart apostrophes preserve word boundaries", () => {
  const result = diffSentence("‘Mina’s reply—“YES!”’", "MINA's, reply … yes.");
  assert.deepEqual(types(result), ["match", "match", "match"]);
  assert.deepEqual(result.tokens.map(t => t.reference), ["Mina’s", "reply", "YES"]);
  assert.equal(diffSentence("the teacher’s desk", "The teachers desk!").accuracy, 100);
});

test("hyphenated compounds accept joined or spaced spelling in either direction", () => {
  const result = diffSentence("A first‑aid kit for twenty-one students", "a first aid kit for twenty one students");
  assert.equal(result.accuracy, 100);
  assert.equal(result.totalRefWords, 6);
  assert.deepEqual(result.tokens[1], { type: "match", reference: "first‑aid", typed: "first aid" });
  assert.equal(diffSentence("a first aid kit", "A first-aid kit.").matched, 4);
  assert.equal(diffSentence("co-operate", "cooperate").accuracy, 100);
});

test("British and American variants and inflections score as exact in either direction", () => {
  const british = "Our neighbourhood centres recognised organised programmes for travellers using coloured catalogues";
  const american = "Our neighborhood centers recognized organized programs for travelers using colored catalogs";
  assert.equal(diffSentence(british, american).accuracy, 100);
  assert.equal(diffSentence(american, british).accuracy, 100);
  assert.equal(diffSentence("analyse prioritising behaviour", "analyze prioritizing behavior").matched, 3);
  assert.equal(diffSentence("recognised", "recognise").matched, 0);
});

test("count written reference words when equivalent contractions consume different spans", () => {
  assert.equal(diffSentence("I’m sure we’ll see it", "I am sure we will see it").matched, 5);
  const result = diffSentence("I am sure we will see it", "I'm sure we'll see it");
  assert.equal(result.matched, 7);
  assert.equal(result.tokens.length, 7);
  assert.equal(result.tokens.map(t => t.typed).filter(Boolean).join(" "), "I'm sure we'll see it");
  assert.equal(diffSentence("cannot", "can't").accuracy, 100);
  assert.equal(diffSentence("can't", "can not").accuracy, 100);
  assert.equal(diffSentence("they do not agree", "they dont agree").accuracy, 100);
  assert.equal(diffSentence("She'd left; it's closed", "She had left, it has closed").accuracy, 100);
  assert.equal(diffSentence("I'd go", "I would go").accuracy, 100);
  assert.equal(diffSentence("we're", "were").matched, 0);
});

test("near spellings retain both forms and never increase the exact score", () => {
  const result = diffSentence("accommodation benefits booked station", "accomodation benefit book statoin");
  assert.deepEqual(types(result), Array(4).fill("near"));
  assert.deepEqual(result.tokens[0], { type: "near", reference: "accommodation", typed: "accomodation" });
  assert.deepEqual(result.reviewWords, ["accommodation", "benefits", "booked", "station"]);
  assert.equal(result.accuracy, 0);
  assert.equal(diffSentence("testing", "resting").tokens[0].type, "near");
  assert.deepEqual(types(diffSentence("maps fees", "map fee")), ["near", "near"]);
  assert.deepEqual(types(diffSentence("testing", "nestled")), ["missing", "extra"]);
  assert.deepEqual(types(diffSentence("cat in", "cut on")), ["missing", "missing", "extra", "extra"]);
});

test("align extras and omissions around matches and near spellings", () => {
  const result = diffSentence("Take the coastal road past Brighton", "please take coastal roadd past");
  assert.deepEqual(types(result), ["extra", "match", "missing", "match", "near", "match", "missing"]);
  assert.deepEqual(result.tokens[0], { type: "extra", reference: "", typed: "please" });
  assert.deepEqual(result.tokens.at(-1), { type: "missing", reference: "Brighton", typed: "" });
  assert.deepEqual(result.reviewWords, ["road", "Brighton"]);
  assert.equal(result.matched, 3);
  assert.equal(result.totalRefWords, 6);
  assert.equal(result.accuracy, 50);
});

test("longest exact subsequence takes priority and repeated words are consumed only once", () => {
  assert.deepEqual(types(diffSentence("plans plane", "plane")), ["missing", "match"]);
  const duplicate = diffSentence("seats seats", "seat seats");
  assert.deepEqual(types(duplicate), ["near", "match"]);
  assert.deepEqual(types(diffSentence("take take three", "take three")), ["match", "missing", "match"]);
  const crossed = diffSentence("red blue", "blue red");
  assert.equal(crossed.matched, 1);
  assert.equal(crossed.totalRefWords, 2);
  assert.deepEqual(crossed, diffSentence("red blue", "blue red"));
  // Within an LCS gap, align with the closest spelling instead of the first one.
  assert.deepEqual(types(diffSentence("pools", "tools pool")), ["near", "extra"]);
  assert.deepEqual(types(diffSentence("pools", "toots pool")), ["extra", "near"]);
});

test("accuracy uses exact reference words only, with a defined empty-input result", () => {
  assert.equal(diffSentence("one two three", "one too").accuracy, 33);
  assert.equal(diffSentence("one two three", "one two quickly three").accuracy, 100);
  assert.deepEqual(diffSentence("…", ""), { tokens: [], matched: 0, totalRefWords: 0, accuracy: 0, reviewWords: [] });
  assert.deepEqual(types(diffSentence("", "guess")), ["extra"]);
  assert.deepEqual(types(diffSentence("one two", "  ")), ["missing", "missing"]);
});

test("review words are meaningful unique missed or near reference forms in display order", () => {
  const result = diffSentence("A an the of to in is it; Bus bus 1420 accommodation.", "the accomodation extra");
  assert.deepEqual(result.reviewWords, ["Bus", "accommodation"]);
  assert.deepEqual(diffSentence("I’m sure we’ll go", "").reviewWords, ["sure"]);
  assert.deepEqual(diffSentence("a train", "A train now").reviewWords, []);
});

test("first-letter hints reflect written words and reveal only one letter or digit each", () => {
  assert.equal(firstLetterHint("The tide rises."), "T__ t___ r____");
  assert.equal(firstLetterHint("I’m on first‑aid duty—at 40."), "I_ o_ f_______ d___ a_ 4_");
  assert.equal(firstLetterHint("“A  café…”"), "A c___");
  assert.equal(firstLetterHint("...?!"), "");
});
