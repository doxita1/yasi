import {
  body,
  fail,
  json,
  now,
  one,
  rows,
  stmt,
  requireMethod,
} from "./api-shared.js";

const admins = Object.freeze(["doxita55@gmail.com", "qiqiaoshuang@gmail.com"]);
const since = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
const norm = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
export function hostIdentity(request, hostUserId) {
  const hostEmail =
    hostUserId && !hostUserId.startsWith("local:")
      ? norm(request.headers.get("oai-authenticated-user-email"))
      : "";
  let hostFullName =
    hostUserId && request.headers.get("oai-authenticated-user-full-name");
  if (
    hostFullName &&
    request.headers.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
  ) {
    try {
      hostFullName = decodeURIComponent(hostFullName);
    } catch {
      hostFullName = null;
    }
  }
  return {
    hostEmail,
    hostFullName,
    isSuperAdmin: admins.includes(hostEmail),
    country: request.cf?.country || null,
    agent: request.headers.get("user-agent")?.slice(0, 240) || null,
  };
}
const policySQL = "SELECT whitelist_enabled,blocked_message,updated_by,updated_at FROM site_access_settings WHERE id='global'";
function accessPolicy(row) {
  return {
    whitelistEnabled: !!row?.whitelist_enabled,
    blockedMessage: row?.blocked_message || "",
    updatedBy: row?.updated_by || null,
    updatedAt: row?.updated_at || null,
  };
}
export async function policy(db) {
  return accessPolicy(await one(db, policySQL));
}
export async function allowed(db, ctx, username) {
  return (
    !ctx.settings.whitelistEnabled ||
    ctx.isSuperAdmin ||
    !!(await one(
      db,
      "SELECT 1 FROM site_whitelist WHERE enabled=1 AND ((entry_type='email' AND identifier=?) OR (entry_type='username' AND identifier=?))",
      ctx.hostEmail || null,
      username || null,
    ))
  );
}
export async function ownerAllowed(db, owner, settings) {
  if (!settings.whitelistEnabled) return true;
  const local = owner.startsWith("local:");
  const record = local
    ? await one(
        db,
        "SELECT username FROM local_accounts WHERE account_id=?",
        owner.slice(6),
      )
    : await one(db, "SELECT email FROM host_users WHERE host_user_id=?", owner);
  const hostEmail = norm(record?.email);
  return allowed(
    db,
    {
      settings,
      hostEmail,
      isSuperAdmin: admins.includes(hostEmail),
    },
    record?.username,
  );
}
const trimEvents = (db) =>
  stmt(
    db,
    "DELETE FROM auth_events WHERE id IN (SELECT id FROM auth_events ORDER BY created_at DESC,rowid DESC LIMIT -1 OFFSET 2000)",
  );
