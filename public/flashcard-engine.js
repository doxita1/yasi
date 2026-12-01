import { bank, byId, findWordByTerm, latestReview, seenLegacy, wordDueTime, wordScopeIds, wordStatus } from "./core-word-bank.js";
import { getState, saveReview } from "./sync.js";
import { collectMistakes, mistakeSourceHref } from "./mistake-data.js";

const ratings = ["again", "hard", "good", "easy"];
const remembered = grade => grade === "good" || grade === "easy";
const maxPresentations = 3;
const hour = 3_600_000;

// A saved transcript spelling keeps the cue, example and schedule from that track.
// Core-word identities stay unchanged when the same term occurs in a book.
export function resolveFlashcard(id, review) {
  const published = byId.get(id);
  if (published) return published;
  if (id?.startsWith("mistake-word:")) {
    const key = id.slice("mistake-word:".length);
    const row = review[key];
    const term = row?.word || row?.term || row?.problem?.prompt || row?.labTitle;
    if (!term) return;
    const pronunciation = findWordByTerm(term);
    return { id, reviewKey: key, reviewKeys: [key], term, gloss: row.meaning || row.problem?.explanation || "",
      example: row.example || "", sourceRoute: mistakeSourceHref(key, row, pronunciation).slice(2),
      sourceTitle: row.labTitle || "错题本", pronunciation, notebookWord: true };
  }
  const row = review[id];
  if (!row?.blindDictation || !row.word) return;
  const pronunciation = findWordByTerm(row.word);
  return {
    id, reviewKey: id, reviewKeys: [id], term: row.word, gloss: row.meaning,
    example: row.example, gap: row.gap, sourceRoute: row.labRoute, sourceTitle: row.labTitle,
    pronunciation, blindDictation: true,
  };
}

export function selectFlashcards(scope, review, { index, limit, exclude = [], attempts = {} } = {}) {
  const used = new Set(exclude);
  const now = Date.now();
  const words = scope === "due" || scope === "errors" ? bank :
    wordScopeIds(scope, index, review).map(id => resolveFlashcard(id, review)).filter(Boolean);
  const candidates = [];
  if (scope === "errors") {
    for (const item of collectMistakes(review, attempts)) {
      const id = item.flashcardId;
      if (id && !byId.has(id) && !used.has(id)) {
        const due = Date.parse(review[item.key].due) || 0;
        candidates.push({ id, priority: due <= now ? 0 : 1, due });
      }
    }
  }
  if (scope === "due") {
    for (const [id, row] of Object.entries(review)) {
      if (!row.blindDictation || !row.word || used.has(id)) continue;
      const due = row.due ? Date.parse(row.due) : 0;
      if (due <= now) candidates.push({ id, priority: 0, due });
    }
  }
  for (const word of words) {
    if (used.has(word.id)) continue;
    const due = wordDueTime(word, review);
    const isDue = due <= now;
    if (scope === "due" && !isDue) continue;
    const status = wordStatus(word, review);
    if (scope === "errors" && !status.open.length) continue;
    let priority = 3;
    if (isDue) priority = 0;
    else if (status.open.length) priority = 1;
    else if (!status.attempted && !Number.isFinite(due)) priority = 2;
    candidates.push({ id: word.id, priority, due: Number.isFinite(due) ? due : 0 });
  }
  candidates.sort((a, b) => a.priority - b.priority || a.due - b.due);
  const smartLimit = candidates.length <= 20 ? candidates.length : 15;
  return candidates.slice(0, limit === "all" ? Infinity : limit ?? smartLimit).map(row => row.id);
}

export function createSession(ids) {
  const unique = [...new Set(ids)];
  return {
    ids: unique, queue: unique, flipped: false, hint: false,
    firstRatings: {}, lastRatings: {}, presentations: {},
    counts: { again: 0, hard: 0, good: 0, easy: 0 },
  };
}

export function flipCard(session) {
  return session.queue.length ? { ...session, flipped: !session.flipped } : session;
}

