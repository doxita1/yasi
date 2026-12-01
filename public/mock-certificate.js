import { icon } from "./icons.js";
import { isCorrect } from "./mock-format.js";
import { mockKey, mockSections, readingTrack, rounds, trackLabel } from "./mock-papers.js";
import { rawScoreToBand, roundHalfBand } from "./score-bands.js";

const formats = {
  tfng: "判断题 (T/F/NG)",
  ynng: "观点判断 (Y/N/NG)",
  matching: "匹配题",
  completion: "填空题",
  choice: "选择题",
  short: "简答题",
};
const objectiveSkills = ["listening", "reading"];

function questionFormat({ kind, choices, prompt }) {
  if (kind === "matching" || /^(match\b|which (paragraph|notice)\b|choose the best heading for paragraph)/i.test(prompt)) return "matching";
  if (choices?.includes("NOT GIVEN")) return choices.includes("TRUE") ? "tfng" : "ynng";
  if (kind === "multiple-choice" || choices?.length) return "choice";
  if (kind === "completion" || /_{2,}/.test(prompt)) return "completion";
  return "short";
}

function graded(attempt) {
  return attempt?.completed === true && attempt.graded === 40 &&
    Number.isInteger(attempt.correct) && attempt.correct >= 0 && attempt.correct <= 40;
}

// Direct round links and subsequent choices stay on their requested paper.
// On the overview, find the latest hand-in that can actually have a report.
export function initialMockSelection(attempts, preferredTrack, roundNumber) {
  const track = readingTrack(preferredTrack), explicit = Number(roundNumber) - 1;
  if (rounds.includes(explicit)) return { round: explicit, track };
  let best;
  for (const round of rounds) {
    for (const choice of [track, track === "academic" ? "general" : "academic"]) {
      const sections = objectiveSkills.map(skill => attempts[mockKey(round, skill, choice)]).filter(graded);
      if (!sections.length) continue;
      const latest = Math.max(...sections.map(a => Date.parse(a.completedAt || a.updatedAt) || 0));
      if (!best || latest > best.latest || (latest === best.latest && sections.length > best.count))
        best = { round, track: choice, latest, count: sections.length };
    }
  }
  return best ? { round: best.round, track: best.track } : { round: 0, track };
}

function collectFormats(sections, attempt) {
  if (!attempt.answers || typeof attempt.answers !== "object") return null;
  const groups = new Map();
  let correct = 0, index = 0;
  for (const section of sections) {
    for (const q of section.questions) {
      const type = questionFormat(q), answer = attempt.answers[index++];
      const hit = Number(typeof answer?.correct === "boolean" ? answer.correct : isCorrect(q, answer?.text));
      const tally = groups.get(type) || { correct: 0, total: 0 };
      tally.correct += hit;
      tally.total++;
      groups.set(type, tally);
      correct += hit;
    }
  }
  // Summary-only or incomplete synced records cannot support per-format claims.
  return correct === attempt.correct ? groups : null;
}

function accuracy(a, b) {
  return a.correct * b.total - b.correct * a.total;
}

function productiveStatus(attempt, total) {
  const completed = attempt?.completed === true;
  const count = Object.values(attempt?.answers || {}).filter(a => a?.text?.trim() || a?.blobKey).length;
  return {
    completed,
    label: completed ? "已交卷" : attempt?.startedAt || attempt?.deadline ? "作答中" : "未交卷",
    detail: completed ? (attempt.answers ? "已留样 " + count + " / " + total : "已记录交卷") : "待提交作品",
  };
}

export function buildMockCertificate(attempts = {}, round = 0, track = "academic") {
  const get = skill => attempts[mockKey(round, skill, track)];
  if (!rounds.includes(round) || !objectiveSkills.some(skill => graded(get(skill)))) return null;
  const report = {
    round, track: readingTrack(track), listening: null, reading: null, overall: null,
    writing: productiveStatus(get("writing"), 2), speaking: productiveStatus(get("speaking"), 3),
    breakdown: [], weakest: null, missingDetail: [], date: "",
  };
  const totals = new Map();
  for (const skill of objectiveSkills) {
    const attempt = get(skill);
    if (!graded(attempt)) continue;
    const date = String(attempt.completedAt || "").slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && date > report.date) report.date = date;
    const mode = skill === "listening" ? "listening" : report.track === "general" ? "reading_g" : "reading_a";
    report[skill] = { correct: attempt.correct, total: attempt.graded, band: rawScoreToBand(mode, attempt.correct) };
    const groups = collectFormats(mockSections(round, skill, track), attempt);
    if (!groups) {
      report.missingDetail.push(skill === "listening" ? "听力" : "阅读");
      continue;
    }
    for (const [type, tally] of groups) {
      const group = totals.get(type) || { type, label: formats[type], correct: 0, total: 0, skills: [] };
      group.correct += tally.correct;
      group.total += tally.total;
      group.skills.push({ skill, ...tally });
      totals.set(type, group);
    }
  }
  if (report.listening && report.reading)
    report.overall = roundHalfBand((report.listening.band + report.reading.band) / 2);
  for (const type of Object.keys(formats)) {
    const group = totals.get(type);
    if (!group) continue;
    const source = group.skills.sort(accuracy)[0].skill;
    const row = {
      type, label: group.label, correct: group.correct, total: group.total,
      percent: Math.round(group.correct * 100 / group.total), route: "#/" + source,
    };
    report.breakdown.push(row);
    if (row.correct < row.total && (!report.weakest || accuracy(row, report.weakest) < 0)) report.weakest = row;
  }
  return report;
}

