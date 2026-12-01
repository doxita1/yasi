import assert from "node:assert/strict";
import test from "node:test";
import { parseFragment } from "parse5";
import { speakingBank } from "../public/output-content.js";
import { analyzeFluency, classifyPace, part2Phase } from "../public/speaking-pro.js";
import {
  highlightSpeakingUpgrades, renderSpeakingComparison, speakingComparisons,
} from "../public/speaking-comparison.js";
import { unknownWords } from "./real-exam-text-quality.mjs";

test("WPM uses elapsed seconds and the spoken word count, with distinct threshold bands", () => {
  const sample = Array(70).fill("I'm listening").join(" ");
  for (const [seconds, expected] of [[60, 140], [90, 93], [120, 70]]) {
    const result = analyzeFluency(sample, seconds);
    assert.equal(result.words, 140);
    assert.equal(result.wpm, expected);
    assert.equal(result.pace, classifyPace(expected));
  }
  for (const [speed, band] of [[104, "slow"], [105, "measured"], [119, "measured"],
    [120, "natural"], [160, "natural"], [161, "brisk"], [180, "brisk"], [181, "rushed"]]) {
    assert.equal(classifyPace(speed), band, String(speed));
  }
  for (const [text, seconds] of [["", 60], ["Only words", 0], ["Only words", NaN]]) {
    assert.equal(analyzeFluency(text, seconds).wpm, null);
  }
});

test("filler counts use whole English words and preserve repeated occurrences", () => {
  const clean = analyzeFluency("Museums are unlikely to show the other delivery. Her son says you knowledgeably took it apart.", 60);
  assert.ok(Object.values(clean.fillers).every(n => n === 0));
  const sample = "UM, uh! Er... Like, um, LIKE. You know, actually, basically, very, SO. You   know.";
  assert.deepEqual(analyzeFluency(sample, 60).fillers, {
    um: 2, uh: 1, er: 1, like: 2, "you know": 2, actually: 1, basically: 1, very: 1, so: 1,
  });
});

test("spoken discourse markers cover each category, including an example with an object", () => {
  const cases = {
    opening: ["Honestly", "To be honest", "Generally speaking"],
    example: ["For instance", "Take my local library as an example"],
    contrast: ["Having said that", "On the other hand", "Though"],
    reflection: ["Looking back", "All in all", "In the long run"],
  };
  for (const [group, phrases] of Object.entries(cases)) {
    for (const phrase of phrases) {
      const result = analyzeFluency(phrase + ".", 90);
      assert.equal(result.coverage, 1, phrase);
      assert.ok(result.markers[group].length, phrase);
    }
  }
  const complete = Object.values(cases).flat().join(". ") + ".";
  assert.equal(analyzeFluency(complete, 120).coverage, 4);
  assert.equal(analyzeFluency("Dishonestly, he thought about the background and took a different route.", 90).coverage, 0);
});

test("Part 2 keeps the original deadline across the one-minute prep and two-minute talk", () => {
  const start = 1_700_000_000_000;
  const timer = { label: "准备", started: start, end: start + 60_000 };
  for (const [seconds, phase, remaining, minimum, examiner] of [
    [0, "prep", 60, false, false], [59, "prep", 1, false, false],
    [60, "speak", 120, false, false], [119, "speak", 61, false, false],
    [120, "speak", 60, true, false], [179, "speak", 1, true, false],
    [180, "finished", 0, true, true], [360, "finished", 0, true, true],
  ]) {
    const snapshot = part2Phase(timer, start + seconds * 1000);
    assert.deepEqual([snapshot.phase, snapshot.remaining, snapshot.minimum, snapshot.examiner],
      [phase, remaining, minimum, examiner], seconds + "s after prep began");
  }
  const speech = { label: "陈述", started: start, end: start + 120_000 };
  assert.equal(part2Phase(speech, start + 60_000).minimum, true);
  assert.equal(part2Phase(speech, start + 120_000).examiner, true);
  const stopped = { ...speech, stoppedAt: start + 37_000 };
  assert.equal(part2Phase(stopped, start + 130_000).phase, "stopped");
  assert.equal(part2Phase(stopped, start + 130_000).elapsed, 37);
  assert.equal(part2Phase({ ...timer, expired: true }, start + 61_000).phase, "ready", "Archived one-phase prep");
  assert.equal(part2Phase({ ...timer, expired: true, twoPhase: true }, start + 190_000).phase, "finished");
});

