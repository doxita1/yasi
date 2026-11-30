import path from "node:path";
import { open, readFile, realpath } from "node:fs/promises";
import { pipeline } from "node:stream/promises";

const catalogue = new URL("../public/real-exams/index.json", import.meta.url);
const prefix = "/api/local-exam-audio/";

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
    const book = index.books.find(b => b.id === bookId);
    const record = book?.tests.find(t => t.number === Number(testNo));
    const rel = record?.audio?.[partNo];
    if (typeof rel !== "string" || !/\.mp3$/i.test(rel) || /[:\\\x00]/.test(rel) ||
        rel.split("/").some(s => !s || s === "." || s === "..")) return fail(404);
    const root = await realpath(library);
    const source = await realpath(path.join(root, rel));
    const inside = path.relative(root, source);
    if (!inside || inside.startsWith(".." + path.sep) || inside === ".." || path.isAbsolute(inside)) return fail(404);
    fd = await open(source, "r");
    const info = await fd.stat();
    if (!info.isFile() || !info.size) return fail(404);
    const size = info.size;
    let start = 0, end = size - 1;
    const range = req.headers.range;
    const headers = {"Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=0",
      "X-Content-Type-Options": "nosniff"};
    if (range !== undefined) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      const invalid = () => fail(416, {"Content-Range": "bytes */" + size});
      if (!m || !(m[1] || m[2])) return invalid();
      if (m[1]) {
        start = Number(m[1]);
        end = m[2] ? Math.min(Number(m[2]), end) : end;
      } else {
        if (Number(m[2]) <= 0) return invalid();
        start = Math.max(0, size - Number(m[2]));
      }
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end) return invalid();
      headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
    }
    headers["Content-Length"] = end - start + 1;
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === "HEAD") res.end();
    else await pipeline(fd.createReadStream({start, end, autoClose: false}), res);
    return true;
  } catch {
    if (!res.headersSent) return fail(404);
    res.destroy();
    return true;
  } finally {
    if (fd) await fd.close();
  }
}