function bandText(result) {
  return result ? result.band.toFixed(1) + "（" + result.correct + " / " + result.total + "）" : "未交卷";
}

export function mockCertificateSummary(report) {
  const { listening, reading, writing, speaking, overall, weakest } = report;
  return [
    "拾阶模考成绩单 · 第 " + (report.round + 1) + " 轮 · " + trackLabel(report.track),
    "听力 " + bandText(listening) + "，阅读 " + bandText(reading),
    "写作" + writing.label + "，口语" + speaking.label,
    overall === null ? "预估均分待另一科听读成绩" : "预估均分 " + overall.toFixed(1) + "（基于已完成科目估算）",
    ...(weakest ? ["优先复习" + weakest.label + "，答对 " + weakest.correct + " / " + weakest.total] : []),
  ].join("\n");
}

export async function copyCertificate(report, status) {
  const summary = mockCertificateSummary(report);
  try {
    await navigator.clipboard.writeText(summary);
  } catch {
    const field = document.createElement("textarea"), trigger = document.activeElement;
    field.className = "trfClipboard";
    field.value = summary;
    document.body.append(field);
    try {
      field.select();
      if (!document.execCommand("copy")) throw Error();
    } catch {
      status.textContent = "复制未完成，可选择成绩单文字手动复制。";
      return;
    } finally {
      field.remove();
      trigger?.focus({ preventScroll: true });
    }
  }
  status.textContent = "成绩摘要已复制";
}

function objectiveCell(title, english, result) {
  return `<div class="trfSkill"><dt>${title}<small lang="en">${english}</small></dt>
    <dd class="${result ? "trfBand" : "trfState"}">${result ? result.band.toFixed(1) : "未交卷"}</dd>
    <dd class="trfDetail">${result ? "答对 " + result.correct + " / " + result.total : "待取得成绩"}</dd></div>`;
}

function productiveCell(title, english, status) {
  return `<div class="trfSkill"><dt>${title}<small lang="en">${english}</small></dt>
    <dd class="trfState ${status.completed ? "trfHandedIn" : ""}">${status.label}</dd>
    <dd class="trfDetail">${status.detail}</dd></div>`;
}

export function certificateHTML(report) {
  if (!report) return "";
  const { overall, weakest, breakdown, missingDetail } = report;
  const rows = breakdown.map(row => `<li data-trf-type="${row.type}">
    <div><span>${row.label}</span><span class="trfFraction">${row.correct} / ${row.total}</span><b>${row.percent}%</b></div>
    <span class="trfMeter" aria-hidden="true"><i style="width:${row.percent}%"></i></span></li>`).join("");
  return `<article class="trfCard" data-mock-certificate aria-labelledby="mock-certificate-title">
    <header class="trfHeading"><div class="trfMast">
      <span class="trfMark" aria-hidden="true">${icon("book", 24)}</span>
      <div><p lang="en">MOCK TEST REPORT FORM</p><h2 id="mock-certificate-title">拾阶模考成绩单</h2></div>
    </div><div class="trfMeta"><strong>第 ${report.round + 1} 轮 · ${trackLabel(report.track)}</strong>
      ${report.date ? `<span>听读交卷日期 <time datetime="${report.date}">${report.date}</time></span>` : ""}</div></header>
    <dl class="trfScores">
      ${objectiveCell("听力", "Listening Band", report.listening)}
      ${objectiveCell("阅读", "Reading Band", report.reading)}
      ${productiveCell("写作", "Writing", report.writing)}
      ${productiveCell("口语", "Speaking", report.speaking)}
      <div class="trfEstimate"><dt>预估均分<small lang="en">Estimated band</small></dt>
        <dd class="${overall === null ? "trfState" : "trfBand"}">${overall === null ? "待齐两科" : overall.toFixed(1)}</dd>
        <dd class="trfDetail">${overall === null ? "听读均交卷后估算" : "基于已完成科目估算"}</dd></div>
    </dl>
    <section class="trfDiagnosis" aria-labelledby="trf-diagnosis-title">
      <div class="trfDiagnosisHead"><h3 id="trf-diagnosis-title">题型正确率</h3><span>答对 / 总题数</span></div>
      ${rows ? `<ul class="trfFormats">${rows}</ul>` : ""}
      ${missingDetail.length ? `<p class="trfNote">${missingDetail.join("、")}缺少完整逐题记录，题型统计暂缺。</p>` : ""}
      ${weakest ? `<div class="trfWeakest"><p>${icon("target", 18)}<span>优先复习 <strong>${weakest.label}</strong> · 答对 ${weakest.correct} / ${weakest.total}</span></p>
        <a href="${weakest.route}">练习${weakest.route === "#/reading" ? "阅读" : "听力"} ${icon("arrow", 15)}</a></div>`
        : rows ? '<p class="trfNote">有逐题记录的题型全部答对。</p>' : ""}
    </section>
    <footer class="trfFooter"><p>听读按 40 题换算参考 Band。写作与口语单独记录交卷状态。</p>
      <div class="trfActions"><button class="btn green" type="button" data-mock="print-certificate">打印 / 导出模考成绩单</button>
        <button class="btn" type="button" data-mock="share-poster" data-share-poster="mock" aria-haspopup="dialog">${icon("layers", 15)}生成模考成绩海报</button>
        <button class="btn" type="button" data-mock="copy-certificate">${icon("stack", 15)}复制成绩摘要</button></div>
      <span class="trfStatus" data-trf-status role="status" aria-live="polite"></span></footer>
  </article>`;
}
