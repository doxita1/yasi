import { dateLabel } from "./calendar-date.js";
import { icon } from "./icons.js";
import { summarizeMilestones } from "./milestones.js";
import { skillRadar, studyHeatmap } from "./report-analytics.js";
import { wordEvidence } from "./smart-planner.js";
import { getAccountInfo } from "./sync.js";

const styles = {
  academy: { name: "温润书院", materials: "米纸 · 祖母绿 · 描金", ink: "#1F543D", muted: "#56634E",
    line: "#C3B894", track: "#DFDDCA", bar: "#467451", card: "#1F543D", heroInk: "#FFFAE8", heroMuted: "#EBE2BD" },
  miku: { name: "初音苍翠", materials: "冰青 · 玻璃白 · 樱粉", ink: "#123F45", muted: "#3E6466",
    line: "#9DCBC7", track: "#CDE7E4", bar: "#0E837B", card: "#F7FFFF", heroInk: "#0B645F", heroMuted: "#355D62" },
  "miku-night": { name: "霓虹歌姬", materials: "靛夜 · 荧光青 · 霓虹粉", ink: "#E6FAF9", muted: "#ACC7D3",
    line: "#355065", track: "#294354", bar: "#39C5BB", card: "#17263C", heroInk: "#E6FFFC", heroMuted: "#B3D2DC" },
};
export const posterStyleForTheme = theme => theme === "miku" || theme === "miku-night" ? theme : "academy";
const posterBand = value => Number.isFinite(value) && value >= 0 && value <= 9 ? value : null;
const learner = value => (typeof value === "string" && value.replace(/\s+/g, " ").trim().slice(0, 128)) || "拾阶学习者";

function completedMockPapers(attempts) {
  let count = 0;
  for (const round of [1, 2, 3]) {
    const completed = (track, skill) => attempts[`mock:${round}:${track}:${skill}`]?.completed === true;
    if (!completed("shared", "listening") || !completed("shared", "speaking")) continue;
    for (const track of ["academic", "general"])
      if (completed(track, "reading") && completed(track, "writing")) count++;
  }
  return count;
}

export function buildReportPosterData(store = {}, { now = new Date(), displayName } = {}) {
  const attempts = store.attempts || {}, placement = attempts["placement:latest"];
  const stamp = placement?.completedAt || placement?.timestamp;
  const estimated = placement?.completed && placement.answered > 0 &&
    (!stamp || (dateLabel(stamp) === stamp ? stamp <= dateLabel(now) : +new Date(stamp) <= +new Date(now)))
    ? posterBand(placement.estimatedBand) : null;
  const savedTarget = store.profile?.targetBand;
  const numericTarget = typeof savedTarget === "string" && savedTarget.trim() ? Number(savedTarget) : savedTarget;
  const target = numericTarget >= 1 ? posterBand(numericTarget) : null;
  const { activeDays, streak } = studyHeatmap(store, now);
  const { mastered: masteredWords } = wordEvidence(store.review || {});
  const { milestones, practisedWords, completedReadings } = summarizeMilestones(store, now);
  return {
    mode: "report", displayName: learner(displayName || store.profile?.displayName), date: dateLabel(now),
    band: estimated ?? target, bandSource: estimated !== null ? "estimated" : target !== null ? "target" : null,
    partial: estimated !== null && placement.answered < placement.total,
    activeDays, streak, masteredWords, practisedWords, completedReadings, completedMocks: completedMockPapers(attempts),
    unlockedMilestones: milestones.filter(m => m.unlocked).length, totalMilestones: milestones.length, skills: skillRadar(store, now),
  };
}

export function buildMockPosterData(certificate = null, { now = new Date(), displayName } = {}) {
  const rows = certificate?.breakdown || [];
  // Compare the actual fractions. Percentages on the certificate are rounded for display.
  const strongest = rows.reduce((best, row) => !best || row.correct * best.total > best.correct * row.total ? row : best, null);
  return {
    mode: "mock", displayName: learner(displayName), date: certificate?.date || dateLabel(now),
    dateLabel: certificate?.date ? "交卷日期" : "生成日期",
    round: certificate ? certificate.round + 1 : null, track: certificate?.track || null,
    listening: posterBand(certificate?.listening?.band), reading: posterBand(certificate?.reading?.band),
    writing: certificate?.writing?.label || "未交卷", speaking: certificate?.speaking?.label || "未交卷",
    band: posterBand(certificate?.overall), strongest, weakest: certificate?.weakest || null,
    missingDetail: certificate?.missingDetail || [],
  };
}

