import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateOverallBand, rawScoreToBand, RAW_SCORE_TABLES,
  GUIDE_CHAPTERS, GUIDE_CHECKLIST, GUIDE_ROADMAPS, GUIDE_PITFALLS, GUIDE_FAQS,
} from "../public/guide-data.js";
import { buildStudyIndex, searchStudyIndex } from "../public/study-toolbar.js";

const chapters = ["overview", "subjects", "scoring", "registration", "examday", "roadmap", "faq"];
const searchIndex = buildStudyIndex();

test("overall bands round each possible eighth, including ties and scale boundaries", () => {
  const cases = [
    [[6, 6, 6, 6], 6, 6, 2],
    [[6.5, 6, 6, 6], 6.125, 6, 1],
    [[6.5, 6.5, 6, 6], 6.25, 6.5, 4],
    [[6.5, 6.5, 6.5, 6], 6.375, 6.5, 3],
    [[6.5, 6.5, 6.5, 6.5], 6.5, 6.5, 2],
    [[7, 6.5, 6.5, 6.5], 6.625, 6.5, 1],
    [[7, 7, 6.5, 6.5], 6.75, 7, 4],
    [[7, 7, 7, 6.5], 6.875, 7, 3],
    [[0, 0, 0, 0], 0, 0, 2],
    [[9, 9, 8.5, 8], 8.625, 8.5, 1],
    [[9, 9, 8.5, 8.5], 8.75, 9, 0],
    [[9, 9, 9, 9], 9, 9, 0],
  ];
  for (const [scores, average, overall, gains] of cases) {
    const result = calculateOverallBand(...scores);
    assert.deepEqual([result.average, result.overall, result.nextBand, result.neededHalfPoints],
      [average, overall, overall === 9 ? null : overall + 0.5, gains], scores.join(", "));
    assert.ok(result.ruleText?.trim());
  }
  for (const invalid of [-0.5, 6.25, 9.5, NaN, undefined]) {
    assert.throws(() => calculateOverallBand(6, 6, 6, invalid), RangeError);
  }
});

test("each raw score has one reference band, increases monotonically and matches published anchor scores", () => {
  // IELTS whole-band averages and BC / IDP reference intervals. Some raw
  // scores (e.g. 26 and 32) distinguish Listening from Academic Reading.
  const anchors = {
    listening: [[16, 5], [22, 5.5], [23, 6], [26, 6.5], [30, 7], [32, 7.5], [35, 8], [38, 8.5], [40, 9]],
    reading_a: [[15, 5], [18, 5], [23, 6], [26, 6], [30, 7], [32, 7], [35, 8], [38, 8.5], [40, 9]],
    reading_g: [[15, 4], [23, 5], [29, 5.5], [30, 6], [32, 6.5], [35, 7], [36, 7.5], [38, 8], [39, 8.5], [40, 9]],
  };
  for (const [mode, samples] of Object.entries(anchors)) {
    let previous = 0;
    for (let correct = 0; correct <= 40; correct++) {
      const rows = RAW_SCORE_TABLES[mode].filter(row => row.min <= correct && row.max >= correct);
      const actual = rawScoreToBand(mode, correct);
      assert.equal(rows.length, 1, mode + " " + correct);
      assert.equal(actual, rows[0].band);
      assert.ok(actual >= previous && actual <= 9 && Number.isInteger(actual * 2));
      previous = actual;
    }
    for (const [correct, expected] of [[0, 0], ...samples])
      assert.equal(rawScoreToBand(mode, correct), expected, mode + " " + correct);
  }
  assert.throws(() => rawScoreToBand("writing", 30), RangeError);
  for (const invalid of [-1, 40.1, 41, NaN]) assert.throws(() => rawScoreToBand("listening", invalid), RangeError);
});

test("handbook has seven ordered chapters, two six-item checklists, four phased plans, eight traps and twelve FAQs", () => {
  assert.deepEqual(GUIDE_CHAPTERS.map(c => c.id), chapters);
  assert.ok(GUIDE_CHAPTERS.every(c => c.title && c.label && c.intro));
  assert.equal(GUIDE_CHECKLIST.length, 12);
  assert.deepEqual(Object.values(Object.groupBy(GUIDE_CHECKLIST, item => item.group)).map(group => group.length), [6, 6]);
  assert.ok(GUIDE_CHECKLIST.every(item => item.id && item.group && item.title && item.detail));
  assert.deepEqual(GUIDE_ROADMAPS.map(row => row.id), ["zero", "cet4", "cet6", "sprint"]);
  for (const route of GUIDE_ROADMAPS) {
    assert.equal(route.phases.length, 3);
    assert.ok(route.daily.length && route.rhythm && route.links.length);
  }
  assert.equal(GUIDE_PITFALLS.length, 8);
  assert.ok(GUIDE_PITFALLS.every(item => item.wrong && item.right && item.route));
  assert.equal(GUIDE_FAQS.length, 12);
  assert.ok(GUIDE_FAQS.every(item => item.question && item.answer));
  for (const group of [GUIDE_CHECKLIST, GUIDE_PITFALLS, GUIDE_FAQS])
    assert.equal(new Set(group.map(item => item.id)).size, group.length);
});

test("every handbook study link has an app destination and each subject links to its own studio", () => {
  const appPages = ["home", "plan", "guide", "words", "reading", "listening", "writing", "speaking", "accuracy",
    "pastpapers", "materials", "coach", "realenglish", "review", "quickreview", "mistakes", "mocks", "settings",
    "dictation", "lexis", "report", "sentences", "translation", "courses"];
  const urls = new Set([...appPages.map(page => "#/" + page), ...searchIndex.map(entry => entry.href)]);
  const data = [GUIDE_CHAPTERS, GUIDE_ROADMAPS, GUIDE_PITFALLS, GUIDE_CHECKLIST, GUIDE_FAQS];
  function checkLinks(node) {
    if (!node || typeof node !== "object") return;
    if (Object.hasOwn(node, "route")) assert.ok(urls.has(node.route), "Unknown destination " + node.route);
    Object.values(node).forEach(checkLinks);
  }
  checkLinks(data);
  const subjects = GUIDE_CHAPTERS.find(c => c.id === "subjects");
  const skillLinks = subjects.sections.flatMap(section => section.links || []).map(link => link.route);
  for (const target of ["listening", "reading", "writing", "speaking", "pastpapers", "materials/reading-tfng-traps", "coach", "realenglish"])
    assert.ok(skillLinks.includes("#/" + target), target);
});

test("Ctrl+K finds the guide, every chapter and every individual FAQ at a distinct destination", () => {
  const entries = searchIndex.filter(entry => entry.section === "guide");
  const hrefs = ["#/guide", ...chapters.map(id => "#/guide/" + id), ...GUIDE_FAQS.map(q => "#/guide/faq/" + q.id)];
  assert.deepEqual(entries.map(entry => entry.href).sort(), hrefs.sort());
  for (const query of ["机考", "UKVI", "换题季", "复议", "报名", "单科重考", "新手指南", "估分"])
    assert.ok(searchStudyIndex(searchIndex, query).some(item => item.section === "guide"), query);
});
