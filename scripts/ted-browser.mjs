import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { readingSets } from "../public/reading-lab.js";
import { listeningSets } from "../public/input-listening.js";

async function verifyAudio(page) {
  const count = await page.evaluate(async () => {
    const { readingSets } = await import("/reading-lab.js");
    const { listeningSets } = await import("/input-listening.js");
    const load = async (path) => {
      const response = await fetch(path);
      if (!response.ok) throw Error(path + " " + response.status);
      return response;
    };
    const times = await (await load("/input-audio/marks.json")).json();
    const readTimes = await (await load("/ted-audio/marks.json")).json();
    const files = [
      ...listeningSets.filter(s => s.ted).map(s => ["/input-audio/" + s.id + ".mp3", times[s.id], s.turns.length]),
      ...readingSets.filter(s => s.ted).map(s => [s.ted.audioUrl, readTimes[s.id], s.paragraphs.length]),
    ];
    const ctx = new AudioContext({ sampleRate: 22050 });
    try {
      for (const [path, timing, n] of files) {
        const clip = await ctx.decodeAudioData(await (await load(path)).arrayBuffer());
        if (clip.numberOfChannels !== 1 || Math.abs(clip.duration - timing.duration) > 0.15 ||
            timing.marks.length !== n) throw Error("Audio timing mismatch " + path);
        const samples = clip.getChannelData(0);
        const starts = timing.sentenceMarks?.flat() ?? timing.marks;
        for (const [i, start] of starts.entries()) {
          const end = starts[i + 1] ?? clip.duration;
          let peak = 0;
          for (let j = Math.ceil(start * clip.sampleRate); j < Math.floor(end * clip.sampleRate); j += 12)
            peak = Math.max(peak, Math.abs(samples[j]));
          if (!(peak > 0.02)) throw Error(path + " silent segment " + i);
        }
      }
      return files.length;
    } finally { await ctx.close(); }
  });
  assert.equal(count, 24);
}

async function checkLayout(page, controls) {
  // Check interactive elements as well as the document: clipped controls may not grow scrollWidth.
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const theme of ["paper", "mint", "night"]) {
      await page.evaluate(async theme => (await import("/theme.js")).setAppearance({ theme }), theme);
      assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
      const overflow = await page.evaluate((controls) => {
        if (document.documentElement.scrollWidth > innerWidth + 1) return "document";
        for (const el of document.querySelectorAll(controls)) {
          const rect = el.getBoundingClientRect();
          if (rect.width && (rect.left < -1 || rect.right > innerWidth + 1)) return el.outerHTML.slice(0, 180);
        }
        return null;
      }, controls);
      assert.equal(overflow, null, theme + " " + width + "px: " + overflow);
    }
  }
}

