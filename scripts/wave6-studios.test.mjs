import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { sentences, rootFamilies, syntaxRoles } from "../public/sentence-data.js";
import { debates, idioms, dialogues } from "../public/real-english-data.js";
import { idiomQuizOptions } from "../public/real-english.js";
import { translations, checkTranslation } from "../public/translation-data.js";
import { buildStudyIndex, searchStudyIndex } from "../public/study-toolbar.js";
import { trainingCounts } from "../public/training-catalog.js";
import { grammarDrills } from "../public/grammar-drills.js";
import { verifyStudioAudio } from "./generate-wave6-audio.mjs";

const frequencies = (rows, key) => Object.values(Object.groupBy(rows, row => row[key])).map(group => group.length);
const unique = (values) => assert.equal(new Set(values).size, values.length);
function filled(row, keys) {
  for (const key of keys) assert.ok(typeof row[key] === "string" && row[key].trim(), row.id + "." + key);
}

test("the original reading, cloze, translation and audio identifiers retain their order and content", () => {
  function checksum(rows, keys) {
    return createHash("sha256").update(JSON.stringify(rows.map(row => keys.map(k => row[k])))).digest("hex");
  }
  assert.equal(checksum(sentences.slice(0, 40), ["id", "text", "audio", "cloze"]), "b645579ef3f8ae7a150e28b1993403debd493c57ca3782487c683f700bebeda7");
  assert.equal(checksum(translations.slice(0, 48), ["id", "reference", "audio"]), "5abaa55c8fbda17452cb6468a61d4db6b3e064bacb7c1e8201ca34836048efa3");
});

test("60 readings have a reconstructible analysis and 180 contextual micro-test questions", () => {
  assert.deepEqual(frequencies(sentences, "topic"), [...Array(8).fill(5), 10, 10]);
  assert.ok(sentences.slice(40, 50).every(s => s.topic === "四级衔接阶梯"));
  assert.ok(sentences.slice(50, 60).every(s => s.topic === "TED 演讲高光句式"));
  unique(sentences.map(s => s.text));
  for (const s of sentences) {
    filled(s, ["id", "title", "text", "translation", "topic", "imitation", "audio"]);
    assert.equal(s.segments.map(p => p.text).join(" "), s.text);
    assert.ok(s.segments.some(p => p.role === "core"));
    assert.ok(s.segments.every(p => Object.hasOwn(syntaxRoles, p.role)));
    const roleCount = new Set(s.segments.map(p => p.role)).size;
    if (Number(s.id.slice(1)) <= 40) assert.equal(roleCount, 4, s.id);
    else assert.ok(roleCount >= 3, s.id);
    assert.ok(s.words.length >= 3 && s.words.length <= 4);
    s.words.forEach(w => filled(w, ["term", "meaning", "root"]));
    filled(s.cloze, ["answer", "hint"]);
    assert.ok(s.text.toLowerCase().includes(s.cloze.answer.toLowerCase()), s.id);
    assert.equal(s.quiz.length, 2, s.id);
    for (const q of s.quiz) {
      filled(q, ["prompt", "explanation"]);
      assert.ok(q.options.length >= 3 && Number.isInteger(q.answer) && q.options[q.answer]);
      unique(q.options);
    }
  }
  assert.equal(rootFamilies.length, 24);
  const lengths = sentences.slice(40, 50).map(s => s.text.split(/\s+/).length);
  assert.ok(lengths[0] >= 18 && lengths[0] <= 26 && lengths.at(-1) > 30);
  for (const s of sentences.slice(50)) {
    assert.match(s.source.url, /^https:\/\/www\.ted\.com\/talks\//);
    assert.ok(s.source.label);
  }
  unique(rootFamilies.map(r => r.name));
  for (const r of rootFamilies) {
    filled(r, ["id", "name", "origin"]);
    assert.ok(r.words.length >= 4 && r.words.length <= 5);
    unique(r.words.map(w => w.term));
    r.words.forEach(w => filled(w, ["term", "formation", "meaning", "example"]));
    assert.equal(r.quiz.length, 2);
    for (const q of r.quiz) {
      filled(q, ["prompt"]);
      assert.ok(q.options.length >= 2 && q.options[q.answer]);
      unique(q.options);
    }
  }
});

test("debates develop both sides in 60–90 words, idioms span six scenes, and dialogues have playable alternating parts", () => {
  assert.equal(debates.length, 18);
  for (const d of debates) {
    filled(d, ["title", "question", "background"]);
    for (const side of [d.pro, d.con]) {
      const n = side.text.trim().split(/\s+/).length;
      assert.ok(n >= 60 && n <= 90, d.title + " word count " + n);
    }
    assert.notEqual(d.pro.text, d.con.text);
    assert.equal(d.collocations.length, 4);
    d.collocations.forEach(c => filled(c, ["en", "zh"]));
    assert.ok(d.logic.length >= 2);
  }
  assert.deepEqual(frequencies(idioms, "scene"), Array(6).fill(14));
  unique(idioms.map(i => i.native));
  for (const i of idioms) {
    filled(i, ["scene", "native", "literal", "example", "intent", "audio"]);
    const choices = idiomQuizOptions(i);
    assert.equal(choices.length, 4);
    unique(choices.map(c => c.id));
    assert.ok(choices.includes(i) && choices.every(c => c.scene === i.scene));
  }
  assert.equal(dialogues.length, 12);
  for (const d of dialogues) {
    filled(d, ["title", "setting", "audio"]);
    assert.equal(d.roles.length, 2);
    assert.ok(d.turns.length >= 12 && d.turns.length <= 16 && d.turns.length % 2 === 0);
    d.turns.forEach((turn, i) => {
      filled(turn, ["en", "intent"]);
      assert.equal(turn.role, i % 2 ? "B" : "A");
    });
  }
});

test("translations cover the level split and accept full, partial, alternative and empty responses", () => {
  assert.equal(translations.length, 80);
  assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(translations, t => t.level))
    .map(([key, rows]) => [key, rows.length])), { L0: 16, L1: 22, L2: 26, L3: 16 });
  unique(translations.map(t => t.id));
  for (const t of translations) {
    filled(t, ["id", "topic", "reference", "zh", "skeleton", "pitfall", "audio"]);
    filled(t.review, ["mistake", "reason", "upgrade", "technique"]);
    assert.notEqual(t.review.mistake, t.reference);
    assert.notEqual(t.review.upgrade, t.reference);
    assert.ok(t.collocations.length >= 2);
    t.collocations.forEach(c => filled(c, ["en", "zh"]));
    assert.equal(checkTranslation(t, t.reference).coverage, 100, t.id);
    assert.equal(checkTranslation(t, "").coverage, 0);
  }
  const item = translations[0];
  const partial = checkTranslation(item, "I HAVE A SCHEDULING CONFLICT.");
  assert.equal(partial.hits.length, 1);
  assert.equal(partial.missing.length, 2);
  assert.equal(partial.coverage, 33);
  assert.equal(checkTranslation(item, "We always meet after luncheons.").coverage, 0);
  assert.equal(checkTranslation(item, "I have a clash. I still have a clash.").hits.length, 1);
  assert.deepEqual(partial.ranges.map(({start, end}) => "I HAVE A SCHEDULING CONFLICT.".slice(start, end)), ["HAVE A SCHEDULING CONFLICT"]);
  assert.equal(checkTranslation(item, "I have. A clash followed.").hits.length, 0);
  assert.ok(checkTranslation(item, "Everyone have a clash.").warnings.some(w => w.includes("主谓")));
  assert.ok(checkTranslation(item, "We need a appointment.").warnings.some(w => w.includes("单数")));
  assert.ok(checkTranslation(item, "I have a clash, we need to meet later.").warnings.some(w => w.includes("逗号")));
});

