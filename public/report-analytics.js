import { units } from "./material-lessons.js";
import { icon } from "./icons.js";
import { evaluateMilestones } from "./milestones.js";
import { attemptInfo, dateLabel, fromOrdinal, objectiveScore, ordinal } from "./smart-planner.js";

const dimensions = [
  ["listening", "听力", "#/listening"], ["reading", "阅读", "#/reading"],
  ["writing", "写作", "#/writing"], ["speaking", "口语", "#/speaking"],
  ["vocabulary", "词汇", "#/words"], ["grammar", "语法", "#/accuracy"],
];
const materialSkills = new Map(units.map(unit => {
  const primary = unit.relatedRoutes[0][0];
  return [unit.id, ({ accuracy: "grammar", words: "vocabulary", dictation: "vocabulary" })[primary] || primary];
}));

function skillOf(key, a) {
  const [page, part, , paperSkill] = String(a.labRoute || "").replace(/^#?\//, "").split("/");
  if (page === "pastpapers" || key.startsWith("pastpaper:"))
    return part === "essays" || key.startsWith("pastpaper:essay:") ? "writing" : paperSkill || key.split(":").at(-1);
  if (page === "materials" || key.startsWith("material:")) return materialSkills.get(part || key.slice(9));
  if (page === "sentences") return part === "roots" ? "vocabulary" : "grammar";
  if (page === "realenglish") return ({ idioms: "vocabulary", debates: "writing", dialogues: "speaking" })[part];
  if (page === "translation") return "writing";
  const { skill } = attemptInfo(a, key);
  return skill === "realenglish" && a.blockId === "work" ? "speaking" : skill;
}

function validScore(correct, total) {
  return Number.isInteger(correct) && Number.isInteger(total) && total > 0 && correct >= 0 && correct <= total;
}

function availableAt(value, now) {
  const date = dateLabel(value);
  return !!date && (value === date ? date <= dateLabel(now) : +new Date(value) <= +now);
}

// Course and past-paper retries live inside the original attempt. Autosaves and
// unfinished retries are deliberately excluded. Legacy completed records without
// a completion date can still contribute a score, but never an invented date.
function* completedRounds(store, now) {
  for (const [key, a] of Object.entries(store.attempts || {})) {
    if (!a?.completed || a.planTransfer || a.type === "repeat") continue;
    let at = a.completedAt || a.timestamp;
    if (!at && key.startsWith("pastpaper:") && a.recordings) {
      // Older speaking papers only dated each recording. The paper first became
      // complete when every part had received its first recorded response.
      const firsts = Object.values(a.recordings).map(rows => rows?.[0]?.at);
      if (firsts.length && firsts.every(value => dateLabel(value))) at = firsts.sort().at(-1);
    }
    if (at && !availableAt(at, now)) continue;
    const placement = key.startsWith("placement:");
    yield { key, a, at, placement };
    if (placement) continue;
    for (const retry of Array.isArray(a.retries) ? a.retries : []) {
      if (availableAt(retry?.completedAt, now))
        yield { key, a, at: retry.completedAt, retry };
    }
    for (const retry of Array.isArray(a.retryHistory) ? a.retryHistory : []) {
      if (availableAt(retry?.at, now))
        yield { key, a, at: retry.at, paperRetry: retry };
    }
  }
}

export function skillRadar(store = {}, now = new Date()) {
  now = new Date(now);
  const rows = dimensions.map(([id, label, href]) => ({
    id, label, href, source: "none", value: null, attempts: 0, correct: 0, total: 0,
  }));
  const axes = new Map(rows.map(row => [row.id, row]));
  for (const { key, a, placement, retry, paperRetry } of completedRounds(store, now)) {
    if (placement) continue;
    const axis = axes.get(skillOf(key, a));
    if (!axis) continue;
    let score;
    if (paperRetry) score = { correct: paperRetry.score, graded: paperRetry.numbers?.length };
    else if (retry) score = objectiveScore(retry);
    else if (key.startsWith("pastpaper:") || a.labRoute?.startsWith("pastpapers/"))
      score = { correct: a.score, graded: a.total };
    else score = objectiveScore(a, !a.labRoute && key.startsWith("accuracy:") ? attemptInfo(a, key).href.slice(2) : a.labRoute);
    if (a.flashcardRound || (a.quickSession && !score.graded)) continue;
    axis.attempts++;
    if (validScore(score.correct, score.graded)) {
      axis.correct += score.correct;
      axis.total += score.graded;
    }
  }
  const placement = store.attempts?.["placement:latest"];
  const stamp = placement?.completedAt || placement?.timestamp;
  const sections = placement?.completed && (!stamp || availableAt(stamp, now))
    ? placement.sections : null;
  for (const axis of rows) {
    const sample = sections?.[axis.id];
    if (axis.total) axis.source = "module";
    else if (axis.attempts) axis.source = "unscored";
    else if (sample && validScore(sample.correct, sample.answered) && sample.answered <= sample.total) {
      axis.source = "placement";
      axis.correct = sample.correct;
      axis.total = sample.answered;
      axis.sectionSize = sample.total;
    }
    if (axis.total) axis.value = Math.round(100 * axis.correct / axis.total);
  }
  return rows;
}

export function studyHeatmap(store = {}, now = new Date()) {
  now = new Date(now);
  const today = ordinal(dateLabel(now));
  const byDate = new Map();
  function entry(day) {
    if (!byDate.has(day)) byDate.set(day, { date: day, items: 0, focusMinutes: 0, focusSessions: 0 });
    return byDate.get(day);
  }
  const placements = new Set();
  for (const { a, at, placement } of completedRounds(store, now)) {
    const date = dateLabel(at);
    if (!date) continue;
    if (placement) {
      const id = a.timestamp || +new Date(at);
      if (placements.has(id)) continue;
      placements.add(id);
    }
    entry(date).items++;
  }
  for (const session of Object.values(store.focusSessions || {})) {
    if (!Number.isFinite(session?.endsAt) || session.endsAt <= 0 || session.endsAt > +now ||
        !Number.isInteger(session.minutes) || session.minutes <= 0 || session.minutes > 180) continue;
    const row = entry(dateLabel(session.endsAt));
    row.focusSessions++;
    row.focusMinutes += session.minutes;
  }
  const days = Array.from({ length: 84 }, (_, i) => {
    const date = fromOrdinal(today - 83 + i);
    const row = byDate.get(date) || { date, items: 0, focusMinutes: 0, focusSessions: 0 };
    const level = row.items >= 5 || row.focusMinutes >= 60 ? 4 : row.items >= 3 || row.focusMinutes >= 30 ? 3 :
      row.items >= 2 || row.focusMinutes >= 15 ? 2 : row.items || row.focusMinutes ? 1 : 0;
    return { ...row, level };
  });
  let streak = 0;
  let cursor = today - (days.at(-1).level ? 0 : 1);
  while (byDate.has(fromOrdinal(cursor--))) streak++;
  return { days, streak, activeDays: days.filter(row => row.level).length,
    totalRecords: days.reduce((n, row) => n + row.items + row.focusSessions, 0) };
}

export function milestoneShelf(store, now = new Date()) {
  const rows = evaluateMilestones(store, now);
  return `<section class="panel reportCard milestoneShelf" data-milestone-shelf aria-labelledby="milestone-title">
    <header class="reportCardHead"><span class="reportSymbol">${icon("shield", 21)}</span><h2 id="milestone-title">学习里程碑</h2>
      <span class="milestoneTally"><strong>${rows.filter(row => row.unlocked).length}</strong> / 8 已点亮</span></header>
    <div class="milestoneGrid">${rows.map(m => `<a class="milestoneBadge" href="${m.href}" data-milestone="${m.id}" data-unlocked="${m.unlocked}">
      <span class="milestoneMark">${icon(m.symbol, 20)}</span>
      <span class="milestoneName">${m.title}</span><span class="milestoneState">${m.unlocked ? icon("check", 12) + " 已点亮" : m.current + " / " + m.target + " " + m.unit}</span>
      <span class="milestoneHint">${m.hint}</span>
    </a>`).join("")}</div></section>`;
}
