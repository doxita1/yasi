import { cleanAnswer } from "./mock-format.js";

// Source texts, questions, translations and examples are original teaching materials.
const secondsPerQuestion = {
  "Sentence completion": 38,
  "Summary completion": 38,
  "Identifying information": 44,
  "Matching information": 47,
  "Matching headings": 57,
  "Identifying the writer's claims": 57,
  "Multiple choice": 60,
};

// Working pace includes scanning the passage; question time covers locating and checking evidence.
const readingPaces = {
  general: { wordsPerMinute: 88, questionFactor: 0.81 },
  cet4: { wordsPerMinute: 87, questionFactor: 0.85 },
  "6.5": { wordsPerMinute: 81, questionFactor: 1 },
  "7.0": { wordsPerMinute: 69, questionFactor: 1.06 },
  "7.5": { wordsPerMinute: 67, questionFactor: 1.10 },
};

export function estimateReadingMinutes({ wordCount, track, difficulty, groups }) {
  const level = track === "general" ? "general" : difficulty.startsWith("CET-4") ? "cet4"
    : difficulty.match(/6\.5|7\.0|7\.5/)?.[0] || "6.5";
  const { wordsPerMinute, questionFactor } = readingPaces[level];
  const questionSeconds = groups.reduce((sum, group) =>
    sum + group.questions.length * (secondsPerQuestion[group.title] ?? 45), 0);
  const switchMinutes = Math.max(0, groups.length - 3) * 0.65;
  return Math.max(12, Math.min(24, Math.round(wordCount / wordsPerMinute +
    questionSeconds * questionFactor / 60 + switchMinutes)));
}

export function passage(id, title, track, texts, groups, subtitle,
  difficulty = track === "general" ? "G 类生活/职场" : "雅思 6.5") {
  let number = 0;
  const wordCount = texts.reduce((sum, text) => sum + text.trim().split(/\s+/).length, 0);
  return {
    id,
    title,
    subtitle,
    track,
    difficulty,
    wordCount,
    minutes: estimateReadingMinutes({ wordCount, track, difficulty, groups }),
    paragraphs: texts.map((text, i) => ({
      label: String.fromCharCode(65 + i),
      text,
    })),
    groups: groups.map((group) => ({
      ...group,
      questions: group.questions.map((row) => {
        const [
          prompt,
          answer,
          paragraph,
          evidence,
          explanation,
          paraphrase,
          alternatives,
          choices,
        ] = row;
        return {
          id: id + "-q" + ++number,
          prompt,
          answer,
          paragraph,
          evidence,
          explanation,
          paraphrase,
          ...(alternatives ? { alternatives } : {}),
          ...(choices ? { choices } : {}),
        };
      }),
    })),
  };
}
export const truth = (questions) => ({
  type: "choice",
  title: "Identifying information",
  instruction:
    "Choose TRUE if the statement agrees with the passage, FALSE if it contradicts the passage, or NOT GIVEN if the passage does not establish it.",
  choices: ["TRUE", "FALSE", "NOT GIVEN"],
  questions,
});
export const locate = (rows, last = "G") => ({
  type: "choice",
  title: "Matching information",
  instruction:
    "Which paragraph contains the following information? You may use any letter more than once.",
  choices: "ABCDEFGH".slice(0, last.charCodeAt(0) - 64).split(""),
  questions: rows.map(([prompt, label, ...detail]) => [
    prompt,
    label,
    label,
    ...detail,
  ]),
});
export const gaps = (questions, maxWords = 2) => ({
  type: "text",
  title: "Sentence completion",
  maxWords,
  instruction:
    "Complete each sentence using " +
    (maxWords === 1
      ? "ONE WORD ONLY"
      : "NO MORE THAN " + (maxWords === 2 ? "TWO" : "THREE") + " WORDS") +
    " from the passage. Spelling and the word limit matter.",
  questions,
});
export const headings = (choices, rows) => ({
  type: "choice",
  title: "Matching headings",
  instruction:
    "Choose the most suitable heading for each indicated paragraph. There are more headings than you need. Use a heading only once.",
  choices,
  questions: rows.map(([paragraph, n, evidence, why, paraphrase]) => [
    "Paragraph " + paragraph,
    choices[n],
    paragraph,
    evidence,
    why,
    paraphrase,
  ]),
});
export const views = (questions) => ({
  type: "choice",
  title: "Identifying the writer's claims",
  instruction:
    "Choose YES if the statement agrees with the writer's claim, NO if it contradicts the claim, or NOT GIVEN if the writer expresses no such position.",
  choices: ["YES", "NO", "NOT GIVEN"],
  questions,
});
export const selectOne = (rows) => ({
  type: "choice",
  title: "Multiple choice",
  instruction: "Choose the ONE answer that best fits the passage.",
  questions: rows.map(
    ([prompt, choices, i, paragraph, evidence, why, paraphrase]) => [
      prompt,
      choices[i],
      paragraph,
      evidence,
      why,
      paraphrase,
      null,
      choices,
    ],
  ),
});

function maxWords(group) {
  if (group.maxWords) return group.maxWords;
  const label = group.instruction.toUpperCase();
  return /ONE WORD/.test(label)
    ? 1
    : /TWO WORDS/.test(label)
      ? 2
      : /THREE WORDS/.test(label)
        ? 3
        : Infinity;
}
function exceedsWordLimit(group, value) {
  const tokens = String(value).normalize("NFKC").trim().replace(/\s*-\s*/g, "-").split(/\s+/);
  if (!group.allowNumber) return tokens.length > maxWords(group);
  const numbers = tokens.filter(token => /^\d+(?:[,.]\d+)*[.!?]?$/.test(token)).length;
  return numbers > 1 || tokens.length - numbers > maxWords(group);
}
export function evaluateReading(question, value) {
  const learner = cleanAnswer(value);
  if (!learner) return { correct: false, reason: "未作答" };
  if (question.group.type === "text" && exceedsWordLimit(question.group, value))
    return { correct: false, reason: "超过题目限定词数" };
  const correct = [question.answer, ...(question.alternatives || [])].some(
    (v) => cleanAnswer(v) === learner,
  );
  return {
    correct,
    reason: correct
      ? "答对"
      : question.group.type === "text"
        ? "选词或拼写需要复查"
        : "判断与原文证据不一致",
  };
}
