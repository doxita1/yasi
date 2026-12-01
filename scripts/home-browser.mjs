import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { sentences, sentencePatterns } from "../public/sentence-data.js";
import { readingSets } from "../public/reading-lab.js";
import { listeningSets } from "../public/input-listening.js";
import { canonicalInputUnit } from "../public/input-routes.js";
import { withIsolatedPreview } from "./exam-level-browser.mjs";

const road = "[data-home-roadmap]";
const warmup = "[data-home-warmup]";
const library = "[data-home-library]";
const discovery = "[data-home-discovery]";
const themes = ["paper", "mint", "night"];
const shots = new URL("../.local/wave15-shots/", import.meta.url);

async function openHome(page, base) {
  await page.goto(base + "/#/home");
  await page.locator(`${library} [data-paper-quick=reading]`).waitFor();
  await page.locator(`${warmup} [data-warmup-option]`).first().waitFor();
}

async function verifyRestoredPracticeMinutes(page) {
  const reading = readingSets.find(set => set.track === "general"), listening = listeningSets[0];
  const ted = readingSets.find(set => set.ted);
  const saved = [
    { skill: "reading", href: "#/reading/" + reading.id, title: reading.title, minutes: 20 },
    { skill: "listening", href: "#/listening/1", title: listening.title, minutes: 20 },
    { skill: "realenglish", href: "#/reading/" + ted.id, title: ted.title, minutes: 3, practiceMinutes: ted.minutes },
  ];
  await page.evaluate(async saved => {
    const { getAccountScope, localDate, saveAttempt } = await import("/sync.js");
    const entered = saved.map((task, slot) => {
      const route = task.href.slice(2);
      saveAttempt("restored:" + route, { labRoute: route, completed: true, completedAt: new Date().toISOString() });
      return { slot, task: { ...task, id: task.href, reason: "今日练习" } };
    });
    localStorage.setItem("yasi-desk-v1:" + getAccountScope(), JSON.stringify({ date: localDate(), batch: 0, checked: [], entered }));
  }, saved);
  await page.reload();
  for (const [i, expected] of [reading.minutes, listening.minutes, 3].entries()) {
    const row = page.locator('.deskTask[data-complete="true"]').filter({ has: page.locator(`a[href="${saved[i].href}"]`) });
    assert.equal((await row.locator(".deskTaskMeta > span:last-child").innerText()).trim(), expected + " 分钟");
  }
}

export async function verifyHomeGoalsAndGuest(browser, base) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    const goals = page.locator("[data-home-goals]"), sync = page.locator(".deskSyncPrompt");
    async function switchPreview(account) {
      await context.addCookies([{ name: "yasi-preview", value: account, url: base }]);
      await page.goto(base + "/");
      await openHome(page, base);
    }
    await switchPreview("a");
    await goals.getByRole("button", { name: "关闭备考目标设置" }).click();
    await switchPreview("b");
    await goals.waitFor();
    await switchPreview("a");
    assert.equal(await goals.count(), 0, "Onboarding dismissal follows the active account");
    await switchPreview("signedout");
    assert.equal(await sync.count(), 0, "A new guest has no sync reminder");
    await goals.getByLabel("G 类培训").check();
    await page.locator("[data-pace]").selectOption("15");
    assert.ok(await goals.getByLabel("15 分钟", { exact: true }).isChecked(), "Existing custom pacing remains selectable");
    assert.ok(await goals.getByLabel("G 类培训").isChecked(), "Adjusting pace preserves the track choice");
    await goals.getByLabel("6.0", { exact: true }).check();
    await goals.getByLabel("45 分钟", { exact: true }).check();
    await goals.getByRole("button", { name: "保存并生成专属计划" }).click();
    assert.equal(await goals.count(), 0);
    assert.equal(await page.locator("[data-pace]").inputValue(), "45");
    const profile = await page.evaluate(async () => (await import("/sync.js")).getState().profile);
    assert.equal(profile.track, "general");
    assert.equal(profile.targetBand, 6);
    assert.equal(profile.minBand, 6);
    assert.ok(await page.locator('[data-desk-banner] a[href^="#/reading/gt-"]').count());
    for (const path of ["review", "mistakes"]) {
      await page.goto(base + "/#/" + path);
      const actions = page.locator(".reviewStarterActions");
      await actions.waitFor();
      assert.match(await actions.getByRole("link", { name: "开始限时阅读" }).getAttribute("href"), /^#\/reading\/gt-/);
      assert.equal(await actions.getByRole("link", { name: "练一组核心词汇" }).getAttribute("href"), "#/words/start");
      assert.equal(await actions.getByRole("link", { name: /看新手指南/ }).getAttribute("href"), "#/guide");
    }
    await page.goto(base + "/#/day/1");
    await page.locator("[data-plan]").fill("Review the answer in context.");
    await openHome(page, base);
    await sync.getByRole("button", { name: "登录开启云同步" }).click();
    const login = page.locator("[data-account-form=login]");
    await login.waitFor();
    await page.keyboard.press("Escape");
    await login.waitFor({ state: "detached" });
    await sync.getByRole("button", { name: "关闭云同步提醒" }).click();
    await page.reload();
    await page.locator(".trainingInventory").waitFor();
    assert.equal(await sync.count(), 0, "Guest dismissal persists after reloading");
    assert.equal(await goals.count(), 0, "A saved plan keeps the onboarding card closed");
    await verifyRestoredPracticeMinutes(page);
    console.log("PASS · Account-scoped goal setup, G-track plan, restored practice durations, review starters and guest sync prompt.");
  } finally { await context.close(); }
}

