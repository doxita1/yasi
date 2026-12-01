import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import american from "dictionary-en";
import british from "dictionary-en-gb";
import nspell from "nspell";
import { calculateBandScenario, nextRawBand, readBandRecords } from "../public/band-calculator.js";
import { RAW_SCORE_TABLES, rawScoreToBand } from "../public/score-bands.js";
import { part1Items } from "../public/part1-drill-data.js";
import { gradePart1Answer } from "../public/part1-drill.js";
import { objectiveSubmission } from "./mock-attempt-fixture.mjs";

const baseline = { listening: 23, reading: 23, readingMode: "reading_a", writing: 6, speaking: 6, target: 7 };
const skills = ["listening", "reading", "writing", "speaking"];
const categories = ["phones", "numbers", "dates", "spelling"];
const targets = [6, 6.5, 7, 7.5, 8, 8.5];
const assets = fileURLToPath(new URL("../public/input-audio/", import.meta.url));

test("the calculator follows every Listening, Academic and General raw-score interval and its next threshold", () => {
  for (const [mode, rows] of Object.entries(RAW_SCORE_TABLES)) {
    const skill = mode === "listening" ? mode : "reading";
    for (let mark = 0; mark <= 40; mark++) {
      const band = rows.find(row => row.min <= mark && mark <= row.max).band;
      const result = calculateBandScenario({ ...baseline, [skill]: mark, readingMode: skill === "reading" ? mode : "reading_a" });
      assert.equal(result.bands[skill], band, mode + " " + mark);
      const next = rows.find(row => row.band > band);
      assert.deepEqual(nextRawBand(mode, mark), next ? { band: next.band, raw: next.min, extra: next.min - mark } : null);
    }
  }
});

test("all eighth-band means cross the official thresholds at exactly the required four-skill sum", () => {
  for (const [i, expected] of [6, 6, 6.5, 6.5, 6.5, 6.5, 7, 7].entries()) {
    const halfSteps = Math.min(i, 6);
    const scores = { ...baseline, writing: 6 + halfSteps / 2, speaking: 6 + (i - halfSteps) / 2 };
    for (const target of targets) {
      const r = calculateBandScenario({ ...scores, target });
      assert.equal(r.sum, 24 + i / 2);
      assert.equal(r.average, 6 + i / 8);
      assert.equal(r.overall, expected);
      assert.deepEqual([r.next.band, r.next.sum, r.next.delta], [expected + .5, expected * 4 + 1, expected * 4 + 1 - r.sum]);
      assert.deepEqual([r.target.band, r.target.sum, r.target.delta], [target, target * 4 - 1, Math.max(0, target * 4 - 1 - r.sum)]);
    }
  }
  const top = calculateBandScenario({ ...baseline, listening: 40, reading: 40, writing: 9, speaking: 9 });
  assert.deepEqual([top.sum, top.overall, top.next, top.prescription], [36, 9, null, []]);
});

// Exhaustively enumerate reachable end scores, independently of the prescription algorithm.
function optimum(input, current) {
  function options(skill) {
    const raw = skill === "listening" || skill === "reading";
    const end = raw ? 40 : 9, stride = raw ? 1 : .5;
    const choices = [];
    for (let value = input[skill]; value <= end; value += stride) {
      const band = raw ? rawScoreToBand(skill === "reading" ? input.readingMode : skill, value) : value;
      if (choices.at(-1)?.band === band) continue;
      const lift = band - current.bands[skill];
      choices.push({ band, lift, rawMarks: raw ? value - input[skill] : 0, productiveSteps: raw ? 0 : lift * 2 });
    }
    return choices;
  }
  const [listening, reading, writing, speaking] = skills.map(options);
  let best;
  for (const l of listening) for (const r of reading) for (const w of writing) for (const s of speaking) {
    const gain = l.lift + r.lift + w.lift + s.lift;
    if (current.sum + gain < input.target * 4 - 1) continue;
    const cost = [gain, w.productiveSteps + s.productiveSteps, l.rawMarks + r.rawMarks,
      [l, r, w, s].filter(choice => choice.lift).length];
    const diff = !best ? 0 : cost.findIndex((n, i) => n !== best[i]);
    if (!best || (diff >= 0 && cost[diff] < best[diff])) best = cost;
  }
  return best;
}

