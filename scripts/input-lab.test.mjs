import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright-core";
import { listeningSets } from "../public/input-listening.js";
import { listeningScripts } from "../public/mock-listening.js";
import { listeningQuestions } from "../public/mock-listening-questions.js";
import { tedSentences } from "../public/ted-segments.js";
import { lexisModules } from "../public/input-lexis.js";
import { gradeInput, lexicalQuestions } from "../public/input-lab.js";
import { dictationCards, dictationVerdict } from "../public/input-dictation.js";
const publicRoot = fileURLToPath(new URL("../public/", import.meta.url));
test("dictation recognises plural errors and accepts the compound spelling for waste paper", () => {
  assert.equal(dictationVerdict("shelves", "shelf", 1).type, "漏写复数");
  assert.equal(dictationVerdict("equipment", "equipments", 1).type, "多写复数");
  assert.equal(dictationVerdict("waste paper", "wastepaper", 2).type, "重听后正确");
  assert.equal(dictationVerdict("waste paper", "waist paper", 1).right, false);
  assert.equal(dictationVerdict("recycle waste paper", "recycle wastepaper", 1).right, false);
  assert.equal(dictationVerdict("lecture theatre", "lecture theater", 1).right, true);
});
test("280 listening questions cover five sets per IELTS Part and eight TED talks with measured sentence cues", async () => {
  assert.equal(listeningSets.length, 28);
  assert.equal(new Set(listeningSets.map(s => s.id)).size, 28);
  assert.equal(listeningSets.flatMap(s => s.questions).length, 280);
  assert.equal(listeningSets.filter(s => s.ted).length, 8);
  assert.ok(new Set(listeningSets.map(s => s.minutes)).size >= 3);
  for (const part of [1, 2, 3, 4])
    assert.equal(listeningSets.filter(s => s.part === part).length, 5);
  const marks = JSON.parse(
    await readFile(path.join(publicRoot, "input-audio/marks.json")),
  );
  const ieltsSentences = JSON.parse(await readFile(path.join(publicRoot, "input-audio/sentence-marks.json")));
  assert.deepEqual(Object.keys(ieltsSentences).sort(), listeningSets.filter(s => !s.ted).map(s => s.id).sort());
  assert.deepEqual(Object.keys(marks).sort(), listeningSets.map(s => s.id).sort());
  const tracks = new Set();
  for (const set of listeningSets) {
    assert.equal(set.questions.length, 10);
    const { duration, marks: starts } = marks[set.id];
    assert.equal(starts.length, set.turns.length);
    assert.equal(starts[0], 0);
    assert.ok(duration > 120, set.id);
    assert.ok(Number.isInteger(set.minutes) && set.minutes > duration / 60 && set.minutes <= 20, set.id);
    assert.ok(starts.every((s, i) => Number.isFinite(s) && s < duration && (!i || s > starts[i - 1])));
    const rows = set.ted ? marks[set.id].sentenceMarks : ieltsSentences[set.id];
    assert.equal(rows.length, set.turns.length, set.id);
    for (const [turn, row] of rows.entries()) {
      assert.equal(row.length, tedSentences(set.turns[turn][1]).length, set.id + " sentence count");
      assert.equal(row[0], starts[turn], set.id + " turn start");
      assert.ok(row.every((t, i) => Number.isFinite(t) && t < (starts[turn + 1] ?? duration) &&
        (i === 0 || t > row[i - 1])), set.id + " cue bounds");
    }
    const url = set.audioUrl || "/input-audio/" + set.id + ".mp3";
    tracks.add(url);
    const { size } = await stat(path.join(publicRoot, url));
    if (url.startsWith("/audio/")) {
      // Shared mock tracks use 32 kbps CBR plus MP3 metadata and final-frame padding.
      assert.ok(Math.abs(size - duration * 4000) < 1024, set.id);
    } else {
      assert.ok(size > 600000, set.id);
    }
    let lastTurn = -1;
    for (const q of set.questions) {
      assert.ok(Number.isInteger(q.turn) && set.turns[q.turn]?.[1]);
      assert.ok(q.turn >= lastTurn, set.id + " answer order");
      lastTurn = q.turn;
      assert.match(q.explanation, /[\u3400-\u9fff]/u);
      assert.ok(gradeInput(q, q.answer.toUpperCase()));
      if (q.limit) {
        const accepted = [q.answer, ...(q.alternatives || [])];
        for (const answer of accepted) {
          assert.ok(answer.split(/\s+/).length <= q.limit && gradeInput(q, answer), set.id + " accepted answer " + answer);
        }
        const turn = set.turns[q.turn][1].toLowerCase();
        assert.ok(accepted.some(answer => turn.includes(answer.toLowerCase())), set.id + " evidence for " + q.prompt);
        assert.equal(gradeInput(q, "extra ".repeat(q.limit) + q.answer), false);
      } else assert.ok(q.options.includes(q.answer));
    }
  }
  assert.equal(tracks.size, listeningSets.length);
});