async function follow(page, link, destination) {
  const hash = await link.getAttribute("href");
  assert.ok(hash?.startsWith("#/"), "Every training link has an internal destination");
  await link.click();
  await page.waitForFunction(hash => location.hash === hash &&
    document.querySelector("#main")?.dataset.route === hash.slice(2), hash);
  await page.locator(destination).first().waitFor();
}

async function setTheme(page, theme) {
  await page.evaluate(async theme => (await import("/theme.js")).setAppearance({ theme }), theme);
  assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
}

async function checkLayout(page, width, theme) {
  const layout = await page.evaluate(selectors => {
    const bad = [];
    for (const selector of selectors) {
      const section = document.querySelector(selector);
      if (!section) throw Error("Missing home section " + selector);
      for (const node of [section, ...section.querySelectorAll("a,button,b,blockquote")]) {
        const rect = node.getBoundingClientRect();
        if (rect.width && (rect.left < -1 || rect.right > innerWidth + 1)) {
          bad.push(node.textContent.trim().slice(0, 60));
        }
      }
    }
    return { viewport: innerWidth, document: document.documentElement.scrollWidth, bad };
  }, [road, warmup, library, discovery, ".trainingInventory"]);
  assert.equal(layout.viewport, width, "Mobile content must not expand the layout viewport");
  assert.ok(layout.document <= width + 1, theme + " page overflows at " + width);
  assert.deepEqual(layout.bad, [], theme + " content overflows at " + width);
  const positions = await page.locator(road).evaluate(el =>
    ["accuracy/cet4-1", "sentences", "reading", "pastpapers"].map(route => {
      const rect = el.querySelector(`a[href="#/${route}"]`).getBoundingClientRect();
      return { x: rect.x, y: rect.y };
    }));
  for (let i = 1; i < positions.length; i++) {
    const before = positions[i - 1], after = positions[i];
    if (width === 1440) assert.ok(after.x > before.x, "Four stages run left to right on desktop");
    else assert.ok(after.y > before.y || after.x > before.x, "Mobile stages wrap in reading order");
  }
  if (width < 400) assert.ok(positions.at(-1).y > positions[0].y + 30, "Stages wrap onto multiple rows on a phone");
}

async function captureHome(page, base) {
  await openHome(page, base);
  await mkdir(shots, { recursive: true });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll("#main img")].map(image => image.decode()));
  });
  for (const theme of ["paper", "night"]) {
    await setTheme(page, theme);
    assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
    await page.locator("#syncStatus").filter({ hasText: "进度已同步" }).waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    const png = await page.screenshot({
      path: fileURLToPath(new URL("home-" + theme + ".png", shots)),
      fullPage: true, animations: "disabled",
    });
    assert.equal(png.readUInt32BE(16), 1440);
    assert.ok(png.readUInt32BE(20) > 960, "Review image must capture the complete home page");
  }
}

