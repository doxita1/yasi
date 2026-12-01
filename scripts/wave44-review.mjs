import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { SYNONYM_GROUPS, SYNONYM_TOPICS } from "../public/synonyms-data.js";
import { THEME_LABELS } from "../public/theme.js";
import { panelContrast } from "./browser-contrast.mjs";
import { runBrowserVerification } from "./exam-level-browser.mjs";
import { applyAppearance } from "./wave23-review.mjs";

const shots = new URL("../.local/wave44-shots/", import.meta.url);
const desktop = { width: 1440, height: 960 };
const mobile = { width: 390, height: 844 };
const groups = new Map(SYNONYM_GROUPS.map(group => [group.id, group]));
const minimums = new Map();
const field = "[data-syn-query]";
const board = "[data-syn-board]";
const summary = "[data-syn-summary]";
const card = id => '[data-syn-card="' + id + '"]';
const action = name => '[data-syn-action="' + name + '"]';
const side = (name, id) => '[data-syn-side="' + name + '"]' + (id ? '[data-syn-id="' + id + '"]' : "");
const tab = name => '[data-syn-tab="' + name + '"]';
const rowIds = locator => locator.evaluateAll(rows => rows.map(row => row.dataset.synId));

async function state(page) {
  return page.evaluate(async () => {
    const { attempts, review } = (await import("/sync.js")).getState();
    return {
      runs: Object.entries(attempts).filter(([k]) => /^synonyms:\d+$/.test(k)),
      best: attempts["synonyms:best"], review,
    };
  });
}

async function theme(page, name) {
  await applyAppearance(page, { theme: name });
  const root = page.locator("html");
  assert.equal(await root.getAttribute("data-theme"), name);
  if (name.startsWith("miku")) {
    assert.equal(await root.getAttribute("data-wallpaper-mode"), "ambient");
    assert.equal(await root.getAttribute("data-wallpaper"), "miku-stage");
  }
}

async function checkLayout(page) {
  const { viewport, content } = await page.evaluate(() => ({
    viewport: innerWidth, content: document.documentElement.scrollWidth,
  }));
  assert.equal(viewport, page.viewportSize().width, "Viewport zoom");
  assert.equal(content, viewport, "Horizontal overflow on " + page.url());
}

async function capture(page, name, anchor) {
  await page.mouse.move(0, 0);
  await page.evaluate(async selector => {
    await document.fonts.ready;
    const el = selector && document.querySelector(selector);
    const bottom = el?.getBoundingClientRect().bottom + scrollY;
    const top = el ? Math.min(el.getBoundingClientRect().top + scrollY - 78, bottom - innerHeight + 28) : 0;
    scrollTo({ top: Math.max(0, top), behavior: "instant" });
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, anchor);
  const png = await page.screenshot({
    path: fileURLToPath(new URL(name + ".png", shots)), animations: "disabled", caret: "hide",
  });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1440, 960]);
}

