import { bank, byId, wordDueTime } from "./core-word-bank.js";

export function wordStudyRoute(scope, mode = "train") {
  let base;
  if (scope.startsWith("paper:")) base = "words/paper/" + encodeURIComponent(scope.slice("paper:".length));
  else if (scope.startsWith("w-")) base = "words/card/" + scope;
  else return "words/" + scope + "/" + mode;
  return mode === "flashcards" ? base + "/flashcards" : base;
}

export function flashcardPracticeRoute(scope, ids) {
  const selected = [...new Set(ids)].filter(id => byId.has(id)).slice(0, 3);
  return wordStudyRoute(scope) + "/cards." + selected.join(".");
}

export function dueFlashcardLink(review) {
  const now = Date.now();
  const rows = Object.values(review);
  const hasBlindWord = rows.some(row => row.blindDictation && row.word && (!row.due || Date.parse(row.due) <= now));
  if (!rows.length || (!hasBlindWord && !bank.some(word => wordDueTime(word, review) <= now))) return "";
  return '<a class="btn" href="#/words/due/flashcards">用闪卡刷到期词</a>';
}
