import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { bank, byId, latestReview, maskedSentence, selectWords, topics, wordMp3Url, wordStatus } from "../public/core-word-bank.js";
import {
  createSession, flashcardSchedule, flipCard, rateCard, saveFlashcardRating,
  resolveFlashcard, selectFlashcards, sessionSummary, toggleHint,
} from "../public/flashcard-engine.js";
import { getState, listDueReviews, saveReview } from "../public/sync.js";
import { dueFlashcardLink } from "../public/word-study-links.js";
import { inNotebook } from "../public/review-notebook.js";
import { loadWordManifest, localWordUrl, verifyWordRecording } from "./verify-word-audio.mjs";
import { findPaperWordSource } from "../public/real-exam-word-source.js";

const hour = 3_600_000;
const grades = ["again", "hard", "good", "easy"];

test("blind listening cards keep their source cue and their own due schedule, including words outside the bank", () => {
  const review = getState().review, now = Date.now();
  const source = "transcript/listening/set-1/blind/cue/2";
  for (const term of ["Haversham", bank[0].term]) {
    const id = "blind-word:listening/set-1:" + term.toLowerCase();
    const row = saveReview(id, { blindDictation: true, word: term, meaning: "____ is the word.",
      gap: "____ is the word.", example: term + " is the word.", due: new Date(now).toISOString(),
      labRoute: source, labTitle: "听写练习", lastSpelling: "missing" });
    const card = resolveFlashcard(id, review);
    assert.ok(inNotebook(row));
    assert.ok(dueFlashcardLink({ [id]: row }));
    assert.ok(selectFlashcards("due", review).includes(id));
    assert.ok(selectFlashcards("errors", review).includes(id));
    assert.equal(card.term, term);
    assert.equal(card.pronunciation, term === "Haversham" ? undefined : bank[0]);
    assert.equal(maskedSentence(card), row.gap);
    assert.equal(card.sourceRoute, source);
    const rated = saveFlashcardRating(card, "good", now);
    assert.equal(rated.labRoute, source);
    assert.equal(rated.lastSpelling, "missing");
    assert.equal(rated.due, new Date(now + 72 * hour).toISOString());
    assert.equal(getState().queue["progress/review." + id].value, rated);
    assert.equal(dueFlashcardLink({ [id]: rated }), "");
    assert.ok(!selectFlashcards("due", review).includes(id));
    assert.ok(!selectFlashcards("errors", review).includes(id));
  }
});

test("off-bank vocabulary mistakes launch a source-linked flashcard and retain their original review key", () => {
  const key = "spelling:place-name";
  const row = saveReview(key, { word: "Thistledown", meaning: "地名", example: "Meet at Thistledown.",
    blockId: "vocab", labRoute: "dictation/15", labQuestion: 1, labAttempt: "input:dictation:round",
    category: "拼写偏差", lastSpelling: "Thisteldown" });
  const id = "mistake-word:" + key;
  assert.ok(selectFlashcards("errors", { [key]: row }).includes(id));
  const word = resolveFlashcard(id, { [key]: row });
  assert.equal(word.sourceRoute, "dictation/15/q2/input%3Adictation%3Around");
  assert.equal(word.term, row.word);
  const rated = saveFlashcardRating(word, "good");
  assert.equal(rated, getState().review[key]);
  assert.equal(rated.labRoute, row.labRoute);
  assert.ok(!selectFlashcards("errors", { [key]: rated }).includes(id));
});

test("previews and schedules use the previous streak for new, learning and mastered words", () => {
  const word = bank[0], now = Date.parse("2026-02-04T12:00:00Z");
  for (const [row, hours, streaks] of [
    [{}, [4, 24, 72, 336], [0, 0, 1, 1]],
    [{ corePractice: { streak: 1 } }, [4, 24, 120, 504], [0, 0, 2, 2]],
    [{ corePractice: { streak: 6 } }, [4, 24, 168, 720], [0, 0, 6, 6]],
    [{ streak: 5 }, [4, 24, 168, 720], [0, 0, 6, 6]],
    [{ quickStreak: 3 }, [4, 24, 168, 720], [0, 0, 4, 4]],
    [{ corePractice: { streak: 5, at: "2025-01-01T00:00:00Z" },
       lastQuickEvent: "q1", quickStreak: 0, lastReviewedAt: "2026-02-03T00:00:00Z" },
      [4, 24, 72, 336], [0, 0, 1, 1]],
  ]) {
    const review = { [word.reviewKey]: row };
    for (const [i, grade] of grades.entries()) {
      const result = flashcardSchedule(word, review, grade, now);
      assert.equal(Date.parse(result.due), now + hours[i] * hour);
      assert.equal(result.intervalLabel, i === 0 ? "4 小时后" : hours[i] / 24 + " 天后");
      assert.equal(result.streak, streaks[i]);
    }
  }
});

