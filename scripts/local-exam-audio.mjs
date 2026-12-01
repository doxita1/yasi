import path from "node:path";
import { open, readFile, realpath } from "node:fs/promises";
import { pipeline } from "node:stream/promises";

const catalogue = new URL("./real-exam-sources.json", import.meta.url);
const prefix = "/api/local-exam-audio/";

// Browsers need byte ranges to seek directly to transcript cue points.
export async function streamAudio(req, res, size, openStream, headers) {
  let start = 0, end = size - 1;
  const range = req.headers.range;
  headers["Accept-Ranges"] = "bytes";
  if (range !== undefined) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match && match[1]) {
      start = Number(match[1]);
      if (match[2]) end = Math.min(Number(match[2]), end);
    } else if (match && Number(match[2]) > 0) {
      start = Math.max(0, size - Number(match[2]));
    } else {
      start = size;
    }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end) {
      res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
      return;
    }
    headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  }
  headers["Content-Length"] = end - start + 1;
  res.writeHead(range ? 206 : 200, headers);
  if (req.method === "HEAD" || !size) res.end();
  else await pipeline(openStream({ start, end }), res);
}

export async function serveLocalExamAudio(req, res, library = "E:/yasi") {
  const raw = req.url.split("?")[0];
  if (!raw.startsWith(prefix)) return false;
  const fail = (status, headers = {}) => { res.writeHead(status, headers).end(); return true; };
  if (!["GET", "HEAD"].includes(req.method)) return fail(405, {Allow: "GET, HEAD"});
  const params = /^\/api\/local-exam-audio\/(cam[1-9]\d?-[ag])\/([1-8])\/([1-4])$/.exec(raw);
  if (!params) return fail(400);
  let fd;
  try {
    const [, bookId, testNo, partNo] = params;
    const index = JSON.parse(await readFile(catalogue, "utf8"));
    const rel = index.audio[bookId]?.[testNo]?.[partNo];
    if (typeof rel !== "string" || !/\.mp3$/i.test(rel) || /[:\\\x00]/.test(rel) ||
        rel.split("/").some(s => !s || s === "." || s === "..")) return fail(404);
    const root = await realpath(library);
    const source = await realpath(path.join(root, rel));
    const inside = path.relative(root, source);
    if (!inside || inside.startsWith(".." + path.sep) || inside === ".." || path.isAbsolute(inside)) return fail(404);
    fd = await open(source, "r");
    const info = await fd.stat();
    if (!info.isFile() || !info.size) return fail(404);
    await streamAudio(req, res, info.size, options => fd.createReadStream({ ...options, autoClose: false }),
      { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=0", "X-Content-Type-Options": "nosniff" });
    return true;
  } catch {
    if (!res.headersSent) return fail(404);
    res.destroy();
    return true;
  } finally {
    if (fd) await fd.close();
  }
}