async function verifyReading(page, base) {
  const set = readingSets.find(s => s.ted);
  await page.goto(base + "/#/reading");
  const cards = page.locator("[data-reading-cards] .readingCard");
  for (const [key, total] of [["all", 40], ["academic", 34], ["general", 6], ["deep", 18], ["ted", 16]]) {
    const filter = page.locator(`[data-filter="${key}"]`);
    await filter.click();
    assert.equal(await filter.locator("[data-count]").textContent(), String(total));
    assert.equal(await cards.count(), total);
  }
  const search = page.getByRole("searchbox", { name: "搜索标题、讲者、话题或题型" });
  await search.fill("sCHWarTz");
  assert.equal(await cards.count(), 1);
  assert.equal(await cards.first().getAttribute("href"), "#/reading/ted-r7-choice-paradox");
  await page.evaluate(async () => {
    const { attempts } = (await import("/sync.js")).getState();
    attempts["test-remote-reading"] = {
      readingSet: "ted-r7-choice-paradox", startedAt: "2030-03-01", completed: true, correct: 10, total: 13,
    };
    window.dispatchEvent(new Event("remotesync"));
  });
  assert.equal(await search.inputValue(), "sCHWarTz");
  assert.equal(await page.locator("[data-filter=ted]").getAttribute("aria-pressed"), "true");
  assert.match(await cards.first().innerText(), /10\s*\/\s*13/);
  assert.match(await cards.first().innerText(), /714 词/);
  assert.match(await cards.first().innerText(), /17 分钟 · 13 题/);
  assert.match(await page.locator("[data-reading-completed]").innerText(), /[1-9]\d* \/ 40 篇/);
  await page.evaluate(async () => {
    delete (await import("/sync.js")).getState().attempts["test-remote-reading"];
    window.dispatchEvent(new Event("remotesync"));
  });
  assert.equal(await page.locator("[data-filter=deep] [data-count]").textContent(), "0");
  await page.locator("[data-filter=deep]").click();
  assert.ok(await page.locator("[data-search-empty]").isVisible());
  await search.fill("fungi 标题匹配");
  assert.equal(await cards.count(), 1);
  assert.equal(await cards.first().getAttribute("href"), "#/reading/ac-11-soil-mycelium-networks");
  await search.fill("");
  await page.locator("[data-filter=ted]").click();
  assert.match(await cards.first().innerText(), /Susan Cain/);
  await checkLayout(page, "[data-filter], [data-reading-search], .tedReadBadge, .tedReadLevel");
  await cards.first().click();
  await page.locator('[data-act="study"]').click();
  const audio = page.locator("[data-reading-audio]");
  await audio.waitFor();
  assert.equal(await page.locator("[data-remaining]").count(), 0);
  assert.equal(await page.locator("[data-read-translation]").count(), set.paragraphs.length);
  assert.equal(await page.locator("[data-read-translation]").first().textContent(), set.ted.zhParagraphs[0]);
  await page.locator("[data-read-zh]").click();
  assert.equal(await page.locator("[data-read-translation]:visible").count(), 0);
  await page.locator("[data-read-zh]").click();
  for (const rate of [0.75, 1, 1.25]) {
    await page.locator(`[data-read-rate="${rate}"]`).click();
    assert.equal(await audio.evaluate(a => a.playbackRate), rate);
  }
  await checkLayout(page, ".tedReadControls button, [data-read-seek], [data-read-save], [data-reading-audio]");
  await page.locator('[data-read-seek="1"]').click();
  await page.locator('[data-read-par="1"][aria-current=true]').waitFor();
  await page.waitForFunction(() => !window.lastTedMedia?.paused && window.lastTedMedia?.currentTime > 1);
  const [start, end] = await page.evaluate(async id =>
    (await (await fetch("/ted-audio/marks.json")).json())[id].marks.slice(1, 3), set.id);
  assert.ok(Math.abs(await audio.evaluate(a => a.currentTime) - start) < 1.5);
  await page.locator("[data-read-loop]").click();
  await audio.evaluate((a, end) => { a.currentTime = end - 0.12; }, end);
  await page.waitForFunction(start => Math.abs(window.lastTedMedia.currentTime - start) < 1, start);
  const save = page.locator('[data-read-save="0"]');
  await save.click();
  assert.ok(await save.isDisabled());
  const saved = await page.evaluate(async word =>
    Object.values((await import("/sync.js")).getState().review).find(e => e.word === word), set.ted.keyExpressions[0].en);
  assert.equal(saved.meaning, set.ted.keyExpressions[0].zh);
  assert.equal(saved.savedExpression, true);
  assert.equal(await page.getByRole("link", { name: /TED\.com 看原版/ }).getAttribute("href"), set.ted.watchUrl);
  await page.locator('[data-act="exit-study"]').click();
  assert.equal(await page.evaluate(() => window.lastTedMedia.paused), true);
  await page.locator('[data-act="start-timed"]').click();
  assert.equal(await page.locator("[data-remaining]").innerText(), set.minutes + ":00");
  assert.equal(await page.locator("[data-reading-audio], [data-read-translation], [data-act=study]").count(), 0);
  await page.locator('[data-act="submit"]').first().click();
  await page.locator('[data-act="confirm"]').click();
  await page.locator(".sheetResult").waitFor();
  await page.locator('[data-act=locate]').click();
  assert.equal(await page.locator("#reading-evidence").textContent(), set.groups[0].questions[0].evidence);
  await page.locator('[data-act="study"]').click();
  assert.ok(await save.isDisabled());
}

