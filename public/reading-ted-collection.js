import { introverts } from "./reading-ted-introverts.js";
import { stress } from "./reading-ted-stress.js";
import { brain } from "./reading-ted-brain.js";
import { memory } from "./reading-ted-memory.js";
import { vision } from "./reading-ted-vision.js";
import { boundaries } from "./reading-ted-boundaries.js";
import { choiceParadox } from "./reading-ted-choice-paradox.js";
import { bodyLanguage } from "./reading-ted-body-language.js";
import { singleStory } from "./reading-ted-single-story.js";
import { greatLeaders } from "./reading-ted-great-leaders.js";
import { goodLife } from "./reading-ted-good-life.js";
import { bioluminescence } from "./reading-ted-bioluminescence.js";
import { procrastination } from "./reading-ted-procrastination.js";
import { urbanTrees } from "./reading-ted-urban-trees.js";
import { gutMicrobiome } from "./reading-ted-gut-microbiome.js";
import { sleepMemory } from "./reading-ted-sleep-memory.js";

export const earlierTedReadings = [
  introverts, stress, brain, memory, vision, boundaries,
  choiceParadox, bodyLanguage, singleStory, greatLeaders, goodLife, bioluminescence,
];
export const wave43TedReadings = [procrastination, urbanTrees, gutMicrobiome, sleepMemory];
export const tedReadingSets = [...earlierTedReadings, ...wave43TedReadings];
