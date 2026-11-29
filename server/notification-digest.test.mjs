import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./test-fixture.mjs";
import { generateNotificationDigest } from "./notification-digest.js";

const options = {
  timezone: "Asia/Shanghai", now: new Date("2025-04-16T23:40:00Z"), siteUrl: "https://learn.example/",
};
function studyFixture() {
  const { env: { DB }, sql } = fixture();
  const insert = sql.prepare("INSERT INTO progress(owner,k,value) VALUES(?,?,?)");
  const archive = sql.prepare("INSERT INTO attempts(owner,id,value,created_at) VALUES(?,?,?,?)");
  return {
    progress: (key, value, owner = "alice") => insert.run(owner, key, JSON.stringify(value)),
    archive: (key, value, created, owner = "alice") => archive.run(owner, key, JSON.stringify(value), created),
    digest: (patch = {}) => generateNotificationDigest(DB, "alice", { ...options, ...patch }),
  };
}

test("digest uses per-owner snapshots, immutable attempt fallbacks and the recipient's calendar", async () => {
  const f = studyFixture();
  f.progress("profile", { examDate: "2025-04-22", dailyMinutes: 45, focusSkills: ["listening"] });
  const end = Date.parse("2025-04-14T20:00:00Z");
  f.progress("focus." + end, { endsAt: end, minutes: 25 });
  f.archive("old", { completed: true, skill: "speaking", elapsedSeconds: 360 }, "2025-04-15T17:02:00Z");
  f.progress("attempt.read", { completed: true, completedAt: "2025-04-16T18:15:00Z", skill: "reading", elapsedSeconds: 600 });
  f.archive("read", { completed: true, elapsedSeconds: 600 }, "2025-04-16T18:15:00Z");
  f.progress("review.core:evidence", { due: "2025-04-17T11:30:00Z" }); // Later today in Shanghai.
  f.progress("review.flood", { word: "mitigate", meaning: "缓解", example: "Wetlands mitigate floods.", due: "2025-04-11" });
  f.progress("review.mistake", {
    problem: { prompt: "Which path was closed?", answer: 1, options: ["North", "West"], explanation: "西侧步道积水。" },
    due: "2025-05-03", tiers: { 掌握: "learning" },
  });
  f.progress("review.future", { word: "tomorrow-only", due: "2025-04-17T19:00:00Z" });
  f.progress("review.private", { word: "BOB-ONLY", due: "2024-01-01" }, "bob");
  f.archive("other", { completed: true, elapsedSeconds: 99999 }, "2025-04-16T22:00:00Z", "bob");
  const { text, html, stats } = await f.digest();
  assert.deepEqual(stats, { date: "2025-04-17", streak: 3, daysToExam: 5, goalMinutes: 45, todayMinutes: 10,
    dueCount: 2, selectedReviewCount: 3, weeklyActiveDays: 3, weeklyMinutes: 41, weeklyTasks: 2 });
  for (const copy of [text, html]) {
    for (const fragment of ["距考试 5 天", "连续打卡 3 天", "mitigate", "Wetlands mitigate floods.", "缓解",
      "evidence", "证据", "The smaller survey", "Which path was closed?", "West", "西侧步道积水",
      "中式直译", "近 7 天学习进展", "41 分钟", "https://learn.example/#/home"]) assert.ok(copy.includes(fragment), fragment);
    assert.doesNotMatch(copy, /BOB-ONLY|tomorrow-only/);
  }
  assert.match(html, /role="presentation"/);
  assert.doesNotMatch(text, /<table|<p style/);
});

test("digest respects section choices, escapes stored markup and limits the review list to ten", async () => {
  const f = studyFixture();
  f.progress("review.unsafe", { word: "<img src=x>", meaning: '<script>alert("hi")</script>', due: "2020-01-01" });
  for (let i = 0; i < 15; i++) f.progress("review.word" + i, { word: "term " + i, meaning: "释义", due: "2023-10-05" });
  f.progress("review.question", { word: "Select the right word.", problem: { explanation: "Use the noun." },
    tiers: { 掌握: "learning" }, due: "2029-01-01" });
  const one = await f.digest({ sections: ["dueWords"] });
  assert.equal(one.stats.dueCount, 16);
  assert.equal(one.stats.selectedReviewCount, 10);
  assert.match(one.html, /&lt;img src=x&gt;/);
  assert.match(one.html, /Select the right word/);
  assert.doesNotMatch(one.html, /<img|<script|每日地道英式表达|今日智能学习清单|近 7 天学习进展|href=/);
  assert.equal((one.text.match(/\[(到期词汇|错题订正)\]/g) || []).length, 10);
});

test("daily phrase follows the local date and the weekly button accepts only a safe study URL", async () => {
  const f = studyFixture();
  const options = { sections: ["dailyPhrase"] };
  const a = await f.digest(options);
  const b = await f.digest({ ...options, now: new Date("2025-04-17T10:00:00Z") });
  const c = await f.digest({ ...options, timezone: "America/Los_Angeles" });
  assert.equal(b.text, a.text);
  assert.notEqual(c.text.split("地道表达 · ")[1], a.text.split("地道表达 · ")[1]);
  assert.match(a.text, /中式直译 · .+\n地道表达 · .+\n例句 · .+/);
  assert.doesNotMatch(a.text, /近 7 天学习进展/);
  for (const siteUrl of ["javascript:alert(1)", "https://private-secret@learn.example/?token=secret"]) {
    const { text, html } = await f.digest({ sections: ["weeklySummary"], siteUrl });
    assert.doesNotMatch(text + html, /javascript:|private-secret|href=/);
  }
  const local = await f.digest({ sections: ["weeklySummary"], siteUrl: "http://127.0.0.1:4173/?token=secret" });
  assert.match(local.html, /href="http:\/\/127\.0\.0\.1:4173\/#\/home"/);
  assert.doesNotMatch(local.text, /token=secret/);
});
