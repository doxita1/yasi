// Generation requires an English Windows desktop voice and FFmpeg. Verification only needs Node.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bank } from "../public/core-word-bank.js";
import { generateHeadwordAudio, verifyHeadwordAudio } from "./headword-audio.mjs";

const terms = bank.filter(word => word.url?.startsWith("/exam-vocab-audio/")).map(word => word.term);
assert.equal(terms.length, 1280);
assert.equal(new Set(terms).size, terms.length);
const destination = fileURLToPath(new URL("../public/exam-vocab-audio/", import.meta.url));
const limits = { maximumBytes: 25_000, budget: 16_000_000 };
// Select the reading taught on the card when an isolated spelling is ambiguous.
const readings = {
  graduate: "ˈɡrædʒuət", lead: "liːd", object: "əbˈdʒɛkt", affect: "əˈfɛkt",
  address: "əˈdrɛs", exploit: "ɪkˈsplɔɪt", minute: "maɪˈnuːt", record: "ˈrɛkərd",
  progress: "ˈprɑɡrɛs", contract: "ˈkɑntrækt",
  approximate: "əˈprɑksəmət", articulate: "ɑrˈtɪkjəleɪt", associate: "əˈsoʊʃieɪt",
  compact: "kəmˈpækt", delegate: "ˈdɛləɡeɪt", rebind: "riˈbaɪnd", survey: "ˈsɜrveɪ",
};

export function verifyExamVocabAudio(folder = destination) {
  return verifyHeadwordAudio(folder, terms, limits);
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  if (!process.argv.includes("--verify")) await generateHeadwordAudio(destination, terms, readings, limits);
  const { files, bytes, seconds } = await verifyExamVocabAudio();
  console.log(`Verified ${files} MP3s · mono 48 kbps · ${bytes} bytes · ${seconds.toFixed(1)} seconds.`);
}
