import { adminApi, allowed, audit, enforce, hostIdentity, policy, restrictedSession, visit } from './admin.js';
import { RequestError, fail, json, bytesLimited, body, stmt, rows, one, now, requireMethod, digest, seal, unseal } from "./api-shared.js";
import { handleNotificationApi, handleNotificationDispatch } from "./notifications.js";
import { handleAccountApi, resolveAccountContext, sessionPayload } from "./accounts.js";
import { AI_MODEL_OPTIONS } from "../public/ai-model-options.js";
import { coachPresets } from "../public/coach-presets.js";
import { blindSummary } from "../public/blind-progress.js";
import { callAIProvider, checkProviderNetwork, validateBaseUrl, validateModelId, validateProviderKey } from "./ai-providers.js";

const instructions = {
  reading:
    "结合本题英文证据，用中文解释题干改写、干扰项和学习者答案，给出可在下一段文章中复用的判断步骤。若是 Not Given，说明现有信息无法推出哪个结论。",
  vocabulary:
    "用中文解释学习者给出的英文词义、搭配或选词错误，引用学习者原句，给一个职场例句，最后留一个换场景的小题。",
  grammar:
    "用中文指出一个关键语法问题，引用原句，给修正版、简明原因和一个用同规则表达的新任务。注意不要把正确的变体判错。",
  writing:
    "按任务回应、连贯、词汇和语法给简明中文反馈。引用学习者的具体英文表达，给一处有理由的改写，请学习者自己完成第二稿。提供参考意见，避免宣称官方评分。",
  speaking:
    "根据提供的英文转写用中文点评表达清晰度、语法和用词。引用一句原话并给出改说任务。纯文字不反映发音和声学表现。",
  conversation:
    "扮演职场同事，用自然简短的英语回应最新一句并据其中的具体细节提出一个追问，控制在三句以内。",
  sentence:
    '作为中英双语精读导师，准确保留原句语义、时态和限定条件。只返回 JSON 对象 {"sections":[{"title":"句子主干","quote":"原句中的主干","text":"中文说明"},{"title":"修饰与从句","quote":"原词","text":"解释指代、修饰范围或逻辑"},{"title":"核心词汇","quote":"词或搭配","text":"语境义与用法"},{"title":"地道改写","quote":"完整英文改写","text":"说明改写取舍"}]}。没有从句时说明实际结构。',
  polish:
    '按背景中的文体诊断学习者原文。只返回 JSON 对象。scores 数组依次含任务完成、连贯衔接、词汇表达、语法准确四项，每项是 {label,value,reason}，value 为 0 到 100 的训练参考指标，reason 引用依据，禁止声称官方评分。题干缺失时指出限制。rewrites 数组含 1 到 3 项 {before,after,reason}，before 逐字引自学习者，after 保留原意，不新增事实。phrases 数组含 2 到 3 项 {term,meaning,example}，term 是适合本篇的英文搭配，meaning 用中文，example 是包含该搭配的自创完整句。长度不足时明确指出应补哪种内容。',
  diagnose:
    '依据传入的本账号学习汇总与真实错题分布给出今日可执行练习。只返回 JSON 对象 {"sections":[{"title":"观察","text":"引用汇总中的实际数量"},{"title":"今日行动","text":"给出训练步骤与适宜时长"},{"title":"如何复核","text":"具体自检标准"}]}。样本不足时直接说明，从最短的基线练习开始。勿杜撰历史、分数或用户信息。',
};

