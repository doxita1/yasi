import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { panelContrast } from "./browser-contrast.mjs";
import { launchChromium, serveBuiltApp } from "./perf-verify.mjs";
import { THEME_LABELS } from "../public/theme.js";

const shots = new URL("../.local/wave40-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 };
const mobile = { width: 390, height: 844 };
const nav = ".mobileBottomNav";
const routes = [
  ["home", "工作台", ".deskHeader h1"], ["words", "核心词", ".cw-feature h2"],
  ["reading", "阅读", "[data-reading-cards] .readingCard"], ["pastpapers", "真题", ".re-essay-link"],
  ["report", "报告", "[data-milestone-shelf]"],
];

async function capture(page, name) {
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    scrollTo({ top: 0, behavior: "instant" });
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const png = await page.screenshot({
    path: fileURLToPath(new URL(name + ".png", shots)), animations: "disabled", caret: "hide",
  });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [page.viewportSize().width, page.viewportSize().height]);
}

async function setTheme(page, base, theme) {
  await page.goto(base + "/#/settings/appearance");
  const html = page.locator("html");
  const choice = page.locator(`.themeChoice[data-value="${theme}"]`);
  await choice.waitFor();
  if (await html.getAttribute("data-theme") !== theme) {
    const [saved] = await Promise.all([
      page.waitForResponse(r => r.url() === base + "/api/progress/profile" && r.request().method() === "PUT"),
      choice.click(),
    ]);
    assert.equal(saved.status(), 200);
  }
  assert.equal(await html.getAttribute("data-theme"), theme);
  if (theme.startsWith("miku")) {
    assert.equal(await html.getAttribute("data-wallpaper-mode"), "ambient");
    assert.equal(await html.getAttribute("data-wallpaper"), "miku-stage");
  }
}

async function verifyInstall(page, base) {
  const manifestPath = await page.locator('link[rel="manifest"]').getAttribute("href");
  assert.equal(manifestPath, "/manifest.webmanifest");
  assert.equal(await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"), "/assets/icon-192.png");
  assert.equal(await page.locator('meta[name="apple-mobile-web-app-capable"]').getAttribute("content"), "yes");
  assert.equal(await page.locator('link[rel="icon"]').getAttribute("href"), "/assets/icon.svg");
  const request = page.context().request;
  const manifest = await request.get(base + manifestPath);
  assert.equal(manifest.status(), 200);
  assert.match(manifest.headers()["content-type"], /^application\/manifest\+json\b/);
  assert.match(manifest.headers()["cache-control"], /must-revalidate/);
  for (const { src, type } of [...(await manifest.json()).icons, { src: "/assets/icon.svg", type: "image/svg+xml" }]) {
    const asset = await request.get(base + src);
    assert.equal(asset.status(), 200, src);
    assert.equal(asset.headers()["content-type"].split(";")[0], type, src);
    assert.match(asset.headers()["cache-control"], /must-revalidate/);
  }
  const session = await page.context().newCDPSession(page);
  try {
    const parsed = await session.send("Page.getAppManifest");
    assert.deepEqual(parsed.errors, []);
    assert.equal(parsed.url, base + manifestPath);
  } finally { await session.detach(); }
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);
}

