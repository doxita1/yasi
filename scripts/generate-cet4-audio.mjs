// Generate on Windows with an English System.Speech voice and FFmpeg (or FFMPEG_PATH).
// --verify runs on any platform with Node, including hosts without an audio device.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { cet4Topics } from "../public/cet4-words.js";
import { foundationAdditions } from "../public/foundation-vocabulary.js";
import { generateHeadwordAudio, verifyHeadwordAudio } from "./headword-audio.mjs";

const destination = fileURLToPath(new URL("../public/cet4-audio/", import.meta.url));
const additions = foundationAdditions.filter(book => book.id.startsWith("cet4-"));
const terms = [...cet4Topics, ...additions].flatMap(topic => topic.rows.map(row => row.term));
assert.equal(new Set(terms).size, terms.length);
for (const term of terms) assert.match(term, /^[a-z]+(?:-[a-z]+)*$/);

// Isolated headwords lack the grammatical context used to select a pronunciation.
const readings = {
  subject: "ˈsʌbdʒɪkt", project: "ˈprɑdʒɛkt", entrance: "ˈɛntrəns", discount: "ˈdɪskaʊnt",
  wind: "wɪnd", increase: "ɪnˈkriːs", refuse: "rɪˈfjuːz", download: "ˌdaʊnˈloʊd", upload: "ˌʌpˈloʊd",
};

const limits = { maximumBytes: 20_000, budget: terms.length * 10_500 };
export function verifyCet4Audio(folder = destination) {
  return verifyHeadwordAudio(folder, terms, limits);
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  if (!process.argv.includes("--verify")) await generateHeadwordAudio(destination, terms, readings, limits);
  const { files, bytes, seconds } = await verifyCet4Audio();
  console.log(`Verified ${files} CET-4 MP3s · mono 48 kbps · ${bytes} bytes · ${seconds.toFixed(1)} seconds.`);
}
