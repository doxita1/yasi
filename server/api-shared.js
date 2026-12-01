class RequestError extends Error {
  constructor(status, code, details = {}) {
    super(code);
    this.status = status;
    this.details = details;
  }
}
function fail(status, code, details) {
  throw new RequestError(status, code, details);
}
function json(value, status = 200) {
  return Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function bytesLimited(request, max) {
  if (Number(request.headers.get("content-length")) > max)
    fail(413, "payload_too_large");
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  let length = 0;
  const chunks = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > max) {
      await reader.cancel().catch(() => {});
      fail(413, "payload_too_large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}
async function body(request, { allowEmpty = false } = {}) {
  // A POST can have a zero-byte stream even when request.body is present.
  const optionalBytes = allowEmpty ? await bytesLimited(request, 128 * 1024) : null;
  if (allowEmpty && optionalBytes.length === 0) return {};
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    fail(415, "json_required");
  let data;
  const bytes = optionalBytes ?? await bytesLimited(request, 128 * 1024);
  try {
    data = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    fail(400, "invalid_json");
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    fail(400, "invalid_json");
  return data;
}
const stmt = (db, sql, ...args) => db.prepare(sql).bind(...args.map((value) => value ?? null));
const rows = async (db, sql, ...args) =>
  (await stmt(db, sql, ...args).all()).results;
const one = (db, sql, ...args) => stmt(db, sql, ...args).first();
const now = () => new Date().toISOString();
function requireMethod(actual, allowed) {
  if (!allowed.includes(actual)) fail(405, "method_not_allowed");
}

async function digest(text) {
  const raw = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(raw), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

const encode = (bytes) =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
const decode = (text) =>
  Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
async function vault(env) {
  try {
    const bytes = decode(env.AI_VAULT_KEY || "");
    if (bytes.byteLength === 32)
      return await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
        "encrypt",
        "decrypt",
      ]);
  } catch {
    /* Controlled error below. */
  }
  fail(503, "vault_unavailable");
}
const associated = (user, provider) =>
  new TextEncoder().encode(JSON.stringify([user, provider]));
async function seal(env, user, provider, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await vault(env);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: associated(user, provider) },
    key,
    new TextEncoder().encode(value),
  );
  return encode(iv) + "." + encode(new Uint8Array(ciphertext));
}
async function unseal(env, user, provider, value) {
  const key = await vault(env);
  try {
    const [vector, ciphertext] = value.split(".");
    const clear = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: decode(vector),
        additionalData: associated(user, provider),
      },
      key,
      decode(ciphertext),
    );
    return new TextDecoder().decode(clear);
  } catch {
    fail(503, "credential_unavailable");
  }
}
export { RequestError, fail, json, bytesLimited, body, stmt, rows, one, now, requireMethod, digest, seal, unseal };
