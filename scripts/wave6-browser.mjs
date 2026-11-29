import assert from "node:assert/strict";
import path from "node:path";
import { rootFamilies, sentences } from "../public/sentence-data.js";
import { debates, dialogues, idioms } from "../public/real-english-data.js";
import { translations } from "../public/translation-data.js";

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
      "realenglish/idioms/idiom-01", "realenglish/dialogues/dialogue-01", "translation/tr-01"];
    await open(routes[0]);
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

    await open(routes[0]);
    await page.locator('[data-ss-mode="syntax"]').click();
    assert.equal(await page.locator("[data-ss-text] span").count(), sentences[0].segments.length);
    await page.locator('[data-ss-mode="cloze"]').click();
    assert.match(await page.locator("[data-ss-text]").innerText(), /______/);
    await page.locator("#ss-answer").fill(sentences[0].cloze.answer);
    await page.getByRole("button", { name: "核对答案" }).click();
    assert.match(await page.locator("[data-ss-result]").innerText(), /答对/);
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
    } finally { await second.close(); }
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
    }, [sentences[0].audio, debates[0].pro.audio, debates[0].con.audio, idioms[0].audio, dialogues[0].audio, translations[0].audio]);
    assert.ok(durations.every(d => d > 1));
    assert.deepEqual(errors, []);
    console.log("PASS · six studio views in three themes at 390px, cloze, roots, translation feedback, coach handoff, review, debate notes, quiz, role-play, microphone replay, two-device sync, reports, search and decoded audio");
  } finally {
    await context.close();
  }
}