async function contrast(page, selectors) {
  for (const name of Object.keys(THEME_LABELS)) {
    await theme(page, name);
    await checkLayout(page);
    for (const selector of selectors) {
      const { lowest, tested, label } = await panelContrast(page, selector);
      assert.ok(tested, "No text sampled in " + selector);
      assert.ok(lowest >= 4.5, [name, selector, label, lowest.toFixed(2) + ":1"].join(" · "));
      minimums.set(name, Math.min(lowest, minimums.get(name) ?? 21));
    }
    const nativeControl = selectors.includes(".syn-filters") ? field :
      selectors.includes(".syn-setup") ? "[data-syn-match-topic]" : "";
    if (nativeControl) {
      // Native form controls paint their value and placeholder internally.
      // Sample the rendered surface, including any ambient backdrop.
      const input = page.locator(nativeControl);
      const pixels = await input.screenshot({
        caret: "hide", style: nativeControl + ", " + nativeControl + "::placeholder { -webkit-text-fill-color: transparent !important; }",
      });
      const ratios = await input.evaluate(async (el, base64) => {
        const img = new Image();
        img.src = "data:image/png;base64," + base64;
        await img.decode();
        const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, 120, 30);
        const background = [...ctx.getImageData(18, 15, 1, 1).data].slice(0, 3);
        function luminance(rgb) {
          return rgb.reduce((sum, c, i) => {
            const s = c / 255;
            return sum + [.2126, .7152, .0722][i] * (s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4);
          }, 0);
        }
        const styles = [getComputedStyle(el)];
        if (el.hasAttribute("placeholder")) styles.push(getComputedStyle(el, "::placeholder"));
        return styles.map(style => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = style.color;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data;
          const opacity = alpha / 255 * Number(style.opacity);
          const ink = [r, g, b].map((c, i) => c * opacity + background[i] * (1 - opacity));
          const a = luminance(ink), bkg = luminance(background);
          return (Math.max(a, bkg) + .05) / (Math.min(a, bkg) + .05);
        });
      }, pixels.toString("base64"));
      assert.ok(Math.min(...ratios) >= 4.5, [name, nativeControl, ratios.join(", ")].join(" · "));
      minimums.set(name, Math.min(minimums.get(name), ...ratios));
    }
  }
}

async function checkGlobalSearch(page, group) {
  await page.keyboard.press("Control+k");
  const query = page.locator("dialog[open] [data-study-query]");
  await query.fill("同义替换");
  await page.locator('[role=option][href="#/synonyms"]').waitFor();
  await query.fill(group.stem);
  await page.locator('[role=option][href="#/synonyms/' + group.id + '"]').click();
  await page.locator(card(group.id)).waitFor();
  assert.equal(await page.locator(field).inputValue(), group.stem);
}

function csvRows(text) {
  const rows = [];
  let cells = [], value = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && char === ",") {
      cells.push(value);
      value = "";
    } else if (!quoted && char === "\r" && text[i + 1] === "\n") {
      rows.push([...cells, value]);
      cells = [];
      value = "";
      i++;
    } else value += char;
  }
  assert.equal(quoted, false, "Unclosed CSV quote");
  if (cells.length || value) rows.push([...cells, value]);
  return rows;
}

async function exportCsv(page, expected) {
  const pending = page.waitForEvent("download");
  await page.locator(action("export")).click();
  const download = await pending;
  assert.match(download.suggestedFilename(), /\.csv$/u);
  assert.equal(await download.failure(), null);
  const bytes = await readFile(await download.path());
  assert.deepEqual([...bytes.subarray(0, 3)], [239, 187, 191]);
  const csv = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const [header, ...rows] = csvRows(csv);
  assert.deepEqual(header, ["题干常见词", "原文 / 高分替换", "中文释义", "考试提示", "话题", "技能"]);
  assert.equal(rows.length, expected.length, "CSV must contain every filtered row");
  for (const group of expected) {
    const row = rows.find(cols => cols.includes(group.stem));
    assert.ok(row, "Missing CSV row for " + group.stem);
    assert.equal(row.length, header.length);
    for (const value of [group.zh, group.topic, group.note]) assert.ok(row.includes(value), value);
    for (const phrase of group.paraphrases) assert.ok(row.some(col => col.includes(phrase)), phrase);
  }
}