test("the eight added IELTS sets use the recordings, scripts and answer keys from their mock exams", async () => {
  const manifest = JSON.parse(await readFile(path.join(publicRoot, "audio/manifest.json")));
  for (const [i, set] of listeningSets.slice(16, 24).entries()) {
    const script = listeningScripts[i][1];
    assert.equal(set.turns.map(([, line]) => line).join("\n\n"), script);
    assert.equal(set.audioUrl, "/audio/" + manifest[script]);
    for (const [j, question] of set.questions.entries()) {
      const original = listeningQuestions[i][j];
      assert.equal(question.prompt, original.prompt);
      assert.equal(question.explanation, original.explanation);
      assert.equal(question.answer, original.answer);
      assert.deepEqual(question.alternatives || [], original.alternatives || []);
      assert.deepEqual(question.options, original.choices);
    }
  }
});

test("original listening sets, timing and lexical modules retain their contents and ordering", async () => {
  const digest = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
  const originalContent = listeningSets.map(({ minutes, ...content }) => content);
  const original = originalContent.slice(0, 4);
  const timing = JSON.parse(await readFile(path.join(publicRoot, "input-audio/marks.json")));
  const originalEight = originalContent.slice(0, 8);
  assert.equal(digest(originalEight), "ec8e2035b410bd480b605fdaf48c8c38e89255b88efa49ef8bec78187daf94f2");
  assert.equal(digest(Object.fromEntries(originalEight.map(s => [s.id, timing[s.id]]))),
    "c85bc78ff7d76538d669324be872b2a0b9324d1270ca99d69bc338a1e8161b82");
  assert.equal(digest(original), "8be6a8fcf2522e8d3580ef70777bade3a712bd1e2da6bcca06bd56efea600f40");
  assert.equal(digest(Object.fromEntries(original.map(s => [s.id, timing[s.id]]))),
    "492af0e908509ab63bfeb595245f826f284ceb4d2d74b3dcf06ca539baa50daf");
  assert.equal(digest(lexisModules.slice(0, 6)), "e6e1099a01191833c3428fb8741987b371d2e4676d10adea623fb68533ecd6ca");
});

test("120 lexical targets and 48 corpus traps have answer keys, examples and local audio", async () => {
  assert.equal(lexisModules.length, 12);
  assert.equal(new Set(lexisModules.flatMap(m => m.terms.map(t => t.term.toLowerCase()))).size, 120);
  for (const module of lexisModules) {
    assert.equal(module.terms.length, 10);
    assert.ok(module.productionExample.length > 90);
    for (const t of module.terms) {
      assert.equal(t.gap.split("____").length, 2);
      assert.equal(t.example, t.gap.replace("____", t.answer));
      assert.ok(t.nuance && t.gloss && t.definition && t.stem);
    }
  }
  const manifest = JSON.parse(
    await readFile(path.join(publicRoot, "audio/manifest.json")),
  );
  const totals = [0, 0, 0], traps = [], trapUrls = new Set(), trapKeys = new Set();
  for (let w = 1; w <= 42; w++) {
    const section = w <= 26 ? 0 : w <= 38 ? 1 : 2;
    for (let day = 1; day <= (section === 0 ? 6 : 1); day++) {
      const cards = dictationCards(w, day);
      assert.equal(cards.length, [6, 10, 12][section]);
      for (const [i, card] of cards.entries()) {
        assert.ok(card.reviewKey && card.example && card.gloss, card.term);
        if (section === 1) {
          assert.equal(card.term, lexisModules[w - 27].terms[i].term);
          assert.equal(card.reviewKey, "input-lexis:" + card.term);
          assert.equal(card.url, "/input-audio/word-" + (w - 27) + "-" + i + ".mp3");
        }
        if (section === 2) {
          traps.push(card.term.toLowerCase());
          trapKeys.add(card.reviewKey);
          trapUrls.add(card.url || manifest[card.term]);
        }
        const file = card.url
          ? path.join(publicRoot, card.url)
          : path.join(publicRoot, "audio", manifest[card.term]);
        assert.ok((await stat(file)).size > 1100, card.term);
        totals[section]++;
      }
    }
  }
  assert.deepEqual(totals, [936, 120, 48]);
  assert.deepEqual([new Set(traps).size, trapKeys.size, trapUrls.size], [48, 48, 48]);
  assert.equal(
    dictationVerdict("transferable skills", "transferable skill", 1).type,
    "漏写复数",
  );
  assert.equal(
    dictationVerdict("allocate resources", "allocate resource", 2).replayed,
    true,
  );
  assert.equal(
    dictationVerdict("policy compliance", "policy complience", 1).type,
    "拼写或词形",
  );
});
const browserPath =
  process.env.BROWSER_PATH ||
  [
    process.env.PROGRAMFILES &&
      path.join(
        process.env.PROGRAMFILES,
        "Google/Chrome/Application/chrome.exe",
      ),
    process.env["PROGRAMFILES(X86)"] &&
      path.join(
        process.env["PROGRAMFILES(X86)"],
        "Microsoft/Edge/Application/msedge.exe",
      ),
    "/usr/bin/chromium",
  ].find((p) => p && existsSync(p));