const serif = 'Georgia, "Songti SC", "Noto Serif CJK SC", SimSun, serif';
const sans = '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
const mono = 'Consolas, "Courier New", monospace';
const formatBand = band => band === null ? "—" : band.toFixed(1);

function text(ctx, value, x, y, font, colour, options = {}) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.font = font;
  ctx.textAlign = options.align || "left";
  if (options.spacing) ctx.letterSpacing = options.spacing + "px";
  let label = String(value);
  if (options.width && ctx.measureText(label).width > options.width) {
    const characters = Array.from(label);
    while (characters.length && ctx.measureText(characters.join("") + "…").width > options.width) characters.pop();
    label = characters.join("") + "…";
  }
  ctx.fillText(label, x, y);
  ctx.restore();
}

function line(ctx, x1, y1, x2, y2, colour, weight = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = colour;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function gradient(ctx, x, y, x2, y2, stops) {
  const grad = ctx.createLinearGradient(x, y, x2, y2);
  for (const [at, colour] of stops) grad.addColorStop(at, colour);
  return grad;
}

function spark(ctx, x, y, r, colour) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4, radius = i % 2 ? r * .20 : r;
    const a = x + Math.cos(angle) * radius, b = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(a, b);
    else ctx.lineTo(a, b);
  }
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
}

function background(ctx, art, p) {
  const night = art === "miku-night";
  ctx.fillStyle = art === "academy" ? "#F4EFE5" : gradient(ctx, 0, 0, 540, 640, night
    ? [[0, "#0B1221"], [.50, "#0E1F32"], [1, "#161B33"]]
    : [[0, "#F5FCF7"], [.44, "#D7F6F0"], [.78, "#E1F5F3"], [1, "#F5E8F1"]]);
  ctx.fillRect(0, 0, 540, 720);
  // Deterministic ink grain and stars keep an exported edition identical to its preview.
  let seed = 271;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (art === "academy" ? 5800 : 280); i++) {
    const x = random() * 540, y = random() * 720;
    if (art === "academy") ctx.fillStyle = "rgba(86,64,34," + random() * .075 + ")";
    else ctx.fillStyle = night ? "rgba(195,244,255,.33)" : "rgba(15,113,108,.17)";
    const size = art !== "academy" && (x < 28 || x > 512 || y < 162) ? 1.3 : .65;
    ctx.fillRect(x, y, size, size);
  }
  if (art === "academy") {
    ctx.strokeStyle = "#B6A573";
    ctx.lineWidth = .75;
    ctx.strokeRect(13, 13, 514, 694);
    ctx.strokeStyle = "#D8CDAF";
    ctx.strokeRect(17, 17, 506, 686);
  } else {
    const col = night ? "#45677C" : "#85B3B2";
    for (const [x, y, dx, dy] of [[15, 15, 1, 1], [525, 15, -1, 1], [15, 705, 1, -1], [525, 705, -1, -1]]) {
      line(ctx, x, y, x + dx * 17, y, col);
      line(ctx, x, y, x, y + dy * 10, col);
    }
    for (const [x, y, size] of [[399, 92, 7], [429, 121, 3], [465, 88, 2], [477, 139, 5]])
      spark(ctx, x, y, size, night ? "#79AAA9" : "#7BB4A9");
  }
  line(ctx, 36, 62, 504, 62, p.line);
  line(ctx, 36, 658, 504, 658, p.line);
}

function bookMark(ctx, x, y, size, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 22, size / 22);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.65;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(1, 3); ctx.quadraticCurveTo(6, 3, 11, 7);
  ctx.quadraticCurveTo(16, 3, 21, 3); ctx.lineTo(21, 17);
  ctx.quadraticCurveTo(16, 17, 11, 21); ctx.quadraticCurveTo(6, 17, 1, 17);
  ctx.closePath(); ctx.moveTo(11, 7); ctx.lineTo(11, 21); ctx.stroke();
  line(ctx, 4, 7.5, 8, 9.3, colour, 1.05);
  line(ctx, 14, 9.3, 18, 7.5, colour, 1.05);
  ctx.restore();
}

