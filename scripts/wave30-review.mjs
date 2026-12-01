import assert from "node:assert/strict";
import { mkdir, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { THEME_LABELS, WALLPAPERS } from "../public/theme.js";
import { runBrowserVerification } from "./exam-level-browser.mjs";

const shots = new URL("../.local/wave30-shots/", import.meta.url);
await mkdir(new URL("mobile/", shots), { recursive: true });
for (const [file, budget] of [["miku-stage.webp", 130_000], ["thumbnails/miku-stage.webp", 15_000]]) {
  assert.ok((await stat(new URL("../public/assets/wallpapers/" + file, import.meta.url))).size <= budget, file);
}

async function capture(page, file, target) {
  await page.evaluate(async target => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll(".deskArtwork img, .appearancePicker img")]
      .filter(img => img.getClientRects().length)
      .map(img => { img.loading = "eager"; return img.decode(); }));
    const section = target && document.querySelector(target);
    const bar = document.querySelector(".topbar");
    const offset = ["sticky", "fixed"].includes(getComputedStyle(bar).position) ? bar.offsetHeight : 0;
    window.scrollTo({ top: section ? scrollY + section.getBoundingClientRect().top - offset - 8 : 0, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, target);
  const { width, height } = page.viewportSize();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, page.url());
  if (file === "appearance-picker-miku") {
    assert.ok(await page.locator(".themeChoice, .wallChoice").evaluateAll(choices => choices.every(choice => {
      const { top, bottom } = choice.getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    })), "The screenshot must show every theme and wallpaper option");
  }
  const path = fileURLToPath(new URL((width === 390 ? "mobile/" : "") + file + ".png", shots));
  const bytes = await page.screenshot({ path, animations: "disabled" });
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [width, height]);
  console.log("PASS " + path);
}

async function go(page, base, route, marker) {
  await page.goto(base + "/#/" + route);
  await page.locator(marker).first().waitFor();
}

async function verifyCloud(page, theme) {
  assert.ok(await page.evaluate(async () => (await import("/sync.js")).flushSync()));
  const { progress } = await (await page.request.get(new URL("/api/state", page.url()).href)).json();
  assert.equal(progress.profile.appearance.theme, theme);
  assert.equal(progress.profile.appearance.wallpaper, "miku-stage");
  assert.equal(progress.profile.appearance.wallpaperMode, "ambient");
  assert.ok(!JSON.stringify(progress.profile.appearance).includes("base64"));
}

// A long resume subtitle reaches the bright skyline on a narrow screen. Measure
// its painted background because a palette-only test cannot see image pixels.
async function checkMobileSubtitle(page) {
  const subtitle = page.locator(".deskWelcomeText p");
  const original = await subtitle.textContent();
  try {
    await subtitle.evaluate(p => { p.textContent = "上次练到 · Why Roman Harbour Concrete Outlasts Modern Steel"; });
    const background = await subtitle.screenshot({ style: ".deskWelcomeText p { -webkit-text-fill-color: transparent; }" });
    const contrast = await subtitle.evaluate(async (p, png) => {
      const img = new Image();
      img.src = "data:image/png;base64," + png;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
      const luminance = (r, g, b) => [r, g, b].reduce((sum, value, i) => {
        const s = value / 255;
        return sum + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
      }, 0);
      const ink = luminance(...getComputedStyle(p).color.match(/[\d.]+/g).map(Number));
      const bounds = p.getBoundingClientRect();
      const range = new Range();
      range.selectNodeContents(p);
      let minimum = Infinity;
      for (const rect of range.getClientRects()) {
        for (let y = Math.ceil(rect.top - bounds.top); y < Math.floor(rect.bottom - bounds.top); y++) {
          for (let x = Math.ceil(rect.left - bounds.left); x < Math.floor(rect.right - bounds.left); x++) {
            const offset = (y * img.width + x) * 4;
            const bg = luminance(pixels[offset], pixels[offset + 1], pixels[offset + 2]);
            minimum = Math.min(minimum, (Math.max(ink, bg) + 0.05) / (Math.min(ink, bg) + 0.05));
          }
        }
      }
      return minimum;
    }, background.toString("base64"));
    assert.ok(Number.isFinite(contrast) && contrast >= 4.5, "Mobile subtitle contrast " + contrast.toFixed(2));
  } finally {
    await subtitle.evaluate((p, text) => { p.textContent = text; }, original);
  }
}

