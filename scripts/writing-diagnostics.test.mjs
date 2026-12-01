import assert from "node:assert/strict";
import test from "node:test";
import { parseFragment } from "parse5";
import { analyzeWriting, annotateModelParagraph, compareDrafts } from "../public/writing-diagnostics.js";
import { countWords, writingBank } from "../public/output-content.js";
import { writingExamples } from "../public/output-examples.js";

const repeated = count => Array(count).fill("transport").join(" ");

test("the word target follows every studio task kind and both Cambridge categories", () => {
  for (const task of writingBank("all")) {
    assert.equal(analyzeWriting("", task).target, task.kind === "essay" ? 250 : 150, task.id);
  }
  for (const category of ["A", "G"]) {
    assert.equal(analyzeWriting("", { category, number: 1 }).target, 150);
    assert.equal(analyzeWriting("", { category, number: 2 }).target, 250);
  }
  for (const [kind, target] of [["chart", 150], ["map", 150], ["process", 150], ["letter", 150], ["essay", 250]]) {
    const short = analyzeWriting(repeated(target - 1), kind);
    assert.deepEqual([short.target, short.progress, short.remaining, short.status], [target, 99, 1, "还差 1 词达到最低字数"]);
    const ready = analyzeWriting(repeated(target), kind);
    assert.deepEqual([ready.remaining, ready.progress, ready.status], [0, 100, "已达标 · 建议保持精炼"]);
    assert.equal(analyzeWriting(repeated(target * 1.2 - 1), kind).status, ready.status);
    const ample = analyzeWriting(repeated(target * 1.2), kind);
    assert.deepEqual([ample.progress, ample.status], [100, "字数充裕"]);
  }
});

test("both editors share word boundaries, including internal hyphens and apostrophes", () => {
  for (const text of ["", "A city’s long-term plan isn't new.", "35% in 2025", "An état-backed proposal", "中文注释"]) {
    assert.equal(analyzeWriting(text).words, countWords(text));
  }
  assert.equal(analyzeWriting("A city’s long-term plan isn't new.").words, 6);
});

test("paragraphs, sentences and lexical diversity use the actual draft text", () => {
  const result = analyzeWriting("  The cats chase the cats.  \r\n\r\n  A dog runs!  \r\n");
  assert.deepEqual([result.words, result.sentences, result.paragraphs, result.averageLength], [8, 2, 2, 4]);
  // cats, chase, cats, dog, runs → four different forms in five content words.
  assert.equal(result.diversity, 80);
  assert.equal(analyzeWriting("The MUSEUM and the museum’s exhibit in 2025").diversity, 67);
  assert.equal(analyzeWriting("The the and they are in it 2025.").diversity, 0);
  const blank = analyzeWriting(" \n ?! \r\n ");
  assert.deepEqual([blank.words, blank.paragraphs, blank.sentences, blank.averageLength, blank.diversity, blank.lengthFlag], [0, 0, 0, 0, 0, null]);
  assert.equal(analyzeWriting("Dr. Patel examined 3.5%. Growth resumed! Then it slowed").sentences, 3);
  assert.equal(analyzeWriting("“Why now?” The report explains.\nOne more thought").sentences, 3);
  assert.equal(analyzeWriting("No final punctuation").sentences, 1);
  assert.equal(analyzeWriting("Birds gather. Some migrate each year. Others stay.").averageLength, 2.7);
});

test("wall-of-text and mean sentence length warnings respect their exact thresholds", () => {
  assert.equal(analyzeWriting(repeated(99)).wallOfText, false);
  assert.equal(analyzeWriting(repeated(100)).wallOfText, true);
  assert.equal(analyzeWriting(repeated(99) + "\nAnother.").wallOfText, false);
  for (const [length, flag] of [[9, "short"], [10, null], [32, null], [33, "long"]]) {
    assert.equal(analyzeWriting(repeated(length)).lengthFlag, flag);
  }
});

test("weak expressions match complete words and phrases irrespective of case and spacing", () => {
  const clean = analyzeWriting("Germany together understand methodology. Forgotten, useful, showing, problematic, " +
    "although, society, something, goodness, changing, newspaper, manyfold, blossom, économany, reuse_2.");
  assert.deepEqual(clean.weak, []);
  assert.equal(clean.weakCount, 0);
  const result = analyzeWriting("IMPORTANT, important! A\tlot   of maps. More and more. Lots of reports. GET? 'Good'.");
  assert.deepEqual(Object.fromEntries(result.weak.map(({ term, count }) => [term, count])),
    { important: 2, "a lot of": 1, "more and more": 1, "lots of": 1, get: 1, good: 1 });
  assert.equal(result.weakCount, 7);
  assert.deepEqual(result.weak[0].upgrades, ["crucial", "pivotal", "indispensable"]);
  assert.deepEqual(analyzeWriting("We need a lot. Of all the options, this matters more. And more follows.").weak, []);
});

test("each requested weak expression provides distinct usable choices and a Chinese usage tip", () => {
  const terms = ["very", "really", "a lot of", "lots of", "good", "bad", "big", "small", "important", "many",
    "more and more", "nowadays", "think", "people", "make", "get", "show", "change", "problem", "help", "use", "things", "so"];
  const result = analyzeWriting(terms.join(". "));
  assert.deepEqual(new Set(result.weak.map(x => x.term)), new Set(terms));
  for (const { count, upgrades, tip } of result.weak) {
    assert.equal(count, 1);
    assert(upgrades.length >= 2);
    assert.equal(new Set(upgrades).size, upgrades.length);
    assert.match(tip, /\p{Script=Han}/u);
  }
  result.weak[0].upgrades.pop();
  assert.equal(analyzeWriting("very").weak[0].upgrades.length, 3);
});

