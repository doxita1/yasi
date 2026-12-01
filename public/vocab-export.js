const columns = ["Word", "PartOfSpeech", "Meaning", "Example", "Collocation", "Note", "Topic"];

export function wordExportRow(word, note = "", topic = word.topic) {
  return {
    Word: word.term, PartOfSpeech: word.pos, Meaning: word.gloss, Example: word.example,
    Collocation: word.collocation, Note: note, Topic: topic,
  };
}

function csvCell(value) {
  let text = String(value ?? "");
  // Some importers skip whitespace before interpreting a cell as a formula.
  if (/^[\t\r\n]|^[\s\u0000-\u001f]*[=+@-]/u.test(text.normalize("NFKC"))) text = "'" + text;
  return /[,"\r\n]/u.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

function tableCsv(fields, rows) {
  const records = rows.map(row => fields.map(field => csvCell(row[field])).join(","));
  return "\uFEFF" + [fields.map(csvCell).join(","), ...records].join("\r\n") + "\r\n";
}

export function vocabularyCsv(rows) {
  return tableCsv(columns, rows);
}

// Profile and authentication come from different sources. Project only the
// study settings, including older profiles with only a subset of these fields.
const profileFields = [
  "track", "targetBand", "minBand", "dailyMinutes", "startDate", "planMode", "planStartDate",
  "examDate", "focusMinutes", "provider", "coachDepth",
];
const scalarFields = (source, names) => Object.fromEntries(names
  .filter(name => Object.hasOwn(source, name) && ["string", "number", "boolean"].includes(typeof source[name]))
  .map(name => [name, source[name]]));
const vocabularyId = /^(?:w-|core:|input-lexis:|blind-word:|coach-phrase:)/u;
const studyKeyFields = new Set(["key", "attemptkey", "audiokey", "blobkey", "draftkey", "itemkey",
  "paperkey", "reviewkey", "reviewkeys", "runkey", "topickey", "vocabkey"]);

function privateField(key) {
  const name = key.replace(/[^a-z0-9]/giu, "").toLowerCase();
  return /^(?:api|auth|session|sessions|sessionid|jwt|bearer|headers|providers|authentication|passwd|pwd|passphrase|proto|prototype|constructor)$/u.test(name) ||
    (/keys?$/u.test(name) && !studyKeyFields.has(name)) ||
    /apikey|privatekey|accesskey|password|secret|credential|token|authorization|cookie|vault/u.test(name);
}

function studyValue(value, parent = "") {
  if (Array.isArray(value)) return value.map(item => studyValue(item, parent));
  if (value === null || typeof value !== "object") return value;
  const result = [];
  for (const [key, field] of Object.entries(value)) {
    // Quick-review card snapshots and deferred course words carry a study ID
    // in "key". A generic provider/config object can carry an API key there.
    if (key.toLowerCase() === "key" && (!["cards", "deferred"].includes(parent) || typeof field !== "string" || !(value.word || value.problem))) continue;
    if (/provider|config/i.test(key) && typeof field === "object") continue;
    if (privateField(key) && !(parent === "seenLegacy" && vocabularyId.test(key))) continue;
    result.push([key, studyValue(field, key)]);
  }
  return Object.fromEntries(result);
}

function studyRecords(records, transform = studyValue) {
  // Top-level keys identify lessons, drafts and words (e.g. w-password or
  // core:secret). Nested properties are always checked as fields.
  return Object.fromEntries(Object.entries(records || {}).filter(([id, record]) =>
    record && typeof record === "object" && !Array.isArray(record) && (!privateField(id) || vocabularyId.test(id))
  ).map(([id, record]) => [id, transform(record)]));
}

export function studyBackup(state) {
  const saved = state.profile || {}, profile = scalarFields(saved, profileFields);
  if (Array.isArray(saved.focusSkills)) profile.focusSkills = saved.focusSkills.filter(skill => typeof skill === "string");
  if (saved.appearance && typeof saved.appearance === "object")
    profile.appearance = scalarFields(saved.appearance, ["theme", "font", "density", "wallpaper", "wallpaperMode"]);
  return {
    profile, attempts: studyRecords(state.attempts), review: studyRecords(state.review),
    focusSessions: studyRecords(state.focusSessions, row => scalarFields(row, ["endsAt", "minutes"])),
    drafts: studyRecords(state.drafts, row => {
      const draft = scalarFields(row, ["text", "revision", "updatedAt"]);
      for (const versions of ["conflicts", "history"]) {
        if (Array.isArray(row[versions])) draft[versions] = row[versions].filter(branch => branch && typeof branch === "object")
          .map(branch => scalarFields(branch, ["id", "text", "revision", "baseRevision", "createdAt", "updatedAt"]));
      }
      return draft;
    }),
  };
}

function download(content, type, filename) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function downloadTableCsv(fields, rows, stem) {
  const name = stem.replace(/[^\p{L}\p{N} _-]/gu, "-").trim().slice(0, 100) || "拾阶英语-词汇";
  download(tableCsv(fields, rows), "text/csv;charset=utf-8", name + ".csv");
}

export function downloadVocabularyCsv(rows, stem = "拾阶英语-词汇") {
  downloadTableCsv(columns, rows, stem);
}

export function downloadStudyBackup(state) {
  const date = new Date().toISOString().slice(0, 10);
  download(JSON.stringify(studyBackup(state), null, 2), "application/json;charset=utf-8", "拾阶英语-学习记录-" + date + ".json");
}
