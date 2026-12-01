import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tedSentences } from "../public/ted-segments.js";

const sampleRate = 22050;
const digest = data => createHash("sha256").update(data).digest("hex");
const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
const ffprobe = process.env.FFPROBE_PATH || path.join(path.dirname(ffmpeg), "ffprobe" + path.extname(ffmpeg));
const options = { maxBuffer: 32 << 20, windowsHide: true };

export async function verifySampledListeningCues(set, rows, timing, mp3) {
  const filename = mp3 instanceof URL ? fileURLToPath(mp3) : mp3;
  const probe = JSON.parse(execFileSync(ffprobe, ["-v", "error", "-show_entries",
    "stream=codec_name,sample_rate,channels,bit_rate", "-of", "json", filename], options));
  assert.deepEqual(probe.streams, [{
    codec_name: "mp3", sample_rate: String(sampleRate), channels: 1, bit_rate: "48000",
  }], set.id + " MP3 format");
  // The Xing/LAME header lets the decoder trim encoder delay and the final granule.
  const pcm = execFileSync(ffmpeg, ["-v", "error", "-xerror", "-i", filename, "-f", "s16le", "pipe:1"], options);
  const frames = pcm.length / 2;
  assert.equal(Math.round(timing.duration * sampleRate), frames, set.id + " decoded duration");
  assert.deepEqual(rows.map(row => row.length), set.turns.map(([, line]) => tedSentences(line).length));
  assert.deepEqual(rows.map(row => row[0]), timing.marks);
  const samples = rows.map(row => row.map(t => Math.round(t * sampleRate)));
  const starts = samples.flat();
  assert.equal(starts[0], 0);
  const binding = [set.turns, samples, frames, digest(await readFile(filename))];
  assert.equal(digest(JSON.stringify(binding)), timing.sha256, set.id + " script, MP3 or timeline changed");

  function peak(first, last) {
    let highest = 0;
    for (let frame = first; frame < last; frame++)
      highest = Math.max(highest, Math.abs(pcm.readInt16LE(frame * 2)));
    return highest;
  }
  for (const [i, start] of starts.entries()) {
    const end = starts[i + 1] ?? frames;
    assert.ok(start >= 0 && start < end && end <= frames, set.id + " sentence bounds");
    // The renderer leaves digital silence before each cue and a 50 ms lead-in.
    // Check the final encoded waveform at every seek position, then its speech onset.
    const margin = Math.round(sampleRate * 0.025);
    assert.ok(peak(Math.max(0, start - margin), start + margin) < 32, set.id + " clipped cue " + i);
    assert.ok(peak(start + margin, Math.min(end, start + sampleRate / 2)) > 350,
      set.id + " missing speech after cue " + i);
  }
}
