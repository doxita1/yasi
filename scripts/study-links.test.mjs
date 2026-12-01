import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bank, byId, topics, selectWords, sequence, wordApplications } from "../public/core-word-bank.js";
import { listeningSets } from "../public/input-listening.js";
import { canonicalInputUnit } from "../public/input-routes.js";
import { readingSets } from "../public/reading-lab.js";
import { grammarUnits } from "../public/advanced-grammar.js";
import { cet4GrammarUnits } from "../public/cet4-grammar.js";
import { sentencePatterns, sentences } from "../public/sentence-data.js";
import { writingBank, speakingBank } from "../public/output-content.js";
import { translations } from "../public/translation-data.js";
import { debates } from "../public/real-english-data.js";
import { studyLinks, vocabRanges } from "../public/study-links.js";
import { loadTranscript } from "../public/listening-transcript.js";

const readAsset = path => JSON.parse(readFileSync(new URL("../public/" + path, import.meta.url), "utf8"));
const index = readAsset("exam-word-index.json");
const books = readAsset("real-exams/index.json").books;
const library = books.map(book => ({ ...book, tests: readAsset("real-exams/" + book.id + ".json").tests }));
const units = listeningSets.map((_, i) => canonicalInputUnit("listening", i));
const grammarIds = [...grammarUnits.map((_, i) => String(i + 1)), ...cet4GrammarUnits.map(unit => unit.id)];
const writing = writingBank("all");

