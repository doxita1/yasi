import assert from "node:assert/strict";
import { listeningSets } from "../public/input-listening.js";
import { lexisModules } from "../public/input-lexis.js";
import { dictationCards } from "../public/input-dictation.js";
import { lexicalQuestions } from "../public/input-lab.js";

// Exercise Chromium's MP3 decoder on the actual response bytes, including each review segment.
async function verifyWaveAudio(page) {
  const report = await page.evaluate(async () => {
    const { headwordTopics } = await import("/core-headwords.js");
    const { dictationCards } = await import("/input-dictation.js");
    const { listeningSets } = await import("/input-listening.js");
    const marks = await (await fetch("/input-audio/marks.json")).json();
    const files = [
      ...headwordTopics.slice(8).flatMap(t => t.rows.map(w => ({
        url: "/core-audio/" + w.term + ".mp3", kbps: 48,
      }))),
      ...Array.from({ length: 10 }, (_, i) => dictationCards(33 + i)).flat()
        .map(w => ({ url: w.url, kbps: 48 })),
      ...listeningSets.slice(4, 8).map(s => ({
        url: "/input-audio/" + s.id + ".mp3", kbps: 64, timing: marks[s.id],
      })),
    ];
    const context = new AudioContext({ sampleRate: 22050 });
    const check = (valid, message) => { if (!valid) throw Error(message); };
    try {
      for (const { url, kbps, timing } of files) {
        const response = await fetch(url);
        check(response.ok, url + " status " + response.status);
        const buffer = await response.arrayBuffer(), b = new Uint8Array(buffer);
        check(b.length > 1100, url + " truncated");
        // FFmpeg emits MPEG-2 Layer III at 22.05 kHz, optionally preceded by an ID3v2 tag.
        let h = b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33
          ? 10 + (b[6] << 21) + (b[7] << 14) + (b[8] << 7) + b[9] : 0;
        check(b[h] === 0xff && (b[h + 1] & 0xfe) === 0xf2, url + " MPEG frame");
        // The seek table may need a larger first frame than the speech itself.
        if (String.fromCharCode(...b.slice(h + 13, h + 17)) === "Info") {
          const rates = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
          h += Math.floor(72000 * rates[b[h + 2] >> 4] / 22050) + ((b[h + 2] >> 1) & 1);
        }
        check(b[h] === 0xff && (b[h + 1] & 0xfe) === 0xf2, url + " audio frame");
        check((b[h + 2] >> 4) * 8 === kbps && b[h + 3] >> 6 === 3, url + " bitrate or channels");
        const clip = await context.decodeAudioData(buffer);
        check(clip.numberOfChannels === 1 && clip.duration > 0.2, url + " empty or stereo");
        const samples = clip.getChannelData(0);
        const peak = (start, end) => {
          let value = 0;
          for (let i = Math.floor(start * clip.sampleRate); i < Math.floor(end * clip.sampleRate); i += 4)
            value = Math.max(value, Math.abs(samples[i] || 0));
          return value;
        };
        if (timing) check(Math.abs(clip.duration - timing.duration) < 0.12, url + " duration drift");
        const starts = timing?.marks || [0];
        for (const [i, start] of starts.entries()) {
          const end = starts[i + 1] ?? clip.duration;
          check(peak(start, end) > 0.02, url + " silent turn " + i);
          // Wave 1 inserts a measured 240 ms silent pause before the following speaker.
          if (i) check(peak(start - 0.16, start - 0.06) < 0.01, url + " mistimed turn " + i);
        }
      }
    } finally {
      await context.close();
    }
    return files.length;
  });
  assert.equal(report, 208);
}