async function verifySprint(page, base) {
  const panel = page.locator(".examCountdown");
  const pill = page.locator("[data-exam-countdown-pill]");
  await page.goto(base + "/#/home");
  await page.getByRole("link", { name: "设置考试日期" }).click();
  await page.locator("#plan-date").waitFor();
  assert.ok(!await page.locator(nav).isVisible());
  assert.equal(await page.locator("[data-sprint-actions]").count(), 0);
  const examDate = await page.evaluate(() => {
    const d = new Date();
    d.setDate(d.getDate() + 10);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  });
  // A date-only save must leave the independently edited plan draft alone.
  await page.locator('[data-minutes-preset="45"]').click();
  await page.locator("#plan-date").fill(examDate);
  const [saved] = await Promise.all([
    page.waitForResponse(r => r.url() === base + "/api/progress/profile" && r.request().method() === "PUT"),
    panel.getByRole("button", { name: "保存日期" }).click(),
  ]);
  assert.equal(saved.status(), 200);
  const state = await page.context().request.get(base + "/api/state");
  const { profile } = (await state.json()).progress;
  assert.equal(profile.examDate, examDate);
  assert.equal(profile.dailyMinutes, 30);
  assert.equal(await page.locator("#plan-minutes").inputValue(), "45");
  await page.reload();
  await panel.getByText("考前冲刺期", { exact: true }).waitFor();
  assert.equal(await page.locator("#plan-date").inputValue(), examDate);
  assert.equal(await page.locator("#plan-minutes").inputValue(), "30");
  const fieldBox = await page.locator("#plan-date").boundingBox();
  const saveBox = await panel.getByRole("button", { name: "保存日期" }).boundingBox();
  assert.ok(saveBox.x >= fieldBox.x + fieldBox.width && Math.abs(saveBox.y - fieldBox.y) <= 1, "Inline desktop date editor");
  const sprint = panel.locator("[data-sprint-actions]");
  await panel.getByText("考前 14 天冲刺清单", { exact: true }).waitFor();
  const actions = [
    ["#/mocks", "[data-mock-certificate]"], ["#/mistakes", "[data-mistake-print]"],
    ["#/speaking/0/s-patient-teacher/part2", ".sp-question-title"], ["#/guide/examday", '[data-guide-section="examday"]'],
  ];
  assert.deepEqual(await sprint.getByRole("link").evaluateAll(links => links.map(a => a.hash)), actions.map(([href]) => href));
  await capture(page, "plan-sprint-paper");
  for (const [href, marker] of actions) {
    await sprint.locator(`a[href="${href}"]`).click();
    await page.locator(marker).first().waitFor();
    await page.goBack();
    await sprint.waitFor();
  }
  await page.goto(base + "/#/settings");
  assert.equal(await page.locator('#profileForm [name="examDate"]').inputValue(), examDate);
  await setTheme(page, base, "miku-night");
  await page.goto(base + "/#/plan");
  await sprint.waitFor();
  await capture(page, "plan-sprint-miku-night");
  await page.locator('.sidebar [data-nav="home"]').click();
  await pill.filter({ hasText: "距考试 10 天 · 考前冲刺期" }).waitFor();
  await page.reload();
  await pill.filter({ hasText: "距考试 10 天 · 考前冲刺期" }).waitFor();
}

async function verifyClearance(page) {
  const metrics = await page.evaluate(async () => {
    scrollTo({ top: document.scrollingElement.scrollHeight, behavior: "instant" });
    await new Promise(requestAnimationFrame);
    const bar = document.querySelector(".mobileBottomNav").getBoundingClientRect();
    return {
      width: document.documentElement.scrollWidth,
      viewport: innerWidth,
      footer: document.querySelector(".studioFooter").getBoundingClientRect().bottom,
      content: document.querySelector("#main").getBoundingClientRect().bottom,
      navTop: bar.top,
      navBottom: bar.bottom,
      height: innerHeight,
    };
  });
  assert.equal(metrics.width, mobile.width, page.url());
  assert.equal(metrics.viewport, metrics.width);
  assert.ok(Math.max(metrics.footer, metrics.content) <= metrics.navTop + 1, page.url() + " bottom clearance " + JSON.stringify(metrics));
  assert.ok(Math.abs(metrics.navBottom - metrics.height) <= 1, "Navigation remains at viewport bottom");
}

