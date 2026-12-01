import { listeningScripts, getMockAudioTexts } from "./mock-listening.js";
import { listeningQuestions } from "./mock-listening-questions.js";
import academicOne from "./mock-reading-a1.js";
import academicTwo from "./mock-reading-a2.js";
import academicThree from "./mock-reading-a3.js";
import generalOne from "./mock-reading-g1.js";
import generalTwo from "./mock-reading-g2.js";
import generalThree from "./mock-reading-g3.js";
import { writtenTasks, speakingTasks, mockRounds as rounds } from "./mock-production.js";

export { getMockAudioTexts, rounds };
const readingSets = {
  academic: [academicOne, academicTwo, academicThree],
  general: [generalOne, generalTwo, generalThree],
};
export const readingTrack = (value) => (value === "general" ? "general" : "academic");
export const trackLabel = (value) =>
  readingTrack(value) === "academic"
    ? "A 类 Academic"
    : "G 类 General Training";
export function mockSections(round, skill, track = "academic") {
  if (!rounds.includes(round)) throw new Error("Unknown mock paper");
  if (skill === "reading") return readingSets[readingTrack(track)][round];
  if (skill === "writing") return writtenTasks[round][readingTrack(track)];
  if (skill === "speaking") return speakingTasks[round];
  if (skill !== "listening") throw new Error("Unknown mock section");
  return Array.from({ length: 4 }, (_, i) => {
    const index = round * 4 + i,
      [title, text] = listeningScripts[index];
    return { title, text, questions: listeningQuestions[index] };
  });
}
export function mockKey(round, skill, track) {
  return [
    "mock",
    round + 1,
    ["reading", "writing"].includes(skill) ? readingTrack(track) : "shared",
    skill,
  ].join(":");
}