async function checkAtlas(page, group) {
  const query = page.locator(field);
  const entry = page.locator(card(group.id));
  await query.fill("");
  for (const topic of SYNONYM_TOPICS) {
    const pill = page.locator('[data-syn-topic="' + topic + '"]');
    assert.match(await pill.innerText(), /\b20\b/u);
  }
  await page.locator('[data-syn-topic="' + group.topic + '"]').click();
  const skill = group.skills[0];
  await page.locator('[data-syn-skill="' + skill + '"]').click();
  for (const text of [group.stem.toUpperCase(), group.paraphrases[0], group.zh, group.note]) {
    await query.fill(text);
    await entry.waitFor();
    const visible = await page.locator("[data-syn-card]").evaluateAll(cards => cards.map(el => el.dataset.synCard));
    assert.ok(visible.every(id => groups.get(id).topic === group.topic && groups.get(id).skills.includes(skill)));
  }
  await query.fill("no such paraphrase xqz");
  assert.equal(await page.locator("[data-syn-card]").count(), 0);
  for (const pill of await page.locator("[data-syn-topic]").all()) assert.match(await pill.innerText(), /\b0\b/);
  await query.fill(group.stem);
  await entry.locator(action("copy")).click();
  await entry.getByRole("button", { name: "已复制" }).waitFor();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  for (const value of [group.stem, ...group.paraphrases]) assert.ok(copied.includes(value), "Clipboard lacks " + value);
  await entry.locator(action("save")).click();
  assert.ok((await state(page)).review["synonyms:" + group.id], "Atlas save did not persist");
  const words = group.stem.toLowerCase().split(/\s+/);
  const matching = SYNONYM_GROUPS.filter(g => g.topic === group.topic && g.skills.includes(skill) &&
    words.every(word => [g.stem, ...g.paraphrases, g.zh, g.note].some(value => value.toLowerCase().includes(word))));
  await exportCsv(page, matching);
  await checkLayout(page);
}

async function start(page, mode, topic) {
  await page.locator(tab("match")).click();
  const topicSelect = page.locator("[data-syn-match-topic]");
  await topicSelect.waitFor();
  await topicSelect.selectOption(topic ? { label: topic } : { index: 0 });
  await page.locator('[data-syn-mode="' + mode + '"]').click();
  await page.locator(action("start")).click();
  await page.locator(board).waitFor();
  await checkLayout(page);
}

async function inspectBoard(page, topic) {
  const left = await rowIds(page.locator(side("left")));
  const right = await rowIds(page.locator(side("right")));
  assert.equal(new Set(left).size, 6);
  assert.equal(left.length, 6);
  assert.deepEqual([...left].sort(), [...right].sort());
  for (const id of left) {
    const group = groups.get(id);
    if (topic) assert.equal(group.topic, topic);
    assert.ok((await page.locator(side("left", id)).innerText()).includes(group.stem));
    const answer = await page.locator(side("right", id)).innerText();
    assert.ok(group.paraphrases.some(phrase => answer.includes(phrase)), id + " mismatched answer");
  }
  return left;
}

async function pair(page, id, right = id, keyboard = false) {
  const l = page.locator(side("left", id)), r = page.locator(side("right", right));
  if (keyboard) {
    await l.focus();
    await l.press("Enter");
    await r.focus();
    await r.press("Space");
  } else if (page.viewportSize().width === mobile.width) {
    await l.tap();
    await r.tap();
  } else {
    await l.click();
    await r.click();
  }
}

async function checkNotebooks(page, base, ids) {
  await page.goto(base + "/#/review");
  await page.locator("[data-filter=all]").click();
  for (const id of ids) {
    const entry = page.locator('[data-key="synonyms:' + id + '"]');
    assert.ok((await entry.innerText()).includes(groups.get(id).stem));
  }
  await page.locator('[data-key="synonyms:' + ids[0] + '"]').click();
  await page.locator('#main a[href="#/synonyms/' + ids[0] + '"]').click();
  await page.locator(card(ids[0])).waitFor();
  await page.goto(base + "/#/mistakes");
  for (const id of ids) {
    const entry = page.locator("[data-mistake-key]").filter({ has: page.locator('a.mistakeSource[href="#/synonyms/' + id + '"]') });
    assert.ok((await entry.innerText()).includes(groups.get(id).stem));
  }
  await page.locator('a.mistakeSource[href="#/synonyms/' + ids[1] + '"]').click();
  assert.equal(await page.locator(field).inputValue(), groups.get(ids[1]).stem);
}