async function verifyMobile(page, base) {
  await page.goto(base + "/#/home");
  // This page has fresh storage and shares only the signed-in account with desktop.
  await page.locator("[data-exam-countdown-pill]").filter({ hasText: "距考试 10 天" }).waitFor();
  const dismissGoals = page.getByRole("button", { name: "关闭备考目标设置" });
  if (await dismissGoals.isVisible()) await dismissGoals.tap();
  const bar = page.getByRole("navigation", { name: "快捷导航" });
  assert.deepEqual(await bar.getByRole("link").allTextContents(), routes.map(([, label]) => label));
  let navMinimum = 21, sprintMinimum = 21;
  for (const theme of Object.keys(THEME_LABELS)) {
    await setTheme(page, base, theme);
    await page.goto(base + "/#/plan");
    await page.locator("[data-sprint-actions]").waitFor();
    assert.equal(await bar.locator('[aria-current="page"]').count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), mobile.width);
    const sprintContrast = await panelContrast(page, ".examCountdown");
    assert.ok(sprintContrast.tested >= 10 && sprintContrast.lowest >= 4.5, theme + " sprint " + JSON.stringify(sprintContrast));
    sprintMinimum = Math.min(sprintMinimum, sprintContrast.lowest);
    const route = theme === "miku-night" ? "reading" : "home";
    await bar.locator(`a[href="#/${route}"]`).tap();
    await bar.locator(`a[href="#/${route}"][aria-current="page"]`).waitFor();
    await page.locator(routes.find(([key]) => key === route)[2]).first().waitFor();
    const result = await panelContrast(page, nav);
    assert.ok(result.tested >= 5 && result.lowest >= 4.5, theme + " " + JSON.stringify(result));
    navMinimum = Math.min(navMinimum, result.lowest);
    if (theme === "miku") await capture(page, "mobile-bottom-nav-miku");
    if (theme === "miku-night") await capture(page, "mobile-bottom-nav-night");
  }
  for (const [route, label, marker] of routes) {
    await bar.getByRole("link", { name: label, exact: true }).tap();
    await page.locator(`#main[data-route="${route}"] ${marker}`).first().waitFor();
    assert.equal(new URL(page.url()).hash, "#/" + route);
    assert.equal(await bar.locator('[aria-current="page"]').getAttribute("href"), "#/" + route);
    await verifyClearance(page);
  }
  for (const [route, tab] of [
    ["words/errors", "words"], ["pastpapers/cam10-a/1/reading", "pastpapers"], ["reading/ac-01-beyond-the-counter", "reading"],
  ]) {
    await page.goto(base + "/#/" + route);
    await page.locator(`#main[data-route="${route}"]`).waitFor();
    assert.equal(await bar.locator('[aria-current="page"]').getAttribute("href"), "#/" + tab);
  }
  const focus = page.locator("[data-exam-focus]");
  await focus.tap();
  await page.locator("html.exam-focus").waitFor();
  assert.ok(!await page.locator(nav).isVisible());
  await focus.tap();
  await bar.waitFor();
  await page.emulateMedia({ media: "print" });
  assert.ok(!await page.locator(nav).isVisible());
  await page.emulateMedia({ media: "screen" });
  for (const width of [768, 769]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.locator(nav).isVisible(), width <= 768);
  }
  console.log(`All five tabs, nested routes, focus mode and print passed. Eight-theme minimum contrast: nav ${navMinimum.toFixed(2)}:1, sprint ${sprintMinimum.toFixed(2)}:1.`);
}

await mkdir(shots, { recursive: true });
const browser = await launchChromium();
try {
  const site = await serveBuiltApp(fileURLToPath(new URL("../dist", import.meta.url)), {
    account: { id: "wave40-learner", email: "learner@example.test" },
  });
  try {
    const errors = [];
    for (const [isMobile, viewport] of [[false, desktop], [true, mobile]]) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1, isMobile, hasTouch: isMobile,
        locale: "zh-CN", timezoneId: "Asia/Shanghai", reducedMotion: "reduce" });
      page.setDefaultTimeout(10000);
      page.on("pageerror", error => errors.push(error.message));
      try {
        if (isMobile) await verifyMobile(page, site.base);
        else {
          await page.goto(site.base);
          await verifyInstall(page, site.base);
          await verifySprint(page, site.base);
        }
      } finally { await page.close(); }
    }
    assert.deepEqual(errors, []);
    console.log("Built manifest, icons, synced countdown, sprint links and four screenshots passed.");
  } finally { await site.close(); }
} finally { await browser.close(); }
