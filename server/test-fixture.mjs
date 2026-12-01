import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { handleApi } from "./api.js";
import { localD1 } from "./local-d1.mjs";

export function fixture() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const objects = new Map();
  const env = {
    DB: localD1(sql),
    BUCKET: {
      async put(key, value) {
        objects.set(key, value);
      },
      async get(key) {
        return objects.has(key) ? { body: objects.get(key) } : null;
      },
      async delete(key) {
        objects.delete(key);
      },
    },
    AI_VAULT_KEY: Buffer.alloc(32, 2).toString("base64"),
  };
  function call(
    path,
    method = "GET",
    payload,
    account = "alice",
    extraHeaders = {},
  ) {
    const headers = new Headers(extraHeaders);
    if (account) headers.set("oai-authenticated-user-id", account);
    let body;
    if (payload instanceof Blob) {
      body = payload;
      headers.set("content-type", payload.type);
    } else if (payload !== undefined) {
      body = JSON.stringify(payload);
      headers.set("content-type", "application/json");
    }
    return handleApi(
      new Request("https://learn.example/api/" + path, {
        headers,
        method,
        body,
      }),
      env,
    );
  }
  return { sql, env, objects, call };
}