function event(
  db,
  ctx,
  type,
  username,
  owner,
  detail,
  condition = "",
  args = [],
) {
  return stmt(
    db,
    "INSERT INTO auth_events (id,event_type,actor_owner,host_user_id,email,username,detail,country,user_agent,created_at) SELECT ?,?,?,?,?,?,?,?,?,? " +
      condition,
    crypto.randomUUID(),
    type,
    owner || null,
    ctx.hostUserId,
    ctx.hostEmail || null,
    username || null,
    detail || null,
    ctx.country,
    ctx.agent,
    now(),
    ...args,
  );
}
export async function audit(
  db,
  ctx,
  type,
  username,
  owner = ctx.activeOwner,
  detail = null,
) {
  const blocked = type === "whitelist_blocked";
  await db.batch([
    event(
      db,
      ctx,
      type,
      username,
      owner,
      detail,
      blocked
        ? "WHERE NOT EXISTS(SELECT 1 FROM auth_events WHERE event_type='whitelist_blocked' AND host_user_id IS ? AND username IS ? AND created_at>?)"
        : "",
      blocked ? [ctx.hostUserId, username || null, since(15)] : [],
    ),
    trimEvents(db),
  ]);
}
export async function visit(db, ctx) {
  if (!ctx.hostUserId) return;
  const prev = await one(
    db,
    "SELECT last_seen_at,email,full_name,last_active_owner,last_ip_country FROM host_users WHERE host_user_id=?",
    ctx.hostUserId,
  );
  if (
    prev &&
    prev.last_seen_at > since(5) &&
    prev.email === (ctx.hostEmail || null) &&
    prev.full_name === (ctx.hostFullName || null) &&
    prev.last_ip_country === ctx.country &&
    prev.last_active_owner === ctx.activeOwner
  )
    return;
  const cutoff = since(30),
    stamp = now();
  await db.batch([
    event(
      db,
      ctx,
      "host_login",
      null,
      ctx.hostUserId,
      null,
      "WHERE NOT EXISTS(SELECT 1 FROM host_users WHERE host_user_id=? AND last_seen_at>=?)",
      [ctx.hostUserId, cutoff],
    ),
    stmt(
      db,
      "INSERT INTO host_users(host_user_id,email,full_name,first_seen_at,last_seen_at,last_ip_country,last_active_owner) VALUES(?,?,?,?,?,?,?) ON CONFLICT(host_user_id) DO UPDATE SET login_count=login_count+(last_seen_at<?),last_seen_at=excluded.last_seen_at,email=excluded.email,full_name=excluded.full_name,last_active_owner=excluded.last_active_owner,last_ip_country=excluded.last_ip_country",
      ctx.hostUserId,
      ctx.hostEmail || null,
      ctx.hostFullName || null,
      stamp,
      stamp,
      ctx.country,
      ctx.activeOwner,
      cutoff,
    ),
    trimEvents(db),
  ]);
}
export async function enforce(db, ctx, username) {
  if (await allowed(db, ctx, username)) return;
  await audit(db, ctx, "whitelist_blocked", username);
  fail(403, "whitelist_required", { message: ctx.settings.blockedMessage });
}

async function readBatch(db, queries) {
  const entries = Object.entries(queries);
  const results = await db.batch(entries.map(([, statement]) => statement));
  return Object.fromEntries(entries.map(([key], i) => [key, results[i].results]));
}

function indexBy(records, key = "owner") {
  return new Map(records.map((record) => [record[key], record]));
}

function readProgressProfile(value) {
  if (value) {
    try {
      const profile = JSON.parse(value);
      if (profile && typeof profile === "object" && !Array.isArray(profile))
        return profile;
    } catch {
      // Legacy progress rows can contain malformed JSON.
    }
  }
  return null;
}

