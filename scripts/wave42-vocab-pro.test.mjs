import assert from "node:assert/strict";
import test from "node:test";
import { bank, byId, findWordByTerm, latestReview, selectWords, wordStatus } from "../public/core-word-bank.js";
import { selectFlashcards } from "../public/flashcard-engine.js";
import { collectMistakes } from "../public/mistake-data.js";
import { getState, listDueReviews, saveReview } from "../public/sync.js";
import { studyBackup, vocabularyCsv, wordExportRow } from "../public/vocab-export.js";
import { wordRelations } from "../public/word-relations.js";
import { getWordPersonal, saveWordPersonal } from "../public/wordbook.js";

const header = "Word,PartOfSpeech,Meaning,Example,Collocation,Note,Topic";

test("Anki CSV encodes its UTF-8 BOM, all seven fields, literal quotes and embedded newlines", () => {
  const row = wordExportRow({
    term: "adapt", pos: "v.", gloss: "适应，调整", example: 'She said, "Adapt."\r\nThen continued.',
    collocation: "adapt to", topic: "环境",
  }, '记住 "to", 再读');
  const csv = vocabularyCsv([row]);
  assert.deepEqual([...Buffer.from(csv).subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.equal(csv.slice(1).trimEnd(), header + '\r\nadapt,v.,适应，调整,"She said, ""Adapt.""\r\nThen continued.",adapt to,"记住 ""to"", 再读",环境');
  assert.equal(vocabularyCsv([]).slice(1).trimEnd(), header);
});

test("formula prefixes are inert in every CSV column, including pasted tab and CR prefixes", () => {
  const row = Object.fromEntries(header.split(",").map((key, i) =>
    [key, ["=CMD", "+1", "-2", "@SUM", "\t=1", "\r1", '中文, "引号"'][i]]));
  assert.equal(vocabularyCsv([row]).slice(1).trimEnd(),
    header + "\r\n'=CMD,'+1,'-2,'@SUM,'\t=1,\"'\r1\",\"中文, \"\"引号\"\"\"");
});

test("the portable backup retains learning data and drops credentials throughout nested records", () => {
  const secret = "SENSITIVE-CANARY";
  const input = {
    profile: { dailyMinutes: 30, focusSkills: ["vocabulary"], apiKey: secret, providerKeys: { ark: secret } },
    attempts: { "core:1": { completed: true, answers: [{ correct: true, access_token: secret }], sessionToken: secret } },
    review: {
      "w-password": { bookmarked: true, note: "pass + word", wordbookOnly: true },
      "core:adapt": { due: "2027-01-01", corePractice: { open: ["audio"], "provider:apiKey": secret } },
    },
    focusSessions: { 1700000000000: { endsAt: 1700000000000, minutes: 20 } },
    drafts: { writing: { text: "我的草稿", history: [{ text: "上一稿", credentials: { password: secret } }] } },
    account: { token: secret }, queue: { nested: secret }, headers: { Authorization: secret },
  };
  const backup = JSON.parse(JSON.stringify(studyBackup(input)));
  assert.deepEqual(backup, {
    profile: { dailyMinutes: 30, focusSkills: ["vocabulary"] },
    attempts: { "core:1": { completed: true, answers: [{ correct: true }] } },
    review: {
      "w-password": input.review["w-password"],
      "core:adapt": { due: "2027-01-01", corePractice: { open: ["audio"] } },
    },
    focusSessions: input.focusSessions, drafts: { writing: { text: "我的草稿", history: [{ text: "上一稿" }] } },
  });
  assert.ok(!JSON.stringify(backup).includes(secret));
  assert.equal(input.attempts["core:1"].sessionToken, secret);
});

test("saving personal annotations preserves review aliases, open mistakes and the original due schedule", () => {
  const word = bank.find(w => w.reviewKeys.length > 1);
  const alias = word.reviewKeys[1];
  const original = saveReview(alias, {
    word: word.term, meaning: word.gloss, blockId: "vocab", due: "2020-03-02", lastDictation: "漏写复数",
    lastSpelling: "oops", labRoute: "dictation/15", labQuestion: 1,
  });
  const review = getState().review;
  const priorStatus = wordStatus(word, review);
  const mistakes = collectMistakes(review);
  const due = listDueReviews();
  assert.deepEqual(priorStatus.open, ["audio"]);
  assert.equal(mistakes.find(m => m.key === alias)?.status, "open");
  assert.ok(due.some(row => row.key === alias));

  saveWordPersonal(word, { bookmarked: true });
  saveWordPersonal(word, { note: "听到词尾再写" });
  assert.equal(review[word.id].bookmarked, true);
  assert.equal(review[word.id].note, "听到词尾再写");
  assert.equal(getState().queue["progress/review." + word.id].value, review[word.id]);
  const restored = JSON.parse(JSON.stringify(review));
  assert.deepEqual(getWordPersonal(word, restored), { bookmarked: true, note: "听到词尾再写" });
  assert.deepEqual(selectFlashcards("starred", restored), [word.id]);
  assert.deepEqual(selectWords("starred", restored), [word.id]);
  assert.equal(latestReview(word, review), original);
  assert.deepEqual(wordStatus(word, review), priorStatus);
  assert.deepEqual(collectMistakes(review), mistakes);
  assert.deepEqual(listDueReviews(), due);

  saveWordPersonal(word, { bookmarked: false });
  assert.deepEqual(getWordPersonal(word), { bookmarked: false, note: "听到词尾再写" });
  assert.deepEqual(selectFlashcards("starred", review), []);
  assert.deepEqual(selectWords("starred", review), []);
});

test("a fresh bookmark creates neither a scheduled card nor a notebook mistake", () => {
  const word = findWordByTerm("adaptive");
  const { review } = getState();
  const status = wordStatus(word, review);
  saveWordPersonal(word, { bookmarked: true, note: "能适应的" });
  assert.deepEqual(wordStatus(word, review), status);
  assert.ok(!selectFlashcards("due", review).includes(word.id));
  assert.ok(!selectFlashcards("errors", review).includes(word.id));
  assert.ok(!listDueReviews().some(row => row.key === word.id));
  assert.ok(!collectMistakes(review).some(m => m.key === word.id));
});

function distance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(previous[j] + 1,
      row[j - 1] + 1, previous[j - 1] + Number(a[i - 1] !== b[j - 1]));
    previous = row;
  }
  return previous[b.length];
}

