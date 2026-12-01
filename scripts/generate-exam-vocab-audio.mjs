// Generation requires an English Windows desktop voice and FFmpeg. Verification only needs Node.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bank, byId } from "../public/core-word-bank.js";
import { generateHeadwordAudio, verifyHeadwordAudio } from "./headword-audio.mjs";
import { inspectStudioMp3 } from "./generate-wave6-audio.mjs";
import { audioAssets, loadWordManifest, localWordUrl, verifyWordRecording } from "./verify-word-audio.mjs";

const terms = bank.filter(word => word.url?.startsWith("/exam-vocab-audio/")).map(word => word.term);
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

// The original headword cards use WAV routes saved in existing exercises.
// Supply MP3 renditions only for the recordings also used in paper drawers.
export async function prepareDrawerAudio(verifyOnly) {
  const { paperWords } = JSON.parse(await readFile(new URL("exam-word-index.json", audioAssets), "utf8"));
  const manifest = await loadWordManifest();
  const selected = new Set(Object.values(paperWords).flat());
  for (const id of selected) {
    const word = byId.get(id);
    assert.ok(word, "Unknown paper word: " + id);
    const url = localWordUrl(word, manifest);
    const drawerUrl = url.replace(/\.wav$/, ".mp3");
    assert.ok(drawerUrl.endsWith(".mp3"), id + ": expected a local drawer MP3");
    try {
      await verifyWordRecording(drawerUrl);
      continue;
    } catch (error) {
      if (verifyOnly || error.code !== "ENOENT" || !url.endsWith(".wav")) throw error;
    }
    const wav = fileURLToPath(new URL(url.slice(1), audioAssets));
    const bytes = execFileSync(process.env.FFMPEG_PATH || "ffmpeg", [
      "-loglevel", "error", "-i", wav, "-map_metadata", "-1", "-ac", "1", "-ar", "22050",
      "-c:a", "libmp3lame", "-b:a", "48k", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", "pipe:1",
    ], { windowsHide: true });
    inspectStudioMp3(bytes, drawerUrl);
    await writeFile(new URL(drawerUrl.slice(1), audioAssets), bytes);
  }
  return selected.size;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const verifyOnly = process.argv.includes("--verify");
  if (!verifyOnly) {
    const existing = new Set(await readdir(destination));
    const missing = terms.filter(term => !existing.has(term + ".mp3"));
    if (missing.length) await generateHeadwordAudio(destination, missing, readings, limits);
  }
  const { files, bytes, seconds } = await verifyExamVocabAudio();
  const drawers = await prepareDrawerAudio(verifyOnly);
  console.log(`Verified ${files} exam MP3s · mono 48 kbps · ${bytes} bytes · ${seconds.toFixed(1)} seconds. Verified all ${drawers} distinct drawer MP3s.`);
}
