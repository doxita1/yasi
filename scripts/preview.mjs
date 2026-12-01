import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { mkdir, readFile, writeFile, unlink, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkOpenAINetwork, handleApi } from "../server/api.js";
import { runScheduledNotifications } from "../server/notifications.js";
import { previewWebhookTransport } from "./notification-webhook.mjs";
import { startProxyChild } from "./preview-network.mjs";
import { serveLocalExamAudio } from "./local-exam-audio.mjs";
const childExit = await startProxyChild();
if (childExit !== null) process.exit(childExit);
if (process.argv.includes("--check-openai-network")) {
  const route = "本机预览 → OpenAI POST /v1/responses（免密钥）";
  try {
    const response = await checkOpenAINetwork();
    const { providerStatus, attempts } = await response.json();
    console.log(
      route + " HTTP " + providerStatus + "，尝试次数 " + attempts + "。",
    );
    process.exit(0);
  } catch (error) {
    const details = error.details || {};
    const summary = [
      Number.isInteger(error.status) ? error.message : "probe_failed",
      details.stage,
      details.reason,
      Number.isInteger(details.providerStatus) &&
        "HTTP " + details.providerStatus,
    ]
      .filter(Boolean)
      .join(" · ");
    console.error(
      route + " " + summary + "。可在本机学习室设置中查看对应处理办法。",
    );
    process.exit(1);
  }
}
const root = fileURLToPath(new URL("../", import.meta.url)),
  data = process.env.YASI_PREVIEW_DATA || path.join(root, ".local"),
  pub = path.join(root, "public");