async function verifyPaperStats(page, base) {
  const response = await page.request.get(base + "/real-exams/index.json");
  assert.ok(response.ok());
  const index = await response.json();
  const tests = index.books.flatMap(book => book.tests).filter(test => Object.values(test.counts).some(Boolean));
  const expected = { books: index.books.length, tests: tests.length,
    questions: tests.reduce((count, test) => count + test.counts.reading + test.counts.listening, 0),
    essays: index.essays.count };
  for (const [key, number] of Object.entries(expected)) {
    const rendered = await page.locator(`${library} [data-paper-stat="${key}"]`).innerText();
    assert.equal(Number(rendered.replace(/[^\d]/g, "")), number, "Imported " + key);
  }
  const inventory = page.locator(".trainingInventory");
  const value = key => inventory.locator(`[data-training="${key}"] b`).innerText();
  assert.deepEqual((await value("pastpapers")).replaceAll(",", "").match(/\d+/g).map(Number),
    [expected.tests, expected.questions]);
  assert.equal(Number(await value("tedListening")), listeningSets.filter(set => set.ted).length);
  assert.equal(Number(await value("tedReading")), readingSets.filter(set => set.ted).length);
}

async function answerFirstQuestion(page) {
  const field = page.locator("[data-paper-answer]").first();
  const type = await field.evaluate(el => el.type);
  if (type === "hidden") {
    const number = await field.getAttribute("data-paper-answer");
    await page.locator(`:is([data-re-members="${number}"], [data-re-members^="${number},"]) [data-re-option]`).first().click();
  } else if (type === "select-one") await field.selectOption({ index: 1 });
  else await field.fill("evidence");
  const value = await field.inputValue();
  assert.ok(value);
  assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
  return value;
}

async function verifyResume(page, base) {
  const source = page.locator(library).getByRole("link", { name: "刷一套剑雅阅读" });
  const route = await source.getAttribute("href");
  await follow(page, source, "[data-paper-answer]");
  const value = await answerFirstQuestion(page);
  await openHome(page, base);
  const resume = page.locator(`${library} [data-paper-resume]`);
  assert.ok((await resume.getAttribute("href")).startsWith(route));
  await follow(page, resume, "[data-paper-answer]");
  assert.equal(await page.locator("[data-paper-answer]").first().inputValue(), value);
  await openHome(page, base);
}

