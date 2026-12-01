import { findWordByTerm, wordStatus } from "./core-word-bank.js";
import { getDay } from "./curriculum.js";
import { units } from "./material-lessons.js";
import { reviewSourceHref } from "./review-notebook.js";
import { isOpenMistake } from "./smart-planner.js";

export const mistakeCategories = { all: "全部", vocab: "词汇与拼写", reading: "阅读", listening: "听力", grammar: "语法与表达", exam: "真题与模考" };
export const mistakeStatuses = { open: "待攻克", resolved: "已巩固", all: "全部" };
const materials = new Map(units.map(unit => [unit.id, unit]));
const routeOf = row => String(row.labRoute || row.route || "").replace(/^#?\//, "");
const text = value => typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
const normalize = value => text(value).normalize("NFKC").toLowerCase();

function classify(label) {
  if (/真题|剑雅|模考|模拟考试|评分与备考|^(?:pastpapers?|mocks?|exam)$/.test(label)) return "exam";
  if (/词汇|词听写|拼写|构词|辨义|搭配|^(?:vocab(?:ulary)?|dictation|lexis)$/.test(label)) return "vocab";
  if (/阅读|reading/.test(label)) return "reading";
  if (/听力|听写|漏听|listening/.test(label)) return "listening";
  if (/语法|长句|长难句|写作|口语|表达|翻译|改写|grammar|writing|speaking|conversation|translation/.test(label)) return "grammar";
}

export function mistakeCategory(row) {
  const [section, unit] = routeOf(row).split("/");
  if (row.blindDictation) return "vocab";
  if (section === "transcript") return unit === "pastpapers" ? "exam" : "listening";
  if (["pastpapers", "mocks"].includes(section)) return "exam";
  if (["dictation", "lexis", "words"].includes(section)) return "vocab";
  if (section === "materials") {
    if (unit?.includes("listen")) return "listening";
    const category = classify(materials.get(unit)?.category || "");
    if (category) return category;
  }
  if (section === "listening" || section === "reading") return section;
  if (section === "sentences") return row.blockId === "vocab" ? "vocab" : "grammar";
  if (["accuracy", "writing", "speaking", "realenglish", "translation"].includes(section)) return "grammar";
  const fromLabel = classify(normalize(row.category));
  if (fromLabel) return fromLabel;
  if (row.blockId === "exam" && row.day) {
    const skill = getDay(row.day, row.track)?.blocks.find(block => block.id === "exam")?.skill;
    if (skill) return classify(skill) || "other";
  }
  return row.blockId === "work" ? "grammar" : classify(normalize(row.blockId)) || "other";
}

function resultFor(key, row, attempts) {
  const [section, unit] = routeOf(row).split("/");
  if (section === "materials") return attempts["material:" + unit]?.answers?.[row.labQuestion];
  if (row.labAttempt) {
    const attempt = attempts[row.labAttempt];
    const spelling = attempt?.words?.[row.labQuestion];
    if (spelling) return { text: spelling.right === false ? spelling.input : "", correct: spelling.right };
    return attempt?.answers?.[row.labQuestion] || { text: attempt?.labAnswers?.[row.labQuestion] };
  }
  const source = /^error:(.+):(\d+)$/.exec(key);
  if (source) return attempts[source[1]]?.answers?.[source[2]];
  const paper = /^(.+):q(\d+)$/.exec(key);
  if (section === "pastpapers" && paper) {
    const attempt = attempts[paper[1]];
    const number = Number(paper[2]);
    const latest = attempt?.retryHistory?.findLast(retry => retry.numbers?.includes(number));
    // Older attempts stored only a total. A perfect retry still proves that
    // every included question was answered correctly.
    const correct = latest?.correctNumbers?.includes(number) ?? (latest && latest.score === latest.numbers.length);
    return { text: attempt?.responses?.[number], correct };
  }
}

function hasMistake(key, row, published, attempts) {
  if (row.corePractice?.misses > 0 || row.corePractice?.open?.length || row.lastQuickGrade === "again" || published?.ever) return true;
  if (row.blindDictation) return true;
  if (row.savedExpression || row.savedPaperWord || row.homeWarmup && !row.problem) return false;
  const route = routeOf(row);
  if (/^realenglish\//.test(route)) return attempts[key]?.answers?.[0]?.correct === false;
  if (/^sentences\//.test(route)) return Boolean(row.problem);
  if (row.problem || row.lastDictation && (row.labQuestion != null || isOpenMistake(key, row))) return true;
  // Successful flashcard ratings also store the card route. A route alone is
  // evidence for authored error-only exercise logs, but not for word cards.
  if (/^words\/card\//.test(route)) return !row.corePractice && Boolean(row.category || row.lastSpelling);
  if (route) return true;
  return isOpenMistake(key, row, attempts);
}

function resolved(key, row, published, attempts, result) {
  if (published?.ever) return !published.open.length;
  if (Array.isArray(row.corePractice?.open)) return !row.corePractice.open.length;
  if (row.lastQuickGrade) return ["hit", "self"].includes(row.lastQuickGrade);
  if (row.drillId || /^accuracy-\d+$/.test(key) || row.lastDictation) return !isOpenMistake(key, row, attempts);
  if (row.tiers?.掌握 === "practised" || row.streak > 0 && row.lastReviewedAt) return true;
  return result?.correct === true;
}

function* notebookEntries(review, attempts) {
  for (const [key, row] of Object.entries(review)) {
    if (!row || typeof row !== "object") continue;
    const title = text(row.word || row.term || row.problem?.prompt || row.labTitle);
    if (!title) continue;
    const category = mistakeCategory(row);
    const word = category === "vocab" && !row.blindDictation && findWordByTerm(title);
    const indexed = word && word.reviewKeys.includes(key);
    const own = indexed && wordStatus(word, { [key]: row });
    if (!hasMistake(key, row, own, attempts)) continue;
    yield {key, row, title, category, word, indexed, own};
  }
}

export function countMistakes(review = {}, attempts = {}) {
  let count = 0;
  for (const entry of notebookEntries(review, attempts)) count++;
  return count;
}

export function mistakeSourceHref(key, row, publishedWord) {
  return reviewSourceHref(row) || (publishedWord ? "#/words/card/" + publishedWord.id : "#/review/item/" + encodeURIComponent(key));
}

export function collectMistakes(review = {}, attempts = {}) {
  const items = [];
  for (const {key, row, title, category, word, indexed, own} of notebookEntries(review, attempts)) {
    const published = indexed ? (word.reviewKeys.length === 1 ? own : wordStatus(word, review)) : undefined;
    const result = resultFor(key, row, attempts);
    const status = resolved(key, row, published, attempts, result) ? "resolved" : "open";
    const href = mistakeSourceHref(key, row, word);
    const problem = row.problem || {};
    const original = result?.history?.find(entry => entry.correct === false) || result;
    const spelling = ["一次听准", "重听后正确"].includes(row.lastDictation) ? "" : row.lastSpelling;
    const wrong = text(row.corePractice?.lastMiss?.input || problem.userAnswer ||
      original?.text || problem.options?.[original?.selected] || spelling || (row.lastQuickGrade === "again" && row.lastQuickAnswer));
    const answer = text(problem.correctAnswer ?? problem.options?.[problem.answer]);
    const meaning = text(problem.explanation || row.meaning);
    const prompt = text(problem.prompt);
    const attempt = attempts[row.labAttempt];
    const note = text(row.note || attempt?.notes?.[row.labQuestion]);
    const reason = text(row.corePractice?.lastMiss?.label || row.lastDictation);
    const source = text(attempt?.labTitle || row.labTitle || row.topic);
    const example = text(row.example || problem.evidence || problem.context);
    const flashcardId = category !== "vocab" || status !== "open" ? "" :
      row.blindDictation ? key : published?.open.length ? word.id : "mistake-word:" + key;
    const search = normalize([title, mistakeCategories[category], row.category, source, note, reason, wrong,
      answer, meaning, prompt, example, row.meaning].filter(Boolean).join(" "));
    items.push({ key, title, category, status, href, wrong, answer, meaning, prompt, note, reason, source, example, flashcardId,
      search, updatedAt: text(row.updatedAt || row.lastReviewedAt) });
  }
  return items.sort((a, b) => Number(a.status === "resolved") - Number(b.status === "resolved") ||
    b.updatedAt.localeCompare(a.updatedAt) || a.key.localeCompare(b.key));
}

export function filterMistakes(items, { category = "all", status = "all", query = "" } = {}) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return items.filter(item => (status === "all" || item.status === status) &&
    (category === "all" || item.category === category) && words.every(word => item.search.includes(word)));
}
