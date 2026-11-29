import { bank } from "../public/core-word-bank.js";
import { esc } from "../public/icons.js";
import { idioms } from "../public/real-english-idioms.js";
import { buildSmartPlan, isOpenMistake } from "../public/smart-planner.js";

const allSections = ["plan", "dueWords", "dailyPhrase", "weeklySummary"];
const wordByKey = new Map(bank.flatMap(word => word.reviewKeys.map(key => [key, word])));
const wordByTerm = new Map(bank.map(word => [word.term.toLowerCase(), word]));
const enFont = "Georgia,'Times New Roman',serif";
const smallStyle = "margin:5px 0 0;color:#536453;font-size:14px;line-height:1.7";
const rowStyle = "padding:12px 0;border-bottom:1px solid #e0ddcd";
const tableStart = '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;table-layout:fixed;border-collapse:collapse">';
const paragraph = (content, style = smallStyle) => `<p style="${style}">${esc(content)}</p>`;

async function loadStudyState(db, owner) {
  const [progress, archive] = await Promise.all([
    db.prepare("SELECT k,value FROM progress WHERE owner=? AND (k='profile' OR k GLOB 'review.*' OR k GLOB 'attempt.*' OR k GLOB 'focus.*')")
      .bind(owner).all(),
    // Completions also produce an immutable archive row. The live progress
    // snapshot of the same exercise includes subsequent edits and retries.
    db.prepare(`SELECT id,value,created_at FROM attempts a WHERE owner=? AND NOT EXISTS
      (SELECT 1 FROM progress p WHERE p.owner=a.owner AND p.k='attempt.'||a.id)`).bind(owner).all(),
  ]);
  const state = { profile: {}, attempts: Object.create(null), review: Object.create(null), focusSessions: Object.create(null) };
  for (const { k, value } of progress.results) {
    const record = JSON.parse(value);
    if (!record || typeof record !== "object" || Array.isArray(record)) continue;
    if (k === "profile") state.profile = record;
    else if (k.startsWith("attempt.")) state.attempts[k.slice(8)] = record;
    else if (k.startsWith("review.")) state.review[k.slice(7)] = record;
    else if (k.startsWith("focus.")) state.focusSessions[k.slice(6)] = record;
  }
  const repeats = [];
  for (const { id, value, created_at } of archive.results) {
    const record = JSON.parse(value);
    if (!record || typeof record !== "object" || Array.isArray(record)) continue;
    state.attempts[id] = { updatedAt: created_at, completed: true, ...record };
    if (record.type === "repeat") repeats.push({ id, parent: record.parent });
  }
  for (const { id, parent } of repeats) {
    const retries = state.attempts[parent]?.retries;
    if (Array.isArray(retries) && retries.some(round => "repeat:" + round?.id === id))
      delete state.attempts[id];
  }
  return state;
}

function excerpt(value, limit = 400) {
  if (typeof value !== "string") return "";
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > limit ? clean.slice(0, limit - 1) + "…" : clean;
}

function selectReviewCards(state, today, timezone) {
  const cards = [];
  const dayLabel = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" });
  for (const [key, record] of Object.entries(state.review)) {
    const problem = record.problem;
    const known = wordByKey.get(key) || wordByTerm.get(excerpt(record.word).toLowerCase());
    const word = excerpt(problem?.prompt || record.word || known?.term);
    if (!word) continue;
    const deadline = new Date(record.due);
    const due = !record.due || (/^\d{4}-\d{2}-\d{2}$/.test(record.due)
      ? record.due <= today : Number.isFinite(+deadline) && dayLabel.format(deadline) <= today);
    const mistake = isOpenMistake(key, record, state.attempts);
    if (!due && !mistake) continue;
    const isQuestion = !!problem || ["reading", "materials"].includes(record.category) || record.labRoute?.startsWith("accuracy/");
    const answer = excerpt(problem?.correctAnswer || problem?.options?.[problem.answer]);
    cards.push({
      identity: known?.id || (isQuestion ? key : word.toLowerCase()), word, due, mistake, isQuestion,
      meaning: excerpt(problem?.explanation || record.meaning || known?.gloss),
      example: excerpt(record.example || known?.example), answer, deadline: record.due || "",
    });
  }
  cards.sort((a, b) => Number(b.due) - Number(a.due) ||
    String(a.deadline).localeCompare(String(b.deadline)) || a.identity.localeCompare(b.identity));
  const unique = new Map();
  for (const c of cards) if (!unique.has(c.identity)) unique.set(c.identity, c);
  const ordered = [...unique.values()];
  // Leave room for corrections on days with a long vocabulary queue.
  const errors = ordered.filter(c => c.mistake);
  const dueWords = ordered.filter(c => !c.mistake);
  const takeWords = Math.min(dueWords.length, 10 - Math.min(2, errors.length));
  return { dueCount: ordered.filter(c => c.due).length,
    selected: [...dueWords.slice(0, takeWords), ...errors.slice(0, 10 - takeWords)] };
}

