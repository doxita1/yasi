// Windows synthesis uses the installed English System.Speech voices. Verification is platform independent.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sentences } from "../public/sentence-data.js";
import { debates, idioms, dialogues } from "../public/real-english-data.js";
import { translations } from "../public/translation-data.js";

const destination = fileURLToPath(new URL("../public/studio-audio/", import.meta.url));
const sampleRate = 22050;
const studioKbps = 32;
const budget = 13_700_000;
const narration = (url, text) => ({ url, turns: [["Reader", text]], rate: 0 });
export const studioAudioJobs = [
  ...sentences.map(s => narration(s.audio, s.text)),
  ...debates.flatMap(d => [d.pro, d.con].map(side => narration(side.audio, side.text))),
  ...idioms.map(i => narration(i.audio, i.example)),
  ...dialogues.map(d => ({ id: d.id, url: d.audio, turns: d.turns.map(t => [t.role, t.en]), rate: 0 })),
  ...translations.map(t => narration(t.audio, t.reference)),
];
assert.equal(studioAudioJobs.length, 320);
assert.equal(new Set(studioAudioJobs.map(j => j.url)).size, studioAudioJobs.length);
for (const { url, turns } of studioAudioJobs) {
  assert.match(url, /^\/studio-audio\/w6-[a-z0-9-]+\.mp3$/);
  assert.ok(turns.every(([role, text]) => role && /[A-Za-z]/.test(text)), url);
}

// The encoder emits bare MPEG-2 Layer III frames. Check the entire clip, including the last frame.
export function inspectStudioMp3(bytes, name, kbps = 48) {
  let offset = 0, frames = 0;
  while (offset + 4 <= bytes.length) {
    const [sync, layer, rate, channel] = bytes.subarray(offset, offset + 4);
    assert.ok(sync === 255 && (layer & 254) === 242, name + ": invalid MPEG-2 Layer III frame");
    assert.equal(rate >> 4, kbps / 8, name + ": expected " + kbps + " kbps");
    assert.equal((rate >> 2) & 3, 0, name + ": expected 22050 Hz");
    assert.equal(channel >> 6, 3, name + ": expected mono");
    offset += Math.floor(72000 * kbps / sampleRate) + ((rate >> 1) & 1);
    frames++;
  }
  assert.equal(offset, bytes.length, name + ": truncated frame");
  const duration = frames * 576 / sampleRate;
  assert.ok(duration > 0.5, name + ": empty or short clip");
  return duration;
}

const digest = value => createHash("sha256").update(value).digest("hex");

async function audioFingerprint(directory, job) {
  const file = path.basename(job.url);
  const bytes = await readFile(path.join(directory, file));
  return {
    file, bytes: bytes.length, seconds: inspectStudioMp3(bytes, file, studioKbps),
    signature: [digest(JSON.stringify(job.turns)), digest(bytes)],
  };
}

export async function verifyStudioAudio(directory = destination) {
  const expected = studioAudioJobs.map(j => path.basename(j.url)).sort();
  assert.deepEqual((await readdir(directory)).filter(f => f.endsWith(".mp3")).sort(), expected);
  const manifest = JSON.parse(await readFile(path.join(directory, "manifest.json"), "utf8"));
  assert.deepEqual(Object.keys(manifest).sort(), expected);
  let total = 0, seconds = 0;
  for (const job of studioAudioJobs) {
    const clip = await audioFingerprint(directory, job);
    assert.deepEqual(clip.signature, manifest[clip.file], clip.file + ": transcript or recording changed; regenerate");
    seconds += clip.seconds;
    total += clip.bytes;
  }
  assert.ok(total <= budget, `Audio assets use ${total} bytes (budget ${budget})`);
  return { files: expected.length, bytes: total, seconds };
}

async function generate() {
  const scratch = await mkdtemp(path.join(tmpdir(), "yasi-wave6-"));
  try {
    const staging = path.join(scratch, "encoded");
    await mkdir(staging);
    const manifest = {};
    let existing = {};
    try {
      existing = JSON.parse(await readFile(path.join(destination, "manifest.json"), "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    const pendingJobs = [];
    let keptBytes = 0;
    for (const job of studioAudioJobs) {
      const file = path.basename(job.url);
      if (!process.argv.includes("--force") && existing[file]?.[0] === digest(JSON.stringify(job.turns))) {
        try {
          const bytes = await readFile(path.join(destination, file));
          if (existing[file][1] === digest(bytes)) {
            await writeFile(path.join(staging, file), bytes);
            keptBytes += bytes.length;
            manifest[file] = existing[file];
            continue;
          }
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      }
      pendingJobs.push(job);
    }
    if (!pendingJobs.length) return;
    await writeFile(path.join(scratch, "jobs.json"), JSON.stringify(pendingJobs));
    execFileSync("powershell.exe", [
      "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File",
      fileURLToPath(new URL("./wave1-speech.ps1", import.meta.url)), "-Scratch", scratch,
    ], { windowsHide: true, stdio: "inherit" });
    const lengths = JSON.parse(await readFile(path.join(scratch, "frames.json"), "utf8"));
    const duration = Object.values(lengths).flat().reduce((a, b) => a + b, 0) / sampleRate;
    // Leave room for the encoder delay and whole final frame of every recording.
    const remainingBudget = budget - keptBytes - pendingJobs.length * 700;
    assert.ok(remainingBudget > 0, "No space left for new recordings");
    const tempo = Math.max(1, duration * (studioKbps * 1000 / 8) / remainingBudget);
    for (const [i, job] of pendingJobs.entries()) {
      const file = path.join(staging, path.basename(job.url));
      execFileSync(process.env.FFMPEG_PATH || "ffmpeg", [
        "-nostdin", "-hide_banner", "-loglevel", "error", "-f", "s16le", "-ar", String(sampleRate), "-ac", "1",
        "-i", path.join(scratch, i + ".pcm"), "-af", "atempo=" + tempo.toFixed(5),
        "-c:a", "libmp3lame", "-b:a", studioKbps + "k", "-write_xing", "0", "-id3v2_version", "0", "-map_metadata", "-1", file,
      ], { windowsHide: true, stdio: "inherit" });
      const clip = await audioFingerprint(staging, job);
      manifest[clip.file] = clip.signature;
    }
    const ordered = Object.fromEntries(studioAudioJobs.map(job => {
      const file = path.basename(job.url);
      return [file, manifest[file]];
    }));
    await writeFile(path.join(staging, "manifest.json"), JSON.stringify(ordered, null, 2) + "\n");
    await verifyStudioAudio(staging);
    await mkdir(destination, { recursive: true });
    for (const name of [...pendingJobs.map(job => path.basename(job.url)), "manifest.json"]) {
      const target = path.join(destination, name);
      const pending = target + "." + process.pid + ".tmp";
      try {
        await copyFile(path.join(staging, name), pending);
        await rename(pending, target);
      } finally {
        await rm(pending, { force: true });
      }
    }
  } finally {
    if (path.dirname(scratch) === path.resolve(tmpdir()) && path.basename(scratch).startsWith("yasi-wave6-"))
      await rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  if (!process.argv.includes("--verify")) await generate();
  const { files, bytes, seconds } = await verifyStudioAudio();
  console.log(`Verified ${files} mono MP3s · ${studioKbps} kbps · ${bytes} bytes · ${seconds.toFixed(1)} seconds.`);
}