async function checkTimedRound(page, base, saved, screenshots) {
  const prior = await state(page);
  await start(page, "timed", saved.topic);
  const ids = await inspectBoard(page, saved.topic);
  const miss = ids.find(id => !prior.review["synonyms:" + id]);
  assert.ok(miss, "Need a new missed group to verify batch save");
  // The second round on each device also exercises a group previously marked
  // mastered elsewhere, with a personal note that the next review must retain.
  const mastered = prior.runs.length === 1;
  if (mastered) await page.evaluate(async group => {
    const { saveReview } = await import("/sync.js");
    saveReview("synonyms:" + group.id, {
      word: group.stem, meaning: group.zh, labRoute: "synonyms/" + group.id,
      tiers: { 掌握: "practised" }, streak: 2, lastQuickGrade: "hit", note: "复习时朗读这一组。",
    });
  }, groups.get(miss));
  const distractor = ids.find(id => id !== miss);
  await pair(page, miss, distractor);
  await page.locator(side("left", miss) + '[data-state="wrong"]').waitFor();
  await pair(page, miss, miss, true);
  await page.locator(side("left", miss) + '[data-state="matched"]').waitFor();
  assert.match(await page.locator("[data-syn-combo]").innerText(), /×1\b/);
  if (screenshots) {
    for (const name of ["miku", "miku-night"]) {
      await theme(page, name);
      await capture(page, "synonyms-match-" + name, ".syn-arena");
    }
    await theme(page, "paper");
  }
  for (const id of ids.filter(id => id !== miss)) await pair(page, id);
  await page.locator(side("left", miss)).waitFor({ state: "detached" });
  const next = await inspectBoard(page, saved.topic);
  assert.ok(next.every(id => !ids.includes(id)), "Second board repeated a first-board group");
  await page.locator(action("finish")).click();
  await page.locator(summary).waitFor();
  const result = await state(page);
  const fresh = result.runs.filter(([k]) => !prior.runs.some(([previous]) => previous === k));
  assert.equal(fresh.length, 1);
  const [key, run] = fresh[0];
  assert.equal(run.mode, "timed");
  assert.equal(run.correct, 6);
  assert.equal(run.tries, 7);
  assert.equal(run.bestCombo, 6);
  assert.equal(run.accuracy, 86);
  assert.deepEqual(run.missedIds, [miss]);
  assert.ok(result.best.timed);
  const text = await page.locator(summary).innerText();
  assert.match(text, /86\s*%/u);
  assert.ok(text.includes(groups.get(miss).stem));
  await checkLayout(page);
  if (screenshots) {
    await capture(page, "synonyms-summary-paper", summary);
    await contrast(page, [summary]);
    await theme(page, "paper");
  }
  await page.locator(action("save-missed")).click();
  const savedMiss = (await state(page)).review["synonyms:" + miss];
  assert.ok(savedMiss, "Missed group absent from review");
  if (mastered) {
    assert.equal(savedMiss.streak, 0);
    assert.equal(savedMiss.tiers.掌握, "learning");
    assert.equal(savedMiss.lastQuickGrade, null);
    assert.equal(savedMiss.note, "复习时朗读这一组。");
  }
  await checkNotebooks(page, base, [saved.id, miss]);
  return { key, missed: miss };
}

async function practiceRound(page, base) {
  await page.goto(base + "/#/synonyms");
  await start(page, "practice");
  const firstBoard = await inspectBoard(page);
  const left = page.locator(side("left", firstBoard[0]));
  const right = page.locator(side("right", firstBoard[0]));
  await left.focus();
  const digit = await left.getAttribute("aria-keyshortcuts"), letter = await right.getAttribute("aria-keyshortcuts");
  assert.match(digit, /^[1-6]$/);
  assert.match(letter, /^[A-F]$/);
  // Selecting the right side first is valid for both physical key shortcuts and taps.
  await page.keyboard.press(letter);
  await page.keyboard.press(digit);
  await page.locator(side("left", firstBoard[0]) + '[data-state="matched"]').waitFor();
  await contrast(page, [".syn-hero", ".syn-arena"]);
  for (const id of firstBoard.slice(1)) await pair(page, id);
  await page.locator(side("left", firstBoard[0])).waitFor({ state: "detached" });
  const secondBoard = await inspectBoard(page);
  assert.ok(secondBoard.every(id => !firstBoard.includes(id)), "12-group practice repeated a group");
  for (const id of secondBoard) await pair(page, id);
  await page.locator(summary).waitFor();
  const result = await state(page);
  const run = result.runs.map(([, value]) => value).find(value => value.mode === "practice");
  assert.ok(run);
  assert.equal(run.correct, 12);
  assert.equal(run.tries, 12);
  assert.equal(run.bestCombo, 12);
  assert.equal(run.accuracy, 100);
  assert.ok(result.best.practice);
}

