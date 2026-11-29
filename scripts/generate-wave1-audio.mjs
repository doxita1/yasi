// Run on Windows with an English System.Speech voice and ffmpeg on PATH (or FFMPEG_PATH).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFile, mkdtemp, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { headwordTopics } from "../public/core-headwords.js";
import { dictationCards } from "../public/input-dictation.js";
import { listeningSets } from "../public/input-listening.js";

const root = fileURLToPath(new URL("../public/", import.meta.url));
const rate = 22050;
// Isolated heteronyms need the verb reading used in the exercise.
const verbReadings = { conduct: "kənˈdʌkt", export: "ɪkˈspɔrt", replicate: "ˈrɛplɪkeɪt", isolate: "ˈaɪsəleɪt" };
const dictationReadings = {
  analyses: "əˈnæləsiːz", surveys: "ˈsɜrveɪz", separate: "ˈsɛprət", certificate: "sərˈtɪfɪkət",
};
const words = headwordTopics.slice(8, 16).flatMap((topic) =>
  topic.rows.map(({ term, pos }) => ({
    url: "/core-audio/" + term + ".mp3", term,
    phonemes: pos === "v." ? verbReadings[term] : undefined,
  })),
);
const cards = Array.from({ length: 10 }, (_, i) => dictationCards(33 + i)).flat();
const passages = listeningSets.slice(4, 8);
assert.deepEqual([words.length, cards.length, passages.length], [96, 108, 4]);
const jobs = [
  ...[...words, ...cards].map((card) => ({
    url: card.url, turns: [["Reader", card.audioText || card.term]],
    phonemes: card.phonemes || dictationReadings[card.term], bitrate: "48k",
  })),
  ...passages.map(({ id, turns }) => ({
    id, url: "/input-audio/" + id + ".mp3", turns, bitrate: "64k",
  })),
];
assert.equal(new Set(jobs.map((j) => j.url)).size, jobs.length);
const scratch = await mkdtemp(path.join(tmpdir(), "yasi-wave1-"));
const marksPath = path.join(root, "input-audio", "marks.json");
const marks = JSON.parse(await readFile(marksPath, "utf8"));
try {
  await writeFile(path.join(scratch, "jobs.json"), JSON.stringify(jobs));
  execFileSync("powershell.exe", [
    "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File",
    fileURLToPath(new URL("./wave1-speech.ps1", import.meta.url)), "-Scratch", scratch,
  ], { stdio: "inherit", windowsHide: true });
  const frameCounts = JSON.parse(await readFile(path.join(scratch, "frames.json"), "utf8"));
  for (const [i, job] of jobs.entries()) {
    const pcm = path.join(scratch, i + ".pcm"), mp3 = path.join(scratch, i + ".mp3");
    const frames = frameCounts[i];
    assert.equal(frames.length, job.turns.length);
    let total = 0;
    const starts = frames.map((framesInTurn) => {
      assert.ok(framesInTurn > rate * 0.2);
      const start = total / rate;
      total += framesInTurn;
      return Number(start.toFixed(4));
    });
    assert.equal((await stat(pcm)).size, total * 2);
    execFileSync(process.env.FFMPEG_PATH || "ffmpeg", [
      "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
      "-f", "s16le", "-ar", String(rate), "-ac", "1", "-i", pcm,
      "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", job.bitrate, mp3,
    ], { stdio: "inherit", windowsHide: true });
    assert.ok((await stat(mp3)).size > 1100, job.url);
    if (job.id) marks[job.id] = { marks: starts, duration: Number((total / rate).toFixed(4)) };
  }
  // Publish only after every utterance has been synthesized and encoded successfully.
  for (const [i, job] of jobs.entries()) {
    const out = path.join(root, job.url), pending = out + "." + process.pid + ".tmp";
    try {
      await copyFile(path.join(scratch, i + ".mp3"), pending);
      await rename(pending, out);
    } finally {
      await rm(pending, { force: true });
    }
  }
  const pending = marksPath + "." + process.pid + ".tmp";
  try {
    await writeFile(pending, JSON.stringify(marks, null, 2) + "\n");
    await rename(pending, marksPath);
  } finally {
    await rm(pending, { force: true });
  }
  console.log(`Generated ${jobs.length} mono MP3s and turn timing for ${passages.length} passages.`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
