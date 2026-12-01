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
import { tedReadingSets } from "./reading-ted-collection.js";
import { deepWave28 } from "./reading-deep-wave28.js";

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
  ...tedReadingSets,
];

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
  "Multiple choice": "单选",
};

export function readingFormatTags(set) {
  const labels = set.groups.map((group) => formatLabels[group.title] || group.title);
  return [...new Set(labels)];
}
