import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  getMockAudioTexts,
  mockKey,
  mockSections,
  scoreMock,
} from "../public/mocks.js";
import { isCorrect } from "../public/mock-format.js";

const rounds = [0, 1, 2];
const tracks = ["academic", "general"];
const normalize = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

test("the twelve complete listening scripts resolve to separate bundled MP3 recordings", async () => {
  const directory = new URL("../public/audio/", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL("manifest.json", directory), "utf8"));
  const scripts = getMockAudioTexts();
  assert.equal(scripts.length, 12);
  assert.equal(new Set(scripts).size, 12);
  assert.deepEqual(scripts, rounds.flatMap((r) => mockSections(r, "listening").map((s) => s.text)));
  for (const text of scripts) {
    assert(text.split(/\s+/).length > 280);
    const expectedFile = createHash("sha256").update(text).digest("hex").slice(0, 22) + ".mp3";
    assert.equal(manifest[text], expectedFile);
    const bytes = await readFile(new URL(expectedFile, directory));
    assert(bytes.length > 10000, expectedFile);
    assert(
      bytes.toString("ascii", 0, 3) === "ID3" || (bytes[0] === 255 && (bytes[1] & 224) === 224),
      expectedFile + " should have an MP3 header",
    );
  }
});

function verifyScoring(paper) {
  const answers = {};
  for (const [index, q] of paper.flatMap((s) => s.questions).entries()) {
    assert(q.prompt.trim() && q.answer.trim() && q.explanation.trim());
    assert(!isCorrect(q, ""));
    for (const alternative of q.alternatives || []) assert(isCorrect(q, alternative), q.prompt);
    if (q.choices) {
      assert(q.choices.includes(q.answer), q.prompt);
      assert.equal(new Set(q.choices).size, q.choices.length, q.prompt);
      for (const wrong of q.choices.filter((choice) => choice !== q.answer))
        assert(!isCorrect(q, wrong), q.prompt);
    }
    answers[index] = { text: q.answer.toUpperCase() };
  }
  assert.deepEqual(scoreMock(paper, answers), { correct: 40, total: 40 });
  assert.deepEqual(scoreMock(paper, {}), { correct: 0, total: 40 });
}

test("three independent full papers contain 120 listening and 240 reading questions", () => {
  const listening = [], reading = [];
  for (const round of rounds) {
    const shared = mockSections(round, "listening");
    assert.deepEqual(shared.map((s) => s.questions.length), [10, 10, 10, 10]);
    listening.push(...shared);
    verifyScoring(shared);
    for (const track of tracks) {
      const paper = mockSections(round, "reading", track);
      assert.deepEqual(paper.map((s) => s.questions.length), [13, 13, 14]);
      const words = paper.reduce((n, s) => n + s.text.split(/\s+/).length, 0);
      assert(words >= 2150 && words <= 2750);
      reading.push(...paper);
      verifyScoring(paper);
    }
  }
  for (const [sections, questionCount] of [[listening, 120], [reading, 240]]) {
    const prompts = sections.flatMap((s) => s.questions.map((q) => normalize(q.prompt)));
    assert.equal(prompts.length, questionCount);
    assert.equal(new Set(prompts).size, questionCount);
    assert.equal(new Set(sections.map((s) => normalize(s.title))).size, sections.length);
    assert.equal(new Set(sections.map((s) => normalize(s.text))).size, sections.length);
  }
  const newest = mockSections(2, "listening").flatMap((s) => s.questions);
  assert.deepEqual(new Set(newest.map((q) => q.kind)), new Set(["completion", "multiple-choice", "matching"]));
  for (const q of newest.filter((q) => q.kind === "matching")) assert(q.choices.length >= 3);
  for (const q of newest.filter((q) => q.kind === "completion")) {
    const limit = q.prompt.includes("(one word)") ? 1 : q.prompt.includes("(two words)") ? 2 : null;
    if (limit) {
      for (const answer of [q.answer, ...q.alternatives])
        assert(answer.split(/\s+/).length <= limit, q.prompt);
    }
  }
});

test("productive papers retain their track-specific writing and shared speaking content", () => {
  const writingPrompts = [], speakingPrompts = [];
  for (const round of rounds) {
    for (const track of tracks) {
      const written = mockSections(round, "writing", track);
      assert.equal(written.length, 2);
      assert.equal(!!written[0].table, track === "academic");
      for (const task of written) {
        assert(task.title && task.prompt && task.cues.length);
        writingPrompts.push(normalize(task.prompt));
      }
    }
    const speaking = mockSections(round, "speaking");
    assert.equal(speaking.length, 3);
    assert(speaking[1].follow);
    for (const part of speaking) {
      assert(part.title && part.questions.length);
      if (round === 2) assert(part.cues.length);
      speakingPrompts.push(...part.questions.map(normalize));
    }
  }
  assert.equal(new Set(writingPrompts).size, 12);
  assert.equal(new Set(speakingPrompts).size, speakingPrompts.length);
});

test("round and track mappings preserve saved mock keys and reject unknown rounds", () => {
  for (const round of rounds) {
    for (const track of tracks) {
      for (const skill of ["listening", "speaking"]) {
        assert.equal(mockKey(round, skill, track), `mock:${round + 1}:shared:${skill}`);
        assert.deepEqual(mockSections(round, skill, track), mockSections(round, skill));
      }
      for (const skill of ["reading", "writing"])
        assert.equal(mockKey(round, skill, track), `mock:${round + 1}:${track}:${skill}`);
    }
  }
  for (const invalid of [-1, 3, "2"]) assert.throws(() => mockSections(invalid, "reading"));
});
