import assert from "node:assert/strict";
import path from "node:path";
import { rootFamilies, sentencePatterns, sentences } from "../public/sentence-data.js";
import { debates, dialogues, idioms } from "../public/real-english-data.js";
import { translations } from "../public/translation-data.js";
import { grammarDrills } from "../public/grammar-drills.js";

async function verifyPatternStudio(page, base) {
  await page.goto(base + "/#/sentences");
  const chips = page.locator("[data-ss-pattern]");
  await chips.first().waitFor();
  assert.equal(await chips.count(), 12);
  assert.equal(await page.locator('[data-ss-pattern][aria-current="page"]').getAttribute("data-ss-pattern"), "relative");
  const menu = page.locator("[data-ss-item]");
  assert.equal(await menu.inputValue(), sentences.find(s => s.pattern === "relative" && s.representativeOrder === 1).id);
  const menuIds = () => menu.locator("option").evaluateAll(nodes => nodes.map(node => node.value));

  for (const pattern of sentencePatterns) {
    const chip = page.locator(`[data-ss-pattern="${pattern.id}"]`);
    await chip.click();
    await page.locator(`#main[data-route="sentences/pattern/${pattern.id}"] [data-ss-pattern-banner]`).waitFor();
    assert.equal(await chip.getAttribute("aria-current"), "page");
    assert.ok(await chip.evaluate(node => {
      const box = node.getBoundingClientRect(), strip = node.parentElement.getBoundingClientRect();
      return box.left >= strip.left - 1 && box.right <= strip.right + 1;
    }), pattern.id + " chip visible at 390px");
    const expected = sentences.filter(s => s.pattern === pattern.id);
    const pinned = expected.filter(s => s.representative).sort((a, b) => a.representativeOrder - b.representativeOrder);
    const ordered = [...pinned, ...expected.filter(s => !s.representative)];
    assert.deepEqual(await menuIds(), ordered.map(s => s.id), pattern.id);
    assert.equal(await menu.inputValue(), pinned[0].id);
    assert.equal(await page.locator(".ss-list a [data-ss-representative]").count(), pinned.length);
    assert.ok(await page.locator(".ss-sheet [data-ss-representative]").isVisible());
    const banner = await page.locator("[data-ss-pattern-banner]").innerText();
    for (const phrase of [pattern.name, pattern.formula, pattern.tip]) assert.ok(banner.includes(phrase), phrase);
    const lesson = await page.locator("[data-ss-skeleton]").innerText();
    assert.ok(lesson.includes(pinned[0].formula) && lesson.includes(pinned[0].whyRepresentative));
  }

  await page.locator('[data-ss-browse="topic"]').click();
  const level = page.locator("[data-ss-level]"), topic = page.locator("[data-ss-topic]");
  await level.waitFor();
  assert.deepEqual(await menuIds(), sentences.map(s => s.id));
  async function checkFilter(key, value, expected) {
    await page.locator(`[data-ss-${key}]`).selectOption(value);
    await page.waitForFunction(({ key, value }) => {
      const fragment = location.hash.slice(2);
      const query = new URLSearchParams(fragment.split("?")[1]);
      return document.querySelector("#main")?.dataset.route === fragment &&
        (query.get(key) || "") === value && document.querySelector("[data-ss-level]");
    }, { key, value });
    assert.deepEqual(await menuIds(), expected.map(s => s.id));
  }
  for (const name of ["四级衔接", "雅思 6.5", "雅思 7.5+"])
    await checkFilter("level", name, sentences.filter(s => s.level === name));
  const latest = sentences.at(-1);
  await checkFilter("level", latest.level, sentences.filter(s => s.level === latest.level));
  const combined = sentences.filter(s => s.level === latest.level && s.topic === latest.topic);
  await checkFilter("topic", latest.topic, combined);
  await page.reload();
  await topic.waitFor();
  assert.equal(await level.inputValue(), latest.level);
  assert.equal(await topic.inputValue(), latest.topic);
  assert.deepEqual(await menuIds(), combined.map(s => s.id));

  async function searchReading(query, route) {
    await page.keyboard.press("Control+k");
    await page.locator("[data-study-query]").fill(query);
    await page.keyboard.press("Enter");
    await page.waitForURL("**/#/sentences/" + route);
    await page.locator(`#main[data-route="sentences/${route}"] [data-ss-skeleton]`).waitFor();
  }
  const targetPattern = sentencePatterns.find(p => p.id === latest.pattern);
  await searchReading(targetPattern.name, "pattern/" + targetPattern.id);
  await searchReading(latest.title, "read/" + latest.id);
  await page.locator('[data-ss-mode="syntax"]').click();
  assert.equal(await page.locator("[data-ss-text]").textContent(), latest.text);
  for (const theme of ["paper", "mint", "night"]) {
    await page.evaluate(async value => (await import("/theme.js")).setAppearance({ theme: value }), theme);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), theme);
    const colours = await page.locator("[data-ss-legend] li").evaluateAll(nodes => nodes.map(n => getComputedStyle(n).color));
    assert.equal(new Set(colours).size, 4, theme + " syntax colours");
    if (process.env.YASI_QA_SHOTS) {
      await page.locator(".ss-browse").screenshot({ path: path.join(process.env.YASI_QA_SHOTS, "patterns-" + theme + ".png") });
      await page.locator(".ss-passage").screenshot({ path: path.join(process.env.YASI_QA_SHOTS, "syntax-" + theme + ".png") });
    }
  }
  const audio = page.locator(".ss-sheet audio");
  assert.equal(await audio.getAttribute("src"), latest.audio);
  await audio.evaluate(player => player.play());
  await page.waitForFunction(() => document.querySelector(".ss-sheet audio")?.currentTime > .1);
  await audio.evaluate(player => player.pause());
  const count = page.locator(`[data-ss-count="${latest.pattern}"]`);
  const before = Number(await count.textContent());
  await page.locator('[data-ss-mode="cloze"]').click();
  assert.ok(await page.locator("[data-ss-skeleton]").isHidden());
  await page.locator("#ss-answer").fill(latest.cloze.answer);
  await page.getByRole("button", { name: "核对答案" }).click();
  for (const [i, q] of latest.quiz.entries())
    await page.locator(`[data-ss-question="${i + 1}"][data-ss-answer="${q.answer}"]`).click();
  assert.match(await page.locator("[data-ss-mastery]").innerText(), /3\s*\/\s*3/);
  assert.equal(Number(await count.textContent()), before + 1);
}