// A copperplate-style arcade, with a fanlight and stone courses.
function engraveAcademy(ctx) {
  ctx.save();
  ctx.translate(316, 179);
  const gold = "#C7B983", pale = "#E3D9AE", dim = "rgba(207,198,149,.43)";
  for (let i = 0; i < 19; i++)
    line(ctx, 18 + i * 8.5, 131, 18 + i * 8.5 + 25, 139, dim, .5);
  for (let i = 0; i < 3; i++) {
    const cx = 38 + i * 53, top = 52, floor = 124;
    for (const radius of [19, 21, 25]) {
      ctx.beginPath();
      ctx.moveTo(cx - radius, floor); ctx.lineTo(cx - radius, top);
      ctx.arc(cx, top, radius, Math.PI, 2 * Math.PI);
      ctx.lineTo(cx + radius, floor);
      ctx.strokeStyle = gold; ctx.lineWidth = radius === 25 ? 1.1 : .7; ctx.stroke();
    }
    for (let ray = 0; ray <= 8; ray++) {
      const a = Math.PI + ray * Math.PI / 8;
      line(ctx, cx + Math.cos(a) * 19, top + Math.sin(a) * 19,
        cx + Math.cos(a) * 25, top + Math.sin(a) * 25, pale, .65);
      line(ctx, cx, top, cx + Math.cos(a) * 18, top + Math.sin(a) * 18, dim, .6);
    }
    for (const dx of [-10, 0, 10]) line(ctx, cx + dx, top + 2, cx + dx, floor, dim, .75);
    for (const h of [0, 23, 49]) line(ctx, cx - 18, top + h, cx + 18, top + h, dim, .7);
    for (const dx of [-23, 23]) {
      line(ctx, cx + dx - 3, top + 2, cx + dx + 3, top + 2, pale, 2);
      line(ctx, cx + dx - 3, floor - 1, cx + dx + 3, floor - 1, pale, 2);
    }
  }
  for (const [y, indent] of [[23, 9], [20, 5], [17, 2], [14, 4], [124, 10], [127, 6], [131, 2]])
    line(ctx, indent, y, 182 - indent, y, y === 17 || y === 127 ? pale : gold, .9);
  for (let i = 0; i < 31; i++) line(ctx, 11 + i * 5.3, 20.8, 11 + i * 5.3, 22.8, gold, .8);
  ctx.restore();
}

// Guilloché grooves, a tilted orbit and a two-colour equaliser form the record sleeve.
function soundOrbit(ctx, night) {
  const cx = 422, cy = 233;
  const teal = night ? "#39C5BB" : "#0E837B", pink = night ? "#FF6FA3" : "#E64980";
  const ink = night ? "rgba(111,234,220,.45)" : "rgba(13,117,113,.38)";
  ctx.save();
  if (night) {
    const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, 96);
    halo.addColorStop(0, "rgba(57,197,187,.16)");
    halo.addColorStop(1, "rgba(57,197,187,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(cx - 96, cy - 96, 192, 192);
  }
  for (let i = 0; i < 18; i++) {
    const r = 17 + i * 2.45;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = i % 4 === 0 ? teal : ink; ctx.lineWidth = i % 4 === 0 ? .95 : .55; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fillStyle = teal; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, 3.1, 0, Math.PI * 2); ctx.fillStyle = night ? "#19263A" : "#F3FFFD"; ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, cy, 84, 24, -.54, 0, Math.PI * 2);
  if (night) { ctx.shadowColor = pink; ctx.shadowBlur = 6; }
  ctx.strokeStyle = night ? "#FF97BC" : "#B94F7F"; ctx.lineWidth = 1.15; ctx.stroke();
  spark(ctx, 479, 190, 6, pink); spark(ctx, 362, 216, 3.3, teal);
  const heights = [3, 7, 10, 4, 9, 16, 26, 18, 10, 17, 35, 29, 18, 11, 19, 27, 15, 6, 10, 16, 12, 6, 9, 5, 3, 7];
  heights.forEach((h, i) => {
    ctx.fillStyle = i === 6 || i === 10 || i === 11 || i === 19 ? pink : teal;
    if (night) ctx.shadowColor = ctx.fillStyle;
    ctx.globalAlpha = .70 + (i % 3) * .12;
    ctx.fillRect(338 + i * 5.8, 311 - h, 3, h);
  });
  ctx.restore();
}

