import { icon } from "./icons.js";
import { readingsForTrack } from "./reading-lab.js";

export function reviewStarterActions(track) {
  const [passage] = readingsForTrack(track === "general" ? "general" : "academic");
  return `<div class="reviewStarterActions"><a class="btn green" href="#/reading/${passage.id}">${icon("book", 15)} 开始限时阅读</a>
    <a class="btn" href="#/words/start">${icon("words", 15)} 练一组核心词汇</a>
    <a class="miniAction" href="#/guide">看新手指南 →</a></div>`;
}

export const fromStudio = row =>
  /^dictation\/part1\/q[1-9]\d*$/.test(row.labRoute || "") ||
  /^synonyms\/[a-z0-9-]+$/.test(row.labRoute || "") ||
  /^(?:sentences|realenglish|translation|pastpapers)\/[a-z0-9/-]+$/.test(row.labRoute || "") ||
  (/^q[1-6]$/.test(row.drillId) && /^accuracy\/\d+$/.test(row.labRoute)) ||
  (/^q[1-8]$/.test(row.drillId) && /^accuracy\/cet4-(?:[1-9]|1[0-2])$/.test(row.labRoute));

export const inNotebook = row => !row.wordbookOnly && (!row.labRoute || row.homeWarmup === true || row.blindDictation === true ||
  row.savedExpression === true || Boolean(row.savedPaperWord) || fromStudio(row) ||
  (row.corePractice && row.labRoute.startsWith("words/card/")));

export function reviewSourceHref(card) {
  const route = String(card.labRoute || card.route || "").replace(/^#?\//, "");
  if (/^[a-z][a-z0-9-]*(?:\/[a-z0-9%._:-]+)*$/i.test(route)) {
    if (/^accuracy\/(cet4-)?\d+$/.test(route) && /^q[1-8]$/.test(card.drillId))
      return "#/" + route + "/" + card.drillId;
    const suffix = Number.isInteger(card.labQuestion) && card.labQuestion >= 0 && !/\/q\d+(?:\/|$)/.test(route)
      ? "/q" + (card.labQuestion + 1) + (card.labAttempt ? "/" + encodeURIComponent(card.labAttempt) : "")
      : "";
    return "#/" + route + suffix;
  }
  return Number.isInteger(card.day) && card.day >= 1 && card.day <= 156 &&
    ["exam", "work", "grammar", "vocab"].includes(card.blockId) ? "#/learn/" + card.day + "/" + card.blockId : "";
}
