// The core directory also contains the original WAVs and Wave 11 MP3s.
// Generate missing expansion clips only. --verify reads the files without synthesis.
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { academicAdditions } from "../public/academic-collocations-extra.js";
import { foundationAdditions } from "../public/foundation-vocabulary.js";
import { generateHeadwordAudio, verifyHeadwordAudio } from "./headword-audio.mjs";

const directory = fileURLToPath(new URL("../public/core-audio/", import.meta.url));
const headwords = foundationAdditions.filter(book => !book.id.startsWith("cet4-"));
const rows = [...headwords, ...academicAdditions].flatMap(book => book.rows);
const terms = rows.map(row => row.term);
assert.equal(new Set(rows.map(row => row.url)).size, terms.length);
for (const row of rows)
  assert.equal(row.url, "/core-audio/" + row.term.replaceAll(" ", "-") + ".mp3");

const limits = { maximumBytes: 32_000, budget: terms.length * 16_000 };
const readings = { compound: "ˈkɑmpaʊnd", convert: "kənˈvɜːrt", transfer: "trænsˈfɜːr" };

export async function verifyCoreVocabAudio(folder = directory) {
  return verifyHeadwordAudio(folder, terms, limits, { exactInventory: false });
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  if (!process.argv.includes("--verify")) {
    const present = new Set(await readdir(directory));
    const missing = rows.filter(row => !present.has(path.basename(row.url))).map(row => row.term);
    if (missing.length) await generateHeadwordAudio(directory, missing, readings, limits);
  }
  const { files, bytes, seconds } = await verifyCoreVocabAudio();
  console.log(`Verified ${files} new core headword and academic collocation MP3s · mono 48 kbps · ${bytes} bytes · ${seconds.toFixed(1)} seconds.`);
}
