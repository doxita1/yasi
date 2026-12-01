import assert from "node:assert/strict";

export async function decodeWordBank(page, { mp3Only = false } = {}) {
  return page.evaluate(async mp3Only => {
    const { bank, audioUrl, wordMp3Url } = await import("/core-word-bank.js");
    const recording = mp3Only ? wordMp3Url : audioUrl;
    const context = new OfflineAudioContext(1, 1, 22_050);
    async function decode(word) {
      const url = await recording(word);
      const response = await fetch(url);
      if (!response.ok) throw Error(url + " returned HTTP " + response.status);
      const clip = await context.decodeAudioData(await response.arrayBuffer());
      if (clip.numberOfChannels !== 1 || clip.duration <= 0.5) throw Error("Invalid clip: " + url);
      let audible = 0;
      for (const sample of clip.getChannelData(0)) {
        if (Math.abs(sample) > 0.007) audible++;
      }
      if (audible < 0.03 * clip.sampleRate) throw Error("Inaudible clip: " + url);
    }
    for (let i = 0; i < bank.length; i += 12) {
      await Promise.all(bank.slice(i, i + 12).map(decode));
    }
    return bank.length;
  }, mp3Only);
}

export async function checkMobileThemes(page) {
  for (const theme of ["paper", "mint", "night"]) {
    await page.evaluate(async value => (await import("/theme.js")).setAppearance({ theme: value }), theme);
    assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
    const issue = await page.evaluate(() => {
      if (document.documentElement.scrollWidth > innerWidth) return "document overflow";
      const controls = document.querySelectorAll("#main :is(.panel, .cw-topic, .paperCard, fieldset, textarea, button, input)");
      for (const element of controls) {
        const rect = element.getBoundingClientRect();
        if (!rect.width) continue;
        if (rect.left < -1 || rect.right > innerWidth + 1) return "off screen: " + element.outerHTML.slice(0, 100);
        if (getComputedStyle(element).backgroundColor === "rgb(255, 255, 255)") return "pure white: " + element.className;
      }
      return null;
    });
    assert.equal(issue, null, theme + " at 390px: " + issue);
  }
}

export async function checkPlayback(page, button, expectedPath) {
  // The app creates detached Audio instances. Observe the native play call and check
  // that the media clock advances; resolving a mocked play() would mask decode failures.
  await page.evaluate(() => {
    const nativePlay = HTMLMediaElement.prototype.play;
    window.cet4TestMedia = null;
    HTMLMediaElement.prototype.play = function (...args) {
      HTMLMediaElement.prototype.play = nativePlay;
      window.cet4TestMedia = this;
      return nativePlay.apply(this, args);
    };
  });
  await button.click();
  await page.waitForFunction(() => window.cet4TestMedia?.currentTime > 0 || window.cet4TestMedia?.error);
  assert.deepEqual(await page.evaluate(() => ({
    path: new URL(window.cet4TestMedia.currentSrc).pathname,
    error: window.cet4TestMedia.error?.message || "",
  })), { path: expectedPath, error: "" });
}

async function resumePublishedRun(page, base) {
  // This was a valid three-card session in the published connectors book.
  const saved = await page.evaluate(async () => {
    const { saveAttempt, saveReview, flushSync } = await import("/sync.js");
    const ids = ["w-already", "w-still", "w-almost"];
    const questions = ["meaning", "recall", "audio"].flatMap(mode => ids.map(id => ({ id, mode })));
    saveReview("core:already", { word: "already", corePractice: { total: 1 } });
    saveAttempt("core-word-run:before-regrouping", {
      coreWordRun: true, scope: "cet4-connectors", ids, questions, seed: 5, index: 3,
      answers: Object.fromEntries(ids.map((id, i) => [i, { id, mode: "meaning", right: true }])),
      typed: "alr", plays: 0, completed: false,
    });
    return flushSync();
  });
  assert.equal(saved, true);
  await page.goto(base + "/#/words/cet4-connectors/train");
  const input = page.locator("[data-typed]");
  await input.waitFor();
  assert.equal(await input.inputValue(), "alr");
  await input.fill("already");
  await page.locator(".cw-question [type=submit]").click();
  await page.locator(".readFeedback.correct").waitFor();
  await page.goto(base + "/#/words");
  const book = page.locator('a[href="#/words/cet4-daily/train"]');
  await book.scrollIntoViewIfNeeded();
  assert.match(await book.innerText(), /1 \/ \d+ 已练/);
}

