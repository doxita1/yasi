// Generate on Windows with an English System.Speech voice and FFmpeg (or FFMPEG_PATH).
// --verify runs on any platform with Node, including hosts without an audio device.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { cet4Topics } from "../public/cet4-words.js";
import { inspectStudioMp3 } from "./generate-wave6-audio.mjs";

const destination = fileURLToPath(new URL("../public/cet4-audio/", import.meta.url));
const worker = fileURLToPath(new URL("./wave1-speech.ps1", import.meta.url));
const sampleRate = 22_050;
const terms = cet4Topics.flatMap(topic => topic.rows.map(row => row.term));
assert.equal(terms.length, 192);
assert.equal(new Set(terms).size, terms.length);
for (const term of terms) assert.match(term, /^[a-z]+(?:-[a-z]+)*$/);

// Isolated headwords lack the grammatical context used to select a pronunciation.
const readings = {
  subject: "ˈsʌbdʒɪkt", project: "ˈprɑdʒɛkt", entrance: "ˈɛntrəns", discount: "ˈdɪskaʊnt",
  wind: "wɪnd", increase: "ɪnˈkriːs", refuse: "rɪˈfjuːz", download: "ˌdaʊnˈloʊd", upload: "ˌʌpˈloʊd",
};

export async function verifyCet4Audio(folder = destination) {
  const files = terms.map(term => term + ".mp3");
  const actual = (await readdir(folder)).filter(name => name.endsWith(".mp3"));
  assert.deepEqual(actual.sort(), [...files].sort(), "Expected one MP3 per CET-4 headword");
  let bytes = 0, seconds = 0;
  for (const file of files) {
    const data = await readFile(path.join(folder, file));
    // Walk every MPEG frame to catch rate changes, channel changes and truncated clips.
    const duration = inspectStudioMp3(data, file);
    assert.ok(data.length >= 3000 && data.length <= 20_000, file + ": unexpected size for one word");
    bytes += data.length;
    seconds += duration;
  }
  assert.ok(bytes <= 2_000_000, "CET-4 audio exceeds 2 MB: " + bytes);
  return { files: files.length, bytes, seconds };
}

async function generate() {
  const scratch = await mkdtemp(path.join(tmpdir(), "yasi-cet4-audio-"));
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
        path.join(staging, term + ".mp3"),
      ], { input: pcm.subarray(0, end * 2), windowsHide: true });
    }
    await verifyCet4Audio(staging);
    await mkdir(destination, { recursive: true });
    for (const term of terms) {
      const target = path.join(destination, term + ".mp3");
      const pending = target + "." + process.pid + ".tmp";
      try {
        await copyFile(path.join(staging, term + ".mp3"), pending);
        await rename(pending, target);
      } finally {
        await rm(pending, { force: true });
      }
    }
  } finally {
    if (path.dirname(scratch) === path.resolve(tmpdir()) && path.basename(scratch).startsWith("yasi-cet4-audio-"))
      await rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  if (!process.argv.includes("--verify")) await generate();
  const { files, bytes, seconds } = await verifyCet4Audio();
  console.log(`Verified ${files} CET-4 MP3s · mono 48 kbps · ${bytes} bytes · ${seconds.toFixed(1)} seconds.`);
}