await runBrowserVerification(async (browser, base) => {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const pages = [desktop, mobile], errors = [];
  for (const page of pages) page.on("pageerror", err => errors.push(err.message));
  try {
    await go(desktop, base, "settings/appearance", ".appearanceCard");
    const picker = desktop.locator(".appearancePicker");
    const pair = picker.locator("[data-wallpaper-pair]");
    assert.ok(await pair.isHidden());
    await picker.locator("[data-wallpaper-upload]").setInputFiles(fileURLToPath(
      new URL("../public/assets/wallpapers/thumbnails/ink-mist.webp", import.meta.url)));
    await desktop.waitForFunction(() => document.documentElement.dataset.wallpaper === "custom");
    const custom = await desktop.evaluate(() => localStorage.getItem("ielts.wallpaper.custom"));
    for (const theme of ["miku-night", "miku"]) {
      await picker.locator('[data-value="' + theme + '"]').click();
      assert.equal(await desktop.locator("html").getAttribute("data-wallpaper"), "custom");
      assert.equal(await desktop.locator("html").getAttribute("data-wallpaper-mode"), "ambient");
      await pair.click();
      assert.equal(await desktop.evaluate(() => localStorage.getItem("ielts.wallpaper.custom")), custom);
      await verifyCloud(desktop, theme);

      // Each independent device loads its account and displays the server's saved pair.
      await go(mobile, base, "home", ".deskHeader");
      await mobile.evaluate(async () => (await import("/sync.js")).refreshSync({ force: true }));
      await go(desktop, base, "home", ".deskHeader");
      for (const page of pages) {
        await page.waitForFunction(theme => document.documentElement.dataset.theme === theme, theme);
        const banner = page.locator(".deskArtwork img");
        assert.equal(await banner.getAttribute("src"), WALLPAPERS["miku-stage"].url);
        assert.deepEqual(await banner.evaluate(async img => {
          await img.decode();
          return [img.naturalWidth, getComputedStyle(img).objectPosition];
        }), [1600, "78% 52%"]);
        const dismiss = page.locator('[data-dismiss-notice="goals"]');
        if (await dismiss.isVisible()) await dismiss.click();
        await capture(page, theme === "miku" ? "home-miku-light" : "home-miku-night");
        if (page === mobile) await checkMobileSubtitle(page);
      }
      await go(desktop, base, "settings/appearance", ".appearanceCard");
      if (theme === "miku-night") {
        await picker.locator('[data-wallpaper-choice="custom"]').click();
        assert.equal(await desktop.locator("html").getAttribute("data-wallpaper"), "custom");
      }
    }
    assert.equal(await mobile.evaluate(() => localStorage.getItem("ielts.wallpaper.custom")), null);
    await picker.locator("[data-wallpaper-clear]").click();
    for (const page of pages) {
      await go(page, base, "reading", ".readingCard");
      assert.equal(await page.locator("html").getAttribute("data-theme"), "miku");
      await capture(page, "reading-miku-light");
      await go(page, base, "settings/appearance", ".appearanceCard");
      assert.equal(await page.locator(".themeChoice").count(), Object.keys(THEME_LABELS).length);
      assert.equal(await page.locator(".wallChoice").count(), Object.keys(WALLPAPERS).length);
      assert.equal(await page.locator('.themeChoice[aria-pressed="true"]').getAttribute("data-value"), "miku");
      assert.equal(await page.locator('.wallChoice[aria-pressed="true"]').getAttribute("data-wallpaper-choice"), "miku-stage");
      await capture(page, "appearance-picker-miku", page === mobile ? ".appearanceCard" : undefined);
      assert.deepEqual(await page.locator('[data-wallpaper-choice="miku-stage"] img')
        .evaluate(img => [img.naturalWidth, img.naturalHeight]), [384, 214]);
    }
    assert.deepEqual(errors, []);
  } finally {
    await Promise.all(pages.map(page => page.close()));
  }
});
