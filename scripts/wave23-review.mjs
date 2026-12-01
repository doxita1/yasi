import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { THEME_LABELS } from "../public/theme.js";

const shots = new URL("../.local/wave23-shots/", import.meta.url);

export async function applyAppearance(page, patch) {
  await page.evaluate(async patch => (await import("/theme.js")).setAppearance(patch), patch);
}

export async function checkThemeLayouts(page) {
  const previous = page.viewportSize();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    for (const theme of Object.keys(THEME_LABELS)) {
      await applyAppearance(page, { theme });
      const measure = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth, viewport: innerWidth, theme: document.documentElement.dataset.theme,
      }));
      assert.equal(measure.theme, theme);
      assert.equal(measure.viewport, width);
      assert.equal(measure.width, width, page.url() + " · " + theme + " at " + width);
    }
  }
  await page.setViewportSize(previous);
}

export async function wave23Shot(page, name, fullPage = false) {
  await mkdir(shots, { recursive: true });
  await page.evaluate(async () => {
    scrollTo(0, 0);
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll("#main img")].map(img => {
      img.loading = "eager";
      return img.decode();
    }));
  });
  await page.screenshot({ path: fileURLToPath(new URL(name, shots)), fullPage, animations: "disabled" });
}
