import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { listeningSets } from "../public/input-listening.js";
import { canonicalInputUnit } from "../public/input-routes.js";
import { readingSets } from "../public/reading-lab.js";
import { tedSentences } from "../public/ted-segments.js";
import { trainingCounts } from "../public/training-catalog.js";
import { buildStudyIndex, searchStudyIndex } from "../public/study-toolbar.js";
import { buildSmartPlan } from "../public/smart-planner.js";

const listens = listeningSets.filter(s => s.ted), reads = readingSets.filter(s => s.ted);
const speakers = [
  ["ted-procrastination", "Tim Urban"], ["ted-conversation", "Celeste Headlee"],
  ["ted-speak-listen", "Julian Treasure"], ["ted-sleep", "Matt Walker"],
  ["ted-creativity", "Sir Ken Robinson"], ["ted-grit", "Angela Lee Duckworth"],
  ["ted-15min-city", "Carlos Moreno"], ["ted-ai-species", "Mustafa Suleyman"],
  ["ted-r1-introverts", "Susan Cain"], ["ted-r2-stress-friend", "Kelly McGonigal"],
  ["ted-r3-brain-plasticity", "Lara Boyd"], ["ted-r4-memory-palace", "Joshua Foer"],
  ["ted-r5-computer-vision", "Fei-Fei Li"], ["ted-r6-planetary-bounds", "Johan Rockström"],
  ["ted-r7-choice-paradox", "Barry Schwartz"], ["ted-r8-body-language", "Amy Cuddy"],
  ["ted-r9-single-story", "Chimamanda Ngozi Adichie"], ["ted-r10-great-leaders", "Simon Sinek"],
  ["ted-r11-good-life", "Robert Waldinger"], ["ted-r12-bioluminescence", "Edith Widder"],
  ["ted-r13-procrastination", "Tim Urban"], ["ted-r14-urban-trees", "Stefan Al"],
  ["ted-r15-gut-microbiome", "Rob Knight"], ["ted-r16-sleep-memory", "Matt Walker"],
];
const han = /\p{Script=Han}/u;
const file = rel => new URL("../public/" + rel, import.meta.url);
const routeOf = set => set.track === "academic" ? "#/reading/" + set.id :
  "#/listening/" + canonicalInputUnit("listening", listeningSets.indexOf(set));

test("all 24 TED lessons have bilingual, searchable attributions and stable practice routes", () => {
  const sets = [...listens, ...reads], index = buildStudyIndex();
  assert.deepEqual([trainingCounts.tedListening, trainingCounts.tedReading], [8, 16]);
  assert.deepEqual([trainingCounts.reading, trainingCounts.readingQuestions], [40, 520]);
  assert.deepEqual(sets.map(s => [s.id, s.ted.speaker]), speakers);
  assert.equal(new Set(sets.map(s => s.ted.watchUrl)).size, 23);
  assert.equal(reads.find(s => s.id === "ted-r13-procrastination").ted.watchUrl,
    listens.find(s => s.id === "ted-procrastination").ted.watchUrl);
  assert.deepEqual(new Set(searchStudyIndex(index, "TED").slice(0, 24).map(hit => hit.href)),
    new Set(sets.map(routeOf)));
  for (const s of sets) {
    const t = s.ted;
    assert.equal(s.collection, "ted");
    assert.ok(t.talkTitle && t.level && t.topic && han.test(t.zhTitle));
    if (s.id === "ted-r3-brain-plasticity") {
      // The supplied TED slug returns 404. TED's curated gallery embeds this TEDx recording.
      assert.equal(t.watchUrl, "https://www.youtube.com/watch?v=LNHBMFCzznE");
      assert.equal(new URL(t.sourceUrl).hostname, "tedxbillion.ted.com");
    } else assert.match(t.watchUrl, /^https:\/\/www\.ted\.com\/talks\/[a-z0-9_]+$/);
    for (const query of [t.speaker, t.talkTitle, t.zhTitle, "TED " + t.zhTitle])
      assert.ok(searchStudyIndex(index, query).some(hit => hit.href === routeOf(s)), query);
  }
  assert.ok(searchStudyIndex(index, "Johan Rockstrom").some(hit => hit.href === "#/reading/ted-r6-planetary-bounds"));
});

