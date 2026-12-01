import assert from "node:assert/strict";
import test from "node:test";
import nspell from "nspell";
import american from "dictionary-en";
import british from "dictionary-en-gb";
import { collectMistakes } from "../public/mistake-data.js";
import { inNotebook, reviewSourceHref } from "../public/review-notebook.js";
import {
  SYNONYM_GROUPS, SYNONYM_TOPICS, canShareSynonymBoard, createSynonymBoard,
  createSynonymScore, scoreSynonymMatch, synonymAccuracy,
} from "../public/synonyms-data.js";

const topics = ["逻辑与变化", "环境与气候", "科技与创新", "教育与研究", "城市与交通", "健康与心理", "经济与职场", "社会与文化"];
const byId = new Map(SYNONYM_GROUPS.map(group => [group.id, group]));
const normalize = phrase => phrase.normalize("NFKC").toLowerCase().replace(/[’']/gu, "").replace(/[-\s]+/gu, " ").trim();

test("160 permanent group IDs, 20 per exam theme, with pair-specific Chinese guidance and valid skill tags", () => {
  assert.deepEqual(SYNONYM_TOPICS, topics);
  assert.equal(SYNONYM_GROUPS.length, 160);
  assert.equal(byId.size, 160);
  assert.equal(new Set(SYNONYM_GROUPS.map(group => group.note)).size, 160);
  const skills = new Set(["reading", "listening", "writing"]);
  for (const topic of topics) assert.equal(SYNONYM_GROUPS.filter(group => group.topic === topic).length, 20, topic);
  for (const { id, stem, topic, zh, note, paraphrases, skills: tags } of SYNONYM_GROUPS) {
    assert.match(id, /^[a-z]+-[a-z0-9-]+$/u);
    assert.ok(topics.includes(topic), id);
    assert.match(zh, /\p{Script=Han}/u, id);
    assert.match(note, /\p{Script=Han}/u, id);
    assert.match(note, /^[^。！？\n]+。$/u, id);
    assert.ok(Array.isArray(tags) && tags.length && tags.every(tag => skills.has(tag)), id);
    assert.equal(new Set(tags).size, tags.length, id);
    assert.ok(Array.isArray(paraphrases) && [2, 3].includes(paraphrases.length), id);
    for (const phrase of [stem, ...paraphrases]) {
      assert.match(phrase, /^[A-Za-z]+(?:(?: |-|')[A-Za-z]+)*$/u, id + ": " + phrase);
    }
  }
});

test("every English phrase belongs to just one group, including stems, case and typographic variants", () => {
  const owners = new Map();
  for (const { id, stem, paraphrases } of SYNONYM_GROUPS) {
    for (const phrase of [stem, ...paraphrases]) {
      const key = normalize(phrase);
      assert.ok(!owners.has(key), phrase + " duplicated by " + owners.get(key) + " and " + id);
      owners.set(key, id);
    }
  }
});

test("all 160 stems and every alternative pass British or American Hunspell, with no spelling exceptions", t => {
  const dictionaries = [nspell(british), nspell(american)];
  const recognised = word => dictionaries.some(dictionary => dictionary.correct(word));
  assert.equal(recognised("enviroment"), false);
  const errors = [];
  let alternatives = 0;
  let tokens = 0;
  for (const { id, stem, paraphrases } of SYNONYM_GROUPS) {
    alternatives += paraphrases.length;
    for (const phrase of [stem, ...paraphrases]) {
      for (const word of phrase.match(/[a-z]+(?:'[a-z]+)*/giu)) {
        tokens++;
        if (!recognised(word)) errors.push(id + ": " + word + " (" + phrase + ")");
      }
    }
  }
  assert.deepEqual(errors, []);
  t.diagnostic(SYNONYM_GROUPS.length + " stems, " + alternatives + " paraphrases, " + tokens + " word tokens, 0 spelling errors");
});

test("editorial exclusions cover plausible wrong answers even when the strings and topics differ", () => {
  for (const [first, second] of [
    ["logic-cause", "logic-contribute"], ["logic-depend", "env-fossil"],
    ["logic-evidence", "edu-corroborate"], ["logic-plunge", "work-demand"],
    ["env-protect", "soc-tradition"], ["edu-deadline", "city-postpone"],
    ["tech-transmit", "soc-oral"], ["edu-peers", "soc-cohort"], ["soc-free", "city-park"],
    ["tech-fault", "health-signs"], ["soc-generations", "soc-oral"],
  ]) {
    assert.ok(byId.has(first) && byId.has(second));
    assert.equal(canShareSynonymBoard(first, second), false, first + " / " + second);
    assert.equal(canShareSynonymBoard(second, first), false);
  }
  assert.equal(canShareSynonymBoard("logic-cause", "logic-plunge"), true);
  assert.equal(canShareSynonymBoard("env-protect", "env-protect"), false);
});

// Repeatable draws let a failed six-card combination be reproduced by seed.
function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

test("mixed and single-theme boards always deal six distinct, compatible one-to-one pairs and fresh subsequent boards", () => {
  const seenAnswers = new Set();
  for (const topic of ["", ...topics]) {
    for (let seed = 1; seed <= 24; seed++) {
      const rng = seededRandom(seed);
      const recentIds = [];
      // With 20 entries test multiple cycles; with 160, go past complete exhaustion.
      const rounds = topic ? 9 : 31;
      for (let i = 0; i < rounds; i++) {
        const { left, right } = createSynonymBoard({ topic, recentIds, rng });
        const ids = left.map(card => card.id);
        assert.equal(left.length, 6);
        assert.equal(right.length, 6);
        assert.equal(new Set(ids).size, 6);
        assert.equal(new Set(right.map(card => normalize(card.phrase))).size, 6);
        assert.deepEqual(new Set(right.map(card => card.id)), new Set(ids));
        assert.notDeepEqual(right.map(card => card.id), ids);
        for (const { id, stem } of left) {
          assert.equal(byId.get(id).stem, stem);
          if (topic) assert.equal(byId.get(id).topic, topic);
          assert.ok(!recentIds.slice(-6).includes(id), "immediately repeated " + id);
        }
        for (const { id, phrase } of right) {
          assert.ok(byId.get(id).paraphrases.includes(phrase), id);
          seenAnswers.add(phrase);
        }
        for (const [position, id] of ids.entries()) {
          for (const otherId of ids.slice(position + 1)) assert.ok(canShareSynonymBoard(id, otherId), id + " / " + otherId);
        }
        recentIds.push(...ids);
        if (i === 1) assert.equal(new Set(recentIds).size, 12, "practice mode must deal 12 different groups");
      }
      assert.equal(new Set(recentIds).size, topic ? 20 : 160);
    }
  }
  assert.equal(seenAnswers.size, SYNONYM_GROUPS.reduce((count, group) => count + group.paraphrases.length, 0));
  assert.throws(() => createSynonymBoard({ topic: "unknown" }), RangeError);
});

test("combo, accuracy and missed stems include retries and retain the longest streak across boards", () => {
  const ids = SYNONYM_GROUPS.slice(0, 9).map(group => group.id);
  const initial = createSynonymScore();
  assert.equal(synonymAccuracy(initial), 0);
  let score = initial;
  for (const id of ids.slice(0, 5)) score = scoreSynonymMatch(score, id, id);
  assert.equal(synonymAccuracy(score), 100);
  score = scoreSynonymMatch(score, ids[5], ids[0]);
  score = scoreSynonymMatch(score, ids[5], ids[1]);
  assert.equal(score.combo, 0);
  assert.equal(score.bestCombo, 5);
  assert.deepEqual(score.missedIds, [ids[5]]);
  // Recover, clear the first board, and match twice on the new board.
  for (const id of ids.slice(5, 8)) score = scoreSynonymMatch(score, id, id);
  assert.deepEqual(score, { correct: 8, tries: 10, combo: 3, bestCombo: 5, missedIds: [ids[5]] });
  assert.equal(synonymAccuracy(score), 80);
  score = scoreSynonymMatch(score, ids[8], ids[7]);
  assert.deepEqual(score.missedIds, [ids[5], ids[8]]);
  assert.equal(synonymAccuracy(score), 73);
  assert.deepEqual(initial, { correct: 0, tries: 0, combo: 0, bestCombo: 0, missedIds: [] });
});

test("all 160 saved groups, including existing core headwords, retain their synonym answers and source in both notebooks", () => {
  const review = {};
  for (const { id, stem, zh, paraphrases } of SYNONYM_GROUPS) {
    const row = { word: stem, meaning: zh, blockId: "vocab", labRoute: "synonyms/" + id,
      problem: { prompt: stem, correctAnswer: paraphrases.join(" / ") } };
    assert.ok(inNotebook(row), id);
    assert.equal(reviewSourceHref(row), "#/synonyms/" + id);
    review["synonyms:" + id] = row;
  }
  const mistakes = collectMistakes(review);
  assert.equal(mistakes.length, 160);
  for (const { key, href, prompt, answer, category } of mistakes) {
    const group = byId.get(key.slice("synonyms:".length));
    assert.equal(category, "vocab", key);
    assert.equal(href, "#/synonyms/" + group.id);
    assert.equal(prompt, group.stem);
    assert.equal(answer, group.paraphrases.join(" / "));
  }
});