function userQueries(db, singleOwner = null) {
  const scoped = singleOwner !== null;
  const accountId = singleOwner?.startsWith("local:") ? singleOwner.slice(6) : null;
  const ownerArgs = scoped ? [singleOwner] : [];
  const accountArgs = scoped ? [accountId] : [];
  const ownerWhere = scoped ? " WHERE owner=?" : "";
  const accountWhere = scoped ? " WHERE account_id=?" : "";
  const grouped = (sql) =>
    stmt(db, sql + ownerWhere + " GROUP BY owner", ...ownerArgs);
  const whitelistSQL = "SELECT id,entry_type,identifier,enabled FROM site_whitelist";

  return {
    hosts: stmt(
      db,
      "SELECT host_user_id,email,full_name,first_seen_at,last_seen_at,last_ip_country,login_count FROM host_users" +
        (scoped ? " WHERE host_user_id=?" : ""),
      ...ownerArgs,
    ),
    accounts: stmt(
      db,
      `SELECT a.account_id,a.username,a.display_name,a.avatar_color,a.created_by_host,a.created_at,a.updated_at,h.email AS creatorEmail
       FROM local_accounts a LEFT JOIN host_users h ON h.host_user_id=a.created_by_host` + accountWhere,
      ...accountArgs,
    ),
    profiles: stmt(
      db,
      "SELECT owner,display_name,avatar_color,updated_at FROM account_profiles" + ownerWhere,
      ...ownerArgs,
    ),
    sessionCounts: stmt(
      db,
      `SELECT account_id,max(last_used_at) AS lastUsedAt,
              sum(CASE WHEN expires_at>? THEN 1 ELSE 0 END) AS activeSessionsCount
       FROM account_sessions` + accountWhere + " GROUP BY account_id",
      now(), ...accountArgs,
    ),
    logins: stmt(
      db,
      `SELECT actor_owner AS owner,count(*) AS loginCount FROM auth_events
       WHERE event_type IN ('local_register','local_login') AND actor_owner IS NOT NULL` +
        (scoped ? " AND actor_owner=?" : "") + " GROUP BY actor_owner",
      ...ownerArgs,
    ),
    progressCounts: grouped(`SELECT owner,count(*) AS progressCount,
      sum(CASE WHEN k LIKE 'review.%' THEN 1 ELSE 0 END) AS reviewCount,
      sum(CASE WHEN json_valid(value) AND json_extract(value,'$.completed')=1 THEN 1 ELSE 0 END) AS completedUnitsCount,
      max(CASE WHEN json_valid(value) THEN json_extract(value,'$.updatedAt') END) AS lastProgressAt,
      max(CASE WHEN k='profile' AND json_valid(value) THEN value END) AS profileJson
      FROM progress`),
    attemptCounts: grouped("SELECT owner,count(*) AS attemptsCount,max(created_at) AS lastAttemptAt FROM attempts"),
    draftCounts: grouped("SELECT owner,count(*) AS draftsCount,max(updated_at) AS lastDraftAt FROM drafts"),
    recordingCounts: grouped(`SELECT owner,count(*) AS recordingsCount,coalesce(sum(size),0) AS recordingBytes,
      max(created_at) AS lastRecordingAt FROM recordings`),
    configuredProviders: stmt(
      db,
      "SELECT owner,group_concat(provider) AS aiProviders FROM ai_config WHERE secret IS NOT NULL" +
        (scoped ? " AND owner=?" : "") + " GROUP BY owner",
      ...ownerArgs,
    ),
    // A legacy owner can have only AI settings, even without a configured provider.
    unconfiguredOwners: stmt(
      db,
      "SELECT DISTINCT owner FROM ai_config WHERE secret IS NULL" +
        (scoped ? " AND owner=?" : ""),
      ...ownerArgs,
    ),
    notifications: stmt(
      db,
      "SELECT owner,enabled,channel FROM notification_config" + ownerWhere,
      ...ownerArgs,
    ),
    entries: scoped
      ? stmt(db, whitelistSQL + ` WHERE (entry_type='email' AND identifier=(SELECT email FROM host_users WHERE host_user_id=?))
          OR (entry_type='username' AND identifier=(SELECT username FROM local_accounts WHERE account_id=?))`, singleOwner, accountId)
      : stmt(db, whitelistSQL),
  };
}

