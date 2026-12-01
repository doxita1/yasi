// npm run build && node scripts/perf-verify.mjs [--theme=paper|...] [--ambient=miku|miku-night] [--baseline=path/to/previous/dist]
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { fixture } from "../server/test-fixture.mjs";
import { dateLabel } from "../public/calendar-date.js";
import { GUIDE_CHAPTERS } from "../public/guide-data.js";
import { placementQuestions } from "../public/placement-data.js";
import { APPEARANCE_KEY, MIKU_THEMES, THEME_LABELS } from "../public/theme.js";
import { listeningSets } from "../public/input-listening.js";
import { canonicalInputUnit } from "../public/input-routes.js";
import { speakingComparisons } from "../public/speaking-comparison.js";
import { SYNONYM_GROUPS } from "../public/synonyms-data.js";
import { objectiveSubmission } from "./mock-attempt-fixture.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const ambientTheme = process.argv.find(arg => arg.startsWith("--ambient="))?.slice("--ambient=".length);
if (ambientTheme !== undefined) assert.ok(MIKU_THEMES.has(ambientTheme), "Choose --ambient=miku or --ambient=miku-night");
const theme = ambientTheme ?? process.argv.find(arg => arg.startsWith("--theme="))?.slice("--theme=".length);
if (theme !== undefined) assert.ok(Object.hasOwn(THEME_LABELS, theme), "Unknown theme: " + theme);
const apiLatency = 200;
const mime = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json",
  svg: "image/svg+xml", webp: "image/webp", jpg: "image/jpeg", png: "image/png", mp3: "audio/mpeg" };

// Count actual D1 submissions, including middleware. A batch submits its bound statements once.
function meteredDB(db, log) {
  const bound = new WeakMap();
  return {
    prepare(sql) {
      const prepared = db.prepare(sql);
      return { bind(...args) {
        const statement = prepared.bind(...args);
        const counted = Object.fromEntries(["all", "first", "run"].map(method => [method, () => {
          log.push({ method, sql });
          return statement[method]();
        }]));
        bound.set(counted, statement);
        return counted;
      } };
    },
    batch(statements) {
      log.push({ method: "batch", size: statements.length });
      return db.batch(statements.map(statement => bound.get(statement)));
    },
  };
}