async function verifyClock(page, base) {
  // The real app owns the deadline. Jump the browser clock across it to test
  // a backgrounded tab that misses most of its timer ticks.
  await page.goto("about:blank");
  await page.clock.install();
  await page.goto(base + "/#/synonyms");
  await start(page, "timed");
  await page.clock.fastForward(58000);
  assert.ok(await page.locator(board).isVisible(), "Timer expired before 60 seconds");
  await page.clock.fastForward(2200);
  await page.locator(summary).waitFor();
  const before = (await state(page)).runs.length;
  await page.clock.fastForward(5000);
  assert.equal((await state(page)).runs.length, before, "Timer finalized the round twice");
  await page.reload();
  await start(page, "timed");
  await page.goto(base + "/#/review");
  await page.locator("[data-filter=all]").waitFor();
  await page.clock.fastForward(61000);
  assert.equal((await state(page)).runs.length, before, "Abandoned route still submitted a round");
}

await mkdir(shots, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const errors = [];
  for (const viewport of [desktop, mobile]) {
    const touch = viewport === mobile;
    const context = await browser.newContext({
      viewport, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch, reducedMotion: "reduce",
      permissions: ["clipboard-read", "clipboard-write"],
    });
    try {
      if (touch) await context.addCookies([{ name: "yasi-preview", value: "b", url: base }]);
      const page = await context.newPage();
      page.setDefaultTimeout(7000);
      page.on("pageerror", error => errors.push(error.message));
      const go = () => page.goto(base + "/#/synonyms");
      await go();
      await page.locator(field).waitFor();
      await theme(page, "paper");
      if (!touch) {
        await capture(page, "synonyms-atlas-paper");
        await exportCsv(page, SYNONYM_GROUPS);
        const visibleId = await page.locator("[data-syn-card]").first().getAttribute("data-syn-card");
        await contrast(page, [".syn-hero", ".syn-tabs", ".syn-filters", ".syn-list-head", card(visibleId)]);
        await page.locator(tab("match")).click();
        await contrast(page, [".syn-setup"]);
        await page.locator(tab("atlas")).click();
      }
      let saved, finished;
      for (const [index, name] of ["paper", "miku", "miku-night"].entries()) {
        await go();
        await theme(page, name);
        saved = SYNONYM_GROUPS.find(g => g.topic === SYNONYM_TOPICS[index] && g.stem.includes(" "));
        await checkGlobalSearch(page, saved);
        await checkAtlas(page, saved);
        finished = await checkTimedRound(page, base, saved, !touch && index === 0);
        console.log(viewport.width + " × " + viewport.height + " · " + name + " · atlas, CSV, matching, review links OK");
      }
      if (!touch) {
        await practiceRound(page, base);
        assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
        const otherDevice = await browser.newContext({ viewport: mobile, isMobile: true, hasTouch: true });
        try {
          const otherPage = await otherDevice.newPage();
          await otherPage.goto(base + "/#/synonyms");
          await otherPage.locator(field).waitFor();
          const remote = await state(otherPage);
          assert.ok(remote.review["synonyms:" + finished.missed]);
          assert.ok(remote.runs.some(([key]) => key === finished.key));
          assert.ok(remote.best.timed && remote.best.practice);
        } finally { await otherDevice.close(); }
        await verifyClock(page, base);
      }
    } finally { await context.close(); }
  }
  assert.deepEqual(errors, []);
  assert.equal(minimums.size, 8);
  console.table(Object.fromEntries([...minimums].map(([key, value]) => [key, value.toFixed(2) + ":1"])));
});