async function verifyListening(page, base) {
  const set = listeningSets.find(s => s.ted);
  await page.goto(base + "/#/listening");
  await page.locator("[data-part=ted]").click();
  assert.equal(await page.locator(".il-tile").count(), 8);
  const first = page.locator('[data-set="8"]');
  assert.match(await first.innerText(), /Tim Urban/);
  await checkLayout(page, "[data-part], .il-tile");
  await first.click();
  const url = page.url();
  await page.locator("[data-do=study]").click();
  await page.locator('[data-ted-view="blind"]').click();
  assert.equal(await page.locator("[data-ted-zh]:visible, [data-ted-en]:visible").count(), 0);
  await page.locator('[data-ted-view="en"]').click();
  assert.ok(await page.locator("[data-ted-en]:visible").count());
  assert.equal(await page.locator("[data-ted-zh]:visible").count(), 0);
  await page.locator('[data-ted-view="bi"]').click();
  assert.ok(await page.locator("[data-ted-zh]:visible").count());
  await checkLayout(page, "[data-ted-view], [data-ted-rate], [data-do=loop], [data-ted-sentence], [data-ted-save]");
  const sentence = page.locator('[data-ted-turn="1"] [data-ted-sentence="0"]');
  await sentence.click();
  await page.waitForFunction(() => window.lastTedMedia && !window.lastTedMedia.paused && window.lastTedMedia.currentTime > 1);
  const [start, end] = await page.evaluate(async id =>
    (await (await fetch("/input-audio/marks.json")).json())[id].sentenceMarks[1].slice(0, 2), set.id);
  assert.ok(Math.abs(await page.evaluate(() => window.lastTedMedia.currentTime) - start) < 1.5);
  for (const rate of [0.75, 1, 1.25]) {
    await page.locator(`[data-ted-rate="${rate}"]`).click();
    assert.equal(await page.evaluate(() => window.lastTedMedia.playbackRate), rate);
  }
  await page.locator("[data-do=loop]").click();
  assert.equal(await page.locator("[data-do=loop]").getAttribute("aria-pressed"), "true");
  await page.evaluate(end => { window.lastTedMedia.currentTime = end - 0.12; }, end);
  await page.waitForFunction(start => Math.abs(window.lastTedMedia.currentTime - start) < 1, start);
  assert.equal(await sentence.getAttribute("aria-current"), "true");
  await page.locator("[data-do=loop]").click();
  await page.evaluate(end => { window.lastTedMedia.currentTime = end + 0.12; }, end);
  await page.locator('[data-ted-turn="1"] [data-ted-sentence="1"][aria-current="true"]').waitFor();
  const save = page.locator('[data-ted-save="0"]');
  await save.click();
  await page.goto(base + "/#/listening");
  await page.locator("[data-part=ted]").waitFor();
  await page.goto(url);
  await page.locator("[data-do=start]").click();
  assert.equal(await page.locator("[data-ted-rate], [data-ted-sentence], [data-ted-view], [data-do=loop]").count(), 0);
  for (const [i, q] of set.questions.entries()) {
    const field = page.locator(`[data-answer="${i}"]`);
    if (q.options) await field.nth(q.options.indexOf(q.answer)).check();
    else await field.fill(q.answer);
  }
  await page.locator("[data-do=listen]").click();
  await page.waitForFunction(() => window.lastTedMedia && !window.lastTedMedia.paused && Number.isFinite(window.lastTedMedia.duration));
  assert.equal(await page.evaluate(() => window.lastTedMedia.playbackRate), 1);
  await page.evaluate(() => { window.lastTedMedia.currentTime = window.lastTedMedia.duration - 0.15; });
  await page.getByText("已播放一次").waitFor();
  await page.locator("[data-do=submit]").click();
  await page.getByText("10 / 10", { exact: true }).waitFor();
  await page.locator("[data-ted-view=bi]").waitFor();
  assert.ok(await save.isDisabled());
  const evidence = set.questions.findIndex(q => q.turn === 1);
  await page.locator("[data-do=review-answers]").click();
  await page.locator(`[data-evidence="${evidence}"]`).click();
  await page.locator(`[data-excerpt="${evidence}"] blockquote`).waitFor();
  const turnEnd = await page.evaluate(async id =>
    (await (await fetch("/input-audio/marks.json")).json())[id].marks[2], set.id);
  await page.waitForFunction(start => window.lastTedMedia && !window.lastTedMedia.paused &&
    Math.abs(window.lastTedMedia.currentTime - start) < 1, start);
  await page.evaluate(end => { window.lastTedMedia.currentTime = end - 0.15; }, turnEnd);
  await page.waitForFunction(end => window.lastTedMedia.paused &&
    Math.abs(window.lastTedMedia.currentTime - end) < 0.4, turnEnd);
  await page.goto(base + "/#/review");
  await page.locator("[data-filter=all]").click();
  const reading = readingSets.find(item => item.ted);
  for (const [term, meaning] of [
    [set.ted.vocab[0].term, set.ted.vocab[0].gloss],
    [reading.ted.keyExpressions[0].en, reading.ted.keyExpressions[0].zh],
  ]) {
    await page.locator(".ep-word").filter({ hasText: term }).click();
    await page.locator("[data-act=reveal]").click();
    assert.ok((await page.locator(".ep-feedback").innerText()).includes(meaning));
    await page.getByRole("link", { name: "回到原练习 →" }).waitFor();
    await page.locator("[data-act=return]").click();
  }
}

export async function verifyTedFlow(browser, base) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 844 } });
  try {
    await context.addCookies([{ name: "yasi-preview", value: "b", url: base }]);
    await context.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (...args) {
        window.lastTedMedia = this;
        return play.apply(this, args);
      };
    });
    const page = await context.newPage(), errors = [];
    page.setDefaultTimeout(10000);
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(base + "/#/reading");
    await page.locator("[data-reading-cards]").waitFor();
    await verifyAudio(page);
    await page.keyboard.press("Control+k");
    const search = page.locator("[data-study-query]");
    for (const s of [...listeningSets, ...readingSets].filter(s => s.ted)) {
      await search.fill(s.ted.speaker);
      await page.getByRole("option").filter({ hasText: s.ted.zhTitle }).waitFor();
    }
    await page.keyboard.press("Escape");
    await verifyReading(page, base);
    await verifyListening(page, base);
    assert.deepEqual(errors, []);
    console.log("PASS · 24 TED audio decodes, reading catalogue search and counts, synchronized bilingual study, looping, exam locks, saved expressions and three themes at 390/1280px");
  } finally { await context.close(); }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { runBrowserVerification } = await import("./exam-level-browser.mjs");
  await runBrowserVerification(verifyTedFlow);
}