const relations = (term, group) => wordRelations(findWordByTerm(term))[group].map(w => w.term);

test("every relationship names another published card, and every confusable meets the edit-distance bound", () => {
  for (const word of bank) {
    const result = wordRelations(word);
    const { family, confusables } = result;
    assert.ok(family.length <= 4 && confusables.length <= 3);
    const linked = [...family, ...confusables];
    assert.equal(new Set(linked).size, linked.length, word.term);
    for (const other of linked) {
      assert.equal(byId.get(other.id), other);
      assert.notEqual(other.id, word.id);
      assert.ok(other.gloss);
    }
    for (const other of confusables) {
      assert.match(word.term, /^[a-z]{4,}$/);
      assert.match(other.term, /^[a-z]{4,}$/);
      const edits = distance(word.term, other.term);
      assert.ok(edits >= 1 && edits <= 2, word.term + " / " + other.term);
    }
    assert.deepEqual(wordRelations({ term: word.term.toUpperCase() }), result);
  }
});

test("common morphological families and distinct confusable pairs link in both directions", () => {
  for (const family of [
    ["investigate", "investigation"], ["analyse", "analysis", "analytical"],
    ["economy", "economic", "economical"], ["significant", "significance", "signify"],
    ["adapt", "adaptive"], ["drive", "driver"],
  ]) {
    for (const a of family) for (const b of family.filter(t => t !== a)) {
      assert.ok(relations(a, "family").includes(b), a + " / " + b);
      assert.ok(!relations(a, "confusables").includes(b), a + " / " + b);
    }
  }
  for (const [a, b] of [
    ["adapt", "adopt"], ["affect", "effect"], ["principal", "principle"],
    ["stationary", "stationery"], ["desert", "dessert"], ["complement", "compliment"],
  ]) {
    if (!findWordByTerm(a) || !findWordByTerm(b)) continue;
    assert.ok(relations(a, "confusables").includes(b), a + " / " + b);
    assert.ok(relations(b, "confusables").includes(a), b + " / " + a);
  }
  for (const [a, b] of [
    ["car", "careful"], ["career", "carpet"], ["invest", "investigate"], ["port", "portable"],
    ["fine", "finance"], ["liable", "reliable"], ["liability", "reliability"], ["import", "importance"],
  ]) assert.ok(!relations(a, "family").includes(b), a + " / " + b);
});
