import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runBrowserVerification } from "./exam-level-browser.mjs";

const shots = new URL("../.local/wave35-shots/", import.meta.url);
const viewport = { width: 1440, height: 960 };
const stage = "/assets/wallpapers/miku-stage.webp";
const markers = {
  home: ".deskHeader", reading: ".readingCard", words: ".cw-feature h2", writing: "#ol-editor",
  report: "[data-report-radar]", materials: ".matHero h1", "settings/appearance": ".appearanceCard",
};

async function go(page, route) {
  await page.evaluate(route => { location.hash = "#/" + route; }, route);
  await page.locator(markers[route]).first().waitFor();
  await page.evaluate(async () => {
    scrollTo({ top: 0, behavior: "instant" });
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll(".deskArtwork img")].map(img => img.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function checkAppearance(page, theme, wallpaper, mode) {
  const state = await page.locator("html").evaluate(el => {
    const { theme, wallpaper, wallpaperMode } = el.dataset;
    return [theme, wallpaper, wallpaperMode];
  });
  assert.deepEqual(state, [theme, wallpaper, mode], page.url());
}

async function backdrop(page) {
  return page.locator(".mainarea").evaluate(workspace => {
    const css = getComputedStyle(workspace, "::before");
    return { image: css.backgroundImage, position: css.position, content: css.content, display: css.display,
      opacity: Number(css.opacity), animation: css.animationName };
  });
}

async function checkStage(page, theme) {
  await checkAppearance(page, theme, "miku-stage", "ambient");
  const layer = await backdrop(page);
  assert.ok(layer.image.includes(stage), "Workspace wallpaper missing on " + page.url());
  assert.match(layer.image, /gradient\(/);
  assert.equal(layer.position, "fixed");
  assert.ok(layer.content !== "none" && layer.display !== "none" && layer.opacity > 0);
  return layer.image;
}

async function checkCloud(page, theme, wallpaper, mode) {
  assert.ok(await page.evaluate(async () => (await import("/sync.js")).flushSync()));
  const response = await page.request.get("/api/state");
  assert.ok(response.ok());
  const { progress } = await response.json();
  const a = progress.profile.appearance;
  assert.deepEqual([a.theme, a.wallpaper, a.wallpaperMode], [theme, wallpaper, mode]);
  assert.ok(!JSON.stringify(a).includes("base64"));
}

// Hold the application module so only the inline boot script can affect the first paint.
async function checkReload(page, theme, wallpaper, mode, image) {
  const gate = Promise.withResolvers(), resumed = Promise.withResolvers();
  let intercepted = false;
  const hold = async route => {
    intercepted = true;
    await gate.promise;
    await route.continue().then(resumed.resolve, resumed.reject);
  };
  await page.route("**/app.js", hold);
  try {
    await Promise.all([page.waitForRequest("**/app.js"), page.reload({ waitUntil: "commit" })]);
    await page.locator("#shell").waitFor({ state: "attached" });
    assert.equal(await page.locator("#shell > *").count(), 0);
    await checkAppearance(page, theme, wallpaper, mode);
    const prepaint = await page.locator("html").evaluate(el => el.style.getPropertyValue("--home-wallpaper-url"));
    assert.ok(prepaint.includes(image), "Inline boot omitted the saved wallpaper");
    const bootLayer = await page.locator("#shell:empty").evaluate(el => getComputedStyle(el, "::before").backgroundImage);
    if (mode === "ambient") assert.ok(bootLayer.includes(image), "The empty shell must paint the saved wallpaper");
    else assert.equal(bootLayer, "none");
  } finally {
    gate.resolve();
    if (intercepted) await resumed.promise;
    await page.unroute("**/app.js", hold);
  }
  await page.locator(".deskHeader").waitFor();
  await checkAppearance(page, theme, wallpaper, mode);
}

// Hide only the ink, leaving the wallpaper, gradients, glass, buttons and labels' geometry
// intact. A second screenshot with magenta ink identifies actual glyphs on those surfaces.
async function checkContrast(page) {
  const mask = color => `
    .mainarea, .mainarea * { -webkit-text-fill-color: ${color} !important; text-shadow: none !important; }
    .mainarea svg text, .mainarea svg tspan { fill: ${color} !important; }
    .mainarea input::placeholder, .mainarea textarea::placeholder { -webkit-text-fill-color: ${color} !important; }`;
  const painted = async color => (await page.screenshot({
    style: mask(color), animations: "disabled", caret: "hide",
  })).toString("base64");
  const background = await painted("transparent"), marked = await painted("magenta");
  const result = await page.evaluate(async ({ background, marked }) => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    ctx.canvas.width = innerWidth;
    ctx.canvas.height = innerHeight;
    async function pixels(png) {
      const image = new Image();
      image.src = "data:image/png;base64," + png;
      await image.decode();
      ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, innerWidth, innerHeight).data;
    }
    const bg = await pixels(background), inkMask = await pixels(marked);
    function luminance(rgb) {
      const [r, g, b] = rgb.map(channel => {
        const s = channel / 255;
        return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
      });
      return r * .2126 + g * .7152 + b * .0722;
    }
    const records = [];
    function check(el, rects, label, style = getComputedStyle(el)) {
      if (!label || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = el instanceof SVGElement ? style.fill : style.webkitTextFillColor || style.color;
      ctx.fillRect(0, 0, 1, 1);
      const rgba = ctx.getImageData(0, 0, 1, 1).data;
      let opacity = 1;
      for (let a = el; a; a = a.parentElement) opacity *= Number(getComputedStyle(a).opacity);
      const alpha = opacity * rgba[3] / 255;
      let worst = Infinity;
      for (const rect of rects) {
        const left = Math.max(0, Math.ceil(rect.left)), right = Math.min(innerWidth, Math.floor(rect.right));
        const top = Math.max(0, Math.ceil(rect.top)), bottom = Math.min(innerHeight, Math.floor(rect.bottom));
        for (let y = top; y < bottom; y++) {
          for (let x = left; x < right; x++) {
            const i = 4 * (innerWidth * y + x);
            // Magenta moves red/blue up and green down; ignore edges with weak coverage.
            const signal = inkMask[i] - bg[i] + bg[i + 1] - inkMask[i + 1] + inkMask[i + 2] - bg[i + 2];
            if (signal < opacity * .4 * (510 - bg[i] + bg[i + 1] - bg[i + 2]) || signal < 2) continue;
            const surface = [bg[i], bg[i + 1], bg[i + 2]];
            const a = luminance(surface), b = luminance(surface.map((v, k) => alpha * rgba[k] + (1 - alpha) * v));
            const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
            if (ratio < worst && el.contains(document.elementFromPoint(x, y))) worst = ratio;
          }
        }
      }
      if (Number.isFinite(worst)) records.push({ label: label.slice(0, 42), ratio: worst });
    }
    const workspace = document.querySelector(".mainarea");
    const walker = document.createTreeWalker(workspace, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const range = new Range();
      range.selectNodeContents(node);
      check(node.parentElement, range.getClientRects(), node.data.trim());
    }
    for (const field of workspace.querySelectorAll("input[placeholder], textarea[placeholder]")) {
      if (!field.value) check(field, field.getClientRects(), field.placeholder, getComputedStyle(field, "::placeholder"));
    }
    records.sort((a, b) => a.ratio - b.ratio);
    return { count: records.length, lowest: records[0], failures: records.filter(r => r.ratio < 4.5) };
  }, { background, marked });
  assert.ok(result.count >= 20, "Too few visible labels checked on " + page.url());
  assert.deepEqual(result.failures, [], page.url() + " " + JSON.stringify(result.failures));
  console.log("PASS contrast", new URL(page.url()).hash, result.count, "labels,", result.lowest.ratio.toFixed(2) + ":1 minimum");
}

async function capture(page, filename) {
  const bytes = await page.screenshot({ path: fileURLToPath(new URL(filename, shots)), animations: "disabled" });
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [viewport.width, viewport.height]);
  console.log("Captured", filename);
}

await mkdir(shots, { recursive: true });
await runBrowserVerification(async (browser, base) => {
  const page = await browser.newPage({ baseURL: base, viewport, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto("/#/home");
    await page.locator(".deskHeader").waitFor();
    await checkAppearance(page, "paper", "london", "banner");
    const dismiss = page.locator('[data-dismiss-notice="goals"]');
    if (await dismiss.isVisible()) await dismiss.click();
    const picker = page.locator(".appearancePicker:visible");
    const choose = name => picker.getByRole("button", { name: new RegExp(name) }).click();
    await page.locator("[data-home-appearance-toggle]").click();
    await choose("初音苍翠");
    await checkStage(page, "miku");
    await page.locator("[data-home-appearance-close]").click();
    await checkCloud(page, "miku", "miku-stage", "ambient");
    await checkReload(page, "miku", "miku-stage", "ambient", stage);

    const veils = [];
    // Capture both themes before visiting the writing editor, which creates a resumable draft.
    for (const routes of [["home", "reading"], ["words", "writing", "report", "materials", "settings/appearance"]]) {
      for (const [theme, label, tone] of [["miku", "初音苍翠", "light"], ["miku-night", "霓虹歌姬", "night"]]) {
        await go(page, "settings/appearance");
        await choose(label);
        await checkCloud(page, theme, "miku-stage", "ambient");
        for (const route of routes) {
          await go(page, route);
          await page.mouse.move(0, 0);
          const image = await checkStage(page, theme);
          if (route === "home") {
            veils.push(image);
            assert.equal(await page.locator(".deskArtwork img").getAttribute("src"), stage);
            await capture(page, "miku-auto-home-" + tone + ".png");
          }
          if (route === "reading") await capture(page, "miku-auto-reading-ambient-" + tone + ".png");
          await checkContrast(page);
        }
      }
    }
    assert.notEqual(veils[0], veils[1], "Light and night should paint different veils");
    await page.emulateMedia({ media: "print" });
    const print = await backdrop(page);
    assert.ok(print.display === "none" || print.content === "none" || print.image === "none", "Print shows wallpaper");
    await page.emulateMedia({ media: "screen", reducedMotion: "reduce" });
    assert.equal((await backdrop(page)).animation, "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await choose("温润米纸");
    await checkAppearance(page, "paper", "london", "banner");
    assert.equal((await backdrop(page)).image, "none");

    for (const control of [".sideTheme", "[data-study-theme]"]) {
      await choose("暮蓝星夜");
      const cycle = page.locator(control);
      await cycle.click();
      await checkStage(page, "miku");
      await cycle.click();
      await checkStage(page, "miku-night");
      await cycle.click();
      await checkAppearance(page, "paper", "london", "banner");
    }
    await choose("初音苍翠");
    await picker.locator('[data-wallpaper-choice="nordic-lake"]').click();
    assert.ok((await backdrop(page)).image.includes("nordic-lake.webp"));
    await checkCloud(page, "miku", "nordic-lake", "ambient");
    await picker.locator('[data-wallpaper-mode-choice="banner"]').click();
    assert.equal((await backdrop(page)).image, "none");
    await checkCloud(page, "miku", "nordic-lake", "banner");
    await choose("霓虹歌姬");
    await checkAppearance(page, "miku-night", "nordic-lake", "banner");
    await go(page, "home");
    await checkCloud(page, "miku-night", "nordic-lake", "banner");
    await checkReload(page, "miku-night", "nordic-lake", "banner", "nordic-lake.webp");
    await go(page, "settings/appearance");
    await choose("温润米纸");
    await checkAppearance(page, "paper", "nordic-lake", "banner");

    await picker.locator("[data-wallpaper-upload]").setInputFiles(fileURLToPath(
      new URL("../public/assets/wallpapers/thumbnails/ink-mist.webp", import.meta.url)));
    await page.waitForFunction(() => document.documentElement.dataset.wallpaper === "custom");
    const uploaded = await page.evaluate(() => localStorage.getItem("ielts.wallpaper.custom"));
    assert.match(uploaded, /^data:image\/(webp|jpeg);base64,/);
    await choose("初音苍翠");
    await checkAppearance(page, "miku", "custom", "ambient");
    assert.ok((await backdrop(page)).image.includes(uploaded));
    await choose("霓虹歌姬");
    await checkAppearance(page, "miku-night", "custom", "ambient");
    assert.equal(await page.evaluate(() => localStorage.getItem("ielts.wallpaper.custom")), uploaded);
    await checkCloud(page, "miku-night", "custom", "ambient");
    assert.deepEqual(errors, []);
    console.log("PASS Miku pairing, prepaint, full-workspace veils, toolbar and sidebar cycling, restoration, overrides and custom upload");
  } finally {
    await page.close();
  }
});
