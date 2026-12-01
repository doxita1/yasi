import { counter } from "./reading-counter.js";
import { bells } from "./reading-bells.js";
import { pottery } from "./reading-pottery.js";
import { sewing, rota } from "./reading-general.js";
import { sail } from "./reading-sail.js";
import { queues } from "./reading-queues.js";
import { words } from "./reading-words.js";
import { courtyard } from "./reading-courtyard.js";
import { portolan } from "./reading-portolan.js";
import { sleep } from "./reading-sleep.js";
import { soundscapes } from "./reading-soundscapes.js";
import { allotment, equipment } from "./reading-general-wave2.js";
import { earlierTedReadings, wave43TedReadings } from "./reading-ted-collection.js";
import { deepWave28 } from "./reading-deep-wave28.js";
import { tidalSiltHarbours } from "./reading-tidal-silt-harbours.js";
import { archivalPigments } from "./reading-archival-pigments.js";
import { coworking, apprenticeship } from "./reading-general-wave39.js";

export const readingSets = [
  counter,
  bells,
  pottery,
  sail,
  queues,
  words,
  sewing,
  rota,
  courtyard,
  portolan,
  sleep,
  soundscapes,
  allotment,
  equipment,
  ...deepWave28,
  ...earlierTedReadings,
  tidalSiltHarbours,
  archivalPigments,
  coworking,
  apprenticeship,
  ...wave43TedReadings,
];

export const readingQuestionCount = readingSets.flatMap(set => set.groups)
  .reduce((sum, group) => sum + group.questions.length, 0);

export function readingsForTrack(track) {
  if (track === "all") return readingSets;
  if (track === "ted") return readingSets.filter(set => set.collection === "ted");
  if (track === "deep") return readingSets.filter(set => set.track === "academic" && !set.ted);
  return readingSets.filter(set => set.track === track);
}

const formatLabels = {
  "Identifying information": "判断题",
  "Identifying the writer's claims": "观点判断题",
  "Matching headings": "标题匹配",
  "Matching information": "段落定位",
  "Sentence completion": "填空",
  "Summary completion": "摘要填空",
  "Multiple choice": "单选",
};

export function readingFormatTags(set) {
  const labels = set.groups.map((group) => formatLabels[group.title] || group.title);
  return [...new Set(labels)];
}

export function readingIdForAttempt(attempt) {
  return attempt?.readingSet || /^reading\/([^/]+)$/.exec(attempt?.labRoute || "")?.[1];
}

// Count one result per passage. The newest scored submission represents a retake.
export function readingCatalogueProgress(attempts) {
  const bySet = new Map(readingSets.map(set => [set.id, { completed: false }]));
  for (const attempt of Object.values(attempts)) {
    const row = bySet.get(readingIdForAttempt(attempt));
    if (!row) continue;
    if (!row.latest || (attempt.startedAt || "") >= (row.latest.startedAt || "")) row.latest = attempt;
    if (!attempt.completed) continue;
    row.completed = true;
    if (!Number.isInteger(attempt.correct)) continue;
    const submitted = attempt.completedAt || attempt.startedAt || "";
    if (!row.scored || submitted >= (row.scored.completedAt || row.scored.startedAt || "")) row.scored = attempt;
  }
  let completed = 0, correct = 0, total = 0;
  for (const set of readingSets) {
    const row = bySet.get(set.id);
    if (row.completed) completed++;
    if (row.scored) {
      correct += row.scored.correct;
      total += row.scored.total || row.scored.graded || set.groups.reduce((n, g) => n + g.questions.length, 0);
    }
  }
  return { bySet, completed, accuracy: total ? Math.round(correct * 100 / total) : null };
}