function studyUrl(siteUrl) {
  try {
    const url = new URL(siteUrl);
    const preview = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.username || url.password || (url.protocol !== "https:" && !preview)) return "";
    url.search = "";
    url.hash = "/home";
    return url.href;
  } catch { return ""; }
}

function planSection(plan, site) {
  const exam = plan.daysToExam == null ? "尚未设置考试日期" : plan.examPassed ? "已过预设考试日期"
    : plan.daysToExam === 0 ? "今天考试" : `距考试 ${plan.daysToExam} 天`;
  const intro = `${plan.stage}阶段 · ${exam} · 连续打卡 ${plan.streak} 天`;
  const goal = `今日已学习 ${plan.todayMinutes} / ${plan.goalMinutes} 分钟`;
  const rows = plan.tasks.map(task => {
    const detail = `${task.completed ? "已完成 · " : ""}${task.minutes} 分钟 · ${task.reason}`;
    const title = site ? `<a href="${esc(new URL(task.href, site).href)}" style="color:#295541;text-decoration:underline">${esc(task.title)}</a>` : esc(task.title);
    return { html: `<tr><td style="${rowStyle}"><strong>${title}</strong>${paragraph(detail)}</td></tr>`,
      text: `• ${task.title}（${detail}）` };
  });
  return { title: "今日智能学习清单", html: paragraph(intro) + paragraph(goal) + tableStart + rows.map(r => r.html).join("") + "</table>",
    text: [intro, goal, ...rows.map(r => r.text)].join("\n") };
}

function reviewSection(review) {
  const title = "到期复习与错题精选";
  if (!review.selected.length) {
    const message = "今天的复习队列已清空，也没有待订正的错题。";
    return { title, html: paragraph(message), text: message };
  }
  const rows = review.selected.map(card => {
    const label = card.mistake ? "错题订正" : card.isQuestion ? "到期错题" : "到期词汇";
    const lines = [
      card.answer && "答案 · " + card.answer,
      card.meaning,
      card.example && (card.isQuestion ? "原文 · " : "例句 · ") + card.example,
    ].filter(Boolean);
    return {
      html: `<tr><td style="${rowStyle}">${paragraph(label, "margin:0;color:#80553c;font-size:12px;font-weight:bold")}
        <p style="margin:3px 0 4px;color:#283c30;font: bold 20px/1.45 ${enFont}">${esc(card.word)}</p>
        ${lines.map(line => paragraph(line)).join("")}</td></tr>`,
      text: [`[${label}] ${card.word}`, ...lines].join("\n"),
    };
  });
  return { title, html: tableStart + rows.map(r => r.html).join("") + "</table>",
    text: rows.map(r => r.text).join("\n\n") };
}

