// Generate on Windows with an English System.Speech voice and FFmpeg (or FFMPEG_PATH).
// --verify runs on any platform with Node, including hosts without an audio device.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inspectStudioMp3 } from "./generate-wave6-audio.mjs";

const worker = fileURLToPath(new URL("./wave1-speech.ps1", import.meta.url));
const sampleRate = 22_050;
const filename = term => term.replaceAll(" ", "-") + ".mp3";

export async function verifyHeadwordAudio(folder, terms, { maximumBytes, budget }, { exactInventory = true } = {}) {
  const files = terms.map(filename);
  if (exactInventory) {
    const actual = await readdir(folder);
    assert.deepEqual(actual.sort(), [...files].sort(), "Expected one file per headword");
  }
  let bytes = 0, seconds = 0;
  for (const file of files) {
    const data = await readFile(path.join(folder, file));
    // Walk every MPEG frame to catch rate changes, channel changes and truncated clips.
    const duration = inspectStudioMp3(data, file);
    // A Xing/Info tag lives inside an otherwise valid first MPEG frame.
    const headerSize = 4 + (data[1] & 1 ? 0 : 2);
    const tagOffset = headerSize + 9; // MPEG-2 mono side information
    const tag = data.toString("ascii", tagOffset, tagOffset + 4);
    assert.ok(!["Xing", "Info"].includes(tag) && data.toString("ascii", 36, 40) !== "VBRI",
      file + ": unexpected embedded encoder header");
    assert.ok(data.length >= 3000 && data.length <= maximumBytes, file + ": unexpected size for one word");
    bytes += data.length;
    seconds += duration;
  }
  assert.ok(bytes <= budget, "Audio exceeds byte budget: " + bytes);
  return { files: files.length, bytes, seconds };
}

export async function generateHeadwordAudio(destination, terms, readings, limits) {
  for (const term of terms) assert.match(term, /^[a-z]+(?:[ -][a-z]+)*$/);
  assert.equal(new Set(terms.map(filename)).size, terms.length);
  const scratch = await mkdtemp(path.join(tmpdir(), "yasi-headword-audio-"));
  const staging = path.join(scratch, "encoded");
  try {
    await mkdir(staging);
    const jobs = terms.map(term => ({ turns: [["Reader", term]], rate: -2, phonemes: readings[term] }));
    await writeFile(path.join(scratch, "jobs.json"), JSON.stringify(jobs));
    execFileSync("powershell.exe", [
      "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", worker, "-Scratch", scratch,
    ], { stdio: "inherit", windowsHide: true });
    for (const [index, term] of terms.entries()) {
      const pcm = await readFile(path.join(scratch, index + ".pcm"));
      const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
      const first = samples.findIndex(sample => Math.abs(sample) > 32);
      const last = samples.findLastIndex(sample => Math.abs(sample) > 32);
      assert.ok(first >= 0 && last - first > sampleRate * 0.12, term + ": no audible word");
      // Keep the release of quiet consonants, trimming the speech engine's long closing pause.
      const end = Math.min(samples.length, last + 1 + Math.round(sampleRate * 0.40));
      execFileSync(process.env.FFMPEG_PATH || "ffmpeg", [
        "-hide_banner", "-loglevel", "error", "-f", "s16le", "-ar", String(sampleRate), "-ac", "1", "-i", "pipe:0",
        "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "48k", "-write_xing", "0", "-id3v2_version", "0",
        path.join(staging, filename(term)),
      ], { input: pcm.subarray(0, end * 2), windowsHide: true });
    }
    await verifyHeadwordAudio(staging, terms, limits);
    await mkdir(destination, { recursive: true });
    for (const term of terms) {
      const target = path.join(destination, filename(term));
      const pending = target + "." + process.pid + ".tmp";
      try {
        await copyFile(path.join(staging, filename(term)), pending);
        await rename(pending, target);
      } finally {
        await rm(pending, { force: true });
      }
    }
  } finally {
    if (path.dirname(scratch) === path.resolve(tmpdir()) && path.basename(scratch).startsWith("yasi-headword-audio-"))
      await rm(scratch, { recursive: true, force: true });
  }
}
