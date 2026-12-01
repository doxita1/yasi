import { byId, wordScopeIds } from "./core-word-bank.js";
import { resolveFlashcard } from "./flashcard-engine.js";
import { getState, saveReview } from "./sync.js";

// All published aliases share their bank ID for personal annotations. Historical
// SRS rows keep their original timestamps, including the ordering across aliases.
function personalKey(word) {
  return word.pronunciation?.id || (byId.has(word.id) ? word.id : word.reviewKey);
}

export function getWordPersonal(word, review = getState().review) {
  const row = review[personalKey(word)];
  return { bookmarked: row?.bookmarked === true, note: typeof row?.note === "string" ? row.note : "" };
}

export function saveWordPersonal(word, patch) {
  const key = personalKey(word);
  const fields = {};
  if (typeof patch.bookmarked === "boolean") fields.bookmarked = patch.bookmarked;
  if (typeof patch.note === "string") fields.note = patch.note.replace(/[\r\n]+/g, " ");
  const current = getWordPersonal(word);
  if (Object.entries(fields).some(([field, value]) => current[field] !== value))
    saveReview(key, { ...(byId.has(key) && { wordbookOnly: true }), ...fields });
  return getWordPersonal(word);
}

export function starredWords(review = getState().review) {
  return wordScopeIds("starred", undefined, review).map(id => resolveFlashcard(id, review)).filter(Boolean);
}