test("TED listening contains full translations, vocabulary and three question formats per talk", () => {
  for (const s of listens) {
    const text = s.turns.map(t => t[1]).join(" ");
    const length = text.trim().split(/\s+/).length;
    assert.ok(length >= 320 && length <= 450, s.id + " word count " + length);
    assert.ok(s.turns.length >= 8 && s.turns.length <= 10);
    assert.equal(s.zhTurns.length, s.turns.length);
    for (const [, en] of s.turns) assert.equal(tedSentences(en).join(" "), en);
    assert.ok(s.zhTurns.every(t => han.test(t) && t.length >= 20));
    assert.ok(s.ted.takeaways.length && s.ted.takeaways.every(t => han.test(t)));
    assert.ok(s.ted.vocab.length >= 5 && s.ted.vocab.length <= 6);
    assert.ok(s.ted.vocab.every(v => v.term && han.test(v.gloss)));
    assert.deepEqual(new Set(s.questions.map(q => q.kind)), new Set(["gap", "choice", "match"]));
    const matching = s.questions.filter(q => q.kind === "match");
    assert.ok(matching.length >= 2);
    assert.ok(matching[0].options.length >= 3);
    for (const q of matching) assert.deepEqual(q.options, matching[0].options);
  }
});

test("TED readings align every translated paragraph, expression and audio URL to a full practice set", () => {
  for (const s of reads) {
    assert.equal(s.track, "academic");
    assert.ok(s.groups.length >= 3);
    assert.equal(s.ted.zhParagraphs.length, s.paragraphs.length);
    assert.ok(s.ted.zhParagraphs.every(zh => han.test(zh) && zh.length >= 45));
    if (reads.indexOf(s) >= 6) {
      assert.ok(s.ted.zhParagraphs.every(zh => (zh.match(/\p{Script=Han}/gu) || []).length >= 60), s.id);
      assert.ok([5, 6].includes(s.ted.keyExpressions.length), s.id);
    }
    assert.ok(s.ted.keyExpressions.length && s.ted.keyExpressions.every(k => k.en && han.test(k.zh)));
    for (const { en } of s.ted.keyExpressions)
      assert.ok(s.paragraphs.some(p => p.text.toLowerCase().includes(en.toLowerCase())), en);
    assert.equal(new URL(s.ted.audioUrl, "https://study.test/").pathname, "/ted-audio/" + s.id + ".mp3");
  }
});

test("audio cues follow every English sentence or reading paragraph within the 26 MB budget", async () => {
  let bytes = 0;
  for (const [sets, directory] of [[listens, "input-audio"], [reads, "ted-audio"]]) {
    const timeline = JSON.parse(await readFile(file(directory + "/marks.json")));
    for (const s of sets) {
      const t = timeline[s.id];
      assert.equal(t.marks.length, (s.turns || s.paragraphs).length);
      assert.equal(t.marks[0], 0);
      if (s.turns || s.ted.sentenceAudio) {
        const paragraphs = s.turns?.map(turn => turn[1]) ?? s.paragraphs.map(p => p.text);
        for (const text of paragraphs) assert.equal(tedSentences(text).join(" "), text);
        assert.deepEqual(t.sentenceMarks.map(p => p.length), paragraphs.map(text => tedSentences(text).length));
        assert.deepEqual(t.sentenceMarks.map(p => p[0]), t.marks);
      }
      const starts = t.sentenceMarks?.flat() || t.marks;
      assert.ok(starts.every((time, i) => time < t.duration && (i === 0 || time > starts[i - 1])));
      assert.match(t.sha256, /^[0-9a-f]{64}$/);
      const mp3 = await readFile(file(directory + "/" + s.id + ".mp3"));
      assert.ok(Math.abs(mp3.length - t.duration * 6000) < 3000, s.id);
      bytes += mp3.length;
    }
  }
  assert.ok(bytes <= 26_000_000);
});

test("CET-4 foundations and everyday extensions both recommend the friendly TED levels", () => {
  const friendly = [...listens, ...reads].filter(s => s.ted.level.includes("CET-4")).map(routeOf).sort();
  for (const mode of ["cet4_to_ielts", "lifelong"]) {
    const found = new Set();
    // Lifelong schedules one TED reading per week. Exercise a full rotation.
    for (let date = 1; date <= 7 * reads.filter(s => s.ted.level.includes("CET-4")).length; date++) {
      const plan = buildSmartPlan({ profile: { dailyMinutes: 30, planMode: mode, planStartDate: "2028-03-01" } },
        { now: new Date(2028, 2, date, 12) });
      const hrefs = plan.tasks.map(t => t.href);
      assert.equal(new Set(hrefs).size, hrefs.length);
      for (const href of hrefs.filter(h => friendly.includes(h))) found.add(href);
    }
    assert.deepEqual([...found].sort(), friendly);
  }
});