async function verifyAgreementDrills(page, base) {
  const lesson = grammarDrills[6], cards = page.locator("[data-drill-question]");
  await page.keyboard.press("Control+k");
  await page.locator("[data-study-query]").fill(lesson.questions[2].prompt);
  await page.keyboard.press("Enter");
  await page.waitForURL("**/#/accuracy/7/q3");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 6);
  for (const theme of ["paper", "mint", "night"]) {
    await page.evaluate(async t => (await import("/theme.js")).setAppearance({ theme: t }), theme);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), theme);
    if (process.env.YASI_QA_SHOTS) await page.screenshot({
      path: path.join(process.env.YASI_QA_SHOTS, "agreement-" + theme + ".png"),
    });
  }
  for (const [i, q] of lesson.questions.entries()) {
    const card = cards.nth(i);
    if (q.type === "choice") {
      await card.locator("input[type=radio]").nth(q.options.indexOf(q.answers[0])).check();
    } else {
      await card.locator("input").fill(i === 2 ? "incorrect" : q.answers[0].toUpperCase());
    }
  }
  await page.locator("[data-drill-check=q3]").click();
  await page.locator("[data-drill-all]").click();
  assert.match(await page.locator("[data-drill-score]").innerText(), /5\s*\/\s*6/);
  assert.ok(await page.evaluate(async () => (await import("/sync.js")).flushSync()));
  await page.reload();
  await page.locator("[data-drill-retry]").click();
  assert.equal(await cards.nth(2).locator("input").inputValue(), "");
  assert.match(await page.locator("[data-drill-score]").innerText(), /5\s*\/\s*6/);
  await cards.nth(2).locator("input").fill(lesson.questions[2].answers[0].toUpperCase());
  await page.locator("[data-drill-check=q3]").click();
  assert.match(await page.locator("[data-drill-score]").innerText(), /6\s*\/\s*6/);
  await page.goto(base + "/#/accuracy");
  const card = page.locator("[data-grammar-cards] a[href='#/accuracy/7']");
  assert.match(await card.innerText(), /共\s*9\s*项/);
  assert.match(await card.innerText(), /6\s*\/\s*6/);
  await page.goto(base + "/#/mistakes");
  await page.locator("section").filter({hasText: lesson.questions[2].prompt}).getByRole("link", {name: /回到原题/}).first().click();
  await cards.first().waitFor();
  await page.goto(base + "/#/review");
  await page.locator('[data-filter="all"]').click();
  await page.locator('[data-key="accuracy-6-q3"]').click();
  assert.equal(await page.locator(".ep-card h2").innerText(), lesson.questions[2].prompt);
  await page.locator('[data-act="reveal"]').click();
  assert.ok((await page.locator(".ep-feedback").innerText()).includes(lesson.questions[2].explanation));
  await page.getByRole("link", {name: "回到原练习"}).click();
  await page.waitForURL("**/#/accuracy/7/q3");
  assert.ok(await page.evaluate(async () => (await import("/sync.js")).flushSync()));
}