await mkdir(data, { recursive: true });
const sql = new DatabaseSync(path.join(data, "preview.sqlite"));
sql.exec("PRAGMA busy_timeout = 5000");
sql.exec("CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY)");
const journal = JSON.parse(
  await readFile(path.join(root, "drizzle/meta/_journal.json"), "utf8"),
);
for (const entry of journal.entries) {
  sql.exec("BEGIN IMMEDIATE");
  try {
    if (!sql.prepare("SELECT 1 FROM local_migrations WHERE name=?").get(entry.tag)) {
      let migration = await readFile(path.join(root, "drizzle", entry.tag + ".sql"), "utf8");
      // Imported previews can have application tables before the local journal.
      if (entry.tag === "0000_learning")
        migration = migration.replace(/^CREATE TABLE /gm, "CREATE TABLE IF NOT EXISTS ");
      if (entry.tag === "0001_deep_model" &&
          sql.prepare("SELECT 1 FROM pragma_table_info('ai_config') WHERE name='deep_model'").get())
        migration = "";
      // A current database imported without its local journal already contains
      // 0003. Replaying that older rebuild would drop its newer base_url column.
      if (entry.tag === "0003_ai_model_options" &&
          sql.prepare("SELECT count(*) AS n FROM pragma_table_info('ai_config') WHERE name IN ('reasoning_effort','fast_mode','base_url')").get().n === 3)
        migration = "";
      if (migration) sql.exec(migration);
      sql.prepare("INSERT INTO local_migrations VALUES (?)").run(entry.tag);
    }
    sql.exec("COMMIT");
  } catch (e) {
    sql.exec("ROLLBACK");
    throw e;
  }
}
const keyFile = path.join(data, "vault-key");
try {
  await writeFile(keyFile, randomBytes(32).toString("base64"), {
    flag: "wx",
    mode: 0o600,
  });
} catch (e) {
  if (e.code !== "EEXIST") throw e;
}
const env = {
  AI_VAULT_KEY: await readFile(keyFile, "utf8"),
  NOTIFICATION_TRANSPORT: previewWebhookTransport,
  NOTIFICATION_SITE_URL: process.env.NOTIFICATION_SITE_URL,
  DB: {
    prepare(query) {
      const s = sql.prepare(query);
      return {
        bind: (...a) => ({
          run: () => s.run(...a),
          first: () => s.get(...a) || null,
          all: () => ({ results: s.all(...a) }),
        }),
      };
    },
    batch(statements) {
      sql.exec("BEGIN");
      try {
        const v = statements.map((s) => s.run());
        sql.exec("COMMIT");
        return v;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  },
  BUCKET: {
    async head(k) {
      return stat(path.join(data, k)).catch(() => null);
    },
    async put(k, b) {
      const f = path.join(data, k);
      await mkdir(path.dirname(f), { recursive: true });
      await writeFile(f, b);
    },
    async get(k) {
      try {
        return { body: await readFile(path.join(data, k)) };
      } catch {
        return null;
      }
    },
    async delete(k) {
      await unlink(path.join(data, k)).catch(() => {});
    },
  },
};
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
};
const port = Number(process.env.PORT || 4317);
const server = http
  .createServer(async (req, res) => {
    try {
      if (
        !["127.0.0.1:" + port, "localhost:" + port].includes(req.headers.host)
      ) {
        res.writeHead(403).end();
        return;
      }
      if (await serveLocalExamAudio(req, res)) return;
      const base = "http://" + req.headers.host,
        url = new URL(req.url, base);
      if (
        url.pathname.startsWith("/__preview/account/") ||
        url.pathname === "/signout-with-chatgpt" ||
        url.pathname === "/signin-with-chatgpt"
      ) {
        const selected = url.pathname.split('/').at(-1);
        const name = ['admin','admin2'].includes(selected) ? selected : url.pathname.endsWith("/b")
          ? "b"
          : url.pathname === "/signout-with-chatgpt" || url.pathname === "/__preview/account/signedout"
            ? "signedout"
            : "a";
        res
          .writeHead(303, {
            "Set-Cookie":
              "yasi-preview=" + name + "; HttpOnly; SameSite=Strict; Path=/",
            Location: "/",
          })
          .end();
        return;
      }
      if (url.pathname.startsWith("/api/")) {
        const headers = new Headers();
        for (const name of [
          "content-type",
          "cookie",
          "authorization",
          "access-control-request-method",
          "access-control-request-headers",
          "origin",
          "sec-fetch-site",
          "x-yasi-account",
        ])
          if (typeof req.headers[name] === "string")
            headers.set(name, req.headers[name]);
        const cookie =
          ("; " + (req.headers.cookie || "")).match(
            /; yasi-preview=(a|b|admin|admin2|signedout)(?:;|$)/,
          )?.[1] || "a";
        if (cookie !== 'signedout') {
          const [id,email] = ({admin:['admin-doxita','doxita55@gmail.com'],admin2:['admin-qiqiao','qiqiaoshuang@gmail.com']})[cookie] || [cookie,'preview-'+cookie+'@example.test'];
          headers.set('oai-authenticated-user-id','preview-'+id);
          headers.set('oai-authenticated-user-email',email);
        }
        const r = await handleApi(
          new Request(url, {
            method: req.method,
            headers,
            ...(["GET", "HEAD"].includes(req.method)
              ? {}
              : { body: Readable.toWeb(req), duplex: "half" }),
          }),
          env,
        );
        const responseHeaders = Object.fromEntries(r.headers);
        const cookies = r.headers.getSetCookie?.();
        if (cookies?.length) responseHeaders["set-cookie"] = cookies;
        res.writeHead(r.status, responseHeaders);
        if (r.body) Readable.fromWeb(r.body).pipe(res);
        else res.end();
        return;
      }
      const file = path.resolve(
        pub,
        "." +
          decodeURIComponent(
            url.pathname === "/" ? "/index.html" : url.pathname,
          ),
      );
      if (!file.startsWith(pub + path.sep)) {
        res.writeHead(403).end();
        return;
      }
      const info = await stat(file);
      if (!info.isFile()) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, {
        "Content-Type": mime[path.extname(file)] || "application/octet-stream",
        "Content-Length": info.size,
      });
      if (req.method === "HEAD") res.end();
      else createReadStream(file).pipe(res);
    } catch {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    }
  });

server.listen(port, "127.0.0.1", () => {
  console.log("Local preview http://127.0.0.1:" + port);
  if (process.env.NODE_ENV === "test" || process.env.NODE_TEST_CONTEXT ||
      process.env.YASI_NOTIFICATION_SCHEDULER === "0") return;

  let running = false;
  async function checkReminders() {
    if (running) return;
    running = true;
    try {
      await runScheduledNotifications(env);
    } catch {
      console.warn("本次定时推送检查失败，将在下一分钟重试。");
    } finally {
      running = false;
    }
  }
  void checkReminders();
  const timer = setInterval(checkReminders, 60_000);
  timer.unref();
  server.once("close", () => clearInterval(timer));
});
