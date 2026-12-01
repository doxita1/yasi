import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStudyIndex, searchStudyIndex, restoreFocus, updateFocus } from "../public/study-toolbar.js";
import { bank, byId, topics } from "../public/core-word-bank.js";
import { readingSets } from "../public/reading-lab.js";
import { listeningSets } from "../public/input-listening.js";
import { lexisModules } from "../public/input-lexis.js";
import { grammarUnits } from "../public/advanced-grammar.js";
import { cet4GrammarUnits } from "../public/cet4-grammar.js";
import { writingBank, speakingBank } from "../public/output-content.js";
import { units } from "../public/material-lessons.js";
import { setIndex } from "../public/input-routes.js";
import { SYNONYM_GROUPS } from "../public/synonyms-data.js";

const index = buildStudyIndex();

test("search contains every entry exactly once and uses each library's address", () => {
  const urls = new Set(index.map((e) => e.href));
  const catalogs = { words: bank, reading: readingSets, listening: listeningSets, lexis: lexisModules,
    accuracy: grammarUnits, writing: writingBank("all"), speaking: speakingBank(), materials: units };
  const counts = Object.fromEntries(Object.entries(catalogs).map(([key, rows]) => [key, rows.length]));
  const cataloguedWords = new Set(topics.flatMap(book => book.words));
  assert.deepEqual(counts, { words: cataloguedWords.size, reading: 40, listening: 28, lexis: 12, accuracy: 28, writing: 34, speaking: 36, materials: 20 });
  assert.equal(urls.size, index.length);
  const studios = { sentences: 1 + 12 + 108 + 24, realenglish: 1 + 18 + 84 + 12, translation: 1 + 80, guide: 1 + 7 + 12, placement: 1, synonyms: 1 + 160 };
  const drills = index.filter(e => /^#\/accuracy\/\d+\/q[1-6]$/.test(e.href));
  assert.equal(drills.length, 168);
  assert.equal(index.length, drills.length + cet4GrammarUnits.length + Object.values({ ...counts, ...studios }).reduce((total, count) => total + count, 0));
  for (const [section, count] of Object.entries(studios))
    assert.equal(index.filter(entry => entry.section === section).length, count);
  for (let i = 1; i <= 108; i++) {
    const id = "s" + String(i).padStart(2, "0");
    assert.equal(searchStudyIndex(index, id)[0].href, "#/sentences/read/" + id);
  }
  for (const [section, rows] of Object.entries(catalogs)) {
    const found = index.filter((e) => e.section === section && !drills.includes(e) && !e.href.startsWith("#/accuracy/cet4-"));
    assert.equal(found.length, rows.length);
    found.forEach(({href, title, detail}, i) => {
      assert.ok(title && detail);
      const [hash, route, unit, id] = href.split("/");
      assert.equal(hash, "#");
      assert.equal(route, section);
      if (section === "listening" || section === "lexis") {
        assert.equal(setIndex(section, unit, rows.length), i);
      } else if (section === "accuracy") {
        assert.equal(Number(unit), i + 1);
      } else if (section === "words" || section === "writing" || section === "speaking") {
        assert.equal(unit, section === "words" ? "card" : "0");
        assert.equal(id, rows[i].id);
      } else {
        assert.equal(unit, rows[i].id);
      }
    });
  }
});

test("Ctrl+K opens the paraphrase studio and deep-links each stem to its study card", () => {
  assert.equal(searchStudyIndex(index, "同义替换")[0].href, "#/synonyms");
  for (const { id, stem } of SYNONYM_GROUPS) {
    const matches = searchStudyIndex(index, stem);
    assert.ok(matches.slice(0, 10).some(entry => entry.href === "#/synonyms/" + id), stem);
  }
});

test("Ctrl+K finds every CET-4 headword and all 12 foundation lessons by their real titles", () => {
  const words = bank.filter(w => w.topic.startsWith("cet4-"));
  const books = topics.filter(book => book.kind === "四级夯基");
  assert.deepEqual(new Set(words.map(w => w.id)), new Set(books.flatMap(book => book.words)));
  for (const w of words)
    assert.equal(searchStudyIndex(index, w.term)[0].href, "#/words/card/" + w.id);
  assert.equal(searchStudyIndex(index, "四级基础入门").filter(entry => entry.section === "accuracy").length, 12);
  for (const lesson of cet4GrammarUnits)
    assert.equal(searchStudyIndex(index, lesson.title)[0].href, "#/accuracy/" + lesson.id);
});

test("Ctrl+K opens every book with its own size and finds exam cards by headword or Chinese definition", () => {
  const withBooks = buildStudyIndex({ includeWordBooks: true });
  for (const book of topics) {
    const result = searchStudyIndex(withBooks, book.title).slice(0, 10)
      .find(e => e.href === "#/words/" + book.id + "/train");
    assert.ok(result, book.title);
    assert.equal(result.detail, book.kind + "词书 · " + book.words.length + " 词");
    if (!book.id.startsWith("exam-")) continue;
    const word = byId.get(book.words.at(-1));
    for (const query of [word.term, word.gloss]) {
      assert.ok(searchStudyIndex(withBooks, query).slice(0, 10)
        .some(e => e.href === "#/words/card/" + word.id), query);
    }
  }
});

test("word, Chinese definition, collocation and prompt searches return ranked real content", () => {
  for (const query of [" Evidence ", "ＥＶＩＤＥＮＣＥ", "证据"]) {
    assert.equal(searchStudyIndex(index, query)[0].href, "#/words/card/w-evidence");
  }
  assert.equal(searchStudyIndex(index, "Beyond the Visitor Counter")[0].section, "reading");
  assert.ok(searchStudyIndex(index, lexisModules.at(-1).terms[0].term).some((e) => e.href === "#/lexis/set-12"));
  const generalWriting = writingBank("all").find((e) => e.kind === "letter");
  assert.ok(searchStudyIndex(index, generalWriting.title).some((e) => e.href === "#/writing/0/" + generalWriting.id));
  const generalReading = readingSets.find((e) => e.track === "general");
  assert.ok(searchStudyIndex(index, generalReading.subtitle).some((e) => e.href === "#/reading/" + generalReading.id));
  assert.deepEqual(searchStudyIndex(index, "  "), []);
  assert.deepEqual(searchStudyIndex(index, "<no such study option>"), []);
});

test("focus timer handles exact pauses, reloads, route time, and one completion after sleeping", () => {
  let state = restoreFocus();
  assert.equal(state.duration, 25);
  state = updateFocus(state, "reset", 0, 15);
  state = updateFocus(state, "start", 1000);
  assert.equal(state.endsAt, 901000);
  state = updateFocus(state, "pause", 1250);
  assert.equal(state.endsAt, 0);
  assert.equal(state.remainingMs, 899750);
  state = updateFocus(restoreFocus(JSON.parse(JSON.stringify(state))), "start", 4000);
  assert.equal(state.endsAt, 903750);
  assert.equal(updateFocus(state, "tick", 903749), state);
  state = updateFocus(restoreFocus(JSON.parse(JSON.stringify(state))), "tick", 2000000);
  assert.equal(state.totalMinutes, 15);
  assert.equal(state.remainingMs, 900000);
  assert.equal(updateFocus(state, "tick", 2000000), state);
  state = updateFocus(state, "reset", 2000000, 45);
  state = updateFocus(state, "start", 2000000);
  assert.equal(updateFocus(state, "reset", 2100000).totalMinutes, 15);
  assert.equal(updateFocus(state, "tick", 4700000).totalMinutes, 60);
});

test("corrupt timer snapshots fall back to a valid, inactive session", () => {
  assert.deepEqual(restoreFocus({ duration: 2, remainingMs: -50, totalMinutes: -1, endsAt: "future" }), restoreFocus());
  const state = restoreFocus({duration: 15, remainingMs: 1900000, totalMinutes: 30});
  assert.equal(state.remainingMs, 900000);
  assert.equal(state.totalMinutes, 30);
  assert.equal(updateFocus(state, "reset", 100, 20), state);
});