function scorePlate(ctx, data, art, p) {
  const academy = art === "academy", night = art === "miku-night";
  ctx.save();
  ctx.beginPath(); ctx.roundRect(36, 168, 468, 162, academy ? 3 : 14); ctx.clip();
  ctx.fillStyle = academy ? gradient(ctx, 36, 168, 504, 330, [[0, "#143F32"], [1, "#2E5E46"]])
    : gradient(ctx, 76, 168, 504, 330, night ? [[0, "#1A2B41"], [.50, "#17273D"], [1, "#2A2C4E"]]
      : [[0, "#FCFFFF"], [.55, "#F1FEFC"], [1, "#D8F5F2"]]);
  ctx.fillRect(36, 168, 468, 162);
  if (academy) {
    ctx.strokeStyle = "#978C60"; ctx.lineWidth = .7;
    ctx.strokeRect(42, 174, 456, 150);
    engraveAcademy(ctx);
  } else {
    for (let i = 0; i < 11; i++) line(ctx, 318 + i * 22, 170, 225 + i * 22, 328,
      night ? "rgba(151,206,229,.073)" : "rgba(26,131,123,.07)", .7);
    soundOrbit(ctx, night);
  }
  ctx.restore();
  if (!academy) {
    ctx.beginPath(); ctx.roundRect(36.5, 168.5, 467, 161, 14);
    ctx.strokeStyle = night ? "#40657C" : "#A5D8D3"; ctx.lineWidth = 1; ctx.stroke();
  }
  const mock = data.mode === "mock";
  const label = mock ? "听读预估均分" : data.bandSource === "estimated" ? data.partial ? "定级暂估" : "定级预估" : "学习目标";
  const note = mock ? data.band === null ? "听读两科交卷后可估分" : "基于听力与阅读两科成绩"
    : data.bandSource === "estimated" ? data.partial ? "来自部分定级作答" : "来自最近一次定级作答" :
      data.bandSource === "target" ? "个人目标分数" : "尚未设置目标分数";
  text(ctx, label, 57, 201, "600 14px " + sans, p.heroInk);
  text(ctx, "BAND", 58, 222, "600 9px " + mono, p.heroMuted, { spacing: 1.7 });
  text(ctx, formatBand(data.band), 54, academy ? 277 : 287, (academy ? "normal 80px " + serif : "600 79px " + sans), p.heroInk);
  text(ctx, note, 58, 311, "12px " + sans, p.heroMuted);
}

function sectionHead(ctx, title, meta, y, p) {
  text(ctx, title, 37, y, "700 17px " + sans, p.ink);
  text(ctx, meta, 502, y - 1, "12px " + sans, p.muted, { align: "right" });
  line(ctx, 37, y + 10, 503, y + 10, p.line, .9);
}

function reportBody(ctx, data, art, p) {
  sectionHead(ctx, "学习足迹", "已点亮里程碑  " + data.unlockedMilestones + " / " + data.totalMilestones, 364, p);
  const metrics = [
    ["近 12 周活跃天数", data.activeDays], ["当前连续天数", data.streak], ["已掌握核心词", data.masteredWords],
    ["已练习核心词", data.practisedWords], ["完成阅读篇数", data.completedReadings], ["完成整套模考", data.completedMocks],
  ];
  metrics.forEach(([label, value], i) => {
    const x = [38, 202, 365][i % 3], y = i < 3 ? 407 : 464;
    text(ctx, value.toLocaleString("zh-CN"), x, y, "600 28px " + (art === "academy" ? serif : sans), p.ink);
    text(ctx, label, x, y + 17, "12px " + sans, p.muted);
  });
  for (const x of [181, 345]) line(ctx, x, 390, x, 481, p.line, .7);
  sectionHead(ctx, "六项能力", "客观题正确率", 517, p);
  data.skills.forEach((skill, i) => {
    const x = i % 2 === 0 ? 38 : 284, y = 550 + Math.floor(i / 2) * 35;
    text(ctx, skill.label, x, y, "600 13px " + sans, p.ink);
    const label = skill.value === null ? skill.source === "unscored" ? "已练 · 待评分" : "待测评" : skill.value + "%";
    text(ctx, label, x + 218, y, "12px " + sans, p.muted, { align: "right" });
    ctx.fillStyle = p.track; ctx.fillRect(x, y + 7, 218, 3.5);
    if (skill.value !== null) { ctx.fillStyle = p.bar; ctx.fillRect(x, y + 7, 218 * skill.value / 100, 3.5); }
  });
}