const voidTags = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
function inspectMarkup(markup) {
  const errors = [], elements = [];
  const fragment = parseFragment(markup, { sourceCodeLocationInfo: true, onParseError: e => errors.push(e.code) });
  function visit(node) {
    if (node.tagName) {
      elements.push(node);
      const loc = node.sourceCodeLocation, start = loc?.startTag;
      const selfClosedSvg = node.namespaceURI === "http://www.w3.org/2000/svg" &&
        start && markup.slice(start.startOffset, start.endOffset).endsWith("/>");
      if (!voidTags.has(node.tagName)) assert.ok(loc?.endTag || selfClosedSvg, "Unclosed " + node.tagName);
      assert.ok(!["script", "iframe"].includes(node.tagName));
      assert.ok(node.attrs.every(a => !a.name.startsWith("on")));
    }
    node.childNodes?.forEach(visit);
  }
  visit(fragment);
  assert.deepEqual(errors, []);
  return { fragment, elements };
}
const readText = node => node.value ?? node.childNodes.map(readText).join("");

test("highlighting escapes both ordinary prose and marked phrases while preserving exact text", () => {
  const dangerous = '<img src=x onerror="bad()"> & friends';
  const prose = 'He said <start here> and then "' + dangerous + '".';
  const { fragment, elements } = inspectMarkup(highlightSpeakingUpgrades(prose, [{ phrase: dangerous, note: "示例" }]));
  assert.deepEqual(elements.map(e => e.tagName), ["mark"]);
  assert.equal(readText(elements[0]), dangerous);
  assert.equal(readText(fragment), prose);
});

test("every speaking topic has two distinct, proofread models with precise explained upgrades", () => {
  const topics = speakingBank(), unique = new Set();
  assert.deepEqual(Object.keys(speakingComparisons).sort(), topics.map(x => x.id).sort());
  for (const item of topics) {
    const { standard, advanced, upgrades } = speakingComparisons[item.id];
    assert.ok(upgrades.length >= 2, item.id);
    assert.equal(new Set(upgrades.map(u => u.phrase)).size, upgrades.length);
    for (const prose of [standard, advanced]) {
      assert.ok(!unique.has(prose), "Repeated answer in " + item.id);
      unique.add(prose);
      assert.match(prose, /[a-z].*[.!?]['"”’]?$/s, item.id);
      assert.doesNotMatch(prose, /[<>{}\uFFFD\p{Script=Han}]|\b(?:TODO|placeholder|lorem ipsum)\b|\b(the|and|a)\s+\1\b|\s+[,.!?]/iu);
      assert.deepEqual([...unknownWords(prose)].map(([word]) => word), [], item.id + " spelling: " + prose);
    }
    for (const { phrase, note } of upgrades) {
      assert.ok(phrase.trim() && advanced.includes(phrase) && !standard.includes(phrase), item.id + " · " + phrase);
      assert.match(note, /\p{Script=Han}/u);
    }
    const { elements } = inspectMarkup(renderSpeakingComparison(item));
    for (const [band, model] of [["65", standard], ["75", advanced]]) {
      const card = elements.find(el => el.attrs.some(a => a.name === "data-sp-band" && a.value === band));
      assert.ok(card, item.id + " Band " + band);
      assert.equal(card.childNodes.filter(n => n.tagName === "p").map(readText).join("\n\n"), model, item.id);
    }
    assert.deepEqual(elements.filter(e => e.tagName === "mark").map(readText).sort(), upgrades.map(u => u.phrase).sort(), item.id);
  }
});
