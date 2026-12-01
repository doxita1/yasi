import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { cet4GrammarUnits } from "../public/cet4-grammar.js";
import { placementQuestions } from "../public/placement-data.js";
import { scorePlacement } from "../public/placement-engine.js";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance, checkThemeLayouts } from "./wave23-review.mjs";

const shots = new URL("../.local/wave31-shots/", import.meta.url);
await mkdir(shots, { recursive: true });

async function capture(page, name) {
  await page.evaluate(async () => {
    scrollTo({ top: 0, behavior: "instant" });
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const file = fileURLToPath(new URL(name + ".png", shots));
  const png = await page.screenshot({ path: file, animations: "disabled" });
  assert.equal(png.readUInt32BE(16), page.viewportSize().width);
  console.log("Captured " + file);
}

async function flush(page) {
  assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
  const response = await page.request.get(new URL("/api/state", page.url()).href);
  assert.ok(response.ok());
  return response.json();
}

async function verifyClip(page, question) {
  const player = page.locator("audio[data-placement-audio]");
  await page.locator("[data-placement-play]").click();
  await page.waitForFunction(({ start, end }) => {
    const audio = document.querySelector("audio[data-placement-audio]");
    return !audio.paused && audio.currentTime > start + 0.05 && audio.currentTime < end;
  }, question);
  const decoded = await player.evaluate(async player => {
    const ctx = new AudioContext();
    try {
      const bytes = await (await fetch(player.currentSrc)).arrayBuffer();
      const pcm = await ctx.decodeAudioData(bytes);
      const audio = player.currentSrc.startsWith("blob:") ? player.dataset.source : new URL(player.currentSrc).pathname;
      return { audio, duration: pcm.duration, frames: pcm.length };
    } finally {
      await ctx.close();
    }
  });
  assert.equal(decoded.audio, question.audio);
  assert.ok(decoded.frames > 1000 && decoded.duration >= question.end - 0.1);
  await player.evaluate((audio, end) => { audio.currentTime = end - 0.25; }, question.end);
  await page.waitForFunction(() => document.querySelector("audio[data-placement-audio]").paused);
  await page.locator("[data-placement-play]").click();
  await page.waitForFunction(start => {
    const audio = document.querySelector("audio[data-placement-audio]");
    return !audio.paused && Math.abs(audio.currentTime - start) < 1;
  }, question.start);
}

async function completeGrammar(page) {
  const lesson = cet4GrammarUnits.find(unit => unit.id === "cet4-11");
  for (const [i, q] of lesson.questions.entries()) {
    const inputs = page.locator('[data-drill-input="q' + (i + 1) + '"]');
    if (q.options) await inputs.nth(q.options.indexOf(q.answers[0])).check();
    else await inputs.fill(q.answers[0]);
  }
  await page.locator("[data-drill-all]").click();
  await page.locator("[data-transfer]").fill("The colleague who taught me to read maps works at the library.");
  await page.locator("[data-finish]").click();
  await page.locator("[data-status]").filter({ hasText: "已完成" }).waitFor();
}

await runBrowserVerification(async (browser, base) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const errors = [], files = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", req => files.push(new URL(req.url()).pathname));
  page.setDefaultTimeout(8000);
  try {
    await page.goto(base + "/#/home");
    await page.locator('[data-home-goals] a[href="#/placement"]').waitFor();
    assert.ok(await page.locator('.heroActions a[href="#/placement"]').isVisible());
    assert.ok(await page.locator('.sidebar [data-nav="placement"]').isVisible());
    await page.keyboard.press("Control+k");
    await page.locator("[data-study-query]").fill("水平摸底");
    const resultLink = page.locator('dialog a[href="#/placement"]');
    await resultLink.waitFor();
    assert.ok(!files.some(file => /^\/placement[-.]/.test(file)), "Home and search must leave placement assets unloaded");
    await resultLink.click();
    await page.locator("[data-placement-quiz]").waitFor();
    await applyAppearance(page, { theme: "paper" });
    await capture(page, "placement-quiz-paper");
    const answers = {};
    for (const [i, q] of placementQuestions.entries()) {
      await page.locator('[data-placement-question="' + q.id + '"]').waitFor();
      assert.equal(await page.locator("[data-placement-transcript]").count(), 0);
      if (q.audio) {
        assert.ok(!(await page.locator("#main").innerText()).includes(q.evidence));
        await verifyClip(page, q);
      }
      const missed = q.section === "grammar" ? i % 4 > 0 : q.section !== "listening" && i % 4 === 3;
      answers[q.id] = missed ? (q.answer + 1) % 4 : q.answer;
      await page.locator('input[data-choice][value="' + answers[q.id] + '"]').check();
      if (i < placementQuestions.length - 1) await page.locator("[data-placement-next]").click();
    }
    await page.locator("[data-placement-submit]").click();
    await page.locator("[data-placement-result]").waitFor();
    const expected = scorePlacement(answers);
    let cloud = await flush(page);
    const snapshot = cloud.progress["attempt.placement:latest"];
    assert.deepEqual(snapshot.answers, answers);
    assert.equal(snapshot.estimatedBand, expected.estimatedBand);
    assert.deepEqual(snapshot.sections, expected.sections);
    assert.ok(cloud.progress["attempt.placement:" + snapshot.timestamp]);
    assert.deepEqual(cloud.attempts.filter(a => a.id.startsWith("placement:")).map(a => a.id), ["placement:" + snapshot.timestamp]);
    await applyAppearance(page, { theme: "miku" });
    await capture(page, "placement-result-miku");
    const reviews = page.locator("[data-placement-review]");
    assert.equal(await reviews.count(), 16);
    for (const [i, q] of placementQuestions.entries()) {
      const text = await reviews.nth(i).textContent();
      for (const expectedText of [q.options[answers[q.id]], q.options[q.answer], q.explanation, q.evidence])
        assert.ok(text.includes(expectedText), q.id + " missing " + expectedText);
    }
    const transcripts = page.locator("[data-placement-transcript]");
    assert.equal(await transcripts.count(), 4);
    for (const [i, q] of placementQuestions.filter(q => q.audio).entries()) {
      const detail = transcripts.nth(i);
      await detail.evaluate(el => { for (let n = el.parentElement; n; n = n.parentElement) if (n.tagName === "DETAILS") n.open = true; });
      await detail.locator("summary").click();
      assert.ok((await detail.innerText()).includes(q.transcript));
    }
    await page.locator("[data-placement-apply]").click();
    await page.waitForURL("**/" + expected.recommendation.route);
    assert.equal(expected.recommendation.route, "#/accuracy/cet4-11");
    await completeGrammar(page);
    cloud = await flush(page);
    assert.equal(cloud.progress.profile.dailyMinutes, expected.recommendation.dailyMinutes);
    assert.equal(cloud.progress.profile.targetBand, expected.recommendation.targetBand);
    await page.locator('[data-nav="report"]').click();
    await page.locator("[data-report-radar]").waitFor();
    assert.equal(await page.locator('[data-skill="grammar"][data-source="module"]').getAttribute("data-value"), "100");
    assert.equal(await page.locator('[data-source="placement"][data-skill]').count(), 3);
    assert.equal(await page.locator('[data-source="none"][data-skill]').count(), 2);
    assert.ok((await page.locator("[data-report-placement]").innerText()).includes(snapshot.estimatedBand.toFixed(1)));
    const days = page.locator("[data-report-heatmap] [data-day-details]");
    assert.equal(await days.count(), 84);
    for (const i of [0, 40, 83]) {
      await days.nth(i).focus();
      assert.equal(await page.locator("[data-heat-details]").textContent(), await days.nth(i).getAttribute("aria-label"));
    }
    await days.last().press("ArrowLeft");
    assert.ok(await days.nth(76).evaluate(cell => cell === document.activeElement));
    await days.nth(76).press("End");
    assert.ok(await days.last().evaluate(cell => cell === document.activeElement));
    await checkThemeLayouts(page);
    for (const theme of ["paper", "miku-night"]) {
      await applyAppearance(page, { theme });
      await capture(page, "report-analytics-" + theme);
    }
    await page.evaluate(() => { window.print = () => { window.printRequested = true; }; });
    await page.locator("[data-print-report]").click();
    assert.ok(await page.evaluate(() => window.printRequested));
    await page.emulateMedia({ media: "print" });
    assert.ok(await page.locator(".sidebar").isHidden() && await page.locator(".topbar").isHidden());
    assert.ok(await page.locator("[data-report-radar]").isVisible() && await days.last().isVisible());
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true, printBackground: true });
    assert.equal((pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length, 1, "A4 report page count");
    await page.emulateMedia({ media: "screen" });

    // A partial retake must survive a fresh device with its own answers and date.
    await page.locator('[data-report-placement] a[href="#/placement/retake"]').click();
    await page.locator('input[data-choice][value="0"]').check();
    await page.locator("[data-placement-submit]").click();
    await page.locator("[data-placement-confirm]").click();
    await page.locator("[data-placement-result]").waitFor();
    cloud = await flush(page);
    const latest = cloud.progress["attempt.placement:latest"];
    assert.ok(latest.timestamp > snapshot.timestamp);
    assert.deepEqual(Object.keys(latest.answers), [placementQuestions[0].id]);
    assert.equal(latest.completedAt, new Date(latest.timestamp).toISOString());
    assert.deepEqual(cloud.progress["attempt.placement:" + snapshot.timestamp].answers, answers);
    assert.equal(cloud.attempts.filter(a => a.id.startsWith("placement:")).length, 2);
    const peer = await browser.newPage();
    try {
      await peer.goto(base + "/#/placement");
      await peer.locator("[data-placement-result]").waitFor();
      assert.equal(await peer.locator("[data-placement-review]").count(), 16);
      await peer.locator('[data-placement-result] a[href="#/placement/retake"]').click();
      const toggle = peer.locator("[data-placement-timer]");
      await toggle.waitFor();
      await peer.clock.install();
      await toggle.click();
      await peer.clock.fastForward(2000);
      await toggle.click();
      const paused = await peer.locator("[data-placement-clock]").innerText();
      assert.notEqual(paused, "05:00");
      await peer.clock.fastForward(60000);
      assert.equal(await peer.locator("[data-placement-clock]").innerText(), paused);
      await toggle.click();
      await peer.clock.fastForward(300000);
      assert.equal(await peer.locator("[data-placement-clock]").innerText(), "00:00");
      await peer.locator("input[data-choice]").first().check();
      await peer.locator("[data-placement-next]").click();
      await peer.locator('[data-placement-question="' + placementQuestions[1].id + '"]').waitFor();
    } finally { await peer.close(); }
    // An account with no records starts at baseline. Also exercise a static host
    // that ignores byte ranges, a common reason for hearing the wrong excerpt.
    const guest = await browser.newPage();
    try {
      await guest.goto(base + "/__preview/account/b");
      await guest.goto(base + "/#/report");
      await guest.locator("[data-report-radar]").waitFor();
      assert.equal(await guest.locator('[data-skill][data-source="none"][data-value=""]').count(), 6);
      assert.equal(await guest.locator('[data-report-heatmap] [data-level="0"]').count(), 84);
      await guest.locator('[data-report-placement] a[href="#/placement"]').click();
      const cue = placementQuestions.find(question => question.audio);
      const response = await guest.request.get(base + cue.audio);
      const body = await response.body();
      await guest.route("**" + cue.audio, route => route.fulfill({ status: 200, contentType: "audio/mpeg", body }));
      await guest.locator('[data-pl-section="listening"]').click();
      await verifyClip(guest, cue);
    } finally { await guest.close(); }
    assert.deepEqual(errors, []);
    console.log("PASS · 16-item placement, four decoded excerpts and replays, recommendations, cloud retake history, report sources, themes and single-page A4 printing");
  } finally { await page.close(); }
});