test("ratings use the active review identity and preserve dictation history, errors and cloud fields", () => {
  const word = bank.find(w => w.reviewKeys.length > 1);
  const alias = word.reviewKeys[1], now = Date.now();
  saveReview(alias, {
    word: word.term, meaning: word.gloss, blockId: "vocab", due: new Date(now - hour).toISOString(),
    lastDictation: "漏写复数", lastSpelling: "other spelling", labRoute: "dictation/15",
    tiers: { 听得出: "learning" }, savedPaperWord: "reading/1",
  });
  const review = getState().review;
  assert.deepEqual(wordStatus(word, review).open, ["audio"]);
  assert.ok(selectWords("due", review, Infinity).includes(word.id));
  for (const [index, grade] of grades.entries()) {
    const preview = flashcardSchedule(word, review, grade, now);
    const saved = saveFlashcardRating(word, grade, now);
    assert.equal(saved, latestReview(word, review));
    assert.equal(saved, review[alias]);
    assert.equal(saved, getState().queue["progress/review." + alias].value);
    assert.equal(saved.flashcard.rating, grade);
    assert.equal(saved.due, preview.due);
    assert.equal(saved.flashcard.streak, preview.streak);
    assert.equal(saved.savedPaperWord, "reading/1");
    assert.equal(saved.lastDictation, "漏写复数");
    assert.equal(saved.labRoute, "dictation/15");
    assert.equal(saved.tiers.听得出, "learning");
    assert.equal(wordStatus(word, review).attempted, index + 1);
    assert.equal(wordStatus(word, review).ever, true);
    assert.deepEqual(wordStatus(word, review).open, index < 2 ? ["audio", "meaning"] : ["audio"]);
    assert.ok(!listDueReviews(Date.parse(saved.due) - 1).some(r => r.key === alias));
    assert.ok(listDueReviews(Date.parse(saved.due)).some(r => r.key === alias));
  }
  assert.equal(review[word.reviewKey], undefined);
  assert.ok(!selectWords("due", review, Infinity).includes(word.id));
  assert.ok(selectWords("errors", review, Infinity).includes(word.id));
  const fresh = bank[0];
  saveFlashcardRating(fresh, "again", now);
  assert.deepEqual(wordStatus(fresh, review).open, ["meaning"]);
  saveFlashcardRating(fresh, "good", now);
  assert.deepEqual(wordStatus(fresh, review).open, []);
  assert.equal(latestReview(fresh, review).blockId, "vocab");
  assert.equal(wordStatus(fresh, review).ever, true);
});

test("all books and scoped batches select only eligible words and advance beyond earlier batches", () => {
  assert.equal(topics.length, 106);
  for (const topic of topics) {
    const smart = selectFlashcards(topic.id, {});
    assert.deepEqual(smart, topic.words.slice(0, topic.words.length <= 20 ? 20 : 15));
    assert.deepEqual(selectFlashcards(topic.id, {}, { limit: "all" }), topic.words);
    for (const limit of [10, 20]) assert.deepEqual(selectFlashcards(topic.id, {}, { limit }), topic.words.slice(0, limit));
    assert.deepEqual(selectFlashcards(topic.id, {}, { exclude: smart, limit: "all" }), topic.words.slice(smart.length));
  }
  const [normal, early, late, mistake, seen] = bank;
  const review = {
    [early.reviewKey]: { due: "2022-09-01", corePractice: { total: 1 } },
    [late.reviewKey]: { due: "2022-09-02" },
    [mistake.reviewKey]: { due: "2100-01-01", corePractice: { open: ["audio"], total: 2 } },
    [seen.reviewKey]: { due: "2100-01-01", corePractice: { total: 2 } },
  };
  const index = { paperWords: { "reading/1": [normal.id, late.id, mistake.id, seen.id, early.id] } };
  assert.deepEqual(selectFlashcards("paper:reading/1", review, { index }),
    [early.id, late.id, mistake.id, normal.id, seen.id]);
  assert.deepEqual(selectFlashcards("due", review), [early.id, late.id]);
  assert.deepEqual(selectFlashcards("errors", review), [mistake.id]);
  assert.deepEqual(selectFlashcards("paper:unavailable", review), []);
});