function mockBody(ctx, data, p) {
  sectionHead(ctx, "单科记录", "听读分数与写说交卷状态", 364, p);
  const columns = [
    ["听力", data.listening === null ? "未交卷" : formatBand(data.listening), "Listening"],
    ["阅读", data.reading === null ? "未交卷" : formatBand(data.reading), "Reading"],
    ["写作", data.writing, "Writing"], ["口语", data.speaking, "Speaking"],
  ];
  columns.forEach(([label, value, english], i) => {
    const x = 38 + i * 117;
    if (i) line(ctx, x - 10, 394, x - 10, 472, p.line, .75);
    text(ctx, label, x, 410, "600 15px " + sans, p.ink);
    text(ctx, english, x, 430, "12px " + serif, p.muted);
    text(ctx, value, x, 466, (Number.isFinite(+value) ? "600 31px " : "600 19px ") + sans, p.ink);
  });
  sectionHead(ctx, "题型表现", "按已记录题目统计", 517, p);
  for (const [i, [label, item]] of [["优势题型", data.strongest], ["优先复习", data.weakest]].entries()) {
    const y = 557 + i * 50;
    text(ctx, label, 38, y, "12px " + sans, p.muted);
    const fallback = i && data.strongest ? "所记录题型全部答对" : "暂无逐题记录";
    text(ctx, item?.label || fallback, 116, y + 1, "600 15px " + sans, p.ink, { width: 262 });
    if (item) text(ctx, item.correct + " / " + item.total, 503, y + 1, "14px " + mono, p.ink, { align: "right" });
    if (!i) line(ctx, 38, y + 20, 503, y + 20, p.line, .7);
  }
  if (data.missingDetail.length) text(ctx, data.missingDetail.join("、") + "缺少逐题记录", 38, 636, "12px " + sans, p.muted);
}

function drawPoster(canvas, data, art) {
  const ctx = canvas.getContext("2d"), p = styles[art], mock = data.mode === "mock";
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  background(ctx, art, p);
  bookMark(ctx, 36, 31, 19, p.ink);
  text(ctx, "IELTS STUDIO", 65, 46, "bold 11px " + mono, p.ink, { spacing: 1.8 });
  text(ctx, data.date.replaceAll("-", " / "), 504, 46, "600 12px " + mono, p.muted, { align: "right" });
  if (mock) text(ctx, data.dateLabel, 385, 46, "11px " + sans, p.muted, { align: "right" });
  text(ctx, mock ? "MOCK SCORECARD" : "STUDY JOURNAL", 37, 85, "600 9px " + mono, p.muted, { spacing: 2 });
  text(ctx, mock ? "模考成绩单" : "学习打卡", 34, 132, "700 43px " + (art === "academy" ? serif : sans), p.ink);
  const round = mock && data.round ? "第 " + data.round + " 轮  ·  " + (data.track === "general" ? "G 类" : "A 类") : "";
  text(ctx, data.displayName, 38, 153, "14px " + sans, p.muted, { width: round ? 315 : 464 });
  if (round) text(ctx, round, 503, 153, "600 14px " + sans, p.ink, { align: "right" });
  scorePlate(ctx, data, art, p);
  if (mock) mockBody(ctx, data, p);
  else reportBody(ctx, data, art, p);
  text(ctx, "拾阶英语 · IELTS Studio", 38, 684, "600 13px " + sans, p.ink);
  text(ctx, mock ? "MOCK SERIES" : "STUDY SERIES", 503, 683, "10px " + mono, p.muted, { align: "right", spacing: 1.3 });
}

function description(data) {
  if (data.mode === "mock") return [
    data.displayName + "的模考成绩单", "第 " + data.round + " 轮", data.track === "general" ? "G 类" : "A 类",
    "听力 " + formatBand(data.listening), "阅读 " + formatBand(data.reading), "写作" + data.writing,
    "口语" + data.speaking, "听读预估均分 " + formatBand(data.band),
    ...[["优势", data.strongest], ["优先复习", data.weakest]].filter(([, row]) => row).map(([label, row]) => label + row.label + " " + row.correct + "/" + row.total),
  ].join("，");
  return [
    data.displayName + "的学习打卡", data.date, (data.bandSource === "target" ? "目标" : "定级预估") + " Band " + formatBand(data.band),
    "近 12 周活跃 " + data.activeDays + " 天", "连续 " + data.streak + " 天", "掌握核心词 " + data.masteredWords,
    "练习核心词 " + data.practisedWords, "完成阅读 " + data.completedReadings + " 篇", "完成模考 " + data.completedMocks + " 套",
    "里程碑 " + data.unlockedMilestones + "/" + data.totalMilestones,
    ...data.skills.map(s => s.label + (s.value === null ? "待评分" : s.value + "%")),
  ].join("，");
}

