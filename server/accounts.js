import { audit, enforce, allowed, restrictedSession } from './admin.js';
import { body, digest, fail, json, now, one, requireMethod, rows, stmt } from "./api-shared.js";

const vaultName = "yasi_acct_vault";
const maxAccounts = 8;
const lifetimeSeconds = 7776000;
const iterations = 100000;
const colors = new Set(["forest", "sage", "blue", "plum", "amber", "rose"]);
const usernamePattern = /^[a-z0-9_.-]{3,32}$/;
const accountColumns = "account_id AS id, username, display_name AS displayName, avatar_color AS avatarColor";
const expiry = timestamp => new Date(Date.parse(timestamp) + lifetimeSeconds * 1000).toISOString();

function encode(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function decode(text) {
  return Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), ch => ch.charCodeAt(0));
}

async function derivePassword(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return ["pbkdf2-sha256", iterations, encode(salt), encode(await derivePassword(password, salt))].join("$");
}

async function passwordMatches(password, hash) {
  const match = /^pbkdf2-sha256\$100000\$([A-Za-z0-9_-]{22})\$([A-Za-z0-9_-]{43})$/.exec(hash || "");
  // Missing usernames take the same KDF and fixed-length comparison path.
  const salt = match ? decode(match[1]) : new Uint8Array(16);
  const expected = match ? decode(match[2]) : new Uint8Array(32);
  const actual = await derivePassword(password, salt);
  let difference = 0;
  for (let i = 0; i < actual.length; i++) difference |= actual[i] ^ expected[i];
  return difference === 0 && !!match;
}

function validPassword(value) {
  if (typeof value !== "string" || value.length > 256) return false;
  const length = Array.from(value).length;
  return length >= 6 && length <= 128;
}

function profileFields(data, defaultColor) {
  const displayName = typeof data.displayName === "string" ? data.displayName.trim() : "";
  if (!displayName || Array.from(displayName).length > 32 || /[\x00-\x1f\x7f]/.test(displayName))
    fail(400, "invalid_display_name");
  const avatarColor = data.avatarColor === undefined ? defaultColor : data.avatarColor;
  if (!colors.has(avatarColor)) fail(400, "invalid_avatar_color");
  return { displayName, avatarColor };
}

function makeContext(hostUserId, primary, sessions, selected) {
  const active = sessions.find(entry => entry.account.id === selected) ?? (hostUserId ? undefined : sessions[0]);
  return {
    activeOwner: active ? "local:" + active.account.id : hostUserId || "",
    activeAccountId: active?.account.id || (hostUserId ? "primary" : null),
    hostUserId: hostUserId || null,
    accounts: [...(hostUserId ? [primary] : []), ...sessions.map(entry => entry.account)],
    sessions,
  };
}

export async function resolveAccountContext(request, env, hostUser, includeProfile = true) {
  const encoded = (request.headers.get("cookie") || "").split(/;\s*/)
    .find(part => part.startsWith(vaultName + "="))?.slice(vaultName.length + 1) || "";
  const [selected, ...stored] = encoded.split(".", maxAccounts + 1);
  const tokens = [...new Set(stored.filter(token => /^[A-Za-z0-9_-]{43}$/.test(token)))];
  const hashes = await Promise.all(tokens.map(digest));
  if ((hostUser || hashes.length) && !env.DB) fail(503, "database_unavailable");
  const [profile, records] = await Promise.all([
    includeProfile && hostUser ? one(env.DB, "SELECT display_name AS displayName, avatar_color AS avatarColor FROM account_profiles WHERE owner=?", hostUser) : null,
    hashes.length ? rows(env.DB, `SELECT token_hash, a.account_id AS id, a.username,
      a.display_name AS displayName, a.avatar_color AS avatarColor
      FROM account_sessions s JOIN local_accounts a ON a.account_id=s.account_id
      WHERE token_hash IN (${hashes.map(() => "?").join(",")}) AND expires_at>?`, ...hashes, now()) : [],
  ]);
  const primary = { id: "primary", username: null, displayName: "主账号", avatarColor: "forest", ...profile };
  const sessions = [];
  for (const [i, hash] of hashes.entries()) {
    const record = records.find(row => row.token_hash === hash);
    if (!record || sessions.some(entry => entry.account.id === record.id)) continue;
    const { token_hash, ...account } = record;
    sessions.push({ hash: token_hash, token: tokens[i], account });
  }
  return makeContext(hostUser, primary, sessions, selected);
}

