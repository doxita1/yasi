// Windows synthesis. Verification needs FFmpeg and FFprobe, but no speech engine.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listeningSets } from "../public/input-listening.js";
import { tedReadingSets } from "../public/reading-ted-collection.js";
import { readingAudioParagraphs } from "../public/reading-ted-model.js";
import { tedSentences } from "../public/ted-segments.js";

const root = fileURLToPath(new URL("../public/", import.meta.url));
const sampleRate = 22050, budget = 26_000_000, bytesPerSecond = 6000;
const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
const ffprobe = process.env.FFPROBE_PATH || path.join(path.dirname(ffmpeg), "ffprobe" + path.extname(ffmpeg));
const jobs = [
  ...listeningSets.filter(s => s.ted).map(s => ({
    id: s.id, dir: "input-audio", sentences: true, paragraphs: s.turns.map(([, en]) => tedSentences(en)),
  })),
  ...tedReadingSets.map(s => ({
    id: s.id, dir: "ted-audio", sentences: s.ted.sentenceAudio, paragraphs: readingAudioParagraphs(s),
  })),
];
assert.equal(jobs.filter(job => job.dir === "input-audio").length, 8);
assert.equal(jobs.length, 24);
const dirs = ["input-audio", "ted-audio"];
const loadJson = async file => JSON.parse(await readFile(file, "utf8"));
const hash = data => createHash("sha256").update(data).digest("hex");
const seconds = frames => Number((frames / sampleRate).toFixed(6));
const nameOf = job => path.join(job.dir, job.id + ".mp3");
const opts = { windowsHide: true, maxBuffer: 48 * 1024 * 1024 };
function convert(args, input) {
  return execFileSync(ffmpeg, ["-nostdin", "-hide_banner", "-loglevel", "error", "-xerror", ...args], { ...opts, input });
}
const pcmOptions = ["-f", "s16le", "-ar", String(sampleRate), "-ac", "1"];
const decodedFrames = name => convert(["-i", name, ...pcmOptions, "pipe:1"]).length / 2;

function fingerprint(job, timeline, mp3) {
  return hash(JSON.stringify([job.paragraphs, timeline.marks, timeline.sentenceMarks,
    timeline.duration, hash(mp3)]));
}

async function verify(dir) {
  const manifests = Object.fromEntries(await Promise.all(dirs.map(async d => [d, await loadJson(path.join(dir, d, "marks.json"))])));
  let byteCount = 0, duration = 0;
  for (const job of jobs) {
    const name = path.join(dir, nameOf(job));
    const t = manifests[job.dir][job.id];
    assert.ok(t, job.id + ": missing timeline");
    const mp3 = await readFile(name);
    assert.equal(fingerprint(job, t, mp3), t.sha256, job.id + ": transcript, timing or MP3 changed");
    const probe = JSON.parse(execFileSync(ffprobe, ["-v", "error", "-show_entries",
      "stream=codec_name,sample_rate,channels,bit_rate", "-of", "json", name], { ...opts, encoding: "utf8" }));
    assert.deepEqual(probe.streams, [{ codec_name: "mp3", sample_rate: String(sampleRate), channels: 1, bit_rate: "48000" }], job.id);
    // Decode through the final frame. The Xing/LAME header trims encoder delay and padding.
    assert.equal(seconds(decodedFrames(name)), t.duration, job.id + ": decoded duration");
    assert.equal(t.marks.length, job.paragraphs.length);
    const starts = job.sentences ? t.sentenceMarks.flat() : t.marks;
    if (job.sentences) {
      assert.deepEqual(t.sentenceMarks.map(a => a.length), job.paragraphs.map(p => p.length));
      assert.deepEqual(t.sentenceMarks.map(a => a[0]), t.marks);
    }
    if (job.dir === "input-audio") {
      assert.ok(t.duration >= 120 && t.duration <= 180, job.id + ": listening time");
    }
    assert.equal(starts[0], 0);
    assert.ok(starts.every((s, i) => Number.isFinite(s) && s < t.duration && (!i || s > starts[i - 1])), job.id);
    byteCount += mp3.length;
    duration += t.duration;
  }
  assert.ok(byteCount <= budget, "TED MP3s exceed 26 MB: " + byteCount);
  return { byteCount, duration };
}