test("all 28 practice transcripts, 384 objective Audioscripts and 32 archive parts resolve with their original text", async t => {
  t.mock.method(globalThis, "fetch", async path => Response.json(readAsset(path.replace(/^\//, ""))));
  for (const [i, unit] of units.entries()) {
    const result = await loadTranscript(["listening", unit]);
    assert.equal(result.paperKey, "listening/" + unit);
    assert.deepEqual(result.set.turns, listeningSets[i].turns);
    const blind = await loadTranscript(["listening", unit, "blind", "cue", "2"]);
    assert.ok(blind.blind && blind.initialIndex === 1 && blind.paperKey === result.paperKey);
    for (const question of result.set.questions) {
      assert.ok(result.set.turns[question.turn][1].length && question.answer && question.explanation);
    }
  }
  let usablePapers = 0, archivePapers = 0;
  for (const book of library) {
    for (const paper of book.tests) {
      const path = ["pastpapers", book.id, String(paper.number)];
      const base = await loadTranscript(path);
      assert.equal(base.part.number, 1);
      assert.equal(base.paperKey, [...path, "listening"].join("/"));
      if (paper.listening) usablePapers++;
      else archivePapers++;
      for (let n = 1; n <= 4; n++) {
        const part = (await loadTranscript([...path, "part", String(n)])).part;
        const expected = paper.listening?.parts.find(p => p.number === n)?.audioscript ?? paper.audioscripts[n];
        assert.equal(part.number, n);
        assert.equal(part.audioscript, expected);
        assert.ok(expected.length > 1000, [...path, n].join("/"));
      }
    }
  }
  assert.deepEqual([units.length, usablePapers, archivePapers], [28, 96, 8]);
  for (const bad of [["listening", "set-99"], ["listening", "1", "blind", "cue", "999"], ["listening", "1", "blind", "cue", "0"],
    ["pastpapers", "cam12-a", "1"], ["pastpapers", "cam17-a", "1", "part", "5"]])
    await assert.rejects(() => loadTranscript(bad));
});

test("every recommendation resolves to a concrete exercise, word book or indexed paper", () => {
  const register = (prefix, ids, suffix = "") => ids.map(id => "#/" + prefix + id + suffix);
  const routes = new Set(["#/coach", "#/dictation",
    ...register("accuracy/", grammarIds), ...register("sentences/pattern/", sentencePatterns.map(p => p.id)),
    ...register("sentences/read/", sentences.map(s => s.id)), ...register("words/", topics.map(t => t.id), "/train"),
    ...register("writing/0/", writing.map(w => w.id)), ...register("reading/", readingSets.map(r => r.id)),
    ...register("translation/", translations.map(t => t.id)), ...register("realenglish/debates/", debates.map(d => d.id)),
    ...register("transcript/listening/", units), ...register("listening/", units),
  ]);
  for (const book of books) for (const paper of book.tests) {
    const base = `pastpapers/${book.id}/${paper.number}`;
    for (const skill of ["reading", "listening"]) {
      if (paper.counts[skill] || paper.readOnly?.[skill]) routes.add("#/" + base + "/" + skill);
    }
    for (let n = 1; n <= 4; n++) routes.add(`#/transcript/${base}/part/${n}`);
  }
  for (const key of Object.keys(index.paperWords)) {
    assert.ok(routes.has("#/" + key), "unpublished source paper " + key);
    routes.add("#/words/paper/" + encodeURIComponent(key));
  }
  function check(context) {
    const cards = studyLinks(context);
    assert.ok(cards.length >= 3 && cards.length <= 4);
    assert.equal(new Set(cards.map(c => c.href)).size, cards.length);
    for (const card of cards) {
      assert.ok(card.title && card.detail, card.href);
      assert.ok(routes.has(card.href), context.page + " → " + card.href);
    }
  }
  for (const [key, wordIds] of Object.entries(index.paperWords)) {
    assert.deepEqual(selectWords("paper:" + key, {}, wordIds.length, index), wordIds,
      key + ": the complete drawer is available to paper practice");
    const ids = selectWords("paper:" + key, {}, 3, index);
    assert.ok(ids.length > 0 && ids.every(id => wordIds.includes(id)));
    assert.deepEqual(new Set(sequence("paper:" + key, ids, {}).map(item => item.mode)), new Set(["meaning","recall","audio"]));
    const applications = wordApplications(ids, index);
    assert.ok(applications.length >= 2 && applications.length <= 3, key);
    for (const app of applications) assert.ok(routes.has("#/" + app.route), app.route);
    if (key.includes("listening")) {
      for (const page of ["listening", "transcript"]) for (let part = 1; part <= 4; part++) check({page, paperKey: key, part});
    } else check({ page: "reading", paperKey: key });
  }
  for (const pattern of sentencePatterns) check({ page: "sentences", pattern: pattern.id });
  for (const unit of grammarIds) check({ page: "accuracy", unit });
  for (const item of writing) check({ page: "writing", text: item.prompt });
  for (const item of speakingBank()) check({ page: "speaking", text: item.cue });
  for (const item of translations) check({ page: "translation", text: item.reference });
  // Exercise every theme branch, including the fallback for an unfamiliar topic.
  for (const text of ["museum","bus","wildlife","clinic","school","software","office",""]) {
    for (const page of ["reading", "speaking", "translation"]) check({ page, text });
  }
});

test("lens ranges recognize bank phrases and inflections, preserving punctuation, whitespace and Unicode offsets", () => {
  for (const { id, term } of bank)
    assert.deepEqual(vocabRanges(term), [{ id, start: 0, end: term.length }], term);
  const text = "📖 “Early arrivals checked\t in.”\r\nＥＶＩＤＥＮＣＥ… evidence123 evidence_1   waiting area!";
  const ranges = vocabRanges(text);
  assert.deepEqual(ranges.map(({ id, start, end }) => [byId.get(id).term, text.slice(start, end)]), [
    ["early", "Early"], ["arrival", "arrivals"], ["check in", "checked\t in"],
    ["evidence", "ＥＶＩＤＥＮＣＥ"], ["waiting area", "waiting area"],
  ]);
  for (const source of [text, ...listeningSets.flatMap(s => s.turns.map(turn => turn[1]))]) {
    let previous = 0;
    const fragments = [];
    for (const hit of vocabRanges(source)) {
      assert.ok(byId.has(hit.id) && hit.start >= previous && hit.end > hit.start && hit.end <= source.length);
      fragments.push(source.slice(previous, hit.start), source.slice(hit.start, hit.end));
      previous = hit.end;
    }
    assert.equal(fragments.join("") + source.slice(previous), source);
  }
});