export function sessionPayload(context) {
  const { activeAccountId, activeOwner, hostUserId, accounts } = context;
  return {
    authenticated: !!activeOwner,
    userId: activeOwner || null,
    hostUserId,
    activeAccountId,
    accounts,
    ...(context.hostEmail ? { hostEmail: context.hostEmail } : {}),
    ...(context.isSuperAdmin
      ? { isSuperAdmin: true, ...(context.hostFullName ? { hostFullName: context.hostFullName } : {}) }
      : {}),
  };
}

export function accountResponse(context, status = 200, url) {
  const { activeAccountId, sessions } = context;
  const response = json(sessionPayload(context), status);
  if (url) {
    const vault = sessions.length ? [activeAccountId, ...sessions.map(entry => entry.token)].join(".") : "";
    response.headers.append("Set-Cookie", vaultName + "=" + vault +
      "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" + (sessions.length ? lifetimeSeconds : 0) + (url.protocol === "https:" ? "; Secure" : ""));
  }
  return response;
}

// D1 returns change counts in meta. The local SQLite adapter returns them directly.
const changed = result => (result.meta?.changes ?? result.changes) > 0;

async function authenticate(db, context, data, register, url) {
  const username = typeof data.username === "string" ? data.username.trim().toLowerCase() : "";
  let account, passwordHash;
  if (register) {
    if (!usernamePattern.test(username)) fail(400, "invalid_username");
    if (!validPassword(data.password)) fail(400, "invalid_password");
    account = { id: "acct_" + crypto.randomUUID(), username, ...profileFields(data, "forest") };
  } else {
    const valid = validPassword(data.password);
    const record = await one(db, "SELECT " + accountColumns + ", password_hash FROM local_accounts WHERE username=?", username);
    if (!(await passwordMatches(valid ? data.password : '', record?.password_hash)) || !valid) {
      await audit(db,context,'local_login_failed',usernamePattern.test(username)?username:null);
      fail(401,'invalid_credentials');
    }
    await enforce(db,context,username);
    ({ password_hash: passwordHash, ...account } = record);
  }
  const previous = context.sessions.find(entry => entry.account.id === account.id);
  if (!previous && context.sessions.length >= maxAccounts) {
    if (register && await one(db, "SELECT 1 FROM local_accounts WHERE username=?", username))
      fail(409, "username_taken");
    fail(409, "account_limit");
  }
  if (register) passwordHash = await hashPassword(data.password);

  const token = encode(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await digest(token);
  const timestamp = now();
  const writes = [];
  if (register) writes.push(stmt(db, `INSERT INTO local_accounts
    (account_id,username,display_name,avatar_color,password_hash,created_by_host,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(username) DO NOTHING`,
    account.id, username, account.displayName, account.avatarColor, passwordHash, context.hostUserId, timestamp, timestamp));
  // Verify that the credential we checked still exists when the transaction issues the session.
  writes.push(stmt(db, `INSERT INTO account_sessions(token_hash,account_id,created_at,last_used_at,expires_at)
    SELECT ?,account_id,?,?,? FROM local_accounts WHERE account_id=? AND password_hash=?`,
    hash, timestamp, timestamp, expiry(timestamp), account.id, passwordHash));
  if (previous) writes.push(stmt(db, `DELETE FROM account_sessions WHERE token_hash=?
    AND EXISTS (SELECT 1 FROM account_sessions WHERE token_hash=?)`, previous.hash, hash));
  const results = await db.batch(writes);
  if (!changed(results[0])) {
    if (register) fail(409, "username_taken");
    fail(401, "invalid_credentials");
  }
  await audit(db,context,register?'local_register':'local_login',username,'local:'+account.id);
  const entry = { account, token, hash };
  const sessions = previous ? context.sessions.map(other => other === previous ? entry : other) : [...context.sessions, entry];
  return accountResponse({...context,...makeContext(context.hostUserId, context.accounts[0], sessions, account.id)}, register ? 201 : 200, url);
}

async function switchTo(db, context, accountId, url) {
  if (accountId === "primary" && !context.hostUserId) fail(401, "sign_in_required");
  await enforce(db,context,context.sessions.find(entry=>entry.account.id===accountId)?.account.username);
  if (accountId !== "primary") {
    const entry = context.sessions.find(item => item.account.id === accountId);
    if (!entry) fail(401, "session_required");
    const timestamp = now();
    const result = await stmt(db, "UPDATE account_sessions SET last_used_at=?,expires_at=? WHERE token_hash=? AND expires_at>?",
      timestamp, expiry(timestamp), entry.hash, timestamp).run();
    if (!changed(result)) fail(401, "session_required");
  }

  return accountResponse({...context,...makeContext(context.hostUserId, context.accounts[0], context.sessions, accountId)}, 200, url);
}

async function logout(db, context, data, url) {
  const removed = data.all === true ? context.sessions : context.sessions.filter(entry => entry.account.id === data.accountId);
  if (data.all !== true && !removed.length) fail(401, "session_required");
  if (removed.length) {
    const hashes = removed.map(entry => entry.hash);
    await stmt(db, `DELETE FROM account_sessions WHERE token_hash IN (${hashes.map(() => "?").join(",")})`, ...hashes).run();
  }
  for(const entry of removed) await audit(db,context,'local_logout',entry.account.username,'local:'+entry.account.id);
  const sessions = context.sessions.filter(entry => !removed.includes(entry));
  const active = removed.some(entry => entry.account.id === context.activeAccountId)
    ? sessions[0]?.account.id || "primary" : context.activeAccountId;
  const next = {...context,...makeContext(context.hostUserId,context.accounts[0],sessions,active)};
  const response = accountResponse(next,200,url);
  if (await allowed(db,next,next.accounts.find(item=>item.id===active)?.username)) return response;
  const restricted=json(restrictedSession(next));
  restricted.headers.set('Set-Cookie', response.headers.get('Set-Cookie'));
  return restricted;
}

async function updateProfile(db, context, data) {
  const fields = profileFields(data);
  const timestamp = now();
  if (context.activeAccountId === "primary") {
    await stmt(db, `INSERT INTO account_profiles(owner,display_name,avatar_color,updated_at) VALUES(?,?,?,?)
      ON CONFLICT(owner) DO UPDATE SET display_name=excluded.display_name, avatar_color=excluded.avatar_color, updated_at=excluded.updated_at`,
      context.hostUserId, fields.displayName, fields.avatarColor, timestamp).run();
  } else {
    await stmt(db, "UPDATE local_accounts SET display_name=?,avatar_color=?,updated_at=? WHERE account_id=?",
      fields.displayName, fields.avatarColor, timestamp, context.activeAccountId).run();
  }
  Object.assign(context.accounts.find(account => account.id === context.activeAccountId), fields);
  return accountResponse(context);
}

async function updatePassword(db, context, data) {
  const id = context.activeAccountId;
  if (id === "primary") fail(400, "primary_account");
  if (!validPassword(data.newPassword)) fail(400, "invalid_password");
  if (!validPassword(data.currentPassword)) fail(401, "invalid_credentials");
  const record = await one(db, "SELECT password_hash FROM local_accounts WHERE account_id=?", id);
  if (!(await passwordMatches(data.currentPassword, record?.password_hash))) fail(401, "invalid_credentials");
  const passwordHash = await hashPassword(data.newPassword);
  const timestamp = now();
  const current = context.sessions.find(entry => entry.account.id === id);
  const [result] = await db.batch([
    stmt(db, `UPDATE local_accounts SET password_hash=?,updated_at=? WHERE account_id=? AND password_hash=?
      AND EXISTS (SELECT 1 FROM account_sessions WHERE token_hash=? AND expires_at>?)`,
      passwordHash, timestamp, id, record.password_hash, current.hash, timestamp),
    stmt(db, `DELETE FROM account_sessions WHERE account_id=? AND token_hash<>?
      AND EXISTS (SELECT 1 FROM local_accounts WHERE account_id=? AND password_hash=?)`,
      id, current.hash, id, passwordHash),
  ]);
  if (!changed(result)) fail(401, "invalid_credentials");
  return accountResponse(context);
}

export async function handleAccountApi(request, env, context, url) {
  const path = url.pathname;
  if (path === "/api/accounts") {
    requireMethod(request.method, ["GET"]);
    return accountResponse(context);
  }
  if (path === "/api/accounts/profile" || path === "/api/accounts/password") {
    requireMethod(request.method, ["PUT"]);
    const data = await body(request);
    return path.endsWith("/profile") ? updateProfile(env.DB, context, data) : updatePassword(env.DB, context, data);
  }
  requireMethod(request.method, ["POST"]);
  const data = await body(request);
  if (!context.activeOwner && !data.username && !data.password && !(context.settings.whitelistEnabled && path==='/api/accounts/logout')) fail(401, "sign_in_required");
  switch (path) {
    case "/api/accounts/register": return authenticate(env.DB, context, data, true, url);
    case "/api/accounts/login": return authenticate(env.DB, context, data, false, url);
    case "/api/accounts/switch": return switchTo(env.DB, context, data.accountId, url);
    case "/api/accounts/logout": return logout(env.DB, context, data, url);
    default: fail(404, "not_found");
  }
}