async function generate(scratch, missingOnly) {
  const manifests = {};
  for (const dir of dirs) {
    await mkdir(path.join(scratch, dir));
    const file = path.join(root, dir, "marks.json");
    manifests[dir] = existsSync(file) ? await loadJson(file) : {};
  }
  const pending = [];
  let preservedBytes = 0;
  for (const job of jobs) {
    const name = nameOf(job), source = path.join(root, name);
    if (missingOnly && manifests[job.dir][job.id] && existsSync(source)) {
      await copyFile(source, path.join(scratch, name));
      preservedBytes += (await stat(source)).size;
    } else pending.push(job);
  }
  if (!pending.length) return;
  console.log("Synthesizing " + pending.length + " recordings: " + pending.map(job => job.id).join(", "));
  const batches = pending.map(job => ({
    url: nameOf(job), rate: job.dir === "input-audio" ? 0 : 1,
    turns: job.paragraphs.flat().map(text => ["Narrator", text]),
  }));
  await writeFile(path.join(scratch, "jobs.json"), JSON.stringify(batches));
  execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File",
    fileURLToPath(new URL("./wave1-speech.ps1", import.meta.url)), "-Scratch", scratch], { ...opts, stdio: "inherit" });
  const frameCounts = await loadJson(path.join(scratch, "frames.json"));
  const lengths = pending.map((_, i) => frameCounts[i].reduce((a, b) => a + b, 0) / sampleRate);
  const target = pending.map((job, i) => job.dir === "input-audio" ? Math.max(122, Math.min(175, lengths[i])) : lengths[i]);
  // Reserve one percent for encoding overhead and end effects from per-segment tempo adjustment.
  const secondsFor = dir => pending.reduce((sum, job, i) => sum + (job.dir === dir ? target[i] : 0), 0);
  const remaining = (budget - preservedBytes) * 0.99 / bytesPerSecond - secondsFor("input-audio");
  assert.ok(remaining >= 0, "Insufficient budget for missing recordings");
  const readingSeconds = secondsFor("ted-audio");
  const readingScale = readingSeconds ? Math.min(1, remaining / readingSeconds) : 1;
  for (const [i, job] of pending.entries()) {
    const listening = job.dir === "input-audio";
    const tempo = lengths[i] / (listening ? target[i] : target[i] * readingScale);
    const raw = await readFile(path.join(scratch, i + ".pcm"));
    const counts = frameCounts[i];
    assert.equal(raw.length, counts.reduce((a, b) => a + b) * 2);
    assert.equal(counts.length, job.paragraphs.flat().length);
    // Change tempo per utterance, then measure its actual output samples for click/loop precision.
    const clips = [];
    let part = 0, offset = 0, frames = 0;
    const sentenceMarks = job.paragraphs.map(paragraph => paragraph.map(() => {
      const start = seconds(frames);
      const end = offset + counts[part++] * 2;
      const pcm = raw.subarray(offset, end);
      const clip = tempo === 1 ? pcm : convert([...pcmOptions, "-i", "pipe:0", "-af",
        "atempo=" + tempo.toFixed(7), ...pcmOptions, "pipe:1"], pcm);
      clips.push(clip);
      frames += clip.length / 2;
      offset = end;
      return start;
    }));
    const out = path.join(scratch, nameOf(job));
    convert([...pcmOptions, "-i", "pipe:0", "-c:a", "libmp3lame", "-b:a", "48k", "-map_metadata", "-1", out], Buffer.concat(clips));
    // A final MPEG-2 granule can retain a few trailing samples after gapless trimming.
    // Record the decoded ending while keeping sentence starts on the measured PCM timeline.
    const decoded = decodedFrames(out);
    assert.ok(Math.abs(decoded - frames) < 576, job.id + ": unexpected encoder padding");
    const timeline = { marks: sentenceMarks.map(s => s[0]), duration: seconds(decoded) };
    if (job.sentences) timeline.sentenceMarks = sentenceMarks;
    timeline.sha256 = fingerprint(job, timeline, await readFile(out));
    manifests[job.dir][job.id] = timeline;
  }
  for (const d of dirs) await writeFile(path.join(scratch, d, "marks.json"), JSON.stringify(manifests[d], null, 2) + "\n");
  await verify(scratch);
  // Replace finished files atomically and install timelines after audio.
  const changedDirs = [...new Set(pending.map(job => job.dir))];
  for (const d of changedDirs) await mkdir(path.join(root, d), { recursive: true });
  for (const name of [...pending.map(nameOf), ...changedDirs.map(d => path.join(d, "marks.json"))]) {
    const dest = path.join(root, name), temp = dest + "." + process.pid + ".tmp";
    try {
      await copyFile(path.join(scratch, name), temp);
      await rename(temp, dest);
    } finally { await rm(temp, { force: true }); }
  }
}

if (!process.argv.includes("--verify")) {
  const scratch = await mkdtemp(path.join(tmpdir(), "yasi-ted-"));
  try { await generate(scratch, process.argv.includes("--missing")); }
  finally {
    if (path.dirname(scratch) === path.resolve(tmpdir()) && path.basename(scratch).startsWith("yasi-ted-"))
      await rm(scratch, { recursive: true, force: true });
  }
}
const { byteCount, duration } = await verify(root);
console.log(`Verified ${jobs.length} TED recordings · 48 kbps mono · ${byteCount} bytes · ${duration.toFixed(1)} seconds.`);