let stylesheet;
function loadStyles() {
  if (!stylesheet) stylesheet = new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet"; link.href = "/share-poster.css";
    link.onload = resolve;
    link.onerror = () => { link.remove(); stylesheet = null; reject(Error("海报样式暂时无法加载，请重试。")); };
    document.head.append(link);
  });
  return stylesheet;
}

function download(canvas, filename) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (!blob) return reject(Error("PNG"));
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = filename;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    resolve();
  }, "image/png"));
}

export async function openSharePoster({ mode, store = {}, certificate, trigger, displayName }) {
  if (!["report", "mock"].includes(mode) || mode === "mock" && !certificate) return;
  const route = location.hash;
  let changed = false;
  const invalidate = () => { changed = true; };
  window.addEventListener("accountwillchange", invalidate);
  try { await loadStyles(); }
  finally { window.removeEventListener("accountwillchange", invalidate); }
  if (changed || location.hash !== route || (trigger && !trigger.isConnected) || document.querySelector("dialog[data-share-poster]")) return;
  const session = getAccountInfo();
  displayName ||= session?.accounts?.find(a => a.id === session.activeAccountId)?.displayName || store.profile?.displayName;
  const data = mode === "mock" ? buildMockPosterData(certificate, { displayName }) : buildReportPosterData(store, { displayName });
  const dialog = document.createElement("dialog");
  dialog.className = "sharePosterDialog"; dialog.dataset.sharePoster = mode;
  dialog.setAttribute("aria-labelledby", "share-poster-heading");
  const title = mode === "mock" ? "模考成绩海报" : "学习打卡海报";
  dialog.innerHTML = `<div class="sp-layout">
    <div class="sp-stage"><canvas width="1080" height="1440" role="img"></canvas></div>
    <div class="sp-tools">
      <button type="button" class="sp-close" aria-label="关闭海报预览" autofocus>${icon("close", 19)}</button>
      <div class="sp-controls"><div class="sp-studio">${icon("book", 16)} IELTS STUDIO</div>
        <h2 id="share-poster-heading">${title}</h2>
        <p class="sp-format">1080 × 1440 px <span>·</span> 高清 PNG</p>
        <fieldset class="sp-options"><legend>切换画风</legend>
          ${Object.entries(styles).map(([id, p]) => `<button type="button" class="sp-choice" data-poster-style="${id}" aria-pressed="false">
            <i class="sp-swatch" aria-hidden="true"></i><span><strong>${p.name}</strong><small>${p.materials}</small></span>
            <i class="sp-check" aria-hidden="true">${icon("check", 14)}</i></button>`).join("")}
        </fieldset>
        <button type="button" class="sp-download">${icon("download", 18)}下载高清 PNG 海报</button>
        <p class="sp-status" role="status" aria-live="polite"></p>
      </div>
    </div></div>`;
  const canvas = dialog.querySelector("canvas"), status = dialog.querySelector(".sp-status");
  const downloadBtn = dialog.querySelector(".sp-download"), choices = dialog.querySelectorAll("[data-poster-style]");
  canvas.setAttribute("aria-label", description(data));
  function select(art) {
    dialog.dataset.art = art;
    choices.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.posterStyle === art)));
    status.textContent = "";
    drawPoster(canvas, data, art);
  }
  select(posterStyleForTheme(document.documentElement.dataset.theme));
  const close = () => dialog.close();
  dialog.querySelector(".sp-close").onclick = close;
  choices.forEach(b => b.onclick = () => select(b.dataset.posterStyle));
  downloadBtn.onclick = async () => {
    downloadBtn.disabled = true;
    try {
      await download(canvas, `拾阶英语-${title}-${data.date}-${dialog.dataset.art}.png`);
      status.textContent = "高清海报已生成，可在下载中查看。";
    } catch { status.textContent = "海报下载未完成，请重试。"; }
    finally { downloadBtn.disabled = false; }
  };
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
  });
  dialog.addEventListener("close", () => {
    window.removeEventListener("hashchange", close);
    window.removeEventListener("accountwillchange", close);
    window.removeEventListener("accountchange", close);
    dialog.remove();
    if (location.hash === route) {
      const replacement = document.querySelector(`button[data-share-poster="${mode}"]`);
      (trigger?.isConnected ? trigger : replacement)?.focus({ preventScroll: true });
    }
  }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
  window.addEventListener("hashchange", close);
  window.addEventListener("accountwillchange", close);
  window.addEventListener("accountchange", close);
}
