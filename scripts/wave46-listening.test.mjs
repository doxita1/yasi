import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import american from "dictionary-en";
import british from "dictionary-en-gb";
import nspell from "nspell";
import { gradeInput } from "../public/input-lab.js";
import { listeningSets } from "../public/input-listening.js";
import { tedSentences } from "../public/ted-segments.js";
import { trainingCounts } from "../public/training-catalog.js";
import { verifySampledListeningCues } from "./verify-listening-samples.mjs";

const ids = ["community-sports", "harbour-museum", "river-plastic", "dry-stone-walls"];
const additions = listeningSets.slice(24);
const asset = name => fileURLToPath(new URL("../public/" + name, import.meta.url));
const mp3 = set => asset((set.audioUrl || "/input-audio/" + set.id + ".mp3").slice(1));
const manifest = name => JSON.parse(readFileSync(asset("input-audio/" + name + ".json"), "utf8"));
const turns = manifest("marks"), sentences = manifest("sentence-marks");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
// Decoded mono sample counts from the eight original mock recordings before their 32 kbps transcode.
const mockSamples = {
  "workshop-booking": 3721935, "kingsley-market": 3242220, "survey-planning": 3898694, "urban-shade": 3684564,
  "food-club": 3530351, "sports-centre": 3440874, "design-prototype": 3543867, "map-repair": 3707600,
};

test("the original 24 graded sets, URLs and cue tables match their published fingerprints and both audio editions match their release hashes", () => {
  const original = listeningSets.slice(0, 24);
  const originalIds = new Set(original.map(set => set.id));
  const oldEntries = table => Object.entries(table).filter(([id]) => originalIds.has(id));
  assert.equal(hash(JSON.stringify(original)), "95477d1872693d24e2e38a8c5c759a05446a9f142ae2becd4ffee27d9fdc044b");
  assert.equal(hash(JSON.stringify(oldEntries(turns))), "8567e739578edd0a7ff62918f8caeff5e02570601493128f3a29da1c83533c03");
  assert.equal(hash(JSON.stringify(oldEntries(sentences))), "3adaa0b1519604e0e372fdb42f0620265724c1bf044ab711e34e0c60143a0c6f");
  const audioHash = sets => hash(sets.map(set => hash(readFileSync(mp3(set)))).join(" "));
  assert.equal(audioHash(original.filter(set => !Object.hasOwn(mockSamples, set.id))),
    "0993f9fd11a9e81401dac8b55ebc446c6e8d7c8a021a124fc5feaf1a01ab92af");
  assert.equal(audioHash(original.filter(set => Object.hasOwn(mockSamples, set.id))),
    "781937145df6e419ccc5233df9e65ae73174d4811056e19d3f9ca87aeb63fd1c");
});

test("all 28 tracks decode through the last frame, with sample-accurate 48 kbps mono cues in the four new recordings", async () => {
  assert.deepEqual([trainingCounts.ieltsListening, trainingCounts.tedListening, trainingCounts.listening], [20, 8, 28]);
  assert.equal(new Set(listeningSets.map(s => s.id)).size, 28);
  assert.equal(new Set(listeningSets.map(mp3)).size, 28);
  const rate = 22050;
  for (const set of listeningSets) {
    if (ids.includes(set.id)) {
      await verifySampledListeningCues(set, sentences[set.id], turns[set.id], mp3(set));
      continue;
    }
    const pcm = execFileSync(process.env.FFMPEG_PATH || "ffmpeg",
      ["-nostdin", "-v", "error", "-xerror", "-i", mp3(set), "-ac", "1", "-ar", String(rate), "-f", "s16le", "pipe:1"],
      { windowsHide: true, maxBuffer: 48 << 20 });
    if (Object.hasOwn(mockSamples, set.id)) assert.equal(pcm.length / 2, mockSamples[set.id], set.id);
    const { marks, duration, sentenceMarks } = turns[set.id];
    const decoded = pcm.length / (2 * rate);
    assert.ok(Math.abs(duration - decoded) <= 0.1, set.id + " decoded duration " + decoded);
    const rows = set.ted ? sentenceMarks : sentences[set.id];
    assert.deepEqual(rows.map(row => row[0]), marks, set.id);
    assert.deepEqual(rows.map(row => row.length), set.turns.map(([, line]) => tedSentences(line).length), set.id);
    const starts = rows.flat();
    assert.equal(starts[0], 0);
    for (const [i, start] of starts.entries()) {
      const end = starts[i + 1] ?? Math.min(decoded, duration);
      const label = set.id + " sentence " + (i + 1);
      assert.ok(start >= 0 && start < end && start < decoded, label);
      let audible = false;
      for (let frame = Math.ceil(start * rate); frame < Math.floor(end * rate); frame += 8) {
        if (Math.abs(pcm.readInt16LE(frame * 2)) > 400) { audible = true; break; }
      }
      assert.ok(audible, label + " contains no speech");
    }
  }
});