function buildUsers(data) {
  const hosts = indexBy(data.hosts, "host_user_id");
  const accounts = indexBy(data.accounts, "account_id");
  const profiles = indexBy(data.profiles);
  const sessions = indexBy(data.sessionCounts, "account_id");
  const logins = indexBy(data.logins);
  const progress = indexBy(data.progressCounts);
  const attempts = indexBy(data.attemptCounts);
  const drafts = indexBy(data.draftCounts);
  const recordings = indexBy(data.recordingCounts);
  const providers = indexBy(data.configuredProviders);
  const notifications = indexBy(data.notifications);

  const owners = new Set([
    ...hosts.keys(), ...Array.from(accounts.keys(), (id) => "local:" + id),
    ...profiles.keys(), ...progress.keys(), ...attempts.keys(), ...drafts.keys(),
    ...recordings.keys(), ...providers.keys(), ...data.unconfiguredOwners.map((row) => row.owner),
    ...notifications.keys(),
  ]);

  const whitelist = new Map(data.entries.map((row) => [row.entry_type + ":" + row.identifier, row]));

  // Preserve the original owner order for ties in the API's activity and date sorts.
  return [...owners].sort().map((owner) => {
    const isLocal = owner.startsWith("local:");
    const host = hosts.get(owner);
    const account = isLocal ? accounts.get(owner.slice(6)) : null;
    const profile = profiles.get(owner);
    const session = sessions.get(account?.account_id);
    const work = progress.get(owner);
    const attempt = attempts.get(owner);
    const draft = drafts.get(owner);
    const recording = recordings.get(owner);
    const notification = notifications.get(owner);
    const plan = readProgressProfile(work?.profileJson);
    const entry = (host?.email != null && whitelist.get("email:" + host.email)) ||
      (account && whitelist.get("username:" + account.username));
    const isSuperAdmin = admins.includes(host?.email);
    const lastActiveAt = [
      host?.last_seen_at, account?.updated_at, profile?.updated_at, session?.lastUsedAt,
      attempt?.lastAttemptAt, draft?.lastDraftAt, recording?.lastRecordingAt, work?.lastProgressAt,
    ].reduce((latest, stamp) => typeof stamp === "string" && stamp > latest ? stamp : latest, "");

    return {
      owner,
      kind: isLocal ? "local" : "chatgpt",
      accountId: account?.account_id ?? null,
      username: account?.username ?? null,
      email: host?.email ?? null,
      displayName: account?.display_name ?? profile?.display_name ?? host?.full_name ??
        account?.username ?? host?.email ?? owner,
      avatarColor: account?.avatar_color ?? profile?.avatar_color ?? "forest",
      createdByHost: account?.created_by_host ?? null,
      createdByHostEmail: account?.creatorEmail ?? null,
      registeredAt: account?.created_at ?? host?.first_seen_at ?? null,
      country: host?.last_ip_country ?? null,
      lastActiveAt: lastActiveAt || null,
      loginCount: host?.login_count ?? logins.get(owner)?.loginCount ?? 0,
      activeSessionsCount: session?.activeSessionsCount ?? 0,
      whitelistEntryId: entry?.id ?? null,
      isSuperAdmin,
      isWhitelisted: !!entry?.enabled || isSuperAdmin,
      stats: {
        progressCount: work?.progressCount ?? 0,
        attemptsCount: attempt?.attemptsCount ?? 0,
        draftsCount: draft?.draftsCount ?? 0,
        recordingsCount: recording?.recordingsCount ?? 0,
        recordingBytes: recording?.recordingBytes ?? 0,
        reviewCount: work?.reviewCount ?? 0,
        completedUnitsCount: work?.completedUnitsCount ?? 0,
        aiProviders: providers.get(owner)?.aiProviders?.split(",") ?? [],
        notificationEnabled: !!notification?.enabled,
        notificationChannel: notification?.channel ?? null,
        track: plan?.track ?? null,
        targetBand: plan?.targetBand ?? null,
        dailyMinutes: plan?.dailyMinutes ?? null,
        planMode: plan?.planMode ?? null,
      },
    };
  });
}
const eventSQL = `SELECT e.id,event_type AS eventType,actor_owner AS actorOwner,host_user_id AS hostUserId,email,username,detail,country,user_agent AS userAgent,created_at AS createdAt,EXISTS(SELECT 1 FROM site_whitelist WHERE enabled=1 AND ((entry_type='email' AND identifier=e.email) OR (entry_type='username' AND identifier=e.username))) matched,(SELECT id FROM site_whitelist WHERE enabled=0 AND ((entry_type='username' AND identifier=e.username) OR (e.username IS NULL AND entry_type='email' AND identifier=e.email)) LIMIT 1) AS pausedEntryId FROM auth_events e`;
function eventQuery(db, where, args, limit, offset = 0) {
  return stmt(db, eventSQL + where + " ORDER BY created_at DESC,e.rowid DESC LIMIT ? OFFSET ?",
    ...args, limit, offset);
}
function formatEvents(events) {
  return events.map(({ matched, ...entry }) => ({
    ...entry,
    isSuperAdmin: admins.includes(entry.email),
    isWhitelisted: !!matched || admins.includes(entry.email),
  }));
}
async function userList(db, singleOwner = null) {
  const data = await readBatch(db, { ...userQueries(db, singleOwner), policy: stmt(db, policySQL) });
  return { users: buildUsers(data), accessPolicy: accessPolicy(data.policy[0]) };
}
async function report(db, owner) {
  const data = await readBatch(db, {
    ...userQueries(db, owner),
    sessions: stmt(
      db,
      "SELECT created_at AS createdAt,last_used_at AS lastUsedAt,expires_at AS expiresAt FROM account_sessions WHERE account_id=? AND expires_at>? ORDER BY last_used_at DESC",
      owner.startsWith("local:") ? owner.slice(6) : null,
      now(),
    ),
    progress: stmt(
      db,
      "SELECT k AS key,json_extract(value,'$.updatedAt') AS updatedAt,json_extract(value,'$.completed') AS completed FROM progress WHERE owner=? AND json_valid(value) AND k!='profile' ORDER BY updatedAt DESC LIMIT 20",
      owner,
    ),
    attempts: stmt(
      db,
      "SELECT id,created_at AS createdAt,json_extract(value,'$.skill') skill,json_extract(value,'$.correct') correct FROM attempts WHERE owner=? AND json_valid(value) ORDER BY created_at DESC LIMIT 20",
      owner,
    ),
    drafts: stmt(
      db,
      "SELECT k AS key,revision,length(text) charCount,updated_at AS updatedAt FROM drafts WHERE owner=? ORDER BY updated_at DESC LIMIT 15",
      owner,
    ),
    recordings: stmt(
      db,
      "SELECT id,type,size,created_at AS createdAt FROM recordings WHERE owner=? ORDER BY created_at DESC LIMIT 15",
      owner,
    ),
    providers: stmt(
      db,
      "SELECT provider,model,deep_model deepModel,base_url baseUrl FROM ai_config WHERE owner=?",
      owner,
    ),
    linkedAccounts: stmt(
      db,
      "SELECT account_id AS accountId,username,display_name AS displayName FROM local_accounts WHERE created_by_host=?",
      owner,
    ),
    authEvents: eventQuery(db, " WHERE actor_owner=? OR host_user_id=?", [owner, owner], 25),
  });
  const [user] = buildUsers(data);
  if (!user) fail(404, "not_found");
  return {
    user,
    profile: {
      displayName: user.displayName,
      avatarColor: user.avatarColor,
      ...user.stats,
    },
    sessions: data.sessions,
    progress: data.progress,
    attempts: data.attempts,
    drafts: data.drafts,
    recordings: data.recordings,
    providers: data.providers,
    notification: {
      enabled: user.stats.notificationEnabled,
      channel: user.stats.notificationChannel,
    },
    linkedAccounts: data.linkedAccounts,
    authEvents: formatEvents(data.authEvents),
  };
}
async function overview(db, ctx) {
  const since7 = since(7 * 1440);
  const since14 = since(14 * 1440);
  const data = await readBatch(db, {
    ...userQueries(db),
    dailyEvents: stmt(
      db,
      `SELECT substr(created_at,1,10) AS day, actor_owner AS owner,
              event_type IN ('host_login','local_login') AS logins,
              event_type='local_register' AS registrations
       FROM auth_events
       WHERE created_at>=? AND event_type IN ('host_login','local_login','local_register')`,
      since14,
    ),
    dailyHosts: stmt(
      db,
      "SELECT substr(last_seen_at,1,10) AS day, host_user_id AS owner FROM host_users WHERE last_seen_at>=?",
      since14,
    ),
    dailyAttempts: stmt(
      db,
      "SELECT DISTINCT substr(created_at,1,10) AS day, owner FROM attempts WHERE created_at>=?",
      since14,
    ),
    dailyDrafts: stmt(
      db,
      "SELECT DISTINCT substr(updated_at,1,10) AS day, owner FROM drafts WHERE updated_at>=?",
      since14,
    ),
    dailyRecordings: stmt(
      db,
      "SELECT DISTINCT substr(created_at,1,10) AS day, owner FROM recordings WHERE created_at>=?",
      since14,
    ),
    policy: stmt(db, policySQL),
    blocked: stmt(db, "SELECT count(*) n FROM auth_events WHERE event_type='whitelist_blocked' AND created_at>=?", since7),
    highlights: eventQuery(db, " WHERE event_type IN ('local_register','whitelist_blocked')", [], 6),
  });
  const users = buildUsers(data);
  const sum = (key) => users.reduce((total, user) => total + (user.stats[key] || 0), 0);
  const count = (fn) => users.filter(fn).length;
  const daily = new Map();
  const cutoffTime = Date.parse(since14);
  for (let offset = 1; offset <= 14; offset++) {
    const day = new Date(cutoffTime + offset * 86400000).toISOString().slice(0, 10);
    daily.set(day, { day, logins: 0, registrations: 0, owners: new Set() });
  }
  for (const source of [data.dailyEvents, data.dailyHosts, data.dailyAttempts, data.dailyDrafts, data.dailyRecordings]) {
    for (const { day, owner, logins = 0, registrations = 0 } of source) {
      const entry = daily.get(day);
      if (!entry) continue;
      entry.logins += logins;
      entry.registrations += registrations;
      if (owner != null) entry.owners.add(owner);
    }
  }
  return {
    admin: {
      email: ctx.hostEmail,
      fullName: ctx.hostFullName,
      hostUserId: ctx.hostUserId,
      superAdmins: admins,
    },
    accessPolicy: accessPolicy(data.policy[0]),
    metrics: {
      totalUsers: users.length,
      hostUsersCount: count((u) => u.kind === "chatgpt"),
      localAccountsCount: count((u) => u.kind === "local"),
      activeSessionsCount: users.reduce(
        (total, u) => total + u.activeSessionsCount,
        0,
      ),
      activeLast24h: count((u) => u.lastActiveAt >= since(1440)),
      activeLast7d: count((u) => u.lastActiveAt >= since7),
      newLocal7d: count((u) => u.kind === "local" && u.registeredAt >= since7),
      newHost7d: count((u) => u.kind === "chatgpt" && u.registeredAt >= since7),
      blockedLast7d: data.blocked[0].n,
      totalProgressRows: sum("progressCount"),
      totalAttempts: sum("attemptsCount"),
      totalDrafts: sum("draftsCount"),
      totalRecordings: sum("recordingsCount"),
      totalRecordingBytes: sum("recordingBytes"),
      aiConfiguredUsers: count((u) => u.stats.aiProviders.length),
      notificationsEnabledUsers: count((u) => u.stats.notificationEnabled),
    },
    dailyActivity: Array.from(
      daily.values(),
      ({ day, logins, registrations, owners }) => ({
        day,
        logins,
        registrations,
        activeUsers: owners.size,
      }),
    ),
    highlights: formatEvents(data.highlights),
  };
}
const textField = (value, max) => {
  if (
    typeof value !== "string" ||
    [...value].length > max ||
    /[\x00-\x1f\x7f]/.test(value)
  )
    fail(400, "invalid_text");
  return value.trim();
};
function decodeId(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    fail(400, "invalid_id");
  }
}
async function adminApi(request, url, db, ctx) {
  const [, , , route, id, action, ...extra] = url.pathname.split("/"),
    method = request.method,
    query = url.searchParams,
    search = norm(query.get("q")),
    type = query.get("type"),
    stamp = now();
  if (extra.length) fail(404, "not_found");
  if (route === "overview" && !id) {
    requireMethod(method, ["GET"]);
    return json(await overview(db, ctx));
  }
  if (route === "users") {
    if (action === "revoke-sessions") {
      requireMethod(method, ["POST"]);
      const owner = decodeId(id);
      if (!owner.startsWith("local:")) fail(400, "local_only");
      await db.batch([
        stmt(
          db,
          "DELETE FROM account_sessions WHERE account_id=? AND expires_at>?",
          owner.slice(6),
          stamp,
        ),
        event(db, ctx, "admin_session_revoke", null, ctx.hostUserId, owner),
        trimEvents(db),
      ]);
      return json({ ok: true });
    }
    requireMethod(method, ["GET"]);
    if (action) fail(404, "not_found");
    if (id) return json(await report(db, decodeId(id)));
    const list = await userList(db);
    const users = list.users.filter(
      (u) =>
        (!type ||
          type === "all" ||
          u.kind === type ||
          (type === "admin" && u.isSuperAdmin) ||
          (type === "whitelisted" && u.isWhitelisted) ||
          (type === "active7d" && u.lastActiveAt >= since(10080))) &&
        [u.owner, u.username, u.email, u.displayName].some((v) =>
          norm(v).includes(search),
        ),
    );
    const sort = query.get("sort");
    users.sort((a, b) =>
      sort === "activity"
        ? b.stats.attemptsCount +
          b.stats.progressCount -
          (a.stats.attemptsCount + a.stats.progressCount)
        : String(
            (sort === "registered" ? b.registeredAt : b.lastActiveAt) || "",
          ).localeCompare(
            String(
              (sort === "registered" ? a.registeredAt : a.lastActiveAt) || "",
            ),
          ),
    );
    return json({ users, accessPolicy: list.accessPolicy });
  }
  if (route === "activity" && !id) {
    requireMethod(method, ["GET"]);
    const limit = Math.min(
        200,
        Math.max(1, parseInt(query.get("limit")) || 80),
      ),
      offset = Math.max(0, parseInt(query.get("offset")) || 0);
    const data = await readBatch(db, {
      events: eventQuery(
        db,
        " WHERE (?='' OR event_type=?) AND instr(lower(coalesce(email,'')||' '||coalesce(username,'')||' '||coalesce(actor_owner,'')||' '||event_type),?)>0",
        [type === "all" ? "" : type || "", type || "", search],
        limit,
        offset,
      ),
      policy: stmt(db, policySQL),
    });
    return json({ events: formatEvents(data.events), accessPolicy: accessPolicy(data.policy[0]) });
  }
  if (route !== "whitelist" || action) fail(404, "not_found");
  if (!id && method === "GET") {
    const data = await readBatch(db, {
      policy: stmt(db, policySQL),
      entries: stmt(
        db,
        `SELECT w.id,w.entry_type entryType,w.identifier,w.note,w.enabled,w.added_by addedBy,w.created_at createdAt,w.updated_at updatedAt,coalesce(max(h.last_seen_at),max(l.updated_at)) lastActiveAt FROM site_whitelist w LEFT JOIN host_users h ON w.entry_type='email' AND w.identifier=h.email LEFT JOIN local_accounts l ON w.entry_type='username' AND w.identifier=l.username GROUP BY w.id ORDER BY w.created_at DESC`,
      ),
    });
    return json({
      settings: accessPolicy(data.policy[0]),
      superAdmins: admins,
      entries: data.entries.map((e) => ({
        ...e,
        enabled: !!e.enabled,
        userExists: !!e.lastActiveAt,
      })),
    });
  }
  if (id === "settings") {
    requireMethod(method, ["PUT"]);
    const data = await body(request);
    if (typeof data.whitelistEnabled !== "boolean") fail(400, "invalid_mode");
    const message =
      data.blockedMessage === undefined
        ? null
        : textField(data.blockedMessage, 240);
    await db.batch([
      stmt(
        db,
        "INSERT INTO site_access_settings VALUES('global',?,coalesce(?,''),?,?) ON CONFLICT(id) DO UPDATE SET whitelist_enabled=excluded.whitelist_enabled,blocked_message=coalesce(?,blocked_message),updated_by=excluded.updated_by,updated_at=excluded.updated_at",
        +data.whitelistEnabled,
        message,
        ctx.hostEmail,
        stamp,
        message,
      ),
      event(
        db,
        ctx,
        "admin_whitelist_toggle",
        null,
        ctx.hostUserId,
        String(data.whitelistEnabled),
      ),
      trimEvents(db),
    ]);
    return json(await policy(db));
  }
  if (!id) {
    requireMethod(method, ["POST"]);
    const data = await body(request),
      kind = data.entryType,
      ids = data.identifiers ?? [data.identifier],
      note = textField(data.note ?? "", 120);
    if (
      !["email", "username"].includes(kind) ||
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > 100
    )
      fail(400, "invalid_entries");
    const list = ids.map(norm);
    if (
      list.some(
        (v) =>
          v.length > 254 ||
          !(
            kind === "email"
              ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/
              : /^[a-z0-9_.-]{3,32}$/
          ).test(v),
      )
    )
      fail(400, "invalid_identifier");
    const entries = [
      ...new Set(list.filter((identifier) => !admins.includes(identifier))),
    ].map((identifier) => ({
      identifier,
      id: crypto.randomUUID(),
      eventId: crypto.randomUUID(),
    }));
    const payload = JSON.stringify(entries);
    await db.batch([
      stmt(
        db,
        "INSERT OR IGNORE INTO site_whitelist SELECT json_extract(value,'$.id'),?,json_extract(value,'$.identifier'),?,1,?,?,? FROM json_each(?)",
        kind,
        note,
        ctx.hostEmail,
        stamp,
        stamp,
        payload,
      ),
      stmt(
        db,
        "INSERT INTO auth_events (id,event_type,actor_owner,host_user_id,email,detail,country,user_agent,created_at) SELECT json_extract(value,'$.eventId'),'admin_whitelist_add',?,?,?,w.identifier,?,?,? FROM json_each(?) JOIN site_whitelist w ON w.id=json_extract(value,'$.id')",
        ctx.hostUserId,
        ctx.hostUserId,
        ctx.hostEmail,
        ctx.country,
        ctx.agent,
        stamp,
        payload,
      ),
      trimEvents(db),
    ]);
    const created = new Set(
      (
        await rows(
          db,
          "SELECT identifier FROM site_whitelist WHERE id IN (SELECT json_extract(value,'$.id') FROM json_each(?))",
          payload,
        )
      ).map((row) => row.identifier),
    );
    return json({
      results: list.map((identifier) => ({
        identifier,
        status: admins.includes(identifier)
          ? "super_admin"
          : created.delete(identifier)
            ? "added"
            : "duplicate",
      })),
    });
  }
  requireMethod(method, ["PATCH", "DELETE"]);
  const key = decodeId(id),
    entry = await one(
      db,
      "SELECT identifier FROM site_whitelist WHERE id=?",
      key,
    );
  if (admins.includes(norm(entry?.identifier || key)))
    fail(400, "cannot_remove_super_admin");
  if (!entry) fail(404, "not_found");
  let write;
  if (method === "DELETE")
    write = stmt(db, "DELETE FROM site_whitelist WHERE id=?", key);
  else {
    const data = await body(request);
    if (
      (data.enabled === undefined && data.note === undefined) ||
      (data.enabled !== undefined && typeof data.enabled !== "boolean")
    )
      fail(400, "invalid_update");
    write = stmt(
      db,
      "UPDATE site_whitelist SET enabled=coalesce(?,enabled),note=coalesce(?,note),updated_at=? WHERE id=?",
      data.enabled === undefined ? null : +data.enabled,
      data.note === undefined ? null : textField(data.note, 120),
      stamp,
      key,
    );
  }
  await db.batch([
    write,
    event(
      db,
      ctx,
      method === "DELETE" ? "admin_whitelist_remove" : "admin_whitelist_update",
      null,
      ctx.hostUserId,
      entry.identifier,
    ),
    trimEvents(db),
  ]);
  return json({ ok: true });
}
export { adminApi };

export function restrictedSession(context) {
  return {
    authenticated: false,
    accessRestricted: true,
    restrictionReason: "whitelist_only",
    blockedMessage: context.settings.blockedMessage,
    accounts: [],
    ...(context.hostEmail ? { hostEmail: context.hostEmail } : {}),
  };
}
