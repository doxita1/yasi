// Rebuild sentence cues from the pauses in the published IELTS MP3s.
// The original Piper renderer inserts 180 ms of digital silence per sentence.
// The remaining recordings use the longer sentence pauses of the desktop voice.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { listeningSets } from "../public/input-listening.js";
import { tedSentences } from "../public/ted-segments.js";
import { verifySampledListeningCues } from "./verify-listening-samples.mjs";

const asset = path => new URL("../public/" + path, import.meta.url);
const manifest = asset("input-audio/marks.json");
const timings = JSON.parse(await readFile(manifest, "utf8"));
const sentenceFile = asset("input-audio/sentence-marks.json");
const savedSentences = JSON.parse(await readFile(sentenceFile, "utf8"));
const sentences = {};
const piperRecordings = new Set(["estuary", "canopy", "commuter", "conservation"]);
for (const set of listeningSets.filter(s => !s.ted)) {
  const mp3 = asset((set.audioUrl || "/input-audio/" + set.id + ".mp3").slice(1));
  // New Piper recordings have a sample-counted timeline from synthesis. Validate
  // the gapless MP3 against those exact starts instead of estimating them again.
  if (timings[set.id]?.sha256) {
    await verifySampledListeningCues(set, savedSentences[set.id], timings[set.id], mp3);
    sentences[set.id] = savedSentences[set.id];
    continue;
  }
  const pcm = execFileSync(process.env.FFMPEG_PATH || "ffmpeg", ["-v", "error", "-i", fileURLToPath(mp3),
    "-ar", "16000", "-ac", "1", "-f", "s16le", "pipe:1"], { maxBuffer: 32 << 20, windowsHide: true });
  const piper = piperRecordings.has(set.id);
  const frames = Math.floor(pcm.length / 320); // One frame spans 10 ms at 16 kHz.
  const ends = [];
  let quiet = 0;
  for (let i = 0; i <= frames; i++) {
    let silent = i < frames;
    for (let offset = i * 320; silent && offset < (i + 1) * 320; offset += 2)
      silent = Math.abs(pcm.readInt16LE(offset)) < (piper ? 2 : 85);
    if (silent) quiet++;
    else {
      if (quiet >= (piper ? 14 : 60)) ends.push((i - quiet / 2) / 100);
      quiet = 0;
    }
  }
  const counts = set.turns.map(([, text]) => tedSentences(text).length);
  assert.equal(ends.length, counts.reduce((a, b) => a + b), set.id + " sentence pauses");
  const starts = [0, ...ends.slice(0, -1)];
  let offset = 0;
  const rows = counts.map(count => {
    const row = starts.slice(offset, offset + count);
    offset += count;
    return row;
  });
  if (!set.audioUrl) {
    // Preserve the original exercise's sample-based turn starts. Every intra-turn
    // cue must fall within that original turn, including the final sentence.
    const {marks, duration} = timings[set.id];
    let end = 0;
    for (const [turn, row] of rows.entries()) {
      row[0] = marks[turn];
      end += row.length;
      assert.ok(row.every(t => t >= marks[turn] && t < (marks[turn + 1] ?? duration)), set.id);
      assert.ok(ends[end - 1] < (marks[turn + 1] ?? duration), set.id);
    }
  } else timings[set.id] = { marks: rows.map(row => row[0]), duration: pcm.length / 32000 };
  sentences[set.id] = rows;
}
if (process.argv.includes("--verify")) {
  assert.deepEqual(sentences, savedSentences, "published sentence marks");
  assert.deepEqual(timings, JSON.parse(await readFile(manifest, "utf8")), "published turn marks");
} else {
  await writeFile(sentenceFile, JSON.stringify(sentences, null, 2) + "\n");
  await writeFile(manifest, JSON.stringify(timings, null, 2) + "\n");
}