test("Ctrl+K resolves every studio item and all 168 grammar drills to canonical addresses", () => {
  const index = buildStudyIndex();
  const urls = new Set(index.map(e => e.href));
  assert.equal(searchStudyIndex(index, "四级夯实句型").filter(e => e.section === "translation").length, 16);
  assert.ok(searchStudyIndex(index, "Adichie").some(e => e.href === "#/sentences/read/s51"));
  assert.equal(trainingCounts.grammarDrills, 168 + 96);
  grammarDrills.forEach((lesson, i) => lesson.questions.forEach((q, j) => {
    const href = "#/accuracy/" + (i + 1) + "/q" + (j + 1);
    assert.ok(searchStudyIndex(index, q.prompt).some(r => r.href === href), href);
  }));
  assert.equal(searchStudyIndex(index, "spec/spic")[0].href, "#/sentences/roots/r01");
  assert.equal(searchStudyIndex(index, "100句翻译")[0].href, "#/translation");
  for (const [route, title] of [["sentences", "长难句精读与词根词族工坊"], ["realenglish", "真实英语思辨与地道表达馆"], ["translation", "顾家北式汉译英与词伙造句馆"]])
    assert.equal(searchStudyIndex(index, title)[0].href, "#/" + route);
  for (const [prefix, rows, metric] of [
    ["sentences/read", sentences, "sentences"], ["sentences/roots", rootFamilies, "roots"],
    ["realenglish/debates", debates, "debates"], ["realenglish/idioms", idioms, "idioms"],
    ["realenglish/dialogues", dialogues, "dialogues"], ["translation", translations, "translation"],
  ]) {
    assert.equal(trainingCounts[metric], rows.length);
    for (const row of rows) assert.ok(urls.has("#/" + prefix + "/" + row.id));
  }
});

test("all 272 referenced recordings are complete 48 kbps mono MP3 assets under 18.5 MB", async () => {
  const { files, bytes } = await verifyStudioAudio();
  assert.equal(files, 272);
  assert.ok(bytes <= 18_500_000);
});