function phraseSection(today) {
  const ordinal = Math.floor(Date.parse(today + "T00:00:00Z") / 86400000);
  const p = idioms[((ordinal % idioms.length) + idioms.length) % idioms.length];
  const lines = [`语境 · ${p.intent}`, `中式直译 · ${p.literal}`, `地道表达 · ${p.native}（${p.meaning}）`, `例句 · ${p.example}`];
  return { title: "每日地道英式表达", text: lines.join("\n"),
    html: paragraph(lines[0]) + paragraph(lines[1]) +
      `<div style="margin:14px 0 2px;padding:12px 16px;background:#e9eee2;border-left:3px solid #617c58">
      ${paragraph(p.native, `margin:0;color:#2e503e;font:italic 24px/1.45 ${enFont}`)}
      ${paragraph(p.meaning)}${paragraph(p.example, `margin:8px 0 0;color:#2d4235;font:17px/1.65 ${enFont}`)}
      </div>` };
}

function summarySection(week, stats, site) {
  const range = `${week[0].date} 至 ${week.at(-1).date}`;
  const summary = `学习 ${stats.weeklyActiveDays} 天，累计 ${stats.weeklyMinutes} 分钟，参与 ${stats.weeklyTasks} 项次练习。`;
  const cta = site ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:16px">
    <tr><td bgcolor="#365844" style="padding:12px 20px;border-radius:5px">
    <a href="${esc(site)}" style="font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none">返回拾阶英语学习室 →</a>
    </td></tr></table>` : paragraph("请从书签打开拾阶英语学习室。");
  return { title: "近 7 天学习进展", html: paragraph(range) + paragraph(summary, "margin:8px 0;color:#354738;font-size:17px;line-height:1.7") + cta,
    text: [range, summary, site ? "返回拾阶英语学习室 " + site : "请从书签打开拾阶英语学习室。"].join("\n") };
}

export async function generateNotificationDigest(db, owner, {
  sections = allSections, timezone = "Asia/Shanghai", siteUrl, now = new Date(),
} = {}) {
  const state = await loadStudyState(db, owner);
  const plan = buildSmartPlan(state, { now, timeZone: timezone });
  const review = selectReviewCards(state, plan.today, timezone);
  const week = plan.activity.slice(-7);
  const stats = {
    date: plan.today, streak: plan.streak, daysToExam: plan.daysToExam, goalMinutes: plan.goalMinutes,
    todayMinutes: plan.todayMinutes, dueCount: review.dueCount, selectedReviewCount: review.selected.length,
    weeklyActiveDays: week.filter(d => d.level > 0).length, weeklyMinutes: week.reduce((sum, d) => sum + d.minutes, 0),
    weeklyTasks: week.reduce((sum, d) => sum + d.tasks, 0),
  };
  const site = studyUrl(siteUrl);
  const blocks = [];
  if (sections.includes("plan")) blocks.push(planSection(plan, site));
  if (sections.includes("dueWords")) blocks.push(reviewSection(review));
  if (sections.includes("dailyPhrase")) blocks.push(phraseSection(plan.today));
  if (sections.includes("weeklySummary")) blocks.push(summarySection(week, stats, site));
  const subject = `拾阶英语 · 学习日报 | ${plan.today}`;
  const text = [subject, ...blocks.map(b => b.title + "\n" + b.text)].join("\n\n");
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
  <body style="margin:0;padding:0;background-color:#edeade;color:#354334;font-family:Arial,'Microsoft YaHei',sans-serif;word-wrap:break-word;overflow-wrap:anywhere;-webkit-text-size-adjust:100%">
  <table role="presentation" width="100%" bgcolor="#edeade" cellspacing="0" cellpadding="0" border="0"><tr><td align="center" style="padding:18px 8px">
  <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#faf8ee" style="width:100%;max-width:600px;border:1px solid #d6d3c2;text-align:left">
  <tr><td bgcolor="#304d3d" style="padding:26px 24px;color:#f5f4e9">
  <p style="margin:0;font-size:13px;letter-spacing:1px">拾阶英语 · IELTS Studio</p>
  <h1 style="margin:10px 0 4px;font-family:${enFont};font-size:29px;line-height:1.35">学习日报</h1>
  <p style="margin:0;color:#dae4d4;font-size:14px">${esc(plan.today)} · ${esc(timezone)}</p></td></tr>
  ${blocks.map(b => `<tr><td style="padding:22px 24px;border-bottom:1px solid #d9d6c6">
    <h2 style="margin:0 0 8px;color:#304d3d;font-size:20px;line-height:1.45">${esc(b.title)}</h2>${b.html}</td></tr>`).join("")}
  </table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
  return { subject, html, text, stats };
}