test("the due flashcard link and queue agree on saved undated words and the latest schedule across aliases", () => {
  const word = bank.find(w => w.reviewKeys.length > 1);
  const [primary, alias] = word.reviewKeys;
  const review = {
    "writing:sample": { word: "Writing review" },
    [bank[0].reviewKey]: { word: bank[0].term, due: "invalid date" },
  };
  assert.deepEqual(selectFlashcards("due", review), []);
  assert.equal(dueFlashcardLink(review), "");
  review[primary] = { word: word.term, updatedAt: "2026-01-03" };
  for (const date of [undefined, null, ""]) {
    review[primary].due = date;
    assert.deepEqual(selectFlashcards("due", review), [word.id]);
    assert.match(dueFlashcardLink(review), /#\/words\/due\/flashcards/);
    assert.deepEqual(selectWords("due", review), []);
  }
  review[alias] = { word: word.term, updatedAt: "2026-01-04", due: "2100-01-01" };
  assert.deepEqual(selectFlashcards("due", review), []);
  assert.equal(dueFlashcardLink(review), "");
  review[primary].updatedAt = "2026-01-05";
  assert.deepEqual(selectFlashcards("due", review), [word.id]);
  assert.ok(dueFlashcardLink(review));
});

test("rounds hide answers, toggle hints, space retries and summarize first-pass recall independently of ratings", () => {
  const fresh = createSession(["a", "b", "c", "d", "d"]);
  assert.equal(rateCard(fresh, "again"), fresh);
  const hinted = toggleHint(fresh);
  assert.equal(hinted.hint, true);
  assert.equal(toggleHint(hinted).hint, false);
  const back = flipCard(hinted);
  assert.equal(toggleHint(back), back);
  assert.equal(flipCard(back).flipped, false);
  assert.equal(rateCard(back, "oops"), back);
  let state = rateCard(back, "again");
  assert.equal(state.flipped, false);
  assert.equal(state.hint, false);
  assert.deepEqual(state.queue, ["b", "c", "d", "a"]);
  assert.deepEqual(fresh.queue, ["a", "b", "c", "d"]);
  for (const grade of ["hard", "good", "easy", "good"]) state = rateCard(flipCard(state), grade);
  assert.deepEqual(sessionSummary(state), {
    total: 4, remaining: 0, mastered: 3, retention: 50,
    counts: { again: 1, hard: 1, good: 2, easy: 1 }, difficultIds: ["a", "b"],
  });
  assert.equal(flipCard(state), state);
  assert.equal(toggleHint(state), state);
  assert.equal(rateCard(state, "again"), state);
  assert.deepEqual(createSession(sessionSummary(state).difficultIds).queue, ["a", "b"]);
});

test("persistent lapses get three presentations each, stay difficult and always finish", () => {
  let round = createSession(["a", "b"]);
  for (let i = 0; i < 6; i++) {
    assert.equal(round.queue[0], i % 2 ? "b" : "a");
    round = rateCard(flipCard(round), "again");
  }
  assert.deepEqual(sessionSummary(round), {
    total: 2, remaining: 0, mastered: 0, retention: 0,
    counts: { again: 6, hard: 0, good: 0, easy: 0 }, difficultIds: ["a", "b"],
  });
  assert.equal(sessionSummary(createSession([])).retention, 0);
});

test("all 2,912 cards have a masked cue and a locally decodable MP3 at the playback resolver's URL", async t => {
  const manifest = await loadWordManifest();
  t.mock.method(globalThis, "fetch", async url => {
    assert.equal(url, "/audio/manifest.json");
    return { ok: true, json: async () => manifest };
  });
  assert.equal(bank.length, 2912);
  for (const word of bank) {
    const cue = maskedSentence(word);
    assert.match(cue, /____/, word.term);
    assert.equal(cue.replace("____", word.term).toLowerCase(), word.example.toLowerCase(), word.term);
    const url = await wordMp3Url(word);
    assert.equal(url, localWordUrl(word, manifest).replace(/\.wav$/, ".mp3"));
    assert.match(url, /\.mp3$/);
    await verifyWordRecording(url);
  }
});

test("Cambridge citations locate the attested passage, transcript, or question independently of exam progress", async () => {
  const shard = async book => JSON.parse(await readFile(new URL("../public/real-exams/" + book + ".json", import.meta.url), "utf8"));
  const [readingBook, listeningBook] = await Promise.all([shard("cam14-a"), shard("cam9-a")]);
  const reading = readingBook.tests.find(test => test.number === 3);
  const listening = listeningBook.tests.find(test => test.number === 2);
  const source = findPaperWordSource(reading, "reading", byId.get("w-investigate"));
  assert.equal(source.part, 2);
  assert.match(source.passage.text, /investigat/i);
  assert.deepEqual(findPaperWordSource(listening, "listening", byId.get("w-bedsit")), { transcript: 1 });
  const question = findPaperWordSource(listening, "listening", byId.get("w-restrict"));
  assert.equal(question.part, 3);
  assert.equal(question.question, 30);
  assert.match(question.group.text, /restrict/i);
});