test("each recommended path reaches its target with the smallest attainable lifts and correct raw marks", () => {
  const cases = [
    [0, 0, 4, 4], [1, 2, 8, 7.5], [29, 29, 5.5, 6.5], [27, 25, 6.5, 7],
    [31, 33, 6.5, 7.5], [40, 40, 4, 4], [39, 40, 8.5, 9], [40, 39, 9, 9],
  ];
  for (const readingMode of ["reading_a", "reading_g"]) for (const target of targets) {
    for (const values of cases) {
      const input = { ...Object.fromEntries(skills.map((s, i) => [s, values[i]])), readingMode, target };
      const current = calculateBandScenario(input), moves = current.prescription;
      assert.deepEqual(calculateBandScenario(input).prescription, moves);
      assert.equal(new Set(moves.map(m => m.skill)).size, moves.length);
      let gain = 0, productiveSteps = 0, rawMarks = 0;
      for (const m of moves) {
        assert.equal(m.from, current.bands[m.skill]);
        assert.ok(m.to > m.from && m.to <= 9);
        assert.equal(m.gain, m.to - m.from);
        gain += m.gain;
        if (m.skill === "listening" || m.skill === "reading") {
          const mode = m.skill === "reading" ? readingMode : "listening";
          assert.equal(m.raw, input[m.skill] + m.extra);
          assert.equal(rawScoreToBand(mode, m.raw), m.to);
          assert.ok(rawScoreToBand(mode, m.raw - 1) < m.to);
          rawMarks += m.extra;
        } else {
          assert.ok(Number.isInteger(m.gain * 2));
          productiveSteps += m.gain * 2;
        }
      }
      assert.ok((current.sum + gain) / 4 >= target - .25);
      assert.deepEqual([gain, productiveSteps, rawMarks, moves.length], optimum(input, current), JSON.stringify(input));
    }
  }
});

test("only submitted, track-appropriate objective results become real marks; short exercises keep their provenance", () => {
  assert.deepEqual(readBandRecords({ attempts: {} }), {});
  const full = [
    objectiveSubmission("listening", i => i < 29),
    objectiveSubmission("reading", i => i < 30),
    objectiveSubmission("reading", i => i < 33, 2, "general"),
  ];
  const short = {
    "input:listening:0:a": { completed: true, labArea: "listening", labMode: "listening", correct: 7, graded: 10, total: 10 },
    "reading:ac-01:a": { completed: true, labArea: "reading", readingSet: "ac-01", track: "academic", correct: 8, graded: 13, total: 13 },
  };
  const estimates = readBandRecords({ attempts: short });
  assert.deepEqual([estimates.listening.source, estimates.listening.correct, estimates.listening.total, estimates.listening.value],
    ["estimate", 7, 10, 28]);
  assert.deepEqual([estimates.reading.source, estimates.reading.correct, estimates.reading.total, estimates.reading.value],
    ["estimate", 8, 13, 25]);
  const attempts = { ...Object.fromEntries(full), ...short };
  const academic = readBandRecords({ attempts }, "reading_a"), general = readBandRecords({ attempts }, "reading_g");
  assert.deepEqual([academic.listening.value, academic.reading.value, general.reading.value], [29, 30, 33]);
  assert.ok([academic.listening, academic.reading, general.reading].every(r => r.source === "record" && r.total === 40));
  const invalid = { ...short["input:listening:0:a"], correct: 11 };
  assert.deepEqual(readBandRecords({ profile: { targetBand: 8 }, attempts: {
    "input:listening:0:a": invalid, "reading:ac-01:a": { ...short["reading:ac-01:a"], completed: false },
    "mock:3:academic:writing": { completed: true, mock: true, skill: "writing", graded: 0, correct: null },
    "mock:3:academic:speaking": { completed: true, mock: true, skill: "speaking", answers: { 0: { blobKey: "sample" } } },
  } }), {});
  const zero = readBandRecords({ attempts: Object.fromEntries([objectiveSubmission("listening", () => false)]) });
  assert.deepEqual([zero.listening.value, zero.listening.source], [0, "record"]);
});

test("placement can supply short listening and academic reading evidence without inventing productive scores", () => {
  const snap = { completed: true, estimatedBand: 7, sections: {
    listening: { answered: 4, correct: 3, total: 4 }, reading: { answered: 4, correct: 2, total: 4 },
    grammar: { answered: 4, correct: 4, total: 4 }, vocabulary: { answered: 4, correct: 4, total: 4 },
  } };
  const state = { attempts: { "placement:latest": snap } };
  const a = readBandRecords(state, "reading_a");
  assert.deepEqual(Object.keys(a).sort(), ["listening", "reading"]);
  assert.deepEqual([a.listening.value, a.reading.value], [30, 20]);
  assert.ok([a.listening, a.reading].every(r => r.source === "estimate"));
  assert.deepEqual(Object.keys(readBandRecords(state, "reading_g")), ["listening"]);
});

