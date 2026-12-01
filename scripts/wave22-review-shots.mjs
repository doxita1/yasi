import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const directory = new URL("../.local/wave22-shots/", import.meta.url);

export async function reviewShot(page, filename, options = {}) {
  await mkdir(directory, { recursive: true });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.screenshot({ path: fileURLToPath(new URL(filename, directory)), animations: "disabled", ...options });
}