test(
  "real browser plays locked test audio, resumes on refresh, reviews evidence, completes vocabulary and transfers a revision card",
  { skip: !browserPath, timeout: 55000 },
  async () => {
    // Isolate the test from production accounts. Audio, curriculum modules and player are served without alteration.
    const fixture =
      '<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="app"></main><script type="module">import {mountInputLab} from "/input-lab.js";import {initSync} from "/sync.js";await initSync();const p=new URLSearchParams(location.search);mountInputLab(document.querySelector("main"),{mode:p.get("mode"),week:p.get("week")});</script></body></html>';
    const server = createServer(async (req, res) => {
      const url = new URL(req.url, "http://local.invalid");
      if (url.pathname === "/") {
        res.end(fixture);
        return;
      }
      if (url.pathname === "/api/session") {
        res.setHeader("Content-Type", "application/json");
        res.end('{"authenticated":false}');
        return;
      }
      const file = path.resolve(publicRoot, "." + url.pathname);
      if (!file.startsWith(path.resolve(publicRoot) + path.sep)) {
        res.writeHead(403).end();
        return;
      }
      try {
        const bytes = await readFile(file);
        res.setHeader(
          "Content-Type",
          {
            ".js": "text/javascript",
            ".json": "application/json",
            ".css": "text/css",
            ".mp3": "audio/mpeg",
          }[path.extname(file)] || "text/plain",
        );
        res.end(bytes);
      } catch {
        res.writeHead(404).end();
      }
    });
    await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
    const base = "http://127.0.0.1:" + server.address().port;
    let browser;
    try {
      browser = await chromium.launch({
        executablePath: browserPath,
        headless: true,
      });
      const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      // Listen to real browser media events; speeding the test by seeking uses no learner-facing control.
      await p.addInitScript(() => {
        const Native = window.Audio;
        window.Audio = class extends Native {
          constructor(...args) {
            super(...args);
            window.lastAudio = this;
          }
        };
      });
      await p.goto(base + "/?mode=listening&week=19");
      await p.locator("[data-do=start]").click();
      assert.equal(await p.locator("[data-q]").count(), 10);
      assert.equal(await p.locator("audio[controls]").count(), 0);
      assert.equal(await p.locator("[data-evidence]").count(), 0);
      await p.locator("[data-do=listen]").click();
      await p.waitForFunction(() => window.lastAudio?.currentTime > 0.45);
      await p.locator("[data-do=listen]").click();
      await p.reload();
      await p.locator("[data-do=listen]").click();
      await p.waitForFunction(() => window.lastAudio?.currentTime > 0.5);
      await p.evaluate(() => {
        window.lastAudio.currentTime = window.lastAudio.duration - 0.16;
      });
      await p.getByText("已播放一次").waitFor();
      const set = listeningSets[2];
      for (let i = 0; i < 10; i++) {
        const q = set.questions[i],
          el = p.locator('[data-answer="' + i + '"]');
        if (q.options) {
          await el.nth(q.options.indexOf(q.answer)).check();
        } else {
          await el.fill(i === 4 ? "the extra " + q.answer : q.answer);
        }
      }
      await p.locator("[data-do=submit]").click();
      await p.getByText("9 / 10", { exact: true }).waitFor();
      await p.locator('[data-evidence="4"]').click();
      await p.locator('[data-excerpt="4"] blockquote').waitFor();
      const desired = JSON.parse(
        await readFile(path.join(publicRoot, "input-audio/marks.json")),
      ).commuter.marks[set.questions[4].turn];
      await p.waitForFunction(
        (expected) =>
          window.lastAudio?.currentTime >= expected && !window.lastAudio.paused,
        desired,
      );
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
        true,
      );
      await p.goto(base + "/?mode=lexis&week=7");
      await p.locator("[data-do=start]").click();
      const qs = lexicalQuestions(lexisModules[0]);
      for (let i = 0; i < 10; i++) {
        const q = qs[i],
          el = p.locator('[data-answer="' + i + '"]');
        if (q.options) await el.nth(q.options.indexOf(q.answer)).check();
        else await el.fill(i === 1 ? "wrong" : q.answer);
      }
      await p
        .locator("[data-writing]")
        .fill(
          "The confounding variable deserves attention. A tentative conclusion would be more appropriate.",
        );
      await p.locator("[data-do=submit]").click();
      await p.getByText("9 / 10", { exact: true }).waitFor();
      const result = await p.evaluate(async () => {
        const s = (await import("/sync.js")).getState();
        return {
          count: Object.keys(s.review).length,
          lexicalCount: Object.keys(s.review).filter((k) =>
            k.startsWith("input-lexis:"),
          ).length,
          listeningMistakes: Object.values(s.review)
            .filter((v) => v.labRoute === "listening/19")
            .map((v) => [v.category, v.labQuestion]),
          review: s.review["input-lexis:selection bias"],
          labs: Object.values(s.attempts).map((a) => [
            a.labArea,
            a.labRoute,
            a.completed,
          ]),
        };
      });
      assert.equal(result.count, 11);
      assert.equal(result.lexicalCount, 10);
      assert.deepEqual(result.listeningMistakes, [["答词超限", 4]]);
      assert.equal(result.review.tiers["看得懂"], "learning");
      assert.ok(result.review.due);
      assert.deepEqual(result.labs, [
        ["listening", "listening/19", true],
        ["lexis", "lexis/7", true],
      ]);
      await p.reload();
      await p.getByText("9 / 10", { exact: true }).waitFor();
      await p.locator("[data-do=again]").click();
      assert.equal(await p.locator(".il-result").count(), 0);
      await p.goto(base + "/?mode=dictation&week=27");
      await p.locator("[data-dict=start]").click();
      assert.equal(
        await p.getByText("confounding variable", { exact: true }).count(),
        0,
      );
      await p.locator("[data-dict=play]").click();
      await p.getByText("已播放 1 次").waitFor();
      await p.locator("[data-dict=play]").click();
      await p.getByText("已播放 2 次").waitFor();
      await p.locator("[data-spelling]").fill("confoundng variable");
      await p.locator("[data-dict=grade]").click();
      await p.getByText("拼写或词形", { exact: true }).waitFor();
      await p.locator("[data-correction]").fill("confounding variable");
      await p.locator("[data-dict=correct]").click();
      await p.getByText(/订正正确/).waitFor();
      await p.locator("[data-dict=next]").click();
      await p.reload();
      await p.getByText("第 2 / 10 项").waitFor();
      const recorded = await p.evaluate(async () => {
        const state = (await import("/sync.js")).getState();
        const a = Object.values(state.attempts).find(
          (x) => x.labArea === "dictation",
        );
        return {
          first: a.words[0],
          card: state.review["input-lexis:confounding variable"],
        };
      });
      assert.equal(recorded.first.plays, 2);
      assert.equal(recorded.first.correction, "confounding variable");
      assert.equal(recorded.first.right, false);
      assert.equal(recorded.card.tiers["听得出"], "learning");
    } finally {
      await browser?.close();
      await new Promise((ok) => server.close(ok));
    }
  },
);
