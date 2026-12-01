import { passage } from "./reading-model.js";

// Paragraph pairs keep the narration, evidence and translation in the same order.
export function tedReading(id, title, metadata, pairs, groups, expressions) {
  return {
    ...passage(id, title, "academic", pairs.map(([en]) => en), groups, metadata.zhTitle, metadata.level),
    collection: "ted",
    ted: {
      ...metadata,
      audioUrl: "./ted-audio/" + id + ".mp3",
      zhParagraphs: pairs.map(([, zh]) => zh),
      keyExpressions: expressions.map(([en, zh]) => ({ en, zh })),
    },
  };
}
