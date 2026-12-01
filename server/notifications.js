import { policy, ownerAllowed } from './admin.js';
import { RequestError, fail, json, body, bytesLimited, one, rows, stmt, digest, seal, unseal, requireMethod } from "./api-shared.js";
import { generateNotificationDigest } from "./notification-digest.js";
import { checkedWebhookTarget, deliverNotification, validateResendKey } from "./notification-transport.js";

const sections = ["plan", "dueWords", "dailyPhrase", "weeklySummary"];
const weekdays = [1, 2, 3, 4, 5, 6, 0];
const defaultConfig = {
  enabled: false, channel: "resend", email: "", fromEmail: "", sendTime: "08:30",
  timezone: "Asia/Shanghai", days: weekdays, sections, hasSecret: false, hasCronToken: false,
  lastSentDate: null, lastStatus: null, lastError: null,
};

function readConfig(row) {
  if (!row) return { ...defaultConfig };
  return {
    enabled: !!row.enabled, channel: row.channel, email: row.email || "", fromEmail: row.from_email || "",
    sendTime: row.send_time, timezone: row.timezone, days: JSON.parse(row.days_json),
    sections: JSON.parse(row.sections_json), hasSecret: !!row.secret, hasCronToken: !!row.cron_token_hash,
    lastSentDate: row.last_sent_date, lastStatus: row.last_status, lastError: row.last_error,
  };
}

const savedConfig = (db, owner) => one(db, "SELECT * FROM notification_config WHERE owner=?", owner);

async function notificationSettings(db, owner) {
  const [row, logs] = await Promise.all([
    savedConfig(db, owner),
    rows(db, `SELECT id,sent_at AS sentAt,channel,status,subject,detail FROM notification_logs
      WHERE owner=? ORDER BY sent_at DESC,rowid DESC LIMIT 15`, owner),
  ]);
  return { config: readConfig(row), logs };
}

function validateList(value, allowed, code, message) {
  if (!Array.isArray(value) || !value.length || value.length > allowed.length ||
      value.some(item => !allowed.includes(item)) || new Set(value).size !== value.length)
    fail(400, code, { message });
}

function validateDigestOptions(config) {
  if (typeof config.timezone !== "string" || !config.timezone.length ||
      config.timezone.length > 80 || !/^[a-z][a-z0-9+_\-/]*$/i.test(config.timezone))
    fail(400, "invalid_timezone", { message: "请输入有效的 IANA 时区名称，如 Asia/Shanghai。" });
  try { new Intl.DateTimeFormat("en", { timeZone: config.timezone }); }
  catch { fail(400, "invalid_timezone", { message: "系统无法识别这个时区。" }); }
  validateList(config.sections, sections, "invalid_sections", "请至少选择一个有效的日报板块。");
}

function validateConfig(config) {
  validateDigestOptions(config);
  if (typeof config.enabled !== "boolean")
    fail(400, "invalid_enabled", { message: "推送开关必须为布尔值。" });
  if (!["resend", "webhook"].includes(config.channel))
    fail(400, "invalid_channel", { message: "请选择 Resend 或 Webhook 通道。" });
  for (const address of [config.email, config.fromEmail]) {
    if (typeof address !== "string" || (address && (address.length > 254 ||
        !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[-a-z0-9]*[a-z0-9])?(?:\.[a-z0-9](?:[-a-z0-9]*[a-z0-9])?)+$/i.test(address))))
      fail(400, "invalid_email", { message: "请输入有效的单个邮箱地址。" });
  }
  if (typeof config.sendTime !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(config.sendTime))
    fail(400, "invalid_send_time", { message: "推送时间应为 24 小时制 HH:MM。" });
  validateList(config.days, weekdays, "invalid_days", "请至少选择一个有效的推送星期。");
}