test("academic contractions recognize both apostrophes, aggregate counts and preserve possessives", () => {
  const draft = "It's true: IT’S a city's policy. I don't think we can’t or won't adapt. Students’ work matters.";
  const contractions = analyzeWriting(draft, "essay").contractions;
  assert.deepEqual(Object.fromEntries(contractions.map(x => [x.term, x.count])), { "it's": 2, "don't": 1, "can't": 1, "won't": 1 });
  assert.equal(contractions.find(x => x.term === "won't").expansion, "will not");
  assert.equal(analyzeWriting("We’ve observed it.", "process").contractions[0].expansion, "we have");
  for (const letter of writingBank("general").filter(item => item.kind === "letter")) {
    assert.equal(analyzeWriting(draft, letter).contractions.length, letter.register === "Informal" ? 0 : 4, letter.id);
  }
  for (const prompt of ["Write a letter to this friend.", "Write an email to your English-speaking friend."]) {
    assert.deepEqual(analyzeWriting(draft, { category: "G", number: 1, prompt }).contractions, []);
  }
  const formalPrompt = "You went with a friend. Write a letter to the manager of the hotel.";
  assert.equal(analyzeWriting(draft, { category: "G", number: 1, prompt: formalPrompt }).contractions.length, 4);
  assert.equal(analyzeWriting(draft, { category: "G", number: 2 }).contractions.length, 4);
});

test("all four cohesion groups count exact discourse markers and preserve neutral categories", () => {
  const result = analyzeWriting("However, it fell. By contrast, it rose. However, hence the fall. IN ADDITION, life changed. For  instance, demand fell.");
  assert.deepEqual(result.cohesion.map(x => x.count), [3, 1, 1, 1]);
  assert.deepEqual(result.cohesion[0].matched, ["however", "by contrast"]);
  const all = analyzeWriting(result.cohesion.flatMap(x => x.examples).join(", "));
  assert.deepEqual(all.cohesion.map(x => x.count), [6, 5, 4, 4]);
  const unmatched = analyzeWriting("Althoughness and addition are words. This stands however many essays arrive. It was designed specifically for children.");
  assert(unmatched.cohesion.every(x => x.count === 0 && x.matched.length === 0));
  assert(analyzeWriting("").cohesion.every(x => x.examples.length));
});

test("the signed revision delta uses both drafts, percentage points and total weak occurrences", () => {
  const first = analyzeWriting("Good good plans.");
  const revised = analyzeWriting("Effective transport plans support residents.");
  assert.deepEqual(compareDrafts(first, revised), { words: 2, diversity: 33, weakReduction: 2 });
  assert.deepEqual(compareDrafts(revised, first), { words: -2, diversity: -33, weakReduction: -2 });
  assert.deepEqual(compareDrafts(revised, revised), { words: 0, diversity: 0, weakReduction: 0 });
  assert.equal(compareDrafts(analyzeWriting(""), first), null);
  assert.equal(compareDrafts(first, analyzeWriting(" ")), null);
});

// parse5 supplies real HTML parsing and source locations, including a missing endTag
// when the browser would silently repair an unclosed span.
function inspectParagraph(html, source) {
  const errors = [], marks = [];
  const fragment = parseFragment(html, { sourceCodeLocationInfo: true, onParseError: e => errors.push(e) });
  function read(node) {
    if (node.nodeName === "#text") return node.value;
    assert.equal(node.tagName, "span");
    const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));
    assert.deepEqual(Object.keys(attrs).sort(), ["class", "data-anatomy"]);
    const type = attrs["data-anatomy"];
    assert(["thesis", "topic", "lexical", "cohesion"].includes(type));
    assert.equal(attrs.class, "wd-" + type);
    assert(node.sourceCodeLocation.startTag && node.sourceCodeLocation.endTag, "explicitly closed span");
    const text = node.childNodes.map(read).join("");
    assert(text.trim());
    marks.push({ type, text });
    return text;
  }
  assert.equal(fragment.childNodes.map(read).join(""), source);
  assert.deepEqual(errors, []);
  return marks;
}

test("every model round-trips exactly with all four anatomy roles and one real purpose or overview", () => {
  for (const model of writingExamples) {
    const marks = model.paras.flatMap(([text], i) => inspectParagraph(annotateModelParagraph(model, i), text));
    assert.deepEqual(new Set(marks.map(x => x.type)), new Set(["thesis", "topic", "lexical", "cohesion"]), model.id);
    const thesis = marks.filter(x => x.type === "thesis");
    assert.equal(thesis.length, 1, model.id);
    if (["map", "process", "chart"].includes(model.kind)) assert.match(thesis[0].text, /^Overall,/);
    if (model.kind === "letter") assert.match(thesis[0].text, /^I am writing/);
    if (model.kind === "essay") assert(model.paras[0][0].endsWith(thesis[0].text));
  }
});

test("anatomy escapes ordinary and annotated text, including literal markup, quotes and entities", () => {
  const text = 'The literal <sample data-text="&amp;"> carries a claim. However, <span>percentage points</span> & "</span>" stay in the text.';
  const model = { kind: "essay", paras: [[text, ""]] };
  const html = annotateModelParagraph(model, 0);
  assert.match(html, /&lt;sample data-text=&quot;&amp;amp;&quot;&gt;/);
  const marks = inspectParagraph(html, text);
  assert(marks.some(x => x.type === "cohesion" && x.text === "However"));
  assert(marks.some(x => x.type === "lexical" && x.text === "percentage points"));
});
