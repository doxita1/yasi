import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { examCountdown } from "../public/exam-countdown.js";
import { mobileTabForRoute } from "../public/mobile-navigation.js";

test("exam phases use signed calendar days, including both edges of the final fortnight", () => {
  const today = "2026-01-01";
  for (const [date, days, phase] of [
    ["2026-03-02", 60, "基础筑基期"], ["2026-02-16", 46, "基础筑基期"],
    ["2026-02-15", 45, "强化提分期"], ["2026-01-31", 30, "强化提分期"],
    ["2026-01-16", 15, "强化提分期"], ["2026-01-15", 14, "考前冲刺期"],
    ["2026-01-02", 1, "考前冲刺期"], ["2026-01-01", 0, "考试当日"],
    ["2025-12-28", -4, "考后复盘"],
  ]) {
    const countdown = examCountdown(date, today);
    assert.equal(countdown.daysLeft, days, date);
    assert.equal(countdown.phase, phase, date);
    assert.equal(countdown.isSprint, days >= 1 && days <= 14, date);
    if (days > 0) assert.equal(countdown.label, `距考试 ${days} 天 · ${phase}`);
    if (days === 0) assert.match(countdown.label, /0 天 · 今天考试，稳住节奏/);
    if (days < 0) assert.match(countdown.label, /已过原定考期，可更新下一次考试日期/);
  }
});

test("the countdown uses the learner's local date and rejects impossible calendar dates", () => {
  for (const hour of [0, 23]) {
    assert.equal(examCountdown("2028-03-01", new Date(2028, 1, 28, hour, 59)).daysLeft, 2);
    assert.equal(examCountdown("2026-03-09", new Date(2026, 2, 7, hour, 30)).daysLeft, 2);
  }
  for (const invalid of ["", null, undefined, 1, "2026-02-29", "2026-04-31", "2026-2-03", "tomorrow"]) {
    assert.equal(examCountdown(invalid, "2026-01-01"), null);
  }
  assert.equal(examCountdown("2026-01-01", new Date(NaN)), null);
});

test("install manifest and linked artwork describe the standalone Chinese app", async () => {
  const publicDir = new URL("../public/", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL("manifest.webmanifest", publicDir), "utf8"));
  for (const [key, expected] of Object.entries({
    name: "拾阶英语 · IELTS Studio", short_name: "拾阶英语", lang: "zh-CN",
    display: "standalone", start_url: "/", scope: "/", theme_color: "#245a41", background_color: "#f2ede3",
  })) assert.equal(manifest[key], expected, key);
  for (const size of [192, 512]) {
    const src = `/assets/icon-${size}.png`;
    const icon = manifest.icons.find(i => i.src === src);
    assert.ok(icon, src);
    assert.equal(icon.sizes, `${size}x${size}`);
    assert.equal(icon.type, "image/png");
    const png = await readFile(new URL(src.slice(1), publicDir));
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(png.toString("ascii", 12, 16), "IHDR");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size]);
  }
  assert.match(await readFile(new URL("assets/icon.svg", publicDir), "utf8"), /<svg\b/);
});

test("mobile navigation selects only the matching route family", () => {
  for (const root of ["home", "words", "reading", "pastpapers", "report"]) {
    assert.equal(mobileTabForRoute("#/" + root), root);
    assert.equal(mobileTabForRoute("#/" + root + "/"), root);
  }
  for (const [route, tab] of [
    ["", "home"], ["#/", "home"], ["words/errors/flashcards", "words"],
    ["#/reading/ac-01-beyond-the-counter", "reading"], ["#/pastpapers/cam10-a/1/reading", "pastpapers"],
    ["#/transcript/pastpapers/cam10-a/1/1", "pastpapers"], ["#/transcript/listening/1", null],
    ["#/report", "report"], ["#/reader", null], ["#/reading-list", null], ["#/plan", null], ["#/settings", null],
  ]) assert.equal(mobileTabForRoute(route), tab, route);
});
