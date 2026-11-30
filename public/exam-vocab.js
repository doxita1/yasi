import { listeningBooks } from "./exam-vocab-listening.js";
import { readingBooks } from "./exam-vocab-reading.js";
import { writingBooks } from "./exam-vocab-writing.js";
import { advancedBooks } from "./exam-vocab-advanced.js";
import { exerciseBooks } from "./exam-vocab-exercises.js";
import { trapBooks } from "./exam-vocab-traps.js";

// Book and row order are part of saved vocabulary sessions.
const sections = [
  [listeningBooks, "真题高频", "剑雅听力答案与场景", "high-freq"],
  [readingBooks, "真题高频", "剑雅阅读核心词与同义替换", "high-freq"],
  [writingBooks, "真题高频", "历年大作文与真题题干", "high-freq"],
  [advancedBooks, "题目疑难", "剑雅 7.0–8.5 学术词", "advanced"],
  [exerciseBooks, "题目疑难", "站内练习与 TED", "advanced"],
  [trapBooks, "题目疑难", "真题熟词僻义与易混词", "trap"],
];

export const examVocabTopics = sections.flatMap(([books, kind, focus, defaultTier]) =>
  books.map(({ id, title, rows }) => ({
    id, title, kind, focus,
    rows: rows.trim().split("\n").map(line => {
      const [term, pos, gloss, collocation, gap, tier = defaultTier] = line.trim().split("|");
      return { term, pos, gloss, collocation, gap, example: gap.replace("____", term), tier };
    }),
  })),
);
