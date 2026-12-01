import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { bank } from "../public/core-word-bank.js";
import { inspectStudioMp3 } from "./generate-wave6-audio.mjs";

export const audioAssets = new URL("../public/", import.meta.url);
export const loadWordManifest = async () => JSON.parse(await readFile(new URL("audio/manifest.json", audioAssets), "utf8"));

export function localWordUrl(word, manifest) {
  if (word.url) return word.url;
  assert.ok(manifest[word.term], "No recording mapped to " + word.term);
  return "/audio/" + manifest[word.term];
}

function verifyPcm(bytes, url) {
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF", url);
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, url + ": truncated RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WAVE", url);
  let format = false, audible = false;
  for (let offset = 12; offset < bytes.length;) {
    const chunk = bytes.toString("ascii", offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    offset += 8;
    assert.ok(offset + size <= bytes.length, url + ": truncated " + chunk);
    if (chunk === "fmt ") {
      assert.equal(bytes.readUInt16LE(offset), 1, url + ": expected PCM");
      assert.equal(bytes.readUInt16LE(offset + 2), 1, url + ": expected mono");
      assert.equal(bytes.readUInt32LE(offset + 4), 22050, url);
      assert.equal(bytes.readUInt16LE(offset + 14), 16, url);
      format = true;
    } else if (chunk === "data") {
      assert.ok(size > 1100 && size % 2 === 0, url + ": incomplete samples");
      for (let i = offset; i < offset + size && !audible; i += 2)
        audible = Math.abs(bytes.readInt16LE(i)) > 32;
    }
    offset += size + size % 2;
  }
  assert.ok(format && audible, url + ": missing format or audible PCM");
}

export async function verifyWordRecording(url) {
  assert.match(url, /^\/(?:audio|core-audio|input-audio|cet4-audio|exam-vocab-audio)\/[^/]+\.(?:mp3|wav)$/);
  const bytes = await readFile(new URL(url.slice(1), audioAssets));
  assert.ok(bytes.length > 1100, url + ": empty recording");
  if (url.endsWith(".wav")) {
    verifyPcm(bytes, url);
    return "wav";
  }
  let start = 0;
  if (bytes.toString("ascii", 0, 3) === "ID3") {
    for (const octet of bytes.subarray(6, 10)) {
      assert.ok(octet < 128, url + ": invalid ID3v2 size");
      start = start * 128 + octet;
    }
    start += 10;
  }
  // FFmpeg's optional seek table can have a higher bitrate than its audio frames.
  if (["Info", "Xing"].includes(bytes.toString("ascii", start + 13, start + 17))) {
    assert.ok(bytes[start] === 255 && (bytes[start + 1] & 254) === 242, url + ": invalid seek frame");
    const rates = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
    start += Math.floor(72000 * rates[bytes[start + 2] >> 4] / 22050) + ((bytes[start + 2] >> 1) & 1);
  }
  // The first six published lexis modules have protected mono 64 kbps masters.
  const legacy = /^\/input-audio\/word-[0-5]-[0-9]\.mp3$/.test(url);
  const kbps = url.startsWith("/audio/") ? 32 : legacy ? 64 : 48;
  inspectStudioMp3(bytes.subarray(start), url, kbps);
  return legacy ? "legacy64" : "mp3";
}

export async function verifyBankAudio() {
  const manifest = await loadWordManifest();
  const result = { files: 0, wav: 0, mp3: 0, legacy64: 0 };
  for (const word of bank) {
    const format = await verifyWordRecording(localWordUrl(word, manifest));
    result[format]++;
    result.files++;
  }
  return result;
}
