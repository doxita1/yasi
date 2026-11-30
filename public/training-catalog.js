import { bank, topics } from "./core-word-bank.js";
import { weekTitles } from "./curriculum.js";
import { listeningSets } from "./input-listening.js";
import { readingSets } from "./reading-lab.js";
import { grammarUnits } from "./advanced-grammar.js";
import { grammarDrills } from "./grammar-drills.js";
import { cet4GrammarUnits } from "./cet4-grammar.js";
import { writingBank, speakingBank } from "./output-content.js";
import { units } from "./material-lessons.js";
import { mockRounds } from "./mock-production.js";
import { sentences, rootFamilies } from "./sentence-data.js";
import { debates, idioms, dialogues } from "./real-english-data.js";
import { translations } from "./translation-data.js";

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
  headwords: new Set(topics.filter((t) => ["词头", "四级夯基"].includes(t.kind)).flatMap((t) => t.words)).size,
  words: bank.length,
  listening: listeningSets.length,
  tedListening: listeningSets.filter(s => s.collection === "ted").length,
  reading: readingSets.length,
  tedReading: readingSets.filter(s => s.collection === "ted").length,
  grammar: grammarUnits.length + cet4GrammarUnits.length,
  grammarDrills: [...grammarDrills, ...cet4GrammarUnits].reduce((n, lesson) => n + lesson.questions.length, 0),
  writing: writingTitles.size,
  independentWriting: independentWriting.length,
  speaking: speakingTitles.size,
  materials: units.length,
  mocks: mockRounds.length,
  sentences: sentences.length,
  roots: rootFamilies.length,
  debates: debates.length,
  idioms: idioms.length,
  dialogues: dialogues.length,
  translation: translations.length,
};

export const outputTitle = (id) => writingTitles.get(id) || speakingTitles.get(id);