// Independent form entries from the spoken information, including corrections and distractors.
const worked = {
  phones: ["07742881305", "01614960228", "02079460111", "07700900615", "01174960380",
    "BK482K", "PL739R", "HR205M", "DX610F", "SC556T", "LB3002", "EQ177N"],
  numbers: ["50", "14", "70", "19", "18.50", "47.80", "124.50", "2.75 kg", "1350", "3.4 metres", "15%", "409"],
  dates: ["23/03", "14/02", "8/10", "31/08", "Wednesday 19", "Friday 22", "07:45", "06:20", "11:30", "03:50", "09:15", "05:55"],
  spelling: ["CB21TN", "EH89YL", "LS63DA", "SW148PR", "Macallister", "Harrogate", "Brampton",
    "Colchester", "Kensington", "Westbourne", "Penryn", "Greenock"],
};
const traps = {
  phones: ["07742818305", "0161496028", "0207946011", "0770090615", "0117496038", "BK482",
    "BL739R", "HR25M", "DX601F", "SC56T", "LB302", "EQ17N"],
  numbers: ["15", "40", "17", "90", "18.05", "47.08", "142.50", "2.57 kg", "1,305", "34 metres", "50%", "406"],
  dates: ["3/23", "4 February", "18/10", "30 August", "Thursday 19th", "Friday 2nd", "08:15", "6:40", "10:30", "4:10", "8:45", "6:05"],
  spelling: ["CB2 ITN", "EH8 9YI", "LS6 3BA", "SW14 8RP", "Macalister", "Harogate", "Bramton",
    "Colchestor", "Kensingdon", "Westborne", "Penrin", "Grenock"],
};
const spokenValues = {
  numbers: ["we need fifty chairs", "fourteen in the smaller one", "can hold seventy guests", "nineteen places are still available",
    "eighteen pounds and fifty pence", "forty-seven pounds eighty", "one hundred and twenty-four pounds fifty",
    "two point seven five kilograms", "one thousand three hundred and fifty leaflets", "three point four metres",
    "fifteen per cent discount", "to room four oh nine"],
  dates: ["twenty-third of March", "fourteenth of February", "eighth of October", "thirty-first of August",
    "Wednesday the nineteenth", "Friday the twenty-second", "quarter to eight", "twenty past six", "half past eleven",
    "ten to four", "quarter past nine", "five to six"],
};

// Decode spoken codes without using the exercise's answer or grader.
const digits = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
function dictatedCode(item) {
  const words = item.transcript.replace(/[,.!?]/g, " ").trim().split(/\s+/);
  const symbols = [];
  for (let i = words.length - 1; i >= 0; i--) {
    const token = words[i], index = digits.indexOf(token);
    if (token === "double" || token === "triple") {
      assert.ok(symbols.length, item.id);
      symbols.unshift(symbols[0].repeat(token === "double" ? 1 : 2));
    } else if (token === "oh" || index >= 0 || /^[A-Z]$/.test(token)) {
      symbols.unshift(token === "oh" ? "0" : index >= 0 ? String(index) : token);
    } else break;
  }
  return symbols.join("");
}