export function toggleHint(session) {
  if (!session.queue.length || session.flipped) return session;
  return { ...session, hint: !session.hint };
}

export function rateCard(session, rating) {
  if (!session.queue.length || !session.flipped || !ratings.includes(rating)) return session;
  const [id, ...queue] = session.queue;
  const count = (session.presentations[id] || 0) + 1;
  if (rating === "again" && count < maxPresentations) queue.push(id);
  return {
    ...session, queue, hint: false, flipped: false,
    firstRatings: Object.hasOwn(session.firstRatings, id)
      ? session.firstRatings : { ...session.firstRatings, [id]: rating },
    lastRatings: { ...session.lastRatings, [id]: rating },
    presentations: { ...session.presentations, [id]: count },
    counts: { ...session.counts, [rating]: session.counts[rating] + 1 },
  };
}

export function sessionSummary(session) {
  const first = Object.values(session.firstRatings);
  return {
    total: session.ids.length,
    remaining: session.queue.length,
    mastered: Object.values(session.lastRatings).filter(remembered).length,
    retention: first.length ? Math.round(100 * first.filter(remembered).length / first.length) : 0,
    counts: { ...session.counts },
    difficultIds: session.ids.filter(id => session.firstRatings[id] && !remembered(session.firstRatings[id])),
  };
}

export function flashcardSchedule(word, review, rating, now = Date.now()) {
  if (!ratings.includes(rating)) throw new RangeError("Unknown flashcard rating");
  const prior = latestReview(word, review);
  const core = wordStatus(word, review).core;
  // Daily review has its own streak. Use it when that exercise was the latest assessment.
  const quickIsNewer = prior.lastQuickEvent && prior.lastReviewedAt > (core?.at || "");
  const priorStreak = Number(quickIsNewer ? prior.quickStreak : core?.streak ?? prior.streak ?? prior.quickStreak);
  const previous = Number.isFinite(priorStreak) ? Math.max(0, Math.floor(priorStreak)) : 0;
  const streak = remembered(rating) ? Math.min(6, previous + 1) : 0;
  const step = Math.min(2, previous);
  const days = { hard: 1, good: [3, 5, 7][step], easy: [14, 21, 30][step] }[rating];
  const hours = rating === "again" ? 4 : days * 24;
  return {
    due: new Date(now + hours * hour).toISOString(), streak,
    intervalLabel: rating === "again" ? "4 小时后" : days + " 天后",
  };
}

export function saveFlashcardRating(word, rating, now = Date.now()) {
  const review = getState().review;
  const prior = latestReview(word, review);
  // Some published phrases have a second identity in the daily course. Continue
  // the most recently used row so a rating does not add a duplicate due item.
  const key = word.reviewKeys.find(alias => review[alias] === prior) || word.reviewKey;
  const status = wordStatus(word, review);
  const core = status.core || {};
  const { streak, due } = flashcardSchedule(word, review, rating, now);
  const right = remembered(rating);
  const at = new Date(now).toISOString();
  const open = new Set(status.open);
  if (right) open.delete("meaning");
  else open.add("meaning");
  const patch = {
    word: word.term, meaning: word.gloss, example: word.example,
    blockId: prior.blockId || "vocab", due,
    ...(!prior.labRoute && !word.notebookWord && { labRoute: "words/card/" + word.id, labTitle: word.term }),
    tiers: { ...prior.tiers, 看得懂: right ? "practised" : "learning" },
    flashcard: { at, rating, streak },
    corePractice: {
      ...core, at, streak,
      total: (core.total || 0) + 1,
      misses: (core.misses || Number(Boolean(status.ever || word.blindDictation || word.notebookWord))) + Number(!right),
      open: [...open],
      ...(!right && { lastMiss: { at, mode: "meaning", input: "", label: rating === "again" ? "闪卡忘记" : "闪卡模糊" } }),
      skills: { ...core.skills, meaning: { at, right } },
    },
  };
  patch.corePractice.seenLegacy = seenLegacy(word, review, key, { ...prior, ...patch });
  return saveReview(key, patch);
}
