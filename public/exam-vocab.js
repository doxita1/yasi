import { listeningBooks } from "./exam-vocab-listening.js";
import { readingBooks } from "./exam-vocab-reading.js";
import { writingBooks } from "./exam-vocab-writing.js";
import { advancedBooks } from "./exam-vocab-advanced.js";
import { exerciseBooks } from "./exam-vocab-exercises.js";
import { trapBooks } from "./exam-vocab-traps.js";
import { examTopicMoves } from "./exam-vocab-placements.js";
import { extraExamRows } from "./exam-vocab-extra.js";

// Book and row order are part of saved vocabulary sessions.
const sections = [
  [listeningBooks, "真题高频", "剑雅听力答案与场景", "high-freq"],
  [readingBooks, "真题高频", "剑雅阅读核心词与同义替换", "high-freq"],
  [writingBooks, "真题高频", "历年大作文与真题题干", "high-freq"],
  [advancedBooks, "题目疑难", "剑雅 7.0–8.5 学术词", "advanced"],
  [exerciseBooks, "题目疑难", "站内练习与 TED", "advanced"],
  [trapBooks, "题目疑难", "真题熟词僻义与易混词", "trap"],
];

function parseRows(rows, defaultTier) {
  return rows.trim().split("\n").map(line => {
    const [term, pos, gloss, collocation, gap, tier = defaultTier] = line.trim().split("|");
    return { term, pos, gloss, collocation, gap, example: gap.replace("____", term), tier };
  });
}

export const publishedExamVocabTopics = sections.flatMap(([books, kind, focus, defaultTier]) =>
  books.map(({ id, title, rows }) => ({
    id, title, kind, focus, rows: parseRows(rows, defaultTier),
  })),
);

export const examVocabTopics = publishedExamVocabTopics.map(book => ({ ...book, rows: [] }));
const bookById = new Map(examVocabTopics.map(book => [book.id, book]));
const destinations = new Map(Object.entries(examTopicMoves).flatMap(([id, terms]) =>
  terms.split(" ").map(term => [term, id])));
for (const { id, rows } of publishedExamVocabTopics) {
  for (const row of rows) bookById.get(destinations.get(row.term) || id).rows.push(row);
}
for (const [id, rows] of Object.entries(extraExamRows)) {
  const book = bookById.get(id);
  book.rows.push(...parseRows(rows, book.kind === "真题高频" ? "high-freq" : "advanced"));
}
