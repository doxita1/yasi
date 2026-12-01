import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { chromium } from "playwright-core";
import { trainingCounts } from "../public/training-catalog.js";

async function verifyTrainingOverview(page) {
  const metrics = page.locator(".trainingInventory");
  const paths = { headwords: "words", listening: "listening", reading: "reading",
    grammar: "accuracy", writing: "writing", speaking: "speaking", materials: "materials", mocks: "mocks",
    sentences: "sentences", roots: "sentences/roots", debates: "realenglish/debates",
    idioms: "realenglish/idioms", dialogues: "realenglish/dialogues", translation: "translation" };
  for (const [key, path] of Object.entries(paths)) {
    const item = metrics.locator('[data-training="' + key + '"]');
    const figures = (await item.locator("b").innerText()).replaceAll(",", "").match(/\d+/g).map(Number);
    const expected = [trainingCounts[key]];
    if (key === "headwords") expected.push(trainingCounts.words);
    if (key === "grammar") expected.push(trainingCounts.grammarDrills);
    assert.deepEqual(figures, expected);
    assert.equal(await item.getAttribute("href"), "#/" + path);
  }
}

// Run against an isolated loopback database. The production account is never used by this test.
const temp = await mkdtemp(path.join(os.tmpdir(), "yasi-browser-")),
  port = Number(process.env.YASI_TEST_PORT || 4321),
  base = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["scripts/preview.mjs"], {
  env: { ...process.env, NODE_ENV: "test", PORT: String(port), YASI_PREVIEW_DATA: temp },
  stdio: ["ignore", "pipe", "pipe"],
  windowsHide: true,
});
let procError = "";
server.stderr.on("data", (d) => (procError += d));
const chromiumPath =
  process.env.BROWSER_PATH ||
  [
    process.env.PROGRAMFILES &&
      path.join(
        process.env.PROGRAMFILES,
        "Google/Chrome/Application/chrome.exe",
      ),
    process.env["PROGRAMFILES(X86)"] &&
      path.join(
        process.env["PROGRAMFILES(X86)"],
        "Microsoft/Edge/Application/msedge.exe",
      ),
    "/usr/bin/chromium",
    "/usr/bin/google-chrome",
  ].find((x) => x && existsSync(x));
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(base + "/api/session")).ok) break;
    } catch {}
    if (server.exitCode !== null) throw Error(procError);
    await new Promise((r) => setTimeout(r, 200));
  }
  browser = await chromium.launch({
    headless: true,
    ...(chromiumPath ? { executablePath: chromiumPath } : {}),
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    permissions: ["microphone"],
  });
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    permissions: ["microphone"],
  });
  const errors = [];
  for (const ctx of [desktop, mobile]) {
    await ctx.route("**/*", (route) => {
      if (
        route.request().url().startsWith(base) ||
        route.request().url().startsWith("blob:")
      )
        return route.continue();
      return route.abort();
    });
    ctx.on("page", (page) =>
      page.on("pageerror", (e) => errors.push(e.message)),
    );
  }
  const p = await desktop.newPage(),
    m = await mobile.newPage();
  async function flush(page) {
    assert.equal(
      await page.evaluate(
        async () => await (await import("/sync.js")).flushSync(),
      ),
      true,
    );
  }
  async function open(page, hash = "home") {
    await page.goto(base + "/#/" + hash);
    await page.locator("#crumb").waitFor({ state: "attached" });
    await page.waitForFunction(
      (h) =>
        document.querySelector("#main")?.dataset.route === h &&
        !!document.querySelector("#main h1,.ep-wrap,.ep-reviews"),
      hash,
    );
  }
  async function complete(page) {
    for (let i = 0; i < 35; i++) {
      if (await page.locator(".ep-complete").isVisible()) return;
      const next = page.locator("[data-act=next]");
      if (await next.isVisible()) {
        await next.click();
        continue;
      }
      if (await page.locator("[data-opt]").count()) {
        await page.locator("[data-opt]").first().click();
      } else
        await page
          .locator("[data-input]")
          .fill(
            "I can share the first draft by Friday. Could you confirm the time with our team?",
          );
      await page.locator("[data-act=check]").click();
    }
    throw Error("Lesson did not finish");
  }
  await open(p);
  await verifyTrainingOverview(p);
  assert.equal(
    await p.getByRole("heading", { name: "雅思备考工作台" }).count(),
    1,
  );
  assert.equal(await p.locator("[data-pace]").inputValue(), "30");
  await p.locator("[data-pace]").selectOption("20");
  assert.match(await p.locator(".pacePaths").innerText(), /复习约 5 分钟/);
  await flush(p);
  await open(m, "day/2");
  assert.equal(await m.locator("[data-pace]").inputValue(), "20");
  const activeDraft = await m.locator("[data-plan]").elementHandle();
  await activeDraft.focus();
  await p.locator("[data-pace]").selectOption("30");
  await flush(p);
  assert.equal(await m.evaluate(async () => {
    const sync = await import("/sync.js");
    await sync.refreshSync({ force: true });
    return sync.getState().profile.dailyMinutes;
  }), 30);
  assert.ok(await activeDraft.evaluate(el => el.isConnected && document.activeElement === el),
    "Remote changes preserve the mounted editor and its focus");
  await activeDraft.evaluate(el => el.blur());
  const screenshotRoot = process.env.YASI_QA_SHOTS;
  if (screenshotRoot)
    await p.screenshot({
      path: path.join(screenshotRoot, "desktop.png"),
      fullPage: true,
    });
  await open(p, "learn/1/vocab");
  await p.locator("[data-opt]").first().click();
  await p.locator("[data-act=check]").click();
  await p.locator("[data-act=next]").click();
  await flush(p);
  await open(m, "day/2");
  assert.ok((await m.locator(".task").count()) === 4);
  if (screenshotRoot)
    await m.screenshot({
      path: path.join(screenshotRoot, "mobile.png"),
      fullPage: true,
    });
  assert.ok(
    await m.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  await m.locator("#main details summary").click();
  await m.locator('a[href="#/learn/2/work"]').click();
  await m.locator("[data-act=record]").first().click();
  await m.waitForFunction(() =>
    document.querySelector("[data-act=record]")?.textContent.includes("停"),
  );
  await m.waitForTimeout(450);
  await m.locator("[data-act=record]").click();
  await m.waitForFunction(() => !!document.querySelector("[data-clip] audio"));
  await complete(m);
  await flush(m);
  await open(p);
  await p.locator('a.resumeItem[href="#/learn/1/vocab"]').click();
  assert.match(await p.locator(".ep-counter").innerText(), /第 2\s*\//);
  await complete(p);
  await flush(p);
  await open(p, "day/2");
  await p.locator("#main details summary").click();
  // The day paints from memory first. The peer's completion arrives on the
  // mounted page after background reconciliation, with details still open.
  const peerLesson = p.locator('a[href="#/learn/2/work"]');
  await peerLesson.filter({ hasText: "已完成" }).waitFor();
  assert.match(await peerLesson.innerText(), /已完成/);
  const saved = await p.evaluate(
    async () => await (await fetch("/api/state")).json(),
  );
  assert.equal(saved.audio.length, 1);
  assert.ok(saved.attempts.length >= 2);
  const audioMeta = saved.audio[0];
  assert.ok(
    await p.evaluate(
      async (id) =>
        (await (await fetch("/api/audio/" + encodeURIComponent(id))).blob())
          .size > 0,
      audioMeta.id,
    ),
  );
  await m.goto(base + "/__preview/account/b");
  await m.waitForSelector(".heroActions");
  const b = await m.evaluate(
    async () => await (await fetch("/api/state")).json(),
  );
  assert.equal(b.attempts.length, 0);
  assert.equal(b.audio.length, 0);
  assert.equal(Object.keys(b.drafts).length, 0);
  assert.equal(
    await m.evaluate(
      async (id) =>
        (await fetch("/api/audio/" + encodeURIComponent(id))).status,
      audioMeta.id,
    ),
    404,
  );
  assert.ok(
    await m
      .locator(".heroActions")
      .innerText()
      .then((s) => s.includes("开始限时阅读")),
  );
  await open(p, "settings");
  await p.locator("[name=provider]").waitFor();
  assert.ok(await p.locator("[name=deep]").inputValue());
  await open(p, "courses");
  assert.equal(await p.locator(".weekCard").count(), 26);
  await verifyTrainingOverview(p);
  await p.getByText("延伸教程与适用说明", { exact: true }).click();
  assert.ok(await p.getByRole("link", { name: /练习按量表诊断/ }).isVisible());
  await open(p, "report");
  await verifyTrainingOverview(p);
  await open(p, "day/156");
  assert.equal(await p.locator(".task").count(), 4);
  await m.goto(base + "/__preview/account/a");
  await m.waitForSelector(".heroActions");
  await open(p, "learn/4/exam");
  await open(m, "learn/4/exam");
  await mobile.setOffline(true);
  await m
    .locator("[data-input]")
    .fill("A mobile draft written independently while offline.");
  await p
    .locator("[data-input]")
    .fill("An independent draft saved from my desktop.");
  await flush(p);
  await mobile.setOffline(false);
  await flush(m);
  await m.locator(".ep-conflict").waitFor();
  assert.match(await m.locator(".ep-conflict").innerText(), /mobile draft/);
  assert.match(await m.locator(".ep-conflict").innerText(), /desktop/);
  await m.locator("[data-act=use-local]").click();
  await flush(m);
  await open(p, "learn/2/exam");
  const mp3 = p.waitForResponse(
    (r) => r.url().includes("/audio/") && r.url().endsWith(".mp3") && r.ok(),
  );
  await p.locator("[data-act=play]").click();
  await mp3;
  await p.waitForFunction(() =>
    /\d\d:\d\d \/ \d\d:\d\d/.test(
      document.querySelector("[data-audio-label]")?.textContent || "",
    ),
  );
  await (await import("./mocks-browser.mjs")).verifyMockFlow(p, base);
  await (
    await import("./exam-level-browser.mjs")
  ).verifyReadingFlow(p, m, base);
  await open(m, "accuracy");
  const grammarCards = m.locator("[data-grammar-cards] .paperCard");
  assert.equal(await grammarCards.count(), 40);
  const grammarFilter = m.getByRole("button", { name: "基础与语态", exact: true });
  await grammarFilter.click();
  assert.equal(await grammarFilter.getAttribute("aria-pressed"), "true");
  assert.equal(await grammarCards.count(), 6);
  const unitCard = grammarCards.filter({ hasText: "主干识别与后置定语" });
  assert.equal(await unitCard.getAttribute("href"), "#/accuracy/17");
  assert.equal(await unitCard.locator(".practiceStatus").innerText(), "未开始");
  await unitCard.click();
  await m.locator("[data-gap]").fill("show");
  await m.locator("[data-check]").click();
  assert.match(await m.locator("[data-result]").innerText(), /请重新检查/);
  await m.getByRole("link", { name: "← 全部语法练习" }).click();
  assert.equal(await unitCard.locator(".practiceStatus").innerText(), "进行中");
  await unitCard.click();
  assert.equal(await m.locator("[data-gap]").inputValue(), "show");
  await m.locator("[data-gap]").fill("shows");
  await m.locator("[data-check]").click();
  assert.match(await m.locator("[data-result]").innerText(), /答对/);
  await m.locator("[data-edit]").fill("The timetable pinned beside the lifts lists the last shuttle.");
  await m.locator("[data-transfer]").fill("The sign above the entrance shows the opening hours.");
  await m.locator("[data-finish]").click();
  await flush(m);
  await m.getByRole("link", { name: "← 全部语法练习" }).click();
  assert.equal(await unitCard.locator(".practiceStatus").innerText(), "已完成");
  await (await import("./output-browser.mjs")).verifyOutputLabFlow(p, base);
  await (await import("./input-browser-flows.mjs")).smokeInputRoutes(p, base);
  await (await import("./materials-browser.mjs")).verifyMaterialsFlow(p, base);
  await (await import("./ai-settings-browser.mjs")).verifyAiSettings(p, base);
  await (await import("./notifications-browser.mjs")).verifyNotificationSettings(p, m, base);
  await (await import("./word-routes-browser.mjs")).verifyWordRoutes(p, base);
  await (await import("./study-room-browser.mjs")).verifyStudyRoom(browser, base);
  await (await import("./wave6-browser.mjs")).verifyStudioFlows(browser, base);
  await (await import("./smart-planner-browser.mjs")).verifySmartPlanner(browser);
  await (await import("./cet4-browser.mjs")).verifyCet4Flow(browser);
  await (await import("./ted-browser.mjs")).verifyTedFlow(browser, base);
  await (await import("./real-exams-browser.mjs")).verifyRealExams(browser, base);
  await (await import("./home-browser.mjs")).verifyWave15Home(browser);
  await (await import("./exam-vocab-browser.mjs")).verifyExamVocab(browser);
  await (await import("./accounts-browser.mjs")).verifyAccounts(browser, base);
  const { verifyCrossModule } = await import("./cross-module-browser.mjs");
  const { withIsolatedPreview } = await import("./exam-level-browser.mjs");
  await withIsolatedPreview(origin => verifyCrossModule(browser, origin));
  assert.deepEqual(errors, []);
  console.log(
    "PASS · desktop/mobile resume, future day, core practice without AI, microphone upload, decoded lesson audio, two-account isolation, conflict drafts, 26-week library.",
  );
} finally {
  await browser?.close();
  server.kill();
  if (server.exitCode === null)
    await new Promise((resolve) => {
      server.once("exit", resolve);
      setTimeout(resolve, 1800).unref();
    });
  await rm(temp, { recursive: true, force: true }).catch(() => {});
}