// The caller supplies an isolated local preview, matching the main browser smoke's temporary database.
export async function smokeInputRoutes(page, base) {
  if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(base).hostname))
    throw Error("Input lab smoke requires a local preview.");
  await page.addInitScript(() => {
    const Native = window.Audio;
    window.Audio = class extends Native {
      constructor(...args) {
        super(...args);
        window.inputSmokeAudio = this;
      }
    };
  });
  const open = async (section) => {
    await page.goto(
      base + "/?input-smoke=" + encodeURIComponent(section) + "#/" + section,
    );
    await page.waitForFunction(
      (route) => document.querySelector("#main")?.dataset.route === route,
      section,
    );
    await page.locator(".il-main").waitFor();
  };
  const begin = async () => {
    if (await page.locator("[data-do=again]").count())
      await page.locator("[data-do=again]").click();
    else if (await page.locator("[data-do=start]").count())
      await page.locator("[data-do=start]").click();
  };
  await open("listening/19");
  await begin();
  const set = listeningSets[2];
  for (let i = 0; i < 10; i++) {
    const q = set.questions[i],
      el = page.locator('[data-answer="' + i + '"]');
    if (q.options) await el.nth(q.options.indexOf(q.answer)).check();
    else await el.fill(i === 4 ? "wrong station" : q.answer);
  }
  const play = page.locator("[data-do=listen]");
  if (await play.count()) {
    await play.click();
    await page.waitForFunction(() => window.inputSmokeAudio?.currentTime > 0.2);
    await page.evaluate(() => {
      const a = window.inputSmokeAudio;
      a.currentTime = a.duration - 0.18;
    });
    await page.getByText("已播放一次").waitFor();
  }
  await page.locator("[data-do=submit]").click();
  await page.getByText("9 / 10", { exact: true }).waitFor();
  await page.goto(base + "/#/mistakes");
  const saved = page.locator('a[href*="listening/19/q5/"]').first();
  await saved.click();
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("data-q") === "4",
  );
  await page.locator('[data-evidence="4"]').click();
  await page.locator('[data-excerpt="4"] blockquote').waitFor();
  await open("listening");
  await verifyWaveAudio(page);
  for (const part of [1, 2, 3, 4, 0]) {
    const filter = page.locator('[data-part="' + part + '"]');
    await filter.click();
    assert.equal(await filter.getAttribute("aria-pressed"), "true");
    const filtered = listeningSets.filter(s => !part || s.part === part);
    assert.equal(await page.locator(".il-tile").count(), filtered.length);
    if (part)
      assert.deepEqual(await page.locator(".il-tile .il-kicker").allTextContents(), Array(filtered.length).fill("PART " + part));
  }
  await page.locator('[data-part="2"]').click();
  const market = listeningSets.find((s) => s.id === "market-hall");
  await page.getByRole("button", { name: new RegExp(market.title) }).click();
  await page.waitForURL((url) => url.hash === "#/listening/set-7");
  await page.getByRole("heading", { level: 1, name: market.title, exact: true }).waitFor();
  await page.locator("[data-do=start]").click();
  await page.locator(".il-plan[open] td").first().waitFor();
  assert.equal(await page.locator(".il-plan[open] td").count(), 9);
  assert.equal(await page.locator(".il-plan").count(), 4);
  for (const [i, q] of market.questions.entries()) {
    const el = page.locator('[data-answer="' + i + '"]');
    if (q.options) await el.nth(q.options.indexOf(q.answer)).check();
    else await el.fill(q.answer);
  }
  await page.locator("[data-do=listen]").click();
  await page.waitForFunction(() => window.inputSmokeAudio?.currentTime > 0.2);
  await page.evaluate(() => {
    const a = window.inputSmokeAudio;
    a.currentTime = a.duration - 0.18;
  });
  await page.getByText("已播放一次").waitFor();
  await page.locator("[data-do=submit]").click();
  await page.getByText("10 / 10", { exact: true }).waitFor();
  const waterQuestion = market.questions.findIndex((q) => q.prompt === "Water refill point");
  const waterTurn = market.questions[waterQuestion].turn;
  const timings = await (await fetch(base + "/input-audio/marks.json")).json();
  await page.locator('[data-evidence="' + waterQuestion + '"]').click();
  await page.waitForFunction((start) => {
    const audio = window.inputSmokeAudio;
    return audio && !audio.paused && audio.currentTime >= start && audio.currentTime < start + 1.5;
  }, timings[market.id].marks[waterTurn]);
  assert.equal(await page.locator('[data-excerpt="' + waterQuestion + '"] p').textContent(), market.turns[waterTurn][1]);
  await open("lexis/3");
  await begin();
  const questions = await page.evaluate(async () => {
    const s = (await import("/sync.js")).getState();
    const a = Object.values(s.attempts)
      .filter((x) => x.labRoute === "lexis/3" && !x.completed)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    return a?.offset || 0;
  });
  for (const [i, q] of lexicalQuestions(lexisModules[2], questions).entries()) {
    const el = page.locator('[data-answer="' + i + '"]');
    if (q.options) await el.nth(q.options.indexOf(q.answer)).check();
    else await el.fill(q.answer);
  }
  await page
    .locator("[data-writing]")
    .fill(
      "The cumulative impact of seasonal fluctuation should be examined before the habitat is altered.",
    );
  await page.locator("[data-do=submit]").click();
  await page.getByText("10 / 10", { exact: true }).waitFor();
  await open("dictation/27");
  if (await page.locator("[data-dict=start]").count())
    await page.locator("[data-dict=start]").click();
  else if (await page.locator("[data-dict=fresh]").count())
    await page.locator("[data-dict=fresh]").click();
  if (!(await page.locator("[data-spelling]").count()))
    await page.locator("[data-dict=next]").click();
  await page.locator("[data-dict=play]").click();
  await page.waitForFunction(() =>
    /已播放 [1-9]/.test(
      document.querySelector("[data-plays]")?.textContent || "",
    ),
  );
  await page.locator("[data-spelling]").fill("incorrect phrase");
  await page.locator("[data-dict=grade]").click();
  await page.goto(base + "/#/mistakes");
  await page.locator('a[href*="dictation/27/q"]').first().click();
  await page.locator("[data-origin]").waitFor();
  assert.match(await page.locator("[data-origin]").textContent(), /首次拼写/);

  await open("lexis");
  assert.equal(await page.locator("[data-set]").count(), 12);
  await page.locator('[data-set="11"]').click();
  await page.getByRole("heading", { level: 1, name: lexisModules[11].title }).waitFor();
  assert.equal(new URL(page.url()).hash, "#/lexis/set-12");
  await page.locator("[data-do=start]").click();
  const first = lexicalQuestions(lexisModules[11])[0];
  await page.locator('[data-answer="0"]').nth(first.options.indexOf(first.answer)).check();
  await page.reload();
  await page.locator('[data-answer="0"]:checked').waitFor();
  assert.equal(await page.locator('[data-answer="0"]:checked').inputValue(), first.answer);

  await open("dictation");
  assert.equal(await page.locator("[data-week] option").count(), 26);
  assert.equal(await page.locator("[data-advanced] option").count(), 12);
  assert.equal(await page.locator("[data-corpus] option").count(), 4);
  await page.locator("[data-advanced]").selectOption("38");
  await page.locator("[data-dict=open-advanced]").click();
  await page.getByRole("heading", { name: lexisModules[11].title }).waitFor();
  await page.locator("[data-dict=start]").click();
  await page.locator("[data-dict=play]").click();
  await page.getByText("已播放 1 次").waitFor();
  assert.ok(await page.evaluate(() => window.inputSmokeAudio.src.endsWith("/word-11-0.mp3")));

  await page.locator("[data-dict=catalog]").click();
  await page.locator("[data-corpus]").selectOption("39");
  await page.locator("[data-dict=open-corpus]").click();
  await page.locator("[data-dict=start]").click();
  for (const [i, card] of dictationCards(39).entries()) {
    await page.locator("[data-dict=play]").click();
    await page.getByText("已播放 1 次").waitFor();
    if (i === 1) {
      await page.locator("[data-dict=play]").click();
      await page.getByText("已播放 2 次").waitFor();
    }
    await page.locator("[data-spelling]").fill(i ? card.term : "criterion");
    await page.locator("[data-dict=grade]").click();
    if (!i) await page.getByText("漏写复数", { exact: true }).waitFor();
    await page.locator("[data-dict=next]").click();
  }
  const summary = page.locator(".il-result");
  await summary.waitFor();
  assert.match(await summary.textContent(), /重听后正确 1 项.*错词 1 项.*共重听 1 次/);
  await page.locator("[data-dict=wrong]").click();
  await page.getByText("第 1 / 1 项").waitFor();
  await page.reload();
  await page.getByText("第 1 / 1 项").waitFor();
  const retry = await page.evaluate(async () => {
    const { getState } = await import("/sync.js");
    return Object.values(getState().attempts).find(a => a.labWeek === 39 && !a.completed).sequence;
  });
  assert.deepEqual(retry, [0]);
}
