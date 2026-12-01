import { accountFetch as fetch, notifyAccountStale, setPageOwner } from "./account-request.js";
import { syncAppearance } from "./theme.js";
const PREFIX = "yasi-study-v1:";
const MAX_FLUSH_PASSES = 32;
const RECONNECT_INTERVAL = 2500;
const listeners = new Set();
let scope = "guest";
let authenticated = false;
let accountInfo = { authenticated: false, accounts: [] };
let transitioning = false;
let refreshAfterTransition = false;
let reconnectPromise, releaseCooldown, protectedWrites;
let accountVersion = 0;
let vaultRefreshPending = false, canonicalAttemptVersion = 0;
let lastReconnectAt = -Infinity;
let archiveTimer, pendingArchive, archiveWrite;
const vaultChangedKey = PREFIX + "vault-changed";
const pendingRecordings = new Set();
let initPromise,
  database,
  syncPromise,
  flushTimer,
  retryTimer,
  store,
  retryDelay = 5000;
const memoryAudio = new Map();
export function localDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
function fresh() {
  return {
    profile: {
      track: "undecided",
      targetBand: 7,
      minBand: 6.5,
      dailyMinutes: 30,
      startDate: localDate(),
      provider: "ark",
      planMode: "full26w",
      examDate: "",
      focusSkills: [],
    },
    attempts: {},
    review: {},
    focusSessions: {},
    guideChecklist: {},
    drafts: {},
    conflicts: [],
    queue: {},
    syncStatus: "local",
    savedAt: "",
  };
}
function localRead(key) {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}
function localWrite(key, value) {
  try {
    localStorage.setItem(PREFIX + key, value);
    return true;
  } catch {
    return false;
  }
}
function restoreProfile(defaults, saved) {
  const profile = { ...defaults, ...saved };
  const minutes = Number(profile.dailyMinutes);
  profile.dailyMinutes =
    Number.isInteger(minutes) && minutes >= 5 && minutes <= 180 ? minutes : 30;
  if (!["sprint30", "boost60", "steady90", "full26w", "lifelong", "cet4_to_ielts"].includes(profile.planMode))
    profile.planMode = "full26w";
  for (const key of ["examDate", "planStartDate"]) {
    const day = profile[key];
    if (day === undefined) continue;
    if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day)
      profile[key] = "";
  }
  const skills = ["listening", "speaking", "reading", "writing", "vocabulary", "grammar", "realenglish"];
  profile.focusSkills = Array.isArray(profile.focusSkills)
    ? [...new Set(profile.focusSkills.filter(skill => skills.includes(skill)))]
    : [];
  return profile;
}
function checkedItems(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([, checked]) => checked === true));
}
function restoreState(snapshot) {
  const defaults = fresh();
  return {
    ...defaults,
    ...snapshot,
    profile: restoreProfile(defaults.profile, snapshot?.profile),
    guideChecklist: checkedItems(snapshot?.guideChecklist),
  };
}
function readScope(id) {
  try {
    return restoreState(JSON.parse(localRead("state:" + id) || "{}"));
  } catch {
    return fresh();
  }
}
function db() {
  if (!database)
    database = new Promise((resolve) => {
      try {
        const req = indexedDB.open("yasi-study-v1", 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore("blobs");
          req.result.createObjectStore("accounts");
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  return database;
}
async function idb(bucket, key, value, savedAt) {
  const handle = await db();
  if (!handle) return undefined;
  return new Promise((resolve) => {
    try {
      const write = value !== undefined;
      const tx = handle.transaction(bucket, write ? "readwrite" : "readonly");
      const objects = tx.objectStore(bucket);
      const req = write && !savedAt ? objects.put(value, key) : objects.get(key);
      if (write && savedAt) req.onsuccess = () => {
        // Compare inside the same transaction as put: another tab may have
        // already checkpointed a newer snapshot while our debounce was pending.
        let existingAt;
        try { existingAt = req.result && JSON.parse(req.result).savedAt; } catch {}
        if (!existingAt || existingAt <= savedAt) objects.put(value, key);
      };
      tx.oncomplete = () => resolve(write ? true : req.result);
      tx.onabort = tx.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}
function emit() {
  for (const fn of listeners) {
    try {
      fn(getState());
    } catch (err) {
      console.error(err);
    }
  }
}
function flushArchive() {
  clearTimeout(archiveTimer);
  if (!pendingArchive) return archiveWrite;
  const { id, snapshot, written, savedAt } = pendingArchive;
  pendingArchive = undefined;
  archiveWrite = idb("accounts", id, snapshot, savedAt).then((ok) => {
    if (!ok && !written && scope === id) {
      store.syncStatus = "storage-error";
      emit();
    }
    return written || Boolean(ok);
  });
  return archiveWrite;
}
function persist(immediate = false) {
  // Multiple edits can land in one millisecond. Keep cache ordering and
  // revision-based view indexes stable even when the local clock moves back.
  store.savedAt = new Date(Math.max(Date.now(), (Date.parse(store.savedAt) || 0) + 1)).toISOString();
  const snapshot = JSON.stringify(store);
  const written = localWrite("state:" + scope, snapshot);
  pendingArchive = { id: scope, snapshot, savedAt: store.savedAt, written };
  clearTimeout(archiveTimer);
  if (!immediate) archiveTimer = setTimeout(flushArchive, 350);
  emit();
  if (immediate) return flushArchive();
}
async function req(path, options = {}) {
  const response = await fetch("/api/" + path, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
  });
  if (!response.ok) {
    let body;
    try {
      body = await response.json();
    } catch {}
    throw Object.assign(
      new Error(body?.message || body?.error || "HTTP " + response.status),
      { status: response.status, body },
    );
  }
  if (response.status === 204) return {};
  return response.json();
}
const sendJSON = (method, data) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});
function entry(type, key, value) {
  protectedWrites?.add(type + "/" + key);
  store.queue[type + "/" + key] = {
    type,
    key,
    value,
    nonce: crypto.randomUUID(),
    at: new Date().toISOString(),
  };
}
function schedule() {
  clearTimeout(flushTimer);
  if (authenticated && !transitioning) flushTimer = setTimeout(() => void flushSync(), 700);
}
function changed() {
  store.syncStatus = authenticated ? "pending" : "local";
  persist();
  schedule();
}
// API values are JSON. Ignore object property order as well as object identity.
function sameData(left, right) {
  if (left === right) return true;
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length &&
    keys.every(key => Object.hasOwn(right, key) && sameData(left[key], right[key]));
}
function mergeRemote(remote, protectedKeys) {
  let merged = false;
  function replace(group, key, value) {
    if (sameData(group[key], value)) return;
    group[key] = value;
    merged = true;
  }
  const queued = (type, key) => Object.hasOwn(store.queue, type + "/" + key) || protectedKeys?.has(type + "/" + key);
  for (const [key, val] of Object.entries(remote.progress || {})) {
    if (queued("progress", key)) continue;
    if (key === "profile") replace(store, "profile", restoreProfile(store.profile, val));
    else if (key === "guide.checklist") replace(store, "guideChecklist", checkedItems(val));
    else if (key.startsWith("attempt.")) replace(store.attempts, key.slice(8), val);
    else if (key.startsWith("review.")) replace(store.review, key.slice(7), val);
    else if (key.startsWith("focus.")) replace(store.focusSessions, key.slice(6), val);
  }
  for (const [key, draft] of Object.entries(remote.drafts || {})) {
    if (queued("draft", key)) continue;
    replace(store.drafts, key, draft);
    const unresolved = new Set((draft.conflicts || []).map((c) => c.id));
    if (store.conflicts.some(c => c.key === key && !unresolved.has(c.id))) {
      store.conflicts = store.conflicts.filter(c => c.key !== key || unresolved.has(c.id));
      merged = true;
    }
    for (const branch of draft.conflicts || []) {
      if (
        !store.conflicts.some((item) => item.id === branch.id) &&
        !store.acknowledged?.includes(branch.id)
      ) {
        store.conflicts.push({
          id: branch.id,
          key,
          local: branch.text,
          remote: draft.text,
          revision: draft.revision,
        });
        merged = true;
      }
    }
  }
  return merged;
}
function requestSession(timeout) {
  return req("session", { headers: { "X-Yasi-Include-State": "1" }, signal: AbortSignal.timeout(timeout) });
}
async function openSession(payload) {
  const { state: remote, ...session } = payload || {};
  authenticated = Boolean(session?.authenticated && session.userId);
  accountInfo = authenticated || session?.accessRestricted ? session : { authenticated: false, accounts: [] };
  setPageOwner(authenticated ? session.userId : null);
  scope = authenticated ? "account:" + session.userId : "guest";
  store = readScope(scope);
  const archived = await idb("accounts", scope);
  if (archived) {
    try {
      const recovered = JSON.parse(archived);
      if ((recovered.savedAt || "") > (store.savedAt || ""))
        store = restoreState(recovered);
    } catch {}
  }
  const previousStatus = store.syncStatus;
  let merged = false;
  store.syncStatus = authenticated ? "pending" : "local";
  if (authenticated) {
    try {
      merged = mergeRemote(remote ?? await req("state", { signal: AbortSignal.timeout(7000) }));
      if (Object.keys(store.queue).length) await flushSync();
      else store.syncStatus = "synced";
    } catch (error) {
      store.syncStatus = "offline";
      if (error.body?.error === "account_changed" && transitioning) refreshAfterTransition = true;
    }
  }
  if (merged || previousStatus !== store.syncStatus) persist();
}
export function initSync() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    let session;
    try {
      session = await requestSession(6000);
    } catch {}
    // Confirm the gateway identity before opening any private local cache.
    await openSession(session);
    lastReconnectAt = performance.now();
    if (Object.keys(store.queue).length) schedule();
    window.addEventListener("online", () => void reconnect({ force: true }));
    window.addEventListener("storage", event => {
      if (event.key !== vaultChangedKey) return;
      // An outstanding response may already contain the previous cookie's
      // identity. Recheck it once after all vault changes received in flight.
      if (protectedWrites) vaultRefreshPending = true;
      else void reconnect({ force: true });
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible")
        void reconnect();
      else if (document.visibilityState === "hidden") void flushArchive();
    });
    window.addEventListener("pagehide", flushArchive);
    return getState();
  })();
  return initPromise;
}
export function refreshSync(options) {
  return reconnect(options);
}
function reconnect({ force = false } = {}) {
  if (transitioning) {
    refreshAfterTransition = true;
    return Promise.resolve();
  }
  if (reconnectPromise) {
    if (force) releaseCooldown?.();
    return reconnectPromise;
  }
  const remaining = RECONNECT_INTERVAL - (performance.now() - lastReconnectAt);
  let ready;
  if (!force && remaining > 0) {
    // Multiple route changes share one trailing read. An online/vault event
    // releases the same promise immediately without starting another request.
    ready = new Promise(resolve => {
      const timer = setTimeout(resolve, Math.ceil(remaining));
      releaseCooldown = () => { clearTimeout(timer); resolve(); };
    });
  }
  reconnectPromise = Promise.resolve(ready).then(() => {
    releaseCooldown = undefined;
    if (transitioning) {
      refreshAfterTransition = true;
      return;
    }
    lastReconnectAt = performance.now();
    // A write can complete while the session snapshot is in flight. Keep those
    // keys protected even after their queue entries have been acknowledged.
    protectedWrites = new Set(Object.keys(getState().queue));
    return refreshRemote();
  }).finally(() => {
    reconnectPromise = undefined;
    protectedWrites = undefined;
    if (vaultRefreshPending) {
      vaultRefreshPending = false;
      void reconnect({ force: true });
    }
  });
  return reconnectPromise;
}
async function refreshRemote() {
  const version = accountVersion;
  let seenAttemptVersion = canonicalAttemptVersion;
  const current = () => version === accountVersion && !transitioning;
  try {
    const payload = await requestSession(3500);
    const { state: snapshot, ...session } = payload;
    if (!current()) return;
    const next =
      session?.authenticated && session.userId
        ? "account:" + session.userId
        : "guest";
    if (next !== scope) {
      if (!session?.authenticated || accountInfo.accessRestricted) await switchAccountInPlace(payload);
      else notifyAccountStale();
      return;
    }
    if ((session.authenticated || session.accessRestricted || accountInfo.accessRestricted) && !sameData(session, accountInfo)) {
      const gateChanged = !!session.accessRestricted !== !!accountInfo.accessRestricted ||
        !!session.isSuperAdmin !== !!accountInfo.isSuperAdmin || !!session.accessRestricted;
      accountInfo = session;
      window.dispatchEvent(new CustomEvent(gateChanged ? "accountchange" : "accountmetadata", { detail: session }));
    }
    authenticated = !!session.authenticated;
    if (authenticated) {
      const remote = snapshot ?? await req("state", { signal: AbortSignal.timeout(3500) });
      if (!current()) return;
      const merged = mergeRemote(remote, protectedWrites);
      const pending = Object.keys(store.queue).length > 0;
      const status = pending ? "pending" : "synced";
      const statusChanged = store.syncStatus !== status;
      store.syncStatus = status;
      if (merged) persist();
      else if (statusChanged) emit();
      if (merged || seenAttemptVersion !== canonicalAttemptVersion) {
        window.dispatchEvent(new CustomEvent("remotesync"));
        seenAttemptVersion = canonicalAttemptVersion;
      }
      if (pending) await flushSync();
      if (current() && seenAttemptVersion !== canonicalAttemptVersion)
        window.dispatchEvent(new CustomEvent("remotesync"));
    }
  } catch {
    if (store && current()) {
      const status = scope === "guest" ? "local" : "offline";
      if (store.syncStatus !== status) {
        store.syncStatus = status;
        emit();
      }
    }
  }
}
export function getState() {
  return store || (store = readScope("guest"));
}
export function getAccountScope() {
  return scope;
}
export function getAccountInfo() {
  return accountInfo;
}

// Await both the final MediaRecorder event and its asynchronous audio/attempt save.
export function startAccountRecording(recorder, ...args) {
  const save = recorder.onstop;
  let finished;
  const pending = new Promise(resolve => { finished = resolve; });
  recorder.onstop = async event => {
    try {
      await save.call(recorder, event);
    } finally {
      pendingRecordings.delete(pending);
      finished();
    }
  };
  recorder.start(...args);
  pendingRecordings.add(pending);
}

async function transition(mayChangeOwner, mutate, suppliedSession) {
  if (transitioning) throw new Error("账号操作正在进行，请稍候。");
  transitioning = true;
  accountVersion++;
  try {
    await flushArchive();
    if (mayChangeOwner) {
      window.dispatchEvent(new Event("accountwillchange"));
      clearTimeout(flushTimer);
      clearTimeout(retryTimer);
      await Promise.all(pendingRecordings);
      // For an external switch the cookie has already changed. The old queue
      // stays persisted under its original owner until that account is reopened.
      if (syncPromise) await syncPromise;
      const pending = Object.keys(store.queue).length > 0;
      const drained = authenticated && mutate ? await flushSync() : !pending || await persist(true);
      if (authenticated && !drained && Object.keys(store.queue).length)
        throw Object.assign(new Error("当前账号还有待同步的学习记录，请同步完成后再切换。"), { code: "sync_pending" });
      await flushArchive();
    }
    const session = mutate ? await mutate() : suppliedSession;
    if (!session || typeof session.authenticated !== "boolean" || (session.authenticated && !session.userId))
      throw Object.assign(new Error("账号状态读取失败，请重试。"), { code: "service_unavailable" });
    const { state: remote, ...info } = session;
    const nextScope = session.authenticated ? "account:" + session.userId : "guest";
    if (nextScope !== scope) {
      await openSession(session);
      syncAppearance(store.profile, true);
    } else {
      accountInfo = info;
    }
    window.dispatchEvent(new CustomEvent("accountchange", { detail: accountInfo }));
    if (mutate) {
      try { localStorage.setItem(vaultChangedKey, crypto.randomUUID()); } catch {}
    }
    return info;
  } catch (error) {
    if (mayChangeOwner) window.dispatchEvent(new Event("accountchangecancel"));
    throw error;
  } finally {
    transitioning = false;
    if (Object.keys(getState().queue).length) schedule();
    if (refreshAfterTransition) {
      refreshAfterTransition = false;
      void Promise.resolve(reconnectPromise).then(() => reconnect({ force: true }));
    }
  }
}

export function switchAccountInPlace(session) {
  return transition(session?.userId !== accountInfo.userId, null, session);
}

export function changeAccount(action, data) {
  const mayChangeOwner = ["register", "login", "switch"].includes(action) ||
    (action === "logout" && accountInfo.activeAccountId !== "primary" &&
      (data.all || data.accountId === accountInfo.activeAccountId));
  const method = ["profile", "password"].includes(action) ? "PUT" : "POST";
  const mutate = () => req("accounts/" + action, sendJSON(method, data));
  // Serialize cookie read/merge/write across same-origin tabs where supported.
  const lockedMutation = () => globalThis.navigator?.locks
    ? navigator.locks.request(vaultChangedKey, mutate)
    : mutate();
  return transition(mayChangeOwner, lockedMutation);
}
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function saveGuideChecklist(checked) {
  const state = getState();
  const next = checkedItems(checked);
  if (sameData(next, state.guideChecklist)) return;
  state.guideChecklist = next;
  entry("progress", "guide.checklist", next);
  changed();
}
export function updateProfile(patch) {
  const state = getState();
  const previous = state.profile;
  state.profile = restoreProfile(previous, patch);
  const pending = state.queue["progress/profile"];
  const changedFields = new Set(pending?.fields || Object.keys(pending?.value || {}));
  for (const key of Object.keys(patch)) {
    if (JSON.stringify(previous[key]) !== JSON.stringify(state.profile[key]))
      changedFields.add(key);
  }
  entry("progress", "profile", state.profile);
  state.queue["progress/profile"].fields = [...changedFields];
  changed();
  return state.profile;
}
export function saveFocusSession(endsAt, minutes) {
  const sessions = getState().focusSessions;
  if (!Number.isSafeInteger(endsAt) || endsAt <= 0 || !Number.isFinite(new Date(endsAt).getTime()) ||
      !Number.isInteger(minutes) || minutes <= 0 || minutes > 180 || Object.hasOwn(sessions, endsAt)) return;
  const session = { endsAt, minutes };
  sessions[endsAt] = session;
  entry("progress", "focus." + endsAt, session);
  changed();
}
export function saveAttempt(key, patch) {
  const prev = getState().attempts[key] || {};
  const today = localDate(),
    delta = Math.max(
      0,
      (patch.elapsedSeconds || 0) - (prev.elapsedSeconds || 0),
    );
  const activity = { ...prev.activity };
  activity[today] = (activity[today] || 0) + delta;
  const val = {
    ...prev,
    ...patch,
    activity,
    updatedAt: new Date().toISOString(),
    studyDate: today,
  };
  store.attempts[key] = val;
  entry("progress", "attempt." + key, val);
  // The timestamped placement record owns the immutable submission event.
  if (val.completed && !prev.completed && key !== "placement:latest")
    entry("attempt", key, { ...val, id: key });
  changed();
  return val;
}
export function saveRepeat(key, round) {
  const parent = getState().attempts[key];
  if (!parent || !round?.id) return;
  entry("attempt", "repeat:" + round.id, {
    ...round,
    id: "repeat:" + round.id,
    parent: key,
    day: parent.day,
    track: parent.track,
    blockId: parent.blockId,
    type: "repeat",
  });
  changed();
}
export function saveReview(key, patch) {
  const previous = getState().review[key];
  const val = {
    ...previous,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  // Keep the learner's calendar day while the device still knows its time zone.
  // Include legacy timestamps before a newer rating replaces them.
  const reviewDays = new Set(Array.isArray(previous?.reviewDays) ? previous.reviewDays : []);
  const before = [previous?.lastReviewedAt, previous?.flashcard?.at, previous?.corePractice?.at];
  const after = [val.lastReviewedAt, val.flashcard?.at, val.corePractice?.at];
  const timestamps = reviewDays.size ? after.filter((at, i) => at !== before[i]) : before.concat(after);
  for (const at of timestamps) {
    if (!at) continue;
    const date = new Date(at);
    if (Number.isFinite(+date)) reviewDays.add(localDate(date));
  }
  if (reviewDays.size) val.reviewDays = [...reviewDays].sort();
  store.review[key] = val;
  entry("progress", "review." + key, val);
  changed();
  return val;
}
export function listDueReviews(now = Date.now()) {
  const stamp = +new Date(now);
  return Object.entries(getState().review)
    .filter(([, v]) => !v.due || +new Date(v.due) <= stamp)
    .map(([key, v]) => ({ ...v, key }))
    .sort((a, b) => String(a.due || "").localeCompare(String(b.due || "")));
}
export function saveDraft(key, text, resolveConflictId) {
  const prev = getState().drafts[key] || { revision: 0 };
  const draft = { ...prev, text, updatedAt: new Date().toISOString() };
  store.drafts[key] = draft;
  entry("draft", key, {
    text,
    revision: prev.revision || 0,
    resolveConflictId:
      resolveConflictId || store.queue["draft/" + key]?.value.resolveConflictId,
  });
  changed();
}
export function getDraft(key) {
  return getState().drafts[key]?.text;
}
export function resolveConflict(id, choice) {
  const conflict = getState().conflicts.find((x) => x.id === id);
  if (!conflict) return;
  store.conflicts = store.conflicts.filter((x) => x.id !== id);
  store.acknowledged = [...(store.acknowledged || []), id];
  store.drafts[conflict.key] = {
    text: conflict.remote,
    revision: conflict.revision,
  };
  saveDraft(
    conflict.key,
    choice === "local"
      ? conflict.local
      : choice === "remote"
        ? conflict.remote
        : choice,
    conflict.id,
  );
}
export async function putAudio(key, blob) {
  const id = scope + "|" + key;
  const ok = await idb("blobs", id, blob);
  if (!ok) {
    memoryAudio.set(id, blob);
    if (!authenticated)
      throw new Error("录音暂存在当前页面，请允许浏览器保存数据。");
  }
  entry("audio", key, { type: blob.type });
  changed();
  return key;
}
export async function getAudio(key) {
  if (!key) return null;
  const original = store, id = scope + "|" + key;
  const cached = (await idb("blobs", id)) || memoryAudio.get(id);
  if (original !== store) return null;
  if (cached) return cached;
  if (!authenticated) return null;
  try {
    const r = await fetch("/api/audio/" + encodeURIComponent(key), {
      credentials: "same-origin",
    });
    if (!r.ok) return null;
    const blob = await r.blob();
    if (original !== store) return null;
    await idb("blobs", id, blob);
    return blob;
  } catch {
    return null;
  }
}
async function flushQueueSnapshot() {
  for (const [queueId, op] of Object.entries(store.queue)) {
    if (store.queue[queueId]?.nonce !== op.nonce) continue;
    const key = encodeURIComponent(op.key);
    try {
      if (op.type === "progress") {
        const saved = await req(
          "progress/" + key,
          sendJSON("PUT", { value: op.value, fields: op.fields }),
        );
        if (
          op.key.startsWith("attempt.") &&
          store.queue[queueId]?.nonce === op.nonce &&
          saved.value
        ) {
          const id = op.key.slice(8);
          if (!sameData(store.attempts[id], saved.value)) {
            store.attempts[id] = saved.value;
            canonicalAttemptVersion++;
          }
        }
      }
      if (op.type === "attempt")
        await req("attempts", sendJSON("POST", op.value));
      if (op.type === "draft") {
        const result = await req(
          "drafts/" + key,
          sendJSON("PUT", op.value),
        );
        if (store.drafts[op.key])
          store.drafts[op.key].revision = result.revision;
        if (store.queue[queueId]?.nonce !== op.nonce)
          store.queue[queueId].value.revision = result.revision;
      }
      if (op.type === "audio") {
        const id = scope + "|" + op.key;
        const blob = (await idb("blobs", id)) || memoryAudio.get(id);
        if (!blob) throw new Error("录音等待在原设备重试");
        const response = await fetch("/api/audio/" + key, {
          method: "POST",
          body: blob,
          credentials: "same-origin",
          headers: { "Content-Type": blob.type || "audio/webm" },
        });
        if (!response.ok) throw new Error("录音正在等待同步");
      }
    } catch (err) {
      if (op.type !== "draft" || err.body?.error !== "draft_conflict") throw err;
      const body = err.body || {},
        cur = body.current || {};
      if (cur.text === op.value.text) {
        store.drafts[op.key].revision = cur.revision;
      } else {
        const conflict = {
          id: body.conflict?.id || crypto.randomUUID(),
          key: op.key,
          local: store.drafts[op.key]?.text ?? op.value.text,
          remote: cur.text || "",
          revision: cur.revision || 0,
        };
        store.conflicts = store.conflicts.filter((x) => x.key !== op.key);
        store.conflicts.push(conflict);
        delete store.queue[queueId];
      }
    }
    if (store.queue[queueId]?.nonce === op.nonce)
      delete store.queue[queueId];
    persist();
  }
}
export function flushSync() {
  const checkpoint = flushArchive();
  if (!authenticated) return Promise.resolve(false);
  if (syncPromise) return syncPromise;
  if (!Object.keys(store.queue).length) return Promise.resolve(checkpoint).then(() => true);
  syncPromise = (async () => {
    try {
      await checkpoint;
      let passes = 0;
      do {
        // Continuous edits can keep replacing acknowledged entries with new nonces.
        if (passes >= MAX_FLUSH_PASSES) {
          store.syncStatus = "pending";
          persist();
          schedule();
          return false;
        }
        passes++;
        await flushQueueSnapshot();
        if (!Object.keys(store.queue).length) {
          store.syncStatus = "synced";
          persist();
        }
      } while (Object.keys(store.queue).length);
      clearTimeout(retryTimer);
      retryDelay = 5000;
      return true;
    } catch {
      store.syncStatus = "offline";
      persist();
      clearTimeout(retryTimer);
      if (authenticated && Object.keys(store.queue).length) {
        retryTimer = setTimeout(() => void flushSync(), retryDelay);
        retryDelay = Math.min(60000, 2 * retryDelay);
      }
      return false;
    } finally {
      syncPromise = null;
    }
  })();
  return syncPromise;
}