test("48 distinct form fields match independent transcripts, worked answers, accepted variants and near misses", () => {
  assert.equal(part1Items.length, 48);
  assert.equal(new Set(part1Items.map(item => item.id)).size, 48);
  assert.equal(new Set(part1Items.map(item => item.prompt)).size, 48);
  for (const category of categories) {
    const group = part1Items.filter(item => item.category === category);
    assert.equal(group.length, 12);
    for (const [i, item] of group.entries()) {
      assert.equal(item.id, "part1-" + category + "-" + String(i + 1).padStart(2, "0"));
      assert.match(item.trap, /\p{Script=Han}/u);
      if (spokenValues[category]) assert.ok(item.transcript.includes(spokenValues[category][i]), item.id);
      else assert.equal(dictatedCode(item), worked[category][i].toUpperCase(), item.id);
      for (const input of [item.answer, worked[category][i], ...item.alternatives])
        assert.equal(gradePart1Answer(item, " " + input + " "), true, item.id + " " + input);
      for (const input of ["", "   ", traps[category][i], item.answer + "x", "maybe " + item.answer])
        assert.equal(gradePart1Answer(item, input), false, item.id + " " + input);
      if (["phone", "code", "postcode"].includes(item.kind)) {
        const compact = worked[category][i].toLowerCase();
        const formatted = item.kind === "postcode" ? compact.slice(0, -3) + " " + compact.slice(-3) :
          compact.slice(0, 3) + "-" + compact.slice(3);
        assert.ok(gradePart1Answer(item, formatted), item.id);
        assert.ok(!gradePart1Answer(item, compact.slice(1)), item.id);
      }
      if (item.kind === "spelling") assert.ok(gradePart1Answer(item, item.answer.toUpperCase()));
      if (item.kind === "price") {
        const value = item.answer.slice(1);
        for (const input of [value, String(Number(value)), "£" + String(Number(value))])
          assert.ok(gradePart1Answer(item, input), item.id + " " + input);
        for (const input of ["$" + value, value + "1"]) assert.ok(!gradePart1Answer(item, input), item.id);
      }
      if (item.kind === "date") {
        const [ordinal, month] = item.answer.split(" "), [day, number] = worked.dates[i].split("/").map(Number);
        for (const input of [day + " " + month, month + " " + day, month + " " + ordinal, day + "/" + number])
          assert.ok(gradePart1Answer(item, input), item.id + " " + input);
      }
      if (item.kind === "time") {
        assert.ok(gradePart1Answer(item, item.answer.replace(":", ".")));
        assert.ok(!gradePart1Answer(item, item.answer + "0"));
      }
    }
  }
});

test("English prompts, transcripts and explanatory prose pass the US and UK Hunspell dictionaries", () => {
  const dictionaries = [nspell(american), nspell(british)];
  const issues = [];
  for (const item of part1Items) {
    for (const line of [item.prompt, item.transcript, item.trap]) {
      for (const [token] of line.matchAll(/(?:\d+(?:st|nd|rd|th)\b|[A-Za-z]+(?:['’][A-Za-z]+)*)/g)) {
        // Uppercase form codes and literal fragments from a letter-by-letter answer are not prose.
        if (/^[A-Z]{2,}$/.test(token) && item.answer.replace(/[^A-Za-z]/g, "").toUpperCase().includes(token)) continue;
        if (line === item.trap && token === "th" && line.includes("词尾 th")) continue;
        if (!dictionaries.some(d => d.correct(token.replaceAll("’", "'")))) issues.push(item.id + " / " + token);
      }
    }
  }
  assert.deepEqual([...new Set(issues)], []);
});

test("every cue in the four 48 kbps mono MP3 sprites starts and ends inside the decoded PCM and contains speech", () => {
  const cues = JSON.parse(readFileSync(path.join(assets, "part1-drills.json"), "utf8"));
  assert.deepEqual(cues.map(cue => cue.id).sort(), part1Items.map(item => item.id).sort());
  const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
  const ffprobe = process.env.FFPROBE_PATH || path.join(path.dirname(ffmpeg), "ffprobe" + path.extname(ffmpeg));
  const options = { maxBuffer: 32 << 20, windowsHide: true };
  for (const category of categories) {
    const filename = "part1-" + category + ".mp3", file = path.join(assets, filename);
    const probe = JSON.parse(execFileSync(ffprobe, ["-v", "error", "-show_entries",
      "stream=codec_name,sample_rate,channels,bit_rate", "-of", "json", file], options));
    assert.deepEqual(probe.streams, [{ codec_name: "mp3", sample_rate: "22050", channels: 1, bit_rate: "48000" }]);
    const pcm = execFileSync(ffmpeg, ["-nostdin", "-v", "error", "-xerror", "-i", file, "-f", "s16le", "pipe:1"], options);
    const rate = 22050, frames = pcm.length / 2;
    let previousEnd = 0;
    for (const item of part1Items.filter(item => item.category === category)) {
      const cue = cues.find(cue => cue.id === item.id);
      assert.equal(cue.audio, "/input-audio/" + filename);
      const first = Math.round(cue.start * rate), end = Math.round(cue.end * rate);
      assert.equal(first, previousEnd, item.id + " contiguous cue boundaries");
      assert.ok(first >= 0 && first < end && end <= frames, item.id);
      const peak = (from, to) => {
        let result = 0;
        for (let frame = from; frame < to; frame++) result = Math.max(result, Math.abs(pcm.readInt16LE(frame * 2)));
        return result;
      };
      assert.ok(peak(first, end) > 1200, item.id + " audible");
      assert.ok(peak(first, first + 220) < 150 && peak(end - 220, end) < 150, item.id + " clear seek margins");
      previousEnd = end;
    }
    assert.equal(previousEnd, frames, category + " final decoded sample");
  }
});
