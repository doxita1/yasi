import assert from "node:assert/strict";

async function decodeWordBank(page, directory, expectedCount) {
  const count = await page.evaluate(async directory => {
    const { bank, audioUrl } = await import("/core-word-bank.js");
    const prefix = "/" + directory + "/";
    const words = bank.filter(word => word.url?.startsWith(prefix));
    const context = new OfflineAudioContext(1, 1, 22_050);
    async function decode(word) {
      const url = await audioUrl(word);
      if (url !== prefix + word.term + ".mp3") throw Error("Incorrect audio URL for " + word.term);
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
    for (let i = 0; i < words.length; i += 12) {
      await Promise.all(words.slice(i, i + 12).map(decode));
    }
    return words.length;
  }, directory);
  assert.equal(count, expectedCount);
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
    await categories.getByRole("button", { name: "四级夯基" }).click();
    assert.equal(await page.locator(".cw-topic").count(), 12);
    assert.equal(await page.locator(".cw-topic").first().getAttribute("href"), "#/words/cet4-campus/train");
    await checkMobileThemes(page);
    await decodeWordBank(page, "cet4-audio", 192);
    await decodeWordBank(page, "exam-vocab-audio", 1280);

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
    console.log("PASS · decoded 192 CET-4 and 1,280 exam pronunciations, dictation/notebook playback, three themes at 390px");
  } finally {
    await page.evaluate(async theme => (await import("/theme.js")).setAppearance({ theme }), previousTheme);
    if (previousViewport) await page.setViewportSize(previousViewport);
  }
}