async function putConfig(request, env, owner, origin) {
  const input = await body(request);
  const previous = await savedConfig(env.DB, owner);
  const config = readConfig(previous);
  for (const key of ["enabled", "channel", "email", "fromEmail", "sendTime", "timezone", "days", "sections"]) {
    if (Object.hasOwn(input, key)) config[key] = input[key];
  }
  validateConfig(config);
  if (Object.hasOwn(input, "clearSecret") && typeof input.clearSecret !== "boolean")
    fail(400, "invalid_secret", { message: "清除凭据的选项无效。" });
  let secret = previous?.channel === config.channel ? previous.secret : null;
  if (input.clearSecret) secret = null;
  else if (input.secret !== undefined && input.secret !== "") {
    if (config.channel === "resend") validateResendKey(input.secret);
    else await checkedWebhookTarget(input.secret, env.NOTIFICATION_TRANSPORT);
    secret = await seal(env, owner, "notifications/" + config.channel, input.secret);
  }
  if (config.enabled && (!secret || (config.channel === "resend" && !config.email)))
    fail(400, "notification_incomplete", { message: "启用推送前请填写通道凭据，邮箱通道还需填写收件地址。" });
  // Monotonic per-account revision lets simultaneous reconfiguration fail cleanly
  // instead of pairing one tab's secret with another tab's selected channel.
  const updated = new Date(Math.max(Date.now(), (Date.parse(previous?.updated_at) || 0) + 1)).toISOString();
  const saved = await one(env.DB, `INSERT INTO notification_config
    (owner,enabled,channel,email,from_email,send_time,timezone,days_json,sections_json,secret,updated_at,site_origin)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner) DO UPDATE SET enabled=excluded.enabled,channel=excluded.channel,
    email=excluded.email,from_email=excluded.from_email,send_time=excluded.send_time,timezone=excluded.timezone,
    days_json=excluded.days_json,sections_json=excluded.sections_json,secret=excluded.secret,
    updated_at=excluded.updated_at,site_origin=excluded.site_origin WHERE notification_config.updated_at=? RETURNING owner`,
    owner, Number(config.enabled), config.channel, config.email, config.fromEmail, config.sendTime, config.timezone,
    JSON.stringify(config.days), JSON.stringify(config.sections), secret, updated, origin, previous?.updated_at ?? null);
  if (!saved) fail(409, "notification_config_changed", { message: "其他设备刚刚修改了推送配置，请刷新后重试。" });
  return notificationSettings(env.DB, owner);
}

async function issueToken(db, owner, origin) {
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, "0")).join("");
  await stmt(db, `INSERT INTO notification_config(owner,sections_json,cron_token_hash,updated_at,site_origin)
    VALUES(?,?,?,?,?) ON CONFLICT(owner) DO UPDATE SET cron_token_hash=excluded.cron_token_hash`,
    owner, JSON.stringify(sections), await digest(token), new Date().toISOString(), origin).run();
  return { cronToken: token };
}

function localSchedule(date, timezone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, month: "2-digit", day: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const { year, month, day, hour, minute } = Object.fromEntries(parts.map(p => [p.type, p.value]));
  const localDate = year + "-" + month + "-" + day;
  return { date: localDate, time: hour + ":" + minute, weekday: new Date(localDate + "T00:00:00Z").getUTCDay() };
}

async function optionalJson(request) {
  // Local HTTP adapters may expose an empty stream even for an empty POST.
  if (!request.body) return {};
  if (!request.headers.has("content-type")) {
    if ((await bytesLimited(request, 128 * 1024)).length) fail(415, "json_required");
    return {};
  }
  return body(request);
}

function safeProblem(error) {
  if (error instanceof RequestError && error.details.message) return error;
  const vaultFailure = error instanceof RequestError && ["credential_unavailable", "vault_unavailable"].includes(error.message);
  return new RequestError(503, vaultFailure ? error.message : "notification_unavailable", {
    message: vaultFailure ? "无法读取加密凭据，请检查服务端密钥或重新保存推送凭据。" : "暂时无法生成或投递日报，请稍后重试。",
  });
}

async function sendDigest(env, owner, row, { now = new Date(), test = false, force = false, scheduled = false, origin } = {}) {
  const db = env.DB, config = readConfig(row);
  const local = localSchedule(now, config.timezone);
  if (!test && !force) {
    if (!config.enabled) return { skipped: "disabled" };
    if (config.lastSentDate === local.date) return { skipped: "already_sent_today" };
    if (!config.days.includes(local.weekday)) return { skipped: "weekday" };
    if (local.time < config.sendTime) return { skipped: "before_send_time" };
  }
  const regular = !test && !force;
  const id = regular ? "daily-" + await digest(JSON.stringify([owner, local.date])) : crypto.randomUUID();
  const timestamp = now.toISOString();
  const fallbackSubject = (test ? "[测试] " : "") + "拾阶英语 · 学习日报 " + local.date;
  if (scheduled && config.lastStatus === "failed") {
    const previous = await one(db, `SELECT 1 FROM notification_logs WHERE owner=? AND status='failed'
      AND id LIKE 'retry-%' AND sent_at>? LIMIT 1`, owner, new Date(now.getTime() - 15 * 60000).toISOString());
    if (previous) return { skipped: "retry_later" };
  }
  // The unique daily ID is a cross-isolate lock. Claim before any network I/O.
  // An interrupted, unacknowledged send stays visible and can be retried explicitly with force.
  const claim = await one(db, `INSERT INTO notification_logs(id,owner,sent_at,channel,status,subject,detail)
    SELECT ?,?,?,?,'sending',?,NULL WHERE ? OR EXISTS(
      SELECT 1 FROM notification_config WHERE owner=? AND updated_at=?
        AND (? OR (enabled=1 AND COALESCE(last_sent_date,'')<>?)))
    ON CONFLICT(id) DO NOTHING RETURNING id`, id, owner, timestamp, config.channel, fallbackSubject,
    Number(test && !row), owner, row?.updated_at ?? null, Number(!regular), local.date);
  if (!claim) {
    const latest = await savedConfig(db, owner);
    if (regular && latest?.last_sent_date === local.date) return { skipped: "already_sent_today" };
    if (latest?.updated_at !== row?.updated_at) return { skipped: "config_changed" };
    if (regular && (await one(db, "SELECT status FROM notification_logs WHERE id=? AND owner=?", id, owner))?.status === "uncertain")
      return { skipped: "delivery_unconfirmed" };
    return { skipped: "in_progress" };
  }
  let problem, subject = fallbackSubject;
  try {
    if (!row?.secret || (config.channel === "resend" && !config.email))
      fail(409, "notification_incomplete", { message: "请先保存通道凭据和收件设置。" });
    const secret = await unseal(env, owner, "notifications/" + config.channel, row.secret);
    const result = await generateNotificationDigest(db, owner, {
      sections: config.sections, timezone: config.timezone, siteUrl: env.NOTIFICATION_SITE_URL || row.site_origin || origin, now,
    });
    if (test) {
      result.subject = "[测试] " + result.subject;
      result.text = "[测试] " + result.text;
    }
    subject = result.subject;
    await deliverNotification(env, config, secret, result, id);
  } catch (error) { problem = safeProblem(error); }
  const status = problem?.message === "notification_uncertain" ? "uncertain" : problem ? "failed" : "sent";
  const detail = problem?.details.message || "服务已接受本次投递。";
  const logId = status === "failed" && regular ? "retry-" + crypto.randomUUID() : id;
  await db.batch([
    stmt(db, "UPDATE notification_logs SET id=?,status=?,subject=?,detail=? WHERE id=? AND owner=?",
      logId, status, subject, detail, id, owner),
    stmt(db, `UPDATE notification_config SET last_status=?,last_error=?,
      last_sent_date=CASE WHEN ? AND COALESCE(last_sent_date,'')<? THEN ? ELSE last_sent_date END WHERE owner=?`,
      status, problem ? detail : null, Number(!test && !problem), local.date, local.date, owner),
  ]);
  if (problem) throw problem;
  return { sent: true, subject, message: detail };
}

