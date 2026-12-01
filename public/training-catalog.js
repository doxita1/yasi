import { wordBankCounts } from "./core-word-bank.js";
import { weekTitles } from "./curriculum.js";
import { listeningSets, ieltsListeningCount, tedListeningCount } from "./input-listening.js";
import { readingQuestionCount, readingSets } from "./reading-lab.js";
import { grammarUnits } from "./advanced-grammar.js";
import { grammarDrills } from "./grammar-drills.js";
import { cet4GrammarUnits } from "./cet4-grammar.js";
import { writingBank, speakingBank } from "./output-content.js";
import { units } from "./material-lessons.js";
import { mockRounds } from "./mock-production.js";
import { sentences, sentencePatterns, rootFamilies } from "./sentence-data.js";
import { debates, idioms, dialogues } from "./real-english-data.js";
import { translations } from "./translation-data.js";
import { loadShard, summarizeExamIndex } from "./real-exams-index.js";

export const studioSections = {
  sentences: ["精读与词根工坊", "book"],
  realenglish: ["思辨与地道表达", "globe"],
  translation: ["汉译英与词伙造句", "pen"],
};

const independentWriting = writingBank("all");
const writingTitles = new Map(independentWriting.map((item) => [item.id, item.title]));
const speakingTitles = new Map(speakingBank().map((item) => [item.id, item.title]));
// Both tracks share the weekly essay and repeat the independent library.
for (const week of weekTitles.keys()) {
  for (const track of ["academic", "general"]) {
    for (const item of writingBank(track, week + 1)) writingTitles.set(item.id, item.title);
  }
}

export const trainingCounts = {
  headwords: wordBankCounts.headwords,
  words: wordBankCounts.words,
  wordBooks: wordBankCounts.books,
  frequentWords: wordBankCounts.frequent,
  difficultWords: wordBankCounts.difficult,
  listening: listeningSets.length,
  ieltsListening: ieltsListeningCount,
  tedListening: tedListeningCount,
  reading: readingSets.length,
  readingQuestions: readingQuestionCount,
  tedReading: readingSets.filter(s => s.collection === "ted").length,
  grammar: grammarUnits.length + cet4GrammarUnits.length,
  grammarDrills: [...grammarDrills, ...cet4GrammarUnits].reduce((n, lesson) => n + lesson.questions.length, 0),
  writing: writingTitles.size,
  independentWriting: independentWriting.length,
  speaking: speakingTitles.size,
  materials: units.length,
  mocks: mockRounds.length,
  sentences: sentences.length,
  sentencePatterns: sentencePatterns.length,
  roots: rootFamilies.length,
  debates: debates.length,
  idioms: idioms.length,
  dialogues: dialogues.length,
  translation: translations.length,
};

export const outputTitle = (id) => writingTitles.get(id) || speakingTitles.get(id);

let realExamIndex;
let realExamCounts;
export function loadRealExamCounts() {
  realExamCounts ??= fetch("/real-exams/counts.json").then(async response => {
    if (!response.ok) throw Error("真题统计加载失败");
    const counts = await response.json();
    trainingCounts.pastpapers = counts.papers;
    trainingCounts.pastpaperEssays = counts.essays;
    return counts;
  }).catch(error => { realExamCounts = undefined; throw error; });
  return realExamCounts;
}
export function loadRealExamIndex() {
  realExamIndex ??= loadShard("index.json").then(data => {
    const counts = summarizeExamIndex(data);
    trainingCounts.pastpapers = counts.tests;
    trainingCounts.pastpaperQuestions = counts.questions;
    trainingCounts.pastpaperEssays = counts.essays;
    return data;
  }).catch(error => {
    realExamIndex = undefined;
    throw error;
  });
  return realExamIndex;
}
