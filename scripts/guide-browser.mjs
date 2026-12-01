import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { GUIDE_CHAPTERS, GUIDE_FAQS, GUIDE_ROADMAPS } from "../public/guide-data.js";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance, checkThemeLayouts } from "./wave23-review.mjs";

const shotDir = new URL("../.local/wave27-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 };
const mobile = { width: 390, height: 844 };

async function chapter(page, id) {
  await page.locator('[data-guide-nav] a[href="#/guide/' + id + '"]').click();
  const mounted = page.locator('[data-guide-section="' + id + '"]');
  await mounted.waitFor();
  assert.equal(new URL(page.url()).hash, "#/guide/" + id);
  return mounted;
}

async function screenshot(page, name, target) {
  await page.evaluate(async selector => {
    await document.fonts.ready;
    if (selector) {
      const section = document.querySelector(selector);
      const bar = document.querySelector(".topbar");
      const top = ["sticky", "fixed"].includes(getComputedStyle(bar).position) ? bar.offsetHeight : 0;
      section.scrollIntoView({ block: "start", behavior: "instant" });
      window.scrollBy({ top: -(top + 12), behavior: "instant" });
    } else window.scrollTo({ top: 0, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, target);
  const image = await page.screenshot({ path: fileURLToPath(new URL(name, shotDir)), animations: "disabled" });
  const { width, height } = page.viewportSize();
  assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [width, height]);
}

async function checkCalculators(page) {
  for (const [scores, overall] of [[[6.5, 6.5, 6, 6], "6.5"], [[7, 7, 6.5, 6.5], "7.0"]]) {
    const skills = ["listening", "reading", "writing", "speaking"];
    for (const [i, skill] of skills.entries()) {
      const select = page.locator('[data-band="' + skill + '"]');
      assert.equal(await select.locator("option").count(), 19);
      await select.selectOption(String(scores[i]));
    }
    assert.equal((await page.locator("[data-overall]").textContent()).trim(), overall);
  }
  const range = page.locator("[data-raw-range]");
  const number = page.locator("[data-raw-number]");
  await range.focus();
  await range.press("Home");
  assert.equal(await number.inputValue(), "0");
  await range.press("End");
  assert.equal(await number.inputValue(), "40");
  await number.fill("30");
  assert.equal(await range.inputValue(), "30");
  for (const [mode, band] of [["listening", "7.0"], ["reading_a", "7.0"], ["reading_g", "6.0"]]) {
    await page.locator('[data-raw-mode="' + mode + '"]').click();
    assert.equal((await page.locator("[data-raw-band]").textContent()).trim(), band);
  }
  const reference = page.locator("[data-guide-calculators] details");
  await reference.locator("summary").click();
  assert.ok(await reference.locator("table").isVisible());
  await reference.locator("summary").click();
}

async function flush(page) {
  assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
}

async function progress(page, expected) {
  const label = "已完成 " + expected + " / 12 项新手准备";
  await page.locator("[data-guide-progress]").filter({ hasText: label }).waitFor();
  assert.equal(await page.locator("[data-guide-check-progress]").innerText(), label);
  assert.equal(await page.locator("[data-guide-check]:checked").count(), expected);
}

async function checkChecklist(page, browser, base) {
  const checks = page.locator("[data-guide-check]");
  assert.equal(await checks.count(), 12);
  await checks.nth(0).check();
  await checks.nth(1).check();
  await progress(page, 2);
  await flush(page);
  const remote = await (await page.request.get(base + "/api/state")).json();
  assert.equal(Object.values(remote.progress["guide.checklist"]).filter(Boolean).length, 2);
  await page.reload();
  await progress(page, 2);
  await screenshot(page, "guide-examday-checklist-paper.png", "[data-guide-nav]");

  // A second device resets the server record. The first device stays on this
  // chapter and must update both the checkboxes and the hero when sync arrives.
  const peer = await browser.newPage();
  try {
    await peer.goto(base + "/#/guide/examday");
    await progress(peer, 2);
    await peer.getByRole("button", { name: "重置清单" }).click();
    await progress(peer, 0);
    await flush(peer);
    await page.evaluate(async () => (await import("/sync.js")).refreshSync({ force: true }));
    await progress(page, 0);
  } finally {
    await peer.close();
  }
}

async function checkRoadmaps(page) {
  for (const profile of GUIDE_ROADMAPS) {
    await page.locator('[data-profile="' + profile.id + '"]').click();
    const panel = page.locator("[data-profile-panel]");
    assert.ok((await panel.textContent()).includes(profile.phases[0].title));
    for (const { route } of profile.links) assert.ok(await panel.locator('a[href="' + route + '"]').count());
  }
}

async function checkFAQ(page) {
  const search = page.locator("[data-faq-search]");
  const results = page.locator("[data-faq-id]:visible");
  assert.equal(await results.count(), 12);
  await search.fill("UKVI");
  const count = await results.count();
  assert.ok(count > 0 && count < 12);
  assert.equal(await page.locator("[data-faq-count]").innerText(), "匹配 " + count + " / 12 问");
  await results.first().locator("summary").click();
  assert.ok(await results.first().evaluate(item => item.open));
  await search.fill("zzzzzzzzzz");
  assert.equal(await results.count(), 0);
  await search.fill("");
  assert.equal(await results.count(), 12);
}

await mkdir(shotDir, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const page = await browser.newPage({ viewport: desktop, deviceScaleFactor: 1 });
  const errors = [], scripts = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (request.resourceType() === "script") scripts.push(new URL(request.url()).pathname); });
  try {
    await page.goto(base + "/#/home");
    await page.locator(".deskHeader h1").waitFor();
    assert.ok(await page.locator('#main a[href="#/guide"]').isVisible());
    assert.ok(!scripts.some(path => /\/guide(?:-data|-directory)?\.js$/.test(path)), "Handbook JS must stay off cold home");
    await page.keyboard.press("Control+k");
    await page.locator("[data-study-query]").fill("换题季");
    assert.ok(await page.locator('dialog a[href="#/guide/subjects"]').isVisible());
    assert.ok(!scripts.some(path => /\/guide(?:-data)?\.js$/.test(path)), "Search should load only guide metadata");
    await page.keyboard.press("Escape");
    await page.locator(".sidebar").getByRole("link", { name: "新手指南" }).click();
    await page.locator('[data-guide-section="overview"]').waitFor();
    assert.equal(new URL(page.url()).hash, "#/guide");
    assert.equal(await page.title(), "雅思新手指南 · 拾阶英语");

    for (const [i, { id }] of GUIDE_CHAPTERS.entries()) {
      await chapter(page, id);
      const footer = page.getByRole("navigation", { name: "章节翻页" });
      const neighbors = [GUIDE_CHAPTERS[i - 1], GUIDE_CHAPTERS[i + 1]].filter(Boolean);
      assert.deepEqual(await footer.getByRole("link").evaluateAll(links => links.map(link => link.hash)),
        neighbors.map(item => "#/guide/" + item.id));
      await checkThemeLayouts(page);
      await applyAppearance(page, { theme: id === "scoring" ? "night" : "paper" });
      if (id === "overview") await screenshot(page, "guide-overview-paper.png");
      if (id === "scoring") {
        await checkCalculators(page);
        await screenshot(page, "guide-scoring-night.png", "[data-guide-nav]");
      }
      if (id === "examday") await checkChecklist(page, browser, base);
      if (id === "roadmap") {
        await page.setViewportSize(mobile);
        await checkRoadmaps(page);
        await screenshot(page, "guide-mobile-roadmap.png", ".guideChapterHead");
        await page.setViewportSize(desktop);
      }
      if (id === "faq") await checkFAQ(page);
    }
    const question = GUIDE_FAQS.find(item => item.question.toUpperCase().includes("UKVI"));
    await page.keyboard.press("Control+k");
    await page.locator("[data-study-query]").fill(question.question);
    await page.locator('dialog a[href="#/guide/faq/' + question.id + '"]').click();
    await page.locator('[data-faq-id="' + question.id + '"][open]').waitFor();
    assert.deepEqual(errors, []);
    console.log("PASS · All seven chapters, lazy navigation and search, both estimators, cross-device checklist, roadmaps and FAQ. All registered themes at both widths, four review screenshots, zero page errors.");
  } finally {
    await page.close();
  }
});