export async function handleNotificationApi(request, env, owner, url) {
  const path = url.pathname.slice("/api/notifications".length);
  if (!path) {
    requireMethod(request.method, ["GET", "PUT"]);
    return json(request.method === "GET" ? await notificationSettings(env.DB, owner) :
      await putConfig(request, env, owner, url.origin));
  }
  requireMethod(request.method, ["POST"]);
  if (path === "/token") return json(await issueToken(env.DB, owner, url.origin));
  if (path === "/test") return json(await sendDigest(env, owner, await savedConfig(env.DB, owner), { test: true, origin: url.origin }));
  if (path === "/preview") {
    const input = await optionalJson(request);
    const config = readConfig(await savedConfig(env.DB, owner));
    if (Object.hasOwn(input, "sections")) config.sections = input.sections;
    if (Object.hasOwn(input, "timezone")) config.timezone = input.timezone;
    validateDigestOptions(config);
    return json(await generateNotificationDigest(env.DB, owner, {
      ...config, siteUrl: env.NOTIFICATION_SITE_URL || url.origin,
    }));
  }
  fail(404, "not_found");
}

export async function handleNotificationDispatch(request, env) {
  let response;
  try {
    requireMethod(request.method, ["OPTIONS", "POST"]);
    if (request.method === "OPTIONS") response = new Response(null, { status: 204 });
    else {
      const token = /^Bearer ([a-f0-9]{64})$/i.exec(request.headers.get("authorization") || "")?.[1];
      if (!token) fail(401, "invalid_cron_token");
      const row = await one(env.DB, "SELECT * FROM notification_config WHERE cron_token_hash=?", await digest(token));
      if (!row) fail(401, "invalid_cron_token");
      if (!await ownerAllowed(env.DB,row.owner,await policy(env.DB))) fail(403,'whitelist_required');
      const input = await optionalJson(request);
      if (input.force !== undefined && typeof input.force !== "boolean") fail(400, "invalid_force");
      response = json(await sendDigest(env, row.owner, row, { force: input.force, origin: new URL(request.url).origin }));
    }
  } catch (error) {
    response = error instanceof RequestError ? json({ error: error.message, ...error.details }, error.status) :
      json({ error: "service_unavailable" }, 503);
  }
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function runScheduledNotifications(env, now = new Date()) {
  const totals = { sent: 0, skipped: 0, failed: 0 };
  let after = "";
  while (true) {
    const page = await rows(env.DB, "SELECT * FROM notification_config WHERE enabled=1 AND owner>? ORDER BY owner LIMIT 64", after);
    const settings = await policy(env.DB);
    for (const row of page) {
      try {
        if (!await ownerAllowed(env.DB,row.owner,settings)) {totals.skipped++; continue;}
        const result = await sendDigest(env, row.owner, row, { now, scheduled: true });
        totals[result.sent ? "sent" : "skipped"]++;
      } catch { totals.failed++; }
    }
    if (page.length < 64) return totals;
    after = page.at(-1).owner;
  }
}