export async function serveBuiltApp(dist, { examDate, account = { id: "perf-admin", email: "doxita55@gmail.com" } } = {}) {
  const client = path.join(dist, "client");
  const { default: worker } = await import(pathToFileURL(path.join(dist, "server/index.js")).href);
  const { sql, env } = fixture();
  if (examDate) sql.prepare("INSERT INTO progress(owner,k,value) VALUES(?,?,?)")
    .run(account.id, "profile", JSON.stringify({ examDate }));
  // A real due mistake makes both review queues reachable through their normal links.
  sql.prepare("INSERT INTO progress(owner,k,value) VALUES(?,?,?)").run(account.id, "review.core:evidence",
    JSON.stringify({word: "evidence", meaning: "证据", blockId: "vocab", due: "2020-01-01T00:00:00Z",
      corePractice: {open: ["audio"], total: 1, misses: 1}}));
  sql.prepare("INSERT INTO progress(owner,k,value) VALUES(?,?,?)").run(account.id, "review.w-adapt",
    JSON.stringify({ wordbookOnly: true, bookmarked: true, note: "adapt to change" }));
  for (const skill of ["listening", "reading"]) {
    const [key, submission] = objectiveSubmission(skill, index => index % 4 !== 0);
    sql.prepare("INSERT INTO progress(owner,k,value) VALUES(?,?,?)").run(account.id, "attempt." + key, JSON.stringify(submission));
  }
  const calls = [];
  env.ASSETS = { async fetch(request) {
    const pathname = decodeURIComponent(new URL(request.url).pathname);
    const file = path.resolve(client, "." + pathname);
    if (!file.startsWith(client + path.sep)) return new Response(null, { status: 403 });
    try {
      const bytes = await readFile(file);
      return new Response(request.method === "HEAD" ? null : bytes, {
        headers: { "content-type": mime[path.extname(file).slice(1)] || "application/octet-stream",
          "content-length": String(bytes.length), "x-asset-binding": "local-fixture",
          "cache-control": "public, max-age=0, must-revalidate" },
      });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      return new Response(null, { status: 404 });
    }
  } };
  const handlers = new Set();
  async function respond(req, res) {
    try {
      const url = new URL(req.url, "http://" + req.headers.host);
      // The loopback preview supplies the Cambridge recording from disk. Use a
      // bundled audio sample so its metadata request works on a clean checkout.
      if (url.pathname === "/api/local-exam-audio/cam10-a/1/1") {
        const audio = await env.ASSETS.fetch(new Request(new URL("/input-audio/corpus-0-0.mp3", url)));
        res.writeHead(audio.status, Object.fromEntries(audio.headers));
        res.end(Buffer.from(await audio.arrayBuffer()));
        return;
      }
      const headers = new Headers(req.headers);
      let db = env.DB;
      if (url.pathname.startsWith("/api/")) {
        headers.set("oai-authenticated-user-id", account.id);
        headers.set("oai-authenticated-user-email", account.email);
        const log = [];
        calls.push({ path: url.pathname, stateHeader: headers.get("x-yasi-include-state"), log });
        db = meteredDB(db, log);
      }
      const request = new Request(url, { headers, method: req.method,
        ...(["GET", "HEAD"].includes(req.method) ? {} : { body: req, duplex: "half" }) });
      const response = await worker.fetch(request, { ...env, DB: db });
      // Consume uploads immediately. Hold the response to model the same RTT
      // even when a navigation closes the client during the simulated latency.
      if (url.pathname.startsWith("/api/")) await delay(apiLatency);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      console.error(error);
      res.writeHead(500).end();
    }
  }
  const server = http.createServer((req, res) => {
    const pending = respond(req, res).finally(() => handlers.delete(pending));
    handlers.add(pending);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  return { client, calls, base: "http://127.0.0.1:" + server.address().port, async close() {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await Promise.all(handlers);
    sql.close();
  } };
}

// Breadth-first static import discovery. Entry and HTML modulepreloads start in the same wave.
async function waterfall(client, entry, preloads) {
  const { metafile } = await build({ absWorkingDir: client, entryPoints: [entry.slice(1)],
    bundle: true, format: "esm", metafile: true, write: false });
  const depths = new Map([entry, ...preloads].map(file => [file.slice(1), 1]));
  for (const [file, depth] of depths) {
    for (const dep of metafile.inputs[file].imports) {
      if (dep.kind === "import-statement" && !depths.has(dep.path)) depths.set(dep.path, depth + 1);
    }
  }
  return Math.max(...depths.values());
}

// Start at the link click and cross a frame boundary with route-specific content visible.
// On cached revisits the selector requires real result rows before the timer can stop.
function observeRoutePaint({ route, selector, deepLink }) {
  window.measuredPaint = new Promise((resolve, reject) => {
    let start;
    // The Part 2 shortcut opens the exam and canonicalizes to the speaking topic.
    const destination = route.endsWith("/part2") && route.startsWith("speaking/") ? route.slice(0, -6) : route;
    function frame() {
      const main = document.querySelector("#main");
      const target = main?.dataset.route === destination && main.querySelector(selector);
      if (target?.getBoundingClientRect?.().height > 0) {
        requestAnimationFrame(() => resolve(performance.now() - start));
      } else if (performance.now() - start < 6000) requestAnimationFrame(frame);
      else reject(Error("Route failed to paint " + route + " " + selector + " (" + main?.dataset.route + "): " + main?.innerText.slice(0, 180)));
    }
    const begin = () => {
      start = performance.now();
      window.measuredRouteStart = start;
      window.measuredFrom = document.querySelector("#main")?.dataset.route;
      requestAnimationFrame(frame);
    };
    if (deepLink) {
      begin();
      location.hash = "#/" + route;
    } else document.addEventListener("click", begin, { capture: true, once: true });
  });
}

async function benchmark(browser, dist, verify) {
  const exam = new Date();
  exam.setDate(exam.getDate() + 10);
  const site = await serveBuiltApp(dist, { examDate: dateLabel(exam) });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const errors = [], requests = [], metrics = {};
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("response", response => {
    if (response.status() >= 400) errors.push(response.status() + " " + response.url());
  });
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.origin === site.base) requests.push(url.pathname);
  });
  try {
    if (theme) {
      await page.addInitScript(({ key, appearance }) => {
        if (window === window.top) localStorage.setItem(key, JSON.stringify(appearance));
      }, {
        key: APPEARANCE_KEY, appearance: MIKU_THEMES.has(theme) ?
          { theme, wallpaper: "miku-stage", wallpaperMode: "ambient" } : { theme },
      });
    }
    // Isolate loopback traffic without Playwright routing, which disables the HTTP cache.
    const network = await page.context().newCDPSession(page);
    await page.addInitScript(() => performance.setResourceTimingBufferSize(8192));
    await network.send("Network.enable");
    await network.send("Network.setBlockedURLs", { urlPatterns: [
      { urlPattern: site.base + "/*", block: false },
      { urlPattern: "http://*:*/*", block: true }, { urlPattern: "https://*:*/*", block: true },
    ] });
    await page.goto(site.base + "/#/home");
    await page.locator(".deskHeader h1").waitFor();
    if (theme) await page.locator(`html[data-theme="${theme}"]` + (MIKU_THEMES.has(theme) ?
      '[data-wallpaper="miku-stage"][data-wallpaper-mode="ambient"]' : "")).waitFor();
    await page.waitForLoadState("networkidle");
    // Include delayed empty-queue flushes or a spurious cooldown refresh in the cold counts.
    await delay(2600);
    const { styles, entries, preloads } = await page.evaluate(() => ({
      styles: Array.from(document.querySelectorAll('link[rel="stylesheet"]'), link => new URL(link.href).pathname),
      entries: Array.from(document.querySelectorAll('script[type=module][src]'), script => new URL(script.src).pathname),
      preloads: Array.from(document.querySelectorAll('link[rel="modulepreload"]'), link => new URL(link.href).pathname),
    }));
    const files = requests.filter(url => /\.(?:js|css)$/.test(url));
    metrics["Cold JS / CSS requests"] = files.filter(f => f.endsWith(".js")).length + " / " + files.filter(f => f.endsWith(".css")).length;
    const bytes = async files => (await Promise.all(files.map(f => readFile(path.join(site.client, f))))).reduce((n, data) => n + data.length, 0);
    metrics["Cold JS / CSS (decimal KB)"] = (await bytes(files.filter(f => f.endsWith(".js"))) / 1000).toFixed(3) + " / " + (await bytes(styles) / 1000).toFixed(3);
    metrics["Entry JS (decimal KB)"] = (await bytes(entries) / 1000).toFixed(3);
    metrics["JS discovery waves"] = await waterfall(site.client, entries[0], preloads);
    const session = site.calls.filter(call => call.path === "/api/session");
    const states = site.calls.filter(call => call.path === "/api/state");
    metrics["Cold session / state HTTP requests"] = session.length + " / " + states.length;
    if (verify) {
      assert.match(await page.locator("[data-exam-countdown-pill]").innerText(), /距考试 \d+ 天 · 考前冲刺期/);
      assert.equal(metrics["Cold JS / CSS requests"], "2 / 1");
      assert.equal(styles.length, 1);
      assert.match(styles[0], /^\/assets\/app-[\w-]+\.css$/);
      assert.equal(entries.length, 1);
      assert.match(entries[0], /^\/assets\/app-[\w-]+\.js$/);
      assert.deepEqual(files.filter(file => file.endsWith(".css")), styles);
      assert.deepEqual(files.filter(file => file.endsWith(".js")).sort(), [...entries, ...preloads].sort());
      assert.ok(preloads.length <= 1, "Cold navigation should need at most one shared JS chunk");
      const coldScripts = await Promise.all([...entries, ...preloads].map(file => readFile(path.join(site.client, file), "utf8")));
      assert.ok(!files.includes("/question-type-analytics.css") && coldScripts.every(js =>
        !js.includes("data-qtype-priority") && !js.includes("data-focus-scene") &&
        !js.includes("unless newcomers receive regular opportunities to observe")),
        "Question-type diagnostics, focus soundscapes and new model essays should load on first use");
      assert.ok(!files.some(file => /(?:band-calculator|part1-drill)\.css$/.test(file)) &&
        coldScripts.every(js => !js.includes("data-bc-field") && !js.includes("data-p1-answer") &&
          !js.includes("Number of chairs needed")), "Wave 47 training rooms should load on first visit");
      assert.ok(["/share-poster.css", "/grammar-cheatsheet.css"].every(file => !files.includes(file)) &&
        coldScripts.every(js => !js.includes("下载高清 PNG 海报") && !js.includes("data-grammar-pattern")),
        "Poster rendering and grammar reference cards should load on first use");
      assert.ok(!files.includes("/synonyms-studio.css") && coldScripts.every(js =>
        SYNONYM_GROUPS.every(group => !js.includes(group.note))),
        "The paraphrase bank and stylesheet should load on first use");
      assert.ok(coldScripts.every(js => !js.includes("data-coach-preset")), "Coach presets should load on first visit");
      for (const chapter of GUIDE_CHAPTERS)
        assert.ok(coldScripts.every(script => !script.includes(chapter.intro)), "Handbook content on cold home: " + chapter.id);
      for (const question of placementQuestions)
        assert.ok(coldScripts.every(script => !script.includes(question.prompt)), "Placement question on cold home: " + question.id);
      assert.ok(coldScripts.every(script => !script.includes("本轮评分分布") && !script.includes("Unknown flashcard rating")),
        "Flashcard UI and scheduling should load on first use");
      assert.ok(coldScripts.every(script => !script.includes("data-wd-words") && !script.includes("已达标 · 建议保持精炼")),
        "Writing diagnostics should load on first use");
      assert.ok(coldScripts.every(js => !js.includes("data-wc-plot") && !js.includes("data-phrase-insert")) &&
        ["/writing-charts.css", "/writing-phrases.css"].every(file => !files.includes(file)),
        "Writing charts and phrase toolbox should load on first visit");
      const coldCss = await readFile(path.join(site.client, styles[0]), "utf8");
      assert.ok(!coldCss.includes(".fc-studio") && !coldCss.includes(".syn-hero"),
        "Flashcard and paraphrase styling should stay outside the cold stylesheet");
      assert.ok(!files.includes("/placement.css"), "Placement CSS should load on first visit");
      assert.ok(!files.includes("/flashcard-studio.css"), "Flashcard CSS should load on first use");
      assert.ok(!files.includes("/listening-blind.css") && coldScripts.every(js => !js.includes("data-blind-check")),
        "Blind dictation must load on demand");
      assert.ok(!files.includes("/speaking-pro.css") && coldScripts.every(js =>
        !js.includes("data-sp-meter") && !js.includes("data-sp-shadow") &&
        Object.values(speakingComparisons).every(pair => !js.includes(pair.standard.slice(0, 32)))),
        "Speaking diagnostics, models and shadowing should load on first use");
      const builtFiles = new Set(await readdir(site.client, { recursive: true }));
      const sourceFiles = await readdir(path.join(root, "public"), { recursive: true });
      const sourceHTML = await readFile(path.join(root, "public/index.html"), "utf8");
      const sourceStyles = new Set(Array.from(sourceHTML.matchAll(/<link rel="stylesheet" href="\/([^"]+)"/g), match => match[1]));
      for (const file of sourceFiles) {
        if ((path.dirname(file) === "." && file.endsWith(".js")) || sourceStyles.has(file))
          assert.ok(!builtFiles.has(file), "Superseded source in dist/client: " + file);
        else assert.ok(builtFiles.has(file), "Missing runtime asset: " + file);
      }
      assert.equal(metrics["JS discovery waves"], 1);
      assert.deepEqual(session.map(call => call.stateHeader), ["1"]);
      assert.equal(states.length, 0);
      const sampleAudio = (await readdir(path.join(site.client, "audio"))).find(file => file.endsWith(".mp3"));
      assert.ok(sampleAudio);
      for (const [file, policy] of [
        ["/", "public, max-age=0, must-revalidate"], ["/index.html", "public, max-age=0, must-revalidate"],
        ...[...entries, ...preloads, ...styles].map(file => [file, "public, max-age=31536000, immutable"]),
        ...["/assets/mark.svg", "/assets/london.jpg", "/assets/wallpapers/oxford-library.webp", "/audio/" + sampleAudio].map(file => [file, "public, max-age=604800, stale-while-revalidate=2592000"]),
        ...["/exam-word-index.json", "/real-exams/index.json", "/audio/manifest.json", "/input-audio/marks.json",
          "/real-exams.css", "/ted-listening-player.css"].map(file => [file, "public, max-age=3600, stale-while-revalidate=86400"]),
      ]) {
        const response = await fetch(site.base + file, { method: "HEAD" });
        assert.equal(response.status, 200, file);
        assert.equal(response.headers.get("cache-control"), policy, file);
        assert.equal(response.headers.get("x-asset-binding"), "local-fixture", file);
      }
    }

    // Optional baselines may predate the guide. Measure the real, lazy first visit
    // and each chapter with the same click-to-paint budget as the rest of the app.
    const guideRoutes = verify || await page.locator('[data-nav="guide"]').count()
      ? ["guide", ...GUIDE_CHAPTERS.map(chapter => "guide/" + chapter.id)]
          .map(route => [route, verify && route === "guide/scoring" ? "[data-bc-path] li, [data-bc-path] .bcMet" :
            '[data-guide-section="' + (route.split("/")[1] || "overview") + '"] h2'])
      : [];
    const adminData = { overview: ".admBars", users: "[data-action=detail]", whitelist: "[data-form=add]", activity: "[data-results] .admRow" };
    const individuallyMeasured = new Set(["home", "guide", "placement", "report", "words", "reading", "pastpapers", "materials", "settings", "admin"]);
    const remainingNav = await page.locator(".sidebar a[data-nav]").evaluateAll(links => links.map(el => el.dataset.nav));
    const listeningRoutes = verify ? listeningSets.flatMap((_, i) => [
      ["listening", "[data-open-blind]", i > 0],
      ["transcript/listening/" + canonicalInputUnit("listening", i) + "/blind", "[data-blind-input]"],
    ]) : [];
    let routeVisits = 0;
    const budgetMisses = [];
    for (const [route, marker, cached, deepLink] of [
      ...guideRoutes,
      ...(verify || await page.locator('[data-nav="placement"]').count() ? [["placement", "[data-placement-question]"]] : []),
      ...(verify ? [["report", ".reportOverview:has([data-share-poster=report]):has([data-milestone]) [data-qtype-priority]"],
        ["plan/calculator", "[data-bc-path]"], ["dictation", 'a[href="#/dictation/part1"]'],
        ["dictation/part1", "[data-p1-answer]"]] : []),
      ["words", ".cw-feature h2"],
      ...(verify ? [
        ["words/starred/flashcards", "[data-fc-term]"],
        ["words/starred/train", ".cw-question"],
        ["words", ".cw-feature h2", true],
        ["words/starred", ".cw-word-entry"],
        ["words/card/w-adapt", ".word-relation-chip"],
        ["words", ".cw-feature h2", true],
        ["words/exam-reading-01/flashcards", "[data-fc-term]"],
        ["pastpapers/cam14-a/3/reading/word/w-investigate", "[data-re-passage-text]"],
        ["words", ".cw-feature h2", true],
        ["words/errors", ".cw-entry"], ["words/errors/flashcards", "[data-fc-term]"],
        ["mistakes", 'a[href="#/report/question-types"]'], ["report/question-types", "[data-qtype-priority]"],
        ["mistakes", 'a[href="#/review"]', true],
        ["review", ".ep-library h1"], ["words/due/flashcards", "[data-fc-term]"],
      ] : []),
      ["reading", "[data-reading-cards] .readingCard"],
      ...(verify ? ["ac-17-tidal-silt-harbours", "ac-18-archival-pigments", "gt-05-co-working-membership",
        "gt-06-apprenticeship-handbook"].flatMap(id => [
        ["reading/" + id, ".questionCard h3"], ["reading", "[data-reading-cards] .readingCard", true],
      ]).concat([["reading/ac-01-beyond-the-counter", ".readSplit .exam-separator"]]) : []),
      ...(verify ? ["ted-r13-procrastination", "ted-r14-urban-trees", "ted-r15-gut-microbiome", "ted-r16-sleep-memory"]
        .flatMap(id => [["reading", "[data-reading-cards] .readingCard", true], ["reading/" + id, "[data-act=start-timed]"]]) : []),
      ["pastpapers", ".real-exams h1"],
      ...(verify ? [
        ["pastpapers/cam17-a/1/writing", "[data-wd-progress]"],
        ["pastpapers/cam10-a/1/reading", ".re-spread .exam-separator"],
        ["words/paper/" + encodeURIComponent("pastpapers/cam10-a/1/reading") + "/flashcards", "[data-fc-term]"],
        ["pastpapers", "[data-paper-open]", true],
        ["pastpapers/cam10-a/1/listening", ".re-audio-spread .re-questions"],
      ] : []),
      ["materials", ".matHero h1"], ["settings", ".settingsNav a"],
      ...(verify ? [["listening", "[data-open-transcript]"], ["transcript/listening/1", ".ts-manuscript"]] : []),
      ...listeningRoutes,
      ...remainingNav.filter(route => !individuallyMeasured.has(route) && !(verify && route === "mistakes"))
        .map(route => [route, verify && route === "plan" ? "[data-sprint-actions] a" :
          verify && route === "mocks" ? "[data-mock-certificate]:has([data-share-poster=mock]) [data-trf-type]" :
          verify && route === "accuracy" ? "[data-grammar-cheatsheet-toggle]" :
          verify && route === "writing" ? "[data-wc-plot]" :
          verify && route === "speaking" ? ".sp-recorder [data-ol=record]" :
          verify && route === "synonyms" ? "[data-syn-card]" :
          verify && route === "coach" ? "[data-coach-preset]" : "h1"]),
      ...(verify ? [
        ...["e-ai-classroom", "e-urban-parks-housing", "e-remote-early-career", "e-fast-fashion-waste"].map(id =>
          ["writing/0/" + id, '[data-wd-model="' + id + '"] summary', false, true]),
        ["courses", ".weeksGrid .weekCard", true], ["courses/1", ".weeksGrid .weekCard"],
        ["day/1", "[data-plan]"], ["learn/1/vocab", ".ep-card"],
        ["subject/vocab", ".taskList .task", false, true], ["subject/vocab/2", ".taskList .task"],
        ["dictation/part1/q37", "[data-p1-answer]", false, true],
        ["dictation/1", "[data-dict=start]", false, true],
        ["lexis/1", "[data-do=start]", false, true], ["listening/1", "[data-do=start]", false, true],
        ["reading/ted-r13-procrastination/study", "[data-reading-audio]", false, true],
        ["listening/set-13/study", "[data-ted-view]", false, true],
        ["materials", ".matHero h1", true], ["materials/rates", ".matMethodCard summary"],
        ["accuracy", "[data-grammar-cheatsheet-toggle]", true], ["accuracy/cet4-1", "[data-drill-input]"],
        ["sentences", "h1", true], ["sentences/roots", "[data-ss-word]"],
        ["realenglish", "h1", true], ["realenglish/idioms", "[data-re-bookmark]"],
        ["realenglish/quiz/idiom-01", "[data-re-choice]"], ["realenglish/dialogues", "[data-re-role]"],
        ["plan", "[data-bc-path]", true], ["speaking/0/s-patient-teacher/part2", "[data-sp-exam]"],
        ["settings", ".settingsNav a", true], ["settings/accounts", ".acctSettings .panel"],
        ["settings/notifications", "#notificationsPanel"],
        ["pastpapers", ".real-exams h1", true], ["pastpapers/cam10-a/1/speaking", ".re-record", false, true],
        ["pastpapers/cam10-a/1/listening", ".re-audio-spread .re-questions", true, true],
        ["transcript/pastpapers/cam10-a/1/part/1", ".ts-past-prose"],
      ] : []),
      ["admin"], ["admin/users"], ["admin/whitelist"], ["admin/activity"], ["admin/users", adminData.users, true], ["home", ".deskHeader h1"],
    ]) {
      const admin = route.startsWith("admin");
      const tab = route.split("/")[1] || "overview";
      const selector = marker || '.admTabs a[aria-current="page"][href="#/' + route + '"]';
      const first = site.calls.length;
      const tabRead = admin && page.waitForResponse(response =>
        new URL(response.url()).pathname === "/api/admin/" + tab && response.request().method() === "GET");
      if (route.startsWith("words/paper/")) await page.locator("[data-exam-vocab-drawer] summary").click();
      if (route.includes("/word/w-")) await page.locator("[data-fc=flip]").click();
      if (route === "learn/1/vocab") await page.locator('details:has(a[href="#/learn/1/vocab"]) summary').click();
      await page.evaluate(observeRoutePaint, { route, selector, deepLink });
      if (!deepLink) await page.locator('a[href="#/' + route + '"]').first().click();
      const ms = await page.evaluate(() => window.measuredPaint);
      routeVisits++;
      const label = route + (cached ? " (cached)" : "");
      const metric = "Route " + label + " (ms)";
      // Report the slowest paint when a route is revisited between tracks.
      metrics[metric] = Math.max(metrics[metric] ?? 0, Number(ms.toFixed(1)));
      if (verify && ms >= 120) {
        const detail = await page.evaluate(() => ({
          from: window.measuredFrom,
          resources: performance.getEntriesByType("resource").filter(entry => entry.responseEnd >= window.measuredRouteStart)
            .map(entry => [new URL(entry.name).pathname, Number(entry.duration.toFixed(1))]),
        }));
        const issue = label + " painted in " + ms.toFixed(1) + " ms " + JSON.stringify(detail);
        console.error(issue);
        budgetMisses.push(issue);
      }
      if (route === "pastpapers/cam17-a/1/writing") {
        await page.goBack();
        await page.locator('[data-paper-open="reading"]').first().waitFor();
      }
      if (route === "settings") await page.locator("#profileForm").waitFor();
      if (route === "settings/notifications") await page.locator("#notificationForm").waitFor();
      if (admin) {
        const response = await tabRead;
        assert.equal(response.status(), 200);
        if (verify && tab !== "whitelist") assert.ok((await response.json()).accessPolicy);
        await page.locator(adminData[tab]).first().waitFor();
        await page.waitForLoadState("networkidle");
        const api = site.calls.slice(first).map(call => call.path).filter(path => path.startsWith("/api/admin/"));
        metrics["Admin " + label + " HTTP requests"] = api.length;
        if (verify) assert.deepEqual(api, ["/api/admin/" + tab]);
      }
    }

    if (verify) {
      const first = requests.length;
      await page.keyboard.press("Control+k");
      await page.locator("dialog[open] [data-search-count]").waitFor();
      assert.ok(requests.slice(first).some(file => /^\/assets\/chunk-[\w-]+\.js$/.test(file)), "Search should load on first use");
      await page.locator("[data-search-close]").click();
      await page.goBack();
      await page.locator('#main[data-route="admin/users"] [data-action=detail]').first().waitFor();
      await page.goForward();
      await page.locator('#main[data-route="home"] .deskHeader h1').waitFor();
    }
    for (const endpoint of ["state", "admin/users", "admin/overview", "admin/users/perf-admin", "admin/activity", "admin/whitelist"]) {
      const response = await fetch(site.base + "/api/" + endpoint);
      assert.equal(response.status, 200, endpoint);
      await response.text();
      const log = site.calls.findLast(call => call.path === "/api/" + endpoint).log;
      metrics["D1 calls /api/" + endpoint + " (incl. middleware)"] = log.length;
      if (verify) {
        assert.equal(log.filter(call => call.method === "batch").length, 1, endpoint);
        for (const call of log.filter(call => call.method !== "batch"))
          assert.match(call.sql, /FROM (?:host_users|site_access_settings) WHERE/i, "Unbatched data query in " + endpoint);
      }
    }
    metrics["Route paints measured"] = routeVisits;
    assert.deepEqual(errors, []);
    if (budgetMisses.length) {
      console.table(metrics);
      assert.fail(budgetMisses.length + " route paints exceeded budget: " + budgetMisses.join(" | "));
    }
    return metrics;
  } finally {
    await page.close();
    await site.close();
  }
}

export function launchChromium() {
  const executablePath = [process.env.BROWSER_PATH, process.env.PROGRAMFILES + "/Google/Chrome/Application/chrome.exe",
    process.env["PROGRAMFILES(X86)"] + "/Microsoft/Edge/Application/msedge.exe", "/usr/bin/chromium", "/usr/bin/google-chrome"]
    .find(p => p && existsSync(p));
  return chromium.launch({ executablePath, headless: true });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const browser = await launchChromium();
  try {
    const baseline = process.argv.find(arg => arg.startsWith("--baseline="))?.slice("--baseline=".length);
    const before = baseline && await benchmark(browser, path.resolve(baseline), false);
    const after = await benchmark(browser, path.join(root, "dist"), true);
    console.log("Loopback Chromium, 200 ms per API request. Route times include a painted frame.");
    console.table(Object.fromEntries(Object.entries(after).map(([metric, value]) => [metric,
      before ? { before: before[metric], after: value } : { after: value }])));
  } finally {
    await browser.close();
  }
}