function validateKey(value, max = 350) {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.length > max ||
    /[\x00-\x1f\x7f]/.test(value)
  )
    fail(400, "invalid_key");
  return value;
}
function verifyOrigin(request, url) {
  const origin = request.headers.get("origin");
  if (
    (origin && origin !== url.origin) ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    fail(403, "cross_origin");
}
function selectProvider(name) {
  if (typeof name !== "string" || !Object.hasOwn(AI_MODEL_OPTIONS, name))
    fail(400, "unknown_provider");
  return name;
}
const modelDepths = ["daily", "deep"];
function validateDepth(depth) {
  if (depth !== undefined && !modelDepths.includes(depth)) fail(400, "invalid_depth");
}
function validateModelOptions(data) {
  validateDepth(data.depth);
  if (data.reasoningEffort !== undefined &&
      !AI_MODEL_OPTIONS.openai.reasoningEfforts.includes(data.reasoningEffort))
    fail(400, "invalid_reasoning_effort");
  if (data.fastMode !== undefined && typeof data.fastMode !== "boolean")
    fail(400, "invalid_fast_mode");
}
const selectionSQL = `SELECT
    (SELECT provider FROM ai_selection WHERE owner=?1) AS provider,
    (SELECT json_extract(value,'$.coachDepth') FROM progress WHERE owner=?1 AND k='profile') AS depth`;
const preferencesSQL = "SELECT provider, model, deep_model, reasoning_effort, fast_mode, base_url, (secret IS NOT NULL) AS configured FROM ai_config WHERE owner = ?";

function modelSelection(selection) {
  return {
    provider: selection?.provider || "ark",
    depth: modelDepths.includes(selection?.depth) ? selection.depth : null,
  };
}
async function accountModelSelection(db, user) {
  return modelSelection(await one(db, selectionSQL, user));
}
function formatSettings(preferences, selection) {
  const providers = Object.fromEntries(
    Object.entries(AI_MODEL_OPTIONS).map(([name, defaults]) => [
      name,
      {
        configured: false,
        baseUrl: "",
        model: defaults.presets.daily[0],
        deepModel: defaults.presets.deep[0],
        reasoningEffort: "auto",
        fastMode: false,
        presets: defaults.presets,
        reasoningEfforts: defaults.reasoningEfforts,
        supportsFastMode: defaults.supportsFastMode,
      },
    ]),
  );
  for (const pref of preferences) {
    if (Object.hasOwn(providers, pref.provider))
      providers[pref.provider] = {
        ...providers[pref.provider],
        model: pref.model,
        deepModel: pref.deep_model || providers[pref.provider].deepModel,
        reasoningEffort: pref.reasoning_effort,
        fastMode: !!pref.fast_mode,
        configured: !!pref.configured,
        baseUrl: pref.base_url || "",
      };
  }
  return { ...modelSelection(selection), providers };
}
async function settings(db, user) {
  const [preferences, selection] = await db.batch([
    stmt(db, preferencesSQL, user),
    stmt(db, selectionSQL, user),
  ]);
  return formatSettings(preferences.results, selection.results[0]);
}
async function getState(db, user) {
  const [progress, attempts, drafts, conflicts, audio, preferences, selection] = (await db.batch([
    stmt(db, "SELECT k,value FROM progress WHERE owner = ?", user),
    stmt(db, "SELECT value FROM attempts WHERE owner = ? ORDER BY created_at,id", user),
    stmt(db, "SELECT k,text,revision,updated_at AS updatedAt FROM drafts WHERE owner = ?", user),
    stmt(db, "SELECT k,id,text,base_revision AS baseRevision,updated_at AS updatedAt FROM draft_conflicts WHERE owner = ? ORDER BY updated_at,id", user),
    stmt(db, "SELECT id,type,size,created_at AS createdAt FROM recordings WHERE owner = ? ORDER BY created_at,id", user),
    stmt(db, preferencesSQL, user),
    stmt(db, selectionSQL, user),
  ])).map(result => result.results);
  const savedDrafts = Object.create(null);
  for (const { k, ...draft } of drafts)
    savedDrafts[k] = { ...draft, conflicts: [] };
  for (const { k, ...conflict } of conflicts)
    savedDrafts[k]?.conflicts.push(conflict);
  return {
    attempts: attempts.map((row) => JSON.parse(row.value)),
    progress: Object.fromEntries(
      progress.map((row) => [row.k, JSON.parse(row.value)]),
    ),
    drafts: savedDrafts,
    audio,
    settings: formatSettings(preferences, selection[0]),
  };
}
async function attempt(request, db, user) {
  const data = await body(request);
  validateKey(data.id);
  await stmt(
    db,
    "INSERT INTO attempts(owner,id,value,created_at) VALUES(?,?,?,?) ON CONFLICT(owner,id) DO NOTHING",
    user,
    data.id,
    JSON.stringify(data),
    now(),
  ).run();
  const saved = await one(
    db,
    "SELECT value FROM attempts WHERE owner = ? AND id = ?",
    user,
    data.id,
  );
  return json(JSON.parse(saved.value));
}
function mergeAttempt(previous, incoming, progressKey) {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming))
    fail(400, "invalid_attempt");
  const blind = progressKey.startsWith("attempt.blind:listening/");
  if (!previous && !blind) return incoming;
  previous ??= {};
  // Placement records are finished snapshots. A delayed device may upload an
  // older test after a retake; never combine choices or dates from two runs.
  if (/^attempt\.placement:(?:latest|\d+)$/.test(progressKey))
    return incoming.timestamp > previous.timestamp ? incoming : previous;
  const incomingLast =
    String(incoming.updatedAt || "") >= String(previous.updatedAt || "");
  const combined = incomingLast
    ? { ...previous, ...incoming }
    : { ...incoming, ...previous };
  function distinctVersions(earlier = [], later = []) {
    const result = new Map();
    for (const row of [...earlier, ...later])
      if (row?.id) result.set(row.id, row);
    return [...result.values()];
  }
  const answers = Object.create(null);
  for (const [index, answer] of Object.entries(previous.answers || {}))
    answers[index] = answer;
  for (const [index, next] of Object.entries(incoming.answers || {})) {
    if (!next || typeof next !== "object") continue;
    const saved = answers[index];
    if (!saved) {
      answers[index] = next;
      continue;
    }
    // A newer pre-submit cursor event from the other device must never erase a submitted answer.
    let preferNext = incomingLast;
    if (!!saved.submitted !== !!next.submitted) preferNext = !!next.submitted;
    else if (
      next.submittedAt &&
      saved.submittedAt &&
      next.submittedAt !== saved.submittedAt
    )
      preferNext = next.submittedAt > saved.submittedAt;
    answers[index] = preferNext ? { ...saved, ...next } : { ...next, ...saved };
    if (saved.history || next.history)
      answers[index].history = distinctVersions(saved.history, next.history);
    if (saved.firstCorrect !== undefined && next.firstCorrect !== undefined) {
      const earlier =
        (saved.history?.[0]?.at || saved.submittedAt || "") <=
        (next.history?.[0]?.at || next.submittedAt || "")
          ? saved
          : next;
      answers[index].firstCorrect = earlier.firstCorrect;
    }
  }
  combined.answers = answers;
  if (previous.drills || incoming.drills) {
    combined.drills = {};
    const questionCount = /^attempt\.accuracy:cet4-(?:[1-9]|1[0-2])$/.test(progressKey) ? 8 : 6;
    for (let i = 1; i <= questionCount; i++) {
      const key = "q" + i, saved = previous.drills?.[key], next = incoming.drills?.[key];
      if (!next && !saved) continue;
      // An explicit blank from a retry is a newer edit on this question.
      combined.drills[key] = !next || (saved && saved.updatedAt > next.updatedAt) ? saved : next;
    }
  }
  if (combined.labArea === "grammar" && (previous.gapUpdatedAt || incoming.gapUpdatedAt)) {
    // A newer drill-only snapshot can still carry yesterday's legacy gap.
    // Old clients timestamped the whole attempt when they edited that gap.
    const gapTime = record => record.gapUpdatedAt || (!record.drills && record.gap !== undefined ? record.updatedAt : "") || "";
    const priorTime = gapTime(previous), nextTime = gapTime(incoming);
    if (priorTime !== nextTime) {
      const newer = nextTime > priorTime ? incoming : previous;
      for (const field of ["gap", "checked", "correct"]) combined[field] = newer[field];
      combined.gapUpdatedAt = gapTime(newer);
    }
  }
  if (previous.retries || incoming.retries)
    combined.retries = distinctVersions(previous.retries, incoming.retries);
  if (
    combined.activeRepeat?.id &&
    combined.retries?.some((row) => row.id === combined.activeRepeat.id)
  )
    combined.activeRepeat = null;
  if (previous.activity || incoming.activity) {
    combined.activity = { ...previous.activity };
    for (const [date, seconds] of Object.entries(incoming.activity || {})) {
      combined.activity[date] = Math.max(
        Number(combined.activity[date]) || 0,
        Number(seconds) || 0,
      );
    }
  }
  combined.elapsedSeconds = Math.max(
    Number(previous.elapsedSeconds) || 0,
    Number(incoming.elapsedSeconds) || 0,
  );
  if (blind) {
    const sentences = Object.create(null);
    // Cursors advance independently of grading. Only a new submission for this
    // particular sentence may replace an earlier grade in the CAS retry loop.
    for (const record of [previous, incoming]) {
      for (const [index, row] of Object.entries(record.sentences || {})) {
        if (!/^(?:0|[1-9]\d*)$/.test(index) || typeof row?.typed !== "string" ||
            !Number.isSafeInteger(row.matched) || !Number.isSafeInteger(row.totalRefWords) ||
            row.matched < 0 || row.matched > row.totalRefWords || row.totalRefWords < 1) continue;
        const saved = sentences[index];
        const savedAt = saved?.updatedAt || "", nextAt = row.updatedAt || "";
        if (!saved || nextAt > savedAt || (nextAt === savedAt && row.typed >= saved.typed)) sentences[index] = row;
      }
    }
    const count = combined.sentenceCount;
    const summary = blindSummary(sentences, Number.isSafeInteger(count) && count > 0 ? count : Infinity);
    // Older records lacked the count needed to establish completion.
    if (!count) summary.completed = Boolean(previous.completed || incoming.completed);
    return { ...combined, sentences, ...summary };
  }
  if (previous.completed || incoming.completed) {
    combined.completed = true;
    combined.completedAt = [previous.completedAt, incoming.completedAt]
      .filter(Boolean)
      .sort()[0];
    const finished = incoming.completed && (!previous.completed || incomingLast) ? incoming : previous;
    const gradedAnswers = Object.values(answers).filter(
      (answer) => answer?.submitted === true && typeof (answer.firstCorrect ?? answer.correct) === "boolean",
    );
    // Grammar units keep a Boolean gap verdict. Input labs and word drills save
    // their scores with the finished run, outside the course answers map.
    if (combined.labArea !== "grammar") {
      if (gradedAnswers.length)
        combined.correct = gradedAnswers.filter((answer) => answer.firstCorrect ?? answer.correct).length;
      else if (Object.hasOwn(finished, "correct")) combined.correct = finished.correct;
    }
    if (finished.labAnswers && ["listening", "lexis"].includes(finished.labMode || finished.labArea))
      combined.labAnswers = finished.labAnswers;
    combined.graded = finished.graded;
    combined.total = finished.total;
  }
  let quizLength;
  if (/^sentences\/read\/s\d+$/.test(combined.labRoute) && (previous.total === 3 || incoming.total === 3)) quizLength = 3;
  if (progressKey.startsWith("attempt.part1:") && combined.part1Drill && Array.isArray(combined.sequence) &&
      [1, 10, 12].includes(combined.sequence.length)) quizLength = combined.sequence.length;
  if (quizLength) {
    const marked = Array.from({ length: quizLength }, (_, i) => answers[i]).filter(a => a?.submitted);
    combined.total = quizLength;
    combined.graded = marked.length;
    combined.correct = marked.filter(a => a.correct).length;
    if (!combined.completed && marked.length === quizLength) {
      combined.completed = true;
      combined.completedAt = marked.map(a => a.submittedAt).sort().at(-1);
    }
  }
  return combined;
}
async function mergeProgress(db, user, key, value) {
  // Conditional update retries make merging two independently submitted items atomic in D1.
  for (let retry = 0; retry < 8; retry++) {
    const current = await one(
      db,
      "SELECT value FROM progress WHERE owner=? AND k=?",
      user,
      key,
    );
    const previous = current ? JSON.parse(current.value) : undefined;
    let merged;
    if (key.startsWith("attempt.")) {
      merged = mergeAttempt(previous, value, key);
    } else {
      if (!value || typeof value !== "object" || Array.isArray(value))
        fail(400, "invalid_review");
      const incomingLast =
        !previous ||
        String(value.updatedAt || "") >= String(previous.updatedAt || "");
      const [older, newer] = incomingLast
        ? [previous, value]
        : [value, previous];
      merged = {
        ...older,
        ...newer,
        tiers: { ...older?.tiers, ...newer?.tiers },
      };
      const reviewDays = new Set([older, newer].flatMap(row => Array.isArray(row?.reviewDays) ? row.reviewDays : []));
      if (reviewDays.size) merged.reviewDays = [...reviewDays].sort();
    }
    const result = await one(
      db,
      "INSERT INTO progress(owner,k,value) VALUES(?,?,?) ON CONFLICT(owner,k) DO UPDATE SET value=excluded.value WHERE progress.value=? RETURNING value",
      user,
      key,
      JSON.stringify(merged),
      current?.value ?? null,
    );
    if (result) return merged;
  }
  fail(503, "retry_sync");
}
function validateProfile(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail(400, "invalid_profile");
  validateDepth(value.coachDepth);
  if (Object.hasOwn(value, "dailyMinutes")) {
    const minutes = value.dailyMinutes;
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 180)
      fail(400, "invalid_daily_minutes");
  }
  if (Object.hasOwn(value, "planMode") &&
      !["sprint30", "boost60", "steady90", "full26w", "lifelong", "cet4_to_ielts"].includes(value.planMode))
    fail(400, "invalid_plan_mode");
  for (const key of ["examDate", "planStartDate"]) {
    if (!Object.hasOwn(value, key) || value[key] === "") continue;
    const date = value[key];
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)
      fail(400, key === "examDate" ? "invalid_exam_date" : "invalid_plan_start_date");
  }
  if (Object.hasOwn(value, "focusSkills")) {
    const allowed = ["listening", "speaking", "reading", "writing", "vocabulary", "grammar", "realenglish"];
    const skills = value.focusSkills;
    if (!Array.isArray(skills) || skills.length > allowed.length ||
        skills.some(skill => !allowed.includes(skill)) || new Set(skills).size !== skills.length)
      fail(400, "invalid_focus_skills");
  }
}
function profileUpdate(db, user, value, patch = value, afterWrite = false) {
  // Older clients write smaller profiles. Merge only the fields edited on this device.
  const source = afterWrite ? "SELECT ?,'profile',? WHERE changes() > 0" : "VALUES(?,'profile',?)";
  return stmt(db,
    `INSERT INTO progress(owner,k,value) ${source} ON CONFLICT(owner,k) DO UPDATE SET value=json_patch(progress.value,?)`,
    user, JSON.stringify(value), JSON.stringify(patch),
  );
}
async function progress(request, db, user, key) {
  const data = await body(request);
  if (!Object.hasOwn(data, "value")) fail(400, "missing_value");
  if (key === "profile") {
    validateProfile(data.value);
    let patch = data.value;
    if (data.fields !== undefined) {
      if (!Array.isArray(data.fields) ||
          !data.fields.every(field => typeof field === "string" && Object.hasOwn(data.value, field)))
        fail(400, "invalid_profile_fields");
      patch = Object.fromEntries(data.fields.map(field => [field, data.value[field]]));
    }
    await profileUpdate(db, user, data.value, patch).run();
    return json({ key, value: data.value });
  }
  if (key.startsWith("focus.")) {
    const end = data.value?.endsAt;
    const minutes = data.value?.minutes;
    if (!Number.isSafeInteger(end) || end <= 0 || !Number.isFinite(new Date(end).getTime()) ||
        key !== "focus." + end || !Number.isInteger(minutes) || minutes <= 0 || minutes > 180)
      fail(400, "invalid_focus_session");
  }
  if (key.startsWith("attempt.") || key.startsWith("review."))
    return json({ key, value: await mergeProgress(db, user, key, data.value) });
  await stmt(
    db,
    "INSERT INTO progress(owner,k,value) VALUES(?,?,?) ON CONFLICT(owner,k) DO UPDATE SET value=excluded.value",
    user,
    key,
    JSON.stringify(data.value),
  ).run();
  return json({ key, value: data.value });
}
async function saveDraft(request, db, user, key) {
  const { text, revision, resolveConflictId } = await body(request);
  if (
    typeof text !== "string" ||
    text.length > 50000 ||
    !Number.isSafeInteger(revision) ||
    revision < 0
  )
    fail(400, "invalid_draft");
  if (resolveConflictId !== undefined) validateKey(resolveConflictId, 64);
  async function acknowledge(saved) {
    if (resolveConflictId) {
      // Never discard a branch when another device has already superseded this choice.
      await stmt(
        db,
        "DELETE FROM draft_conflicts WHERE owner=? AND k=? AND id=? AND EXISTS (SELECT 1 FROM drafts WHERE owner=? AND k=? AND text=? AND revision=?)",
        user,
        key,
        resolveConflictId,
        user,
        key,
        text,
        saved.revision,
      ).run();
    }
    return json(saved);
  }
  const timestamp = now();
  let saved;
  if (revision === 0) {
    saved = await one(
      db,
      "INSERT INTO drafts(owner,k,text,revision,updated_at) VALUES(?,?,?,1,?) ON CONFLICT(owner,k) DO NOTHING RETURNING text,revision,updated_at AS updatedAt",
      user,
      key,
      text,
      timestamp,
    );
  } else {
    saved = await one(
      db,
      "UPDATE drafts SET text=?,revision=revision+1,updated_at=? WHERE owner=? AND k=? AND revision=? RETURNING text,revision,updated_at AS updatedAt",
      text,
      timestamp,
      user,
      key,
      revision,
    );
  }
  if (saved) return acknowledge(saved);
  const current = await one(
    db,
    "SELECT text,revision,updated_at AS updatedAt FROM drafts WHERE owner=? AND k=?",
    user,
    key,
  );
  if (!current) fail(409, "draft_missing");
  if (current.text === text) return acknowledge(current);
  const id = await digest(JSON.stringify([key, revision, text]));
  await stmt(
    db,
    "INSERT INTO draft_conflicts(owner,k,id,text,base_revision,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(owner,k,id) DO NOTHING",
    user,
    key,
    id,
    text,
    revision,
    timestamp,
  ).run();
  const conflict = await one(
    db,
    "SELECT id,text,base_revision AS baseRevision,updated_at AS updatedAt FROM draft_conflicts WHERE owner=? AND k=? AND id=?",
    user,
    key,
    id,
  );
  fail(409, "draft_conflict", { current, conflict });
}
async function updateSettings(request, env, user) {
  const data = await body(request);
  const provider = selectProvider(data.provider);
  validateModelOptions(data);
  for (const model of [data.model, data.deepModel]) {
    if (model !== undefined) validateModelId(provider, model);
  }
  const updateKey =
    data.clearKey === true || (data.apiKey !== undefined && data.apiKey !== "");
  let secret = null;
  let baseUrl = data.baseUrl;
  let expectedBaseUrl = null;
  if (updateKey && data.clearKey !== true) {
    validateProviderKey(provider, data.apiKey);
    if (provider === "custom" && baseUrl === undefined) {
      const saved = await one(env.DB, "SELECT base_url FROM ai_config WHERE owner=? AND provider=?", user, provider);
      baseUrl = saved?.base_url ?? "";
      expectedBaseUrl = baseUrl;
    }
  }
  if (baseUrl !== undefined) {
    baseUrl = await validateBaseUrl(env, baseUrl, provider);
    if (provider === "custom" && !baseUrl && data.clearKey !== true) fail(400, "invalid_base_url");
  }
  if (updateKey && data.clearKey !== true) secret = await seal(env, user, provider, data.apiKey);
  const fastMode = data.fastMode === undefined ? null : Number(data.fastMode);
  const changes = [
    stmt(
      env.DB,
      `INSERT INTO ai_config(owner,provider,model,deep_model,secret,reasoning_effort,fast_mode,base_url)
       SELECT ?1,?2,COALESCE(?3,?4),?5,?6,COALESCE(?7,'auto'),COALESCE(?8,0),?10
       WHERE ?12 IS NULL OR EXISTS (SELECT 1 FROM ai_config WHERE owner=?1 AND provider=?2 AND base_url=?12)
       ON CONFLICT(owner,provider) DO UPDATE SET
         model=COALESCE(?3,ai_config.model),
         deep_model=COALESCE(?5,ai_config.deep_model),
         secret=CASE WHEN ?9 THEN excluded.secret ELSE ai_config.secret END,
         reasoning_effort=COALESCE(?7,ai_config.reasoning_effort),
         fast_mode=COALESCE(?8,ai_config.fast_mode),
         base_url=CASE WHEN ?11 THEN excluded.base_url ELSE ai_config.base_url END`,
      user,
      provider,
      data.model ?? null,
      AI_MODEL_OPTIONS[provider].presets.daily[0],
      data.deepModel || null,
      secret,
      data.reasoningEffort ?? null,
      fastMode,
      Number(updateKey),
      baseUrl || null,
      Number(data.baseUrl !== undefined),
      expectedBaseUrl,
    ),
    stmt(
      env.DB,
      // A concurrent edit to the custom URL invalidates the key rotation. Skip
      // its provider and depth changes as well, within the same SQLite batch.
      "INSERT INTO ai_selection(owner,provider) SELECT ?,? WHERE changes() > 0 ON CONFLICT(owner) DO UPDATE SET provider=excluded.provider",
      user,
      provider,
    ),
  ];
  if (data.depth !== undefined) {
    const patch = { coachDepth: data.depth };
    changes.push(profileUpdate(env.DB, user, patch, patch, true));
  }
  const [write] = await env.DB.batch(changes);
  if ((write.meta?.changes ?? write.changes) === 0) fail(409, "provider_settings_changed");
  return json(await settings(env.DB, user));
}
// Kept for the local preview's credential-free diagnostic command.
export const checkOpenAINetwork = () => checkProviderNetwork();
async function coach(request, env, user, path) {
  const testing = path === "/api/ai/test";
  const data = await body(request);
  // The original settings page and workshop used "fast" for the daily model.
  if (data.depth === "fast") data.depth = "daily";
  validateModelOptions(data);
  let task = data.task,
    input = data.input;
  if (testing) {
    task = "grammar";
    input =
      "She go to work on Monday. 请用一般现在时纠正主谓一致，先写完整英文修正句，再用中文解释主语和动词形式。";
  }
  if (!Object.hasOwn(instructions, task)) fail(400, "unknown_task");
  let preset;
  if (data.preset !== undefined) {
    if (path !== "/api/ai" || typeof data.preset !== "string" || !Object.hasOwn(coachPresets, data.preset))
      fail(400, "unknown_preset");
    preset = coachPresets[data.preset];
    if (preset.mode !== task) fail(400, "unknown_preset");
  }
  if (typeof input !== "string" || !input.trim() || input.length > 30000)
    fail(400, "invalid_input");
  const context = data.context ?? "";
  if (typeof context !== "string" || context.length > 18000)
    fail(400, "invalid_context");
  const selected = data.provider === undefined || data.depth === undefined
    ? await accountModelSelection(env.DB, user) : null;
  const provider = selectProvider(data.provider ?? selected?.provider);
  const depth = data.depth ?? selected?.depth ?? "daily";
  const stored = await one(
    env.DB,
    "SELECT model,deep_model,secret,reasoning_effort,fast_mode,base_url FROM ai_config WHERE owner=? AND provider=?",
    user,
    provider,
  );
  if (provider === "custom" && !stored?.base_url) fail(409, "base_url_required");
  if (!stored?.secret) fail(409, "provider_not_configured");
  const apiKey = await unseal(env, user, provider, stored.secret);
  const config = AI_MODEL_OPTIONS[provider];
  const model =
    depth === "deep"
      ? stored.deep_model || config.presets.deep[0]
      : stored.model;
  const instruction = preset
    ? preset.request + ' 只依据本次给出的材料，缺少的信息请向学习者提问。分数是练习目标。只返回 JSON 对象 {"sections":[{"title":"小标题","text":"具体指导或英文示例","quote":"可选的原文依据"}]}。引文须来自学习者提供的材料。'
    : path === "/api/ai" && task === "conversation"
    ? "按练习背景给出的场景和角色陪练。延续此前对话，根据学习者最新一句的具体内容，用简短自然的英文回应并追问。只返回 JSON 对象，reply 是这一轮角色的英文回应，hint 是保留学习者本意的地道英文改说。"
    : instructions[task];
  const messages = [
    {
      role: "system",
      content:
        "You are a personal IELTS and workplace English tutor. " +
        instruction,
    },
  ];
  if (context)
    messages.push({
      role: "user",
      content: "练习背景或此前对话：\n" + context,
    });
  messages.push({ role: "user", content: input });
  return json(await callAIProvider(env, {
    provider, model, apiKey, baseUrl: stored.base_url, messages, testing,
    reasoningEffort: data.reasoningEffort ?? stored.reasoning_effort,
    fastMode: data.fastMode ?? Boolean(stored.fast_mode),
    origin: request.headers.get("origin") || undefined,
  }));
}
async function recording(request, env, user, id) {
  if (!env.BUCKET) fail(503, "audio_storage_unavailable");
  const getMetadata = () =>
    one(
      env.DB,
      "SELECT id,type,size,created_at AS createdAt,object_key FROM recordings WHERE owner=? AND id=?",
      user,
      id,
    );
  let existing = await getMetadata();
  if (request.method === "GET") {
    if (!existing) fail(404, "audio_not_found");
    const object = await env.BUCKET.get(existing.object_key);
    if (!object) fail(404, "audio_not_found");
    return new Response(object.body, {
      headers: {
        "Content-Type": existing.type,
        "Content-Length": String(existing.size),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  if (!existing) {
    const type = request.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();
    if (
      ![
        "audio/webm",
        "audio/mp4",
        "audio/mpeg",
        "audio/ogg",
        "audio/wav",
        "audio/x-wav",
        "audio/aac",
        "audio/x-m4a",
      ].includes(type)
    )
      fail(415, "unsupported_audio_type");
    const bytes = await bytesLimited(request, 24 * 1024 * 1024);
    if (!bytes.length) fail(400, "empty_audio");
    // A per-upload object key lets concurrent retries safely discard their losing uploads.
    const objectKey =
      "recordings/" + (await digest(user)) + "/" + crypto.randomUUID();
    await env.BUCKET.put(objectKey, bytes, {
      httpMetadata: { contentType: type },
    });
    const inserted = await one(
      env.DB,
      "INSERT INTO recordings(owner,id,type,size,created_at,object_key) VALUES(?,?,?,?,?,?) ON CONFLICT(owner,id) DO NOTHING RETURNING id,type,size,created_at AS createdAt",
      user,
      id,
      type,
      bytes.length,
      now(),
      objectKey,
    );
    if (inserted) return json(inserted, 201);
    await env.BUCKET.delete(objectKey);
    existing = await getMetadata();
  }
  const { object_key, ...metadata } = existing;
  return json(metadata);
}
export async function handleApi(request, env) {
  let url;
  try {
    url = new URL(request.url);
    const path = url.pathname,
      method = request.method;
    // The Sites gateway supplies identity. Public proxies and previews must strip client-supplied identity headers.
    const hostUser = request.headers.get("oai-authenticated-user-id")?.trim() || null;
    if (path === "/api/health") {
      requireMethod(method, ["GET"]);
      if (!env.DB || !env.BUCKET || !env.AI_VAULT_KEY)
        fail(503, "service_unavailable");
      await Promise.all([
        rows(env.DB, "SELECT model,deep_model,reasoning_effort,fast_mode,base_url FROM ai_config LIMIT 0"),
        rows(env.DB, "SELECT account_id FROM local_accounts LIMIT 0"),
        rows(env.DB, "SELECT token_hash FROM account_sessions LIMIT 0"),
        ...['host_users','auth_events','site_access_settings','site_whitelist'].map(table => rows(env.DB,'SELECT 1 FROM '+table+' LIMIT 0')),
        rows(env.DB, "SELECT owner FROM account_profiles LIMIT 0"),
      ]);
      await env.BUCKET.head("_health/empty");
      return json({ ready: true });
    }
    if (path === "/api/session") requireMethod(method, ["GET"]);
    if (path === "/api/notifications/dispatch")
      return await handleNotificationDispatch(request, env);
    if (hostUser?.startsWith("local:")) fail(401, "sign_in_required");
    const accountRoute = path === "/api/accounts" || path.startsWith("/api/accounts/");
    const context = await resolveAccountContext(request, env, hostUser, path === "/api/session" || accountRoute);
    Object.assign(context, hostIdentity(request, hostUser));
    if (!env.DB) fail(503, "database_unavailable");
    const expectedOwner = request.headers.get("X-Yasi-Account");
    if (path.startsWith("/api/admin/")) {
      if (!context.activeOwner) fail(401, "sign_in_required");
      if (!context.isSuperAdmin) fail(403, "forbidden");
      if (!["GET", "HEAD"].includes(method)) verifyOrigin(request, url);
      if (expectedOwner !== null && expectedOwner !== context.activeOwner) fail(409, "account_changed");
      await visit(env.DB, context);
      return await adminApi(request, url, env.DB, context);
    }
    context.settings = await policy(env.DB);
    await visit(env.DB, context);
    const username = context.accounts.find((item) => item.id === context.activeAccountId)?.username;
    if (
      context.settings.whitelistEnabled &&
      !["/api/accounts/login", "/api/accounts/logout"].includes(path)
    ) {
      if (path === "/api/session" && !(await allowed(env.DB, context, username))) {
        await audit(env.DB, context, "whitelist_blocked", username);
        return json(restrictedSession(context));
      }
      if (path !== "/api/session")
        await enforce(env.DB, context, path === "/api/accounts/register" ? null : username);
    }
    if (path === "/api/session") {
      if (!context.activeOwner) return json({ authenticated: false });
      const session = sessionPayload(context);
      if (request.headers.get("X-Yasi-Include-State") === "1")
        session.state = await getState(env.DB, context.activeOwner);
      return json(session);
    }
    const user = context.activeOwner;
    const credentialRoute = method === "POST" && (path === "/api/accounts/register" || path === "/api/accounts/login");
    if (!user && !credentialRoute && !(context.settings.whitelistEnabled && path==='/api/accounts/logout')) fail(401, "sign_in_required");
    if (!["GET", "HEAD"].includes(method)) verifyOrigin(request, url);
    const restrictedCredential = expectedOwner === '' && (credentialRoute || path==='/api/accounts/logout') && !await allowed(env.DB,context,username);
    if (path !== "/api/accounts" && !restrictedCredential && expectedOwner !== null && expectedOwner !== user)
      fail(409, "account_changed");
    if (accountRoute) return await handleAccountApi(request, env, context, url);
    if (path === "/api/notifications" || path.startsWith("/api/notifications/"))
      return await handleNotificationApi(request, env, user, url);
    if (path === "/api/state") {
      requireMethod(method, ["GET"]);
      return json(await getState(env.DB, user));
    }
    if (path === "/api/attempts") {
      requireMethod(method, ["POST"]);
      return await attempt(request, env.DB, user);
    }
    if (path === "/api/ai/network") {
      requireMethod(method, ["POST"]);
      const data = await body(request, { allowEmpty: true });
      const provider = selectProvider(data.provider === undefined ? "openai" : data.provider);
      return await checkProviderNetwork(env, provider);
    }
    if (path === "/api/ai/settings") {
      requireMethod(method, ["GET", "PUT"]);
      return method === "GET"
        ? json(await settings(env.DB, user))
        : await updateSettings(request, env, user);
    }
    if (path === "/api/ai" || path === "/api/coach" || path === "/api/ai/test") {
      requireMethod(method, ["POST"]);
      return await coach(request, env, user, path);
    }
    const match = /^\/api\/(progress|drafts|audio)\/([^/]+)$/.exec(path);
    if (!match) fail(404, "not_found");
    let key;
    try {
      key = decodeURIComponent(match[2]);
    } catch {
      fail(400, "invalid_key");
    }
    validateKey(key);
    if (match[1] === "audio") {
      requireMethod(method, ["GET", "POST"]);
      return await recording(request, env, user, key);
    }
    requireMethod(method, ["PUT"]);
    if (match[1] === "progress")
      return await progress(request, env.DB, user, key);
    return await saveDraft(request, env.DB, user, key);
  } catch (error) {
    if (error instanceof RequestError)
      return json({ error: error.message, ...error.details }, error.status);
    console.error("[api]", request.method, url?.pathname || "", error?.message || String(error));
    return json({ error: "service_unavailable" }, 503);
  }
}