test("each new Part has ten ordered, strictly graded questions tied to its recording", () => {
  assert.deepEqual(additions.map(s => s.id), ids);
  const prompts = new Set();
  for (const [index, set] of additions.entries()) {
    assert.equal(set.part, index + 1);
    assert.equal(set.questions.length, 10);
    assert.ok(set.minutes >= 11 && set.minutes <= 14, set.id + " study minutes " + set.minutes);
    assert.deepEqual(new Set(set.questions.map(q => q.kind)), new Set(["gap", "choice"]));
    for (const [i, q] of set.questions.entries()) {
      const label = set.id + " Q" + (i + 1);
      assert.ok(Number.isInteger(q.turn) && set.turns[q.turn], label);
      assert.ok(i === 0 || q.turn >= set.questions[i - 1].turn, label + " evidence order");
      assert.ok(q.prompt.trim() && !prompts.has(q.prompt), label + " duplicate prompt");
      prompts.add(q.prompt);
      assert.match(q.explanation, /\p{Script=Han}/u, label);
      assert.ok(gradeInput(q, q.answer), label);
      assert.equal(gradeInput(q, ""), false, label);
      if (q.kind === "gap") {
        assert.ok([1, 2].includes(q.limit), label);
        if (q.alternatives.some(value => /^\d/.test(value))) assert.equal(q.wordOrNumber, true, label);
        const escaped = q.answer.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
        assert.match(set.turns[q.turn][1], new RegExp("(?<![\\p{L}\\p{N}])" + escaped + "(?![\\p{L}\\p{N}])", "u"), label);
        for (const answer of [q.answer, ...(q.alternatives || [])]) {
          assert.ok(answer.trim() && answer.split(/\s+/).length <= q.limit, label + " word limit");
          assert.ok(gradeInput(q, answer), label + " rejected variant " + answer);
        }
        assert.equal(gradeInput(q, "extra ".repeat(q.limit) + q.answer), false, label);
      } else {
        assert.ok(q.options.length >= 3 && q.options.length <= 4, label);
        assert.equal(new Set(q.options.map(o => o.trim().toLowerCase())).size, q.options.length, label);
        assert.ok(q.options.every(o => o.trim()), label);
        assert.deepEqual(q.options.filter(o => gradeInput(q, o)), [q.answer], label);
      }
    }
  }
});

test("all new English transcripts, speaker names, prompts, keys, options and explanations pass Hunspell", () => {
  const dictionaries = [nspell(american), nspell(british)];
  const errors = [];
  for (const set of additions) {
    const fields = [set.title, set.subtitle, ...set.turns.flat(), ...set.questions.flatMap(q =>
      [q.prompt, q.answer, ...(q.options || []), ...(q.alternatives || []), q.explanation])];
    for (const line of fields) {
      for (const [token] of line.matchAll(/\d+(?:st|nd|rd|th)(?!\p{L})|\p{Script=Latin}+(?:['’]\p{Script=Latin}+)*/gu)) {
        if (!dictionaries.some(dict => dict.correct(token.replaceAll("’", "'"))))
          errors.push(set.id + " / " + token);
      }
    }
  }
  assert.deepEqual([...new Set(errors)], []);
});