async function verifyLivePaperUpdates(page, base) {
  const reading = page.locator(`${library} [data-paper-quick=reading]`);
  assert.match(await reading.getAttribute("href"), /-a\//);
  const device = await page.context().browser().newContext();
  const refresh = () => page.evaluate(async () => (await import("/sync.js")).refreshSync());
  try {
    const peer = await device.newPage();
    await peer.goto(base + "/#/settings/learning");
    await peer.locator('#profileForm [name=track]').selectOption("general");
    await peer.getByRole("button", { name: "保存学习目标" }).click();
    assert.equal(await peer.evaluate(async () => (await import("/sync.js")).flushSync()), true);
    await refresh();
    await page.locator(`${library} [data-paper-quick=reading][href*="-g/"]`).waitFor();
    assert.match(await page.locator(`${library} [data-paper-quick=listening]`).getAttribute("href"), /-g\//);
    const started = await reading.getAttribute("href");
    await peer.goto(base + "/" + started);
    await answerFirstQuestion(peer);
    await refresh();
    await page.locator(`${library} [data-paper-resume][href="${started}"]`).waitFor();
    assert.notEqual(await reading.getAttribute("href"), started);
    const original = await reading.elementHandle();
    await original.focus();
    await page.evaluate(async () => {
      const sync = await import("/sync.js");
      sync.updateProfile({ dailyMinutes: 45 });
      await sync.flushSync();
    });
    assert.ok(await original.evaluate(link => link.isConnected && document.activeElement === link),
      "Unrelated progress and sync preserve the focused Cambridge shortcut");
  } finally { await device.close(); }
}

async function verifyDiscovery(page, base) {
  const shelf = page.locator(discovery);
  const text = await shelf.innerText();
  const link = shelf.locator('a[href^="#/sentences/read/"]');
  const href = await link.getAttribute("href");
  const selected = sentences.find(item => "#/sentences/read/" + item.id === href);
  assert.ok(selected?.representative);
  const pattern = sentencePatterns.find(item => item.id === selected.pattern);
  assert.ok(text.includes(selected.text) && text.includes(pattern.name));
  assert.ok(text.includes(selected.formula) || text.includes(pattern.formula));
  const audio = page.waitForResponse(r => new URL(r.url()).pathname === selected.audio && r.ok());
  await shelf.locator("[data-sentence-play]").click();
  await audio;
  await follow(page, link, "[data-ss-text]");
  assert.equal(await page.locator("[data-ss-item]").inputValue(), selected.id);
  await openHome(page, base);
  const ted = shelf.locator('a[href^="#/reading/"],a[href^="#/listening/"]');
  const tedHref = await ted.getAttribute("href");
  const reading = readingSets.find(set => "#/reading/" + set.id + "/study" === tedHref);
  const listening = listeningSets.find((set, i) => "#/listening/" + canonicalInputUnit("listening", i) + "/study" === tedHref);
  const talk = (reading || listening)?.ted;
  assert.ok(talk);
  for (const value of [talk.zhTitle, talk.talkTitle, talk.speaker, talk.level]) assert.ok(text.includes(value), value);
  await follow(page, ted, reading ? "[data-reading-audio]" : "[data-ted-view]");
  await openHome(page, base);
  await shelf.locator("[data-desk-save]").click();
  assert.ok(await shelf.locator("[data-desk-save]").isDisabled());
}

async function verifyWarmupReview(page, base) {
  const section = page.locator(warmup);
  const question = await page.evaluate(async () => {
    const { getState } = await import("/sync.js");
    const { pickWarmup } = await import("/home-learning.js");
    return pickWarmup(getState());
  });
  const options = section.locator("[data-warmup-option]");
  const item = page.locator("[data-warmup-id]");
  assert.equal(await item.getAttribute("data-warmup-id"), question.id);
  assert.equal(await options.count(), question.options.length);
  const wrong = (question.answer + 1) % question.options.length;
  assert.ok((await options.nth(wrong).innerText()).includes(question.options[wrong]));
  const before = await options.allInnerTexts();
  const oldReview = await page.evaluate(async () => Object.keys((await import("/sync.js")).getState().review));
  await options.nth(wrong).click();
  assert.ok((await section.locator("[data-warmup-feedback]").innerText()).includes(question.explanation));
  assert.equal(new URL(page.url()).hash, "#/home");
  await section.locator("[data-warmup-save]").click();
  assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
  const added = await page.evaluate(async previous =>
    Object.entries((await import("/sync.js")).getState().review).filter(([key]) => !previous.includes(key)), oldReview);
  assert.equal(added.length, 1);
  const state = await (await page.request.get(new URL("/api/state", page.url()).href)).json();
  assert.ok(JSON.stringify(state.progress["review." + added[0][0]]).includes(question.options[question.answer]));
  await section.locator("[data-warmup-next]").click();
  assert.notEqual(await item.getAttribute("data-warmup-id"), question.id);
  assert.notDeepEqual(await options.allInnerTexts(), before);
  await page.goto(base + "/#/review");
  await page.locator("[data-filter=all]").click();
  await page.locator(`.ep-word[data-key="${added[0][0]}"]`).click();
  const card = page.locator(".ep-card");
  assert.ok((await card.innerText()).includes(question.prompt));
  if (question.context) assert.ok((await card.innerText()).includes(question.context));
  await card.locator(`[data-review-opt="${question.answer}"]`).click();
  await card.locator("[data-act=grade-error]").click();
  assert.ok((await card.locator(".ep-feedback").innerText()).includes(question.explanation));
  assert.equal(await card.getByRole("link", {name: /回到原练习/}).getAttribute("href"), question.href);
  await openHome(page, base);
}

async function verifyCet4Discovery(page, base) {
  await page.goto(base + "/#/plan");
  const plan = page.locator(".planStudio");
  await plan.locator('input[value="cet4_to_ielts"]').check();
  await plan.getByRole("button", { name: /保存计划/ }).click();
  await plan.locator('[role="status"]').filter({ hasText: /已同步/ }).waitFor();
  let previous;
  for (const [day, mode, room] of [[28, "reading", "[data-reading-audio]"], [29, "listening", "[data-ted-view]"]]) {
    await page.clock.setFixedTime(new Date(2026, 10, day, 12));
    await openHome(page, base);
    const shelf = page.locator(discovery);
    const links = shelf.locator('a[href^="#/sentences/read/"], a[href*="/study"], a[href^="#/realenglish/idioms/"]');
    const items = await links.evaluateAll(nodes => nodes.map(node => node.hash));
    assert.equal(items.length, 3);
    if (previous) assert.ok(items.every((href, i) => href !== previous[i]), "All three discoveries roll over the next day");
    previous = items;
    await page.reload();
    await links.first().waitFor();
    assert.deepEqual(await links.evaluateAll(nodes => nodes.map(node => node.hash)), items);
    assert.ok((await shelf.innerText()).includes("CET-4 友好"));
    await follow(page, shelf.locator(`a[href^="#/${mode}/"]`), room);
  }
}

export async function verifyWave15Home(browser) {
  await withIsolatedPreview(async base => {
    await verifyHomeGoalsAndGuest(browser, base);
    const desktop = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      const errors = [];
      await mobile.addCookies([{ name: "yasi-preview", value: "b", url: base }]);
      for (const ctx of [desktop, mobile]) {
        ctx.on("page", page => page.on("pageerror", error => errors.push(error.message)));
      }
      const page = await desktop.newPage(), phone = await mobile.newPage();
      await captureHome(page, base);
      await verifyPaperStats(page, base);
      await verifyWarmupReview(page, base);
      await verifyResume(page, base);
      await verifyLivePaperUpdates(page, base);
      await verifyDiscovery(page, base);
      const routes = [
        [road + ' a[href="#/accuracy/cet4-1"]', "[data-drill-question]"],
        [road + ' a[href="#/sentences"]', "[data-ss-text]"],
        [road + ' a[href="#/reading"]', "[data-reading-cards]"],
        [road + ' a[href="#/pastpapers"]', "[data-paper-book]"],
        [library + ' [data-paper-quick="listening"]', "[data-paper-audio]"],
        [library + ' [data-paper-quick="essays"]', "[data-paper-essay]"],
        ['.trainingInventory [data-training=tedReading][href="#/reading/ted"]', '[data-reading-cards] .readingCard'],
        ['.trainingInventory [data-training=tedListening][href="#/listening/ted"]', ".il-tile"],
        [road + ' a[href="#/words"]', ".cw-topic"],
      ];
      for (const [tab, width] of [[page, 1440], [phone, 390], [phone, 360]]) {
        await tab.setViewportSize({ width, height: width === 1440 ? 960 : 844 });
        await openHome(tab, base);
        for (const theme of themes) {
          await setTheme(tab, theme);
          await checkLayout(tab, width, theme);
          const options = tab.locator(`${warmup} [data-warmup-option]`);
          const next = tab.locator(`${warmup} [data-warmup-next]`);
          if (await next.isVisible()) await next.click();
          const labels = await options.allInnerTexts();
          await options.first().click();
          await tab.locator(`${warmup} [data-warmup-feedback]`).waitFor();
          await checkLayout(tab, width, theme);
          await next.click();
          assert.notDeepEqual(await options.allInnerTexts(), labels, "Next warmup changes the options");
          const [source, destination] = routes.shift();
          await follow(tab, tab.locator(source), destination);
          await openHome(tab, base);
        }
      }
      await verifyCet4Discovery(phone, base);
      assert.deepEqual(errors, []);
      console.log("PASS · Home warmup grading and review, four stages, Cambridge resume and totals, daily discovery, three themes at 360/390/1440px, full-page paper/night screenshots.");
    } finally { await Promise.all([desktop.close(), mobile.close()]); }
  });
}
