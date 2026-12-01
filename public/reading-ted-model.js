import { passage } from "./reading-model.js";
import { tedSentences } from "./ted-segments.js";

export function readingAudioParagraphs({ paragraphs, ted }) {
  return paragraphs.map(({ text }) => ted.sentenceAudio ? tedSentences(text) : [text]);
}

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