export async function verifyStudioFlows(browser, base) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["microphone"] });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await context.addCookies([{ name: "yasi-preview", value: "b", url: base }]);
    async function open(route) {
      await page.goto(base + "/#/" + route);
      await page.locator(`#main[data-route="${route}"] .studio-room h1`).waitFor();
      assert.equal(await page.locator(".navLink.active").getAttribute("href"), "#/" + route.split("/")[0]);
    }
    const routes = ["sentences/read/s01", "sentences/roots/r01", "realenglish/debates/debate-01",
      "realenglish/idioms/idiom-01", "realenglish/dialogues/dialogue-01", "sentences/read/s50",
      "sentences/read/s51", "translation/tr-49", "translation/tr-01"];
    await open(routes[0]);
    const legacySentence = sentences[1];
    await page.evaluate(async s => {
      const { saveAttempt, flushSync } = await import("/sync.js");
      const submittedAt = new Date().toISOString();
      saveAttempt("sentence-studio:" + s.id, {
        labRoute: "sentences/read/" + s.id, labArea: "sentences", completed: true, completedAt: submittedAt,
        answers: { 0: { value: s.cloze.answer, submitted: true, correct: true, submittedAt } }, total: 1, graded: 1, correct: 1,
      });
      await flushSync();
    }, legacySentence);
    await open("sentences/read/" + legacySentence.id);
    await page.locator('[data-ss-mode="cloze"]').click();
    assert.equal(await page.locator("#ss-answer").inputValue(), legacySentence.cloze.answer);
    assert.match(await page.locator("[data-ss-mastery]").innerText(), /1\s*\/\s*3/);
    for (const theme of ["paper", "mint", "night"]) {
      await page.evaluate(async theme => (await import("/theme.js")).setAppearance({ theme }), theme);
      for (const route of routes) {
        await open(route);
        assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), theme + " " + route);
        if (process.env.YASI_QA_SHOTS) await page.screenshot({
          path: path.join(process.env.YASI_QA_SHOTS, "studio-" + theme + "-" + route.replaceAll("/", "-") + ".png"),
        });
      }
    }
    assert.equal(await page.locator("[data-tr-hints] details").count(), 0);
    for (let i = 1; i <= 3; i++) {
      await page.locator("[data-tr-hint]").click();
      assert.equal(await page.locator("[data-tr-hints] details").count(), i);
    }
    const reference = translations[0].reference;
    await page.locator("[data-tr-draft]").fill(reference);
    await page.getByRole("button", { name: "检验译文" }).click();
    assert.equal(await page.locator("[data-tr-feedback] progress").getAttribute("value"), "100");
    assert.equal(await page.locator("[data-tr-feedback] mark").count(), translations[0].collocations.length);
    await page.locator("[data-tr-review]").click();
    await page.locator("[data-tr-coach]").click();
    await page.locator('[data-coach-mode="polish"][aria-pressed="true"]').waitFor();
    assert.equal(await page.locator("[data-coach-input]").inputValue(), reference);
    assert.ok(await page.locator(".coach-editor").getByText(translations[0].zh, { exact: false }).count());
    await open("translation/tr-01");
    assert.equal(await page.locator("[data-tr-draft]").inputValue(), reference);
    assert.ok(await page.locator("[data-tr-review]").isDisabled());
    await page.goto(base + "/#/review");
    await page.locator('[data-key="translation:tr-01"]').click();
    await page.locator("[data-review-input]").fill(reference);
    await page.locator('[data-act="reveal"]').click();
    assert.match(await page.locator(".ep-feedback").innerText(), /handover meeting/);
    await page.getByRole("link", { name: "回到原练习" }).click();
    assert.equal(await page.locator("[data-tr-draft]").inputValue(), reference);

    await open("translation/tr-49");
    await page.locator("[data-tr-draft]").fill(translations[48].reference);
    await page.getByRole("button", { name: "检验译文" }).click();
    await page.locator("[data-tr-worked]").click();
    const analysis = page.locator("[data-tr-analysis] > li");
    assert.equal(await analysis.count(), 4);
    assert.ok((await analysis.first().innerText()).includes(translations[48].review.mistake));
    assert.ok((await analysis.last().innerText()).includes(translations[48].review.upgrade));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    await open(routes[0]);
    await page.locator('[data-ss-mode="syntax"]').click();
    assert.equal(await page.locator("[data-ss-text] span").count(), sentences[0].segments.length);
    await page.locator('[data-ss-mode="cloze"]').click();
    assert.match(await page.locator("[data-ss-text]").innerText(), /______/);
    await page.locator("#ss-answer").fill(sentences[0].cloze.answer);
    await page.getByRole("button", { name: "核对答案" }).click();
    assert.match(await page.locator("[data-ss-result]").innerText(), /答对/);
    for (const [i, q] of sentences[0].quiz.entries()) {
      const choose = option => page.locator(`[data-ss-question="${i + 1}"][data-ss-answer="${option}"]`).click();
      if (i === 0) await choose((q.answer + 1) % q.options.length);
      await choose(q.answer);
    }
    assert.match(await page.locator("[data-ss-mastery]").innerText(), /3\s*\/\s*3/);
    assert.equal(await page.evaluate(async () => (await import("/sync.js")).getState().review["sentence-studio:s01:quiz:1"]?.labRoute), "sentences/read/s01");
    const imitation = "Although the bus runs on time, its final stop is a mile from my house.";
    await page.locator("#ss-imitation").fill(imitation);
    await page.locator("[data-ss-coach]").click();
    assert.equal(await page.locator("[data-coach-input]").inputValue(), imitation);
    await open(routes[1]);
    for (const [i, question] of rootFamilies[0].quiz.entries())
      await page.locator(`[data-ss-question="${i}"][data-ss-answer="${question.answer}"]`).click();
    assert.match(await page.locator("[data-ss-mastery]").innerText(), /2 \/ 2/);

    await page.keyboard.press("Control+k");
    await page.locator("[data-study-query]").fill(idioms[0].native);
    await page.keyboard.press("Enter");
    await page.waitForURL("**/#/realenglish/idioms/" + idioms[0].id);
    await page.locator(".studio-room").waitFor();
    await page.getByRole("link", {name: "场景四选一"}).click();
    await page.locator("[data-re-choice]").first().waitFor();
    assert.equal(await page.locator("[data-re-choice]").count(), 4);
    await page.locator(`[data-re-choice="${idioms[0].id}"]`).click();
    assert.match(await page.locator("[data-re-feedback]").innerText(), /答对/);
    await open(routes[2]);
    const note = "A trial should measure what new recruits learn as well as the time a team saves.";
    await page.locator("[data-re-note]").fill(note);
    await page.locator("[data-re-finish]").click();
    await open(routes[4]);
    await page.locator("[data-re-role]").click();
    assert.equal(await page.locator(".re-B [data-re-en]:visible").count(), 0);
    assert.equal(await page.locator(".re-B .re-intent:visible").count(), 6);
    await page.locator("[data-re-reveal]").first().click();
    assert.equal(await page.locator(".re-B [data-re-en]:visible").count(), 1);
    await page.locator(".re-B [data-re-bookmark]:visible").click();
    await page.locator("[data-re-record]").click();
    await page.getByRole("button", {name: "停止并回听"}).waitFor();
    await page.waitForTimeout(500);
    await page.locator("[data-re-record]").click();
    await page.locator("[data-re-playback]").waitFor();
    await page.locator("[data-re-finish]").click();
    assert.ok(await page.evaluate(async () => (await import("/sync.js")).flushSync()));
    await verifyAgreementDrills(page, base);
    const second = await browser.newContext();
    try {
      await second.addCookies([{name: "yasi-preview", value: "b", url: base}]);
      const peer = await second.newPage();
      await peer.goto(base + "/#/realenglish/debates/debate-01");
      assert.equal(await peer.locator("[data-re-note]").inputValue(), note);
      await peer.goto(base + "/#/realenglish/dialogues/dialogue-01");
      await peer.locator("[data-re-playback]").waitFor();
      await peer.goto(base + "/#/report");
      await peer.getByRole("heading", {name: "通识与深度精进"}).waitFor();
      assert.ok(await peer.locator(".resumeItem").filter({hasText: "3 项已完成"}).count());
      await peer.goto(base + "/#/accuracy/7");
      assert.match(await peer.locator("[data-drill-score]").innerText(), /6\s*\/\s*6/);
      await peer.goto(base + "/#/sentences/read/s01");
      await peer.locator('[data-ss-mode="cloze"]').click();
      assert.match(await peer.locator("[data-ss-mastery]").innerText(), /3\s*\/\s*3/);
    } finally { await second.close(); }
    await verifyPatternStudio(page, base);
    await page.setViewportSize({ width: 1366, height: 900 });
    const durations = await page.evaluate(async urls => {
      const audio = new AudioContext();
      try {
        return await Promise.all(urls.map(async url => {
          const response = await fetch(url);
          if (!response.ok) throw Error(url);
          return (await audio.decodeAudioData(await response.arrayBuffer())).duration;
        }));
      } finally { await audio.close(); }
    }, [debates[0].pro.audio, debates[0].con.audio, idioms[0].audio, dialogues[0].audio, translations[0].audio,
      ...sentences.map(s => s.audio), ...translations.slice(48).map(t => t.audio)]);
    assert.ok(durations.every(d => d > 1));
    assert.deepEqual(errors, []);
    console.log("PASS · 12 pattern banks and topic/level filters, three themes at 390px, 3/3 sentence quizzes, playback and all 108 sentence recordings decoded, agreement drills, translation, search and sync");
  } finally {
    await context.close();
  }
}