export async function verifyCet4Words(page, base) {
  const previousViewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/#/words");
  const categories = page.getByRole("group", { name: "词书分类" });
  await categories.waitFor();
  const previousTheme = await page.locator("html").getAttribute("data-theme");
  try {
    assert.deepEqual(await categories.getByRole("button").allTextContents(),
      ["全部", "四级夯基", "词头", "学术搭配", "场景表达", "真题高频", "题目疑难"]);
    const sorter = page.getByLabel("词书排序");
    for (const order of ["smallest", "largest"]) {
      await sorter.selectOption(order);
      const sizes = await page.locator(".cw-book-size").evaluateAll(labels => labels.map(el => parseInt(el.textContent, 10)));
      assert.equal(sizes.length, 106);
      assert.deepEqual(sizes, sizes.toSorted((a, b) => order === "smallest" ? a - b : b - a));
    }
    await sorter.selectOption("default");
    await categories.getByRole("button", { name: "四级夯基" }).click();
    assert.equal(await page.locator(".cw-topic").count(), 12);
    assert.equal(await page.locator(".cw-topic").first().getAttribute("href"), "#/words/cet4-campus/train");
    const catalog = await page.evaluate(async () => (await import("/core-word-bank.js")).topics
      .filter(t => t.kind === "四级夯基").map(t => ({ id: t.id, size: t.words.length })));
    assert.equal(new Set(catalog.map(t => t.size)).size >= 8, true);
    assert.match(await page.locator(".cw-group h3").innerText(), new RegExp("12 本 · " + catalog.reduce((n, t) => n + t.size, 0) + " 词"));
    for (const order of ["smallest", "largest", "default"]) {
      await sorter.selectOption(order);
      const expected = [...catalog];
      if (order === "smallest") expected.sort((a, b) => a.size - b.size);
      if (order === "largest") expected.sort((a, b) => b.size - a.size);
      assert.deepEqual(await page.locator(".cw-topic").evaluateAll(cards => cards.map(card => ({
        id: card.hash.split("/")[2], size: parseInt(card.querySelector(".cw-book-size").textContent, 10),
      }))), expected);
    }
    await page.getByLabel("查找词书").fill("cet4-campus");
    assert.equal(await page.locator(".cw-topic").count(), 1);
    assert.match(await page.locator(".cw-group h3").innerText(), new RegExp("1 本 · " + catalog[0].size + " 词"));
    await page.getByLabel("查找词书").fill("");
    await checkMobileThemes(page);
    const decoded = await decodeWordBank(page);
    await resumePublishedRun(page, base);

    await page.getByRole("link", { name: "查找全部词条" }).click();
    await page.locator("#main [data-search]").fill("campus");
    await page.locator('a[href="#/words/card/w-campus"]').click();
    const question = page.locator(".cw-question");
    await question.waitFor();
    await checkMobileThemes(page);
    const word = await page.evaluate(async () => (await import("/core-word-bank.js")).byId.get("w-campus"));
    const expected = "/cet4-audio/campus.mp3";
    const choices = question.locator("[data-answer]");
    const wrong = (await choices.allTextContents()).findIndex(choice => choice !== word.gloss);
    assert.notEqual(wrong, -1);
    await choices.nth(wrong).click();
    await checkPlayback(page, question.locator(".readFeedback [data-cw=listen]"), expected);
    await question.locator("[data-cw=next]").click();
    await question.locator("[data-typed]").fill("campus");
    await question.locator("[type=submit]").click();
    await question.locator("[data-cw=next]").click();
    await checkPlayback(page, question.locator("[data-cw=listen]"), expected);
    await question.locator("[data-typed]").fill("campus");
    await question.locator("[type=submit]").click();
    await question.locator(".readFeedback.correct").waitFor();
    await question.locator("[data-cw=next]").click();
    assert.match(await page.locator(".cw-result h2").innerText(), /2\s*\/\s*3/);

    await page.goto(base + "/#/review");
    await page.locator('[data-filter="all"]').click();
    await page.locator('[data-key="' + word.reviewKey + '"]').click();
    await page.locator('[data-tier="听得出"]').click();
    await checkPlayback(page, page.locator("[data-act=hear]"), expected);
    console.log(`PASS · decoded all ${decoded} vocabulary recordings, checked book sizes and sorting, dictation/notebook playback, three themes at 390px`);
  } finally {
    await page.evaluate(async theme => (await import("/theme.js")).setAppearance({ theme }), previousTheme);
    if (previousViewport) await page.setViewportSize(previousViewport);
  }
}
