import { esc } from "./icons.js";

// Lower raw-score limits, in half-band steps from 9 downwards, in IDP's tables.
const listening = [39,37,35,32,30,26,23,18,16,13,11];
const academic = [39,37,35,33,30,27,23,19,15,13,10,8,6,4];
const general = [40,39,37,36,34,32,30,27,23,19,15,12,9];
export function referenceBand(score, skill, category) {
  const thresholds = skill === "listening" ? listening : category === "G" ? general : academic;
  const offset = thresholds.findIndex(min => score >= min);
  return offset < 0 ? `低于 Band ${9 - (thresholds.length - 1) / 2}` : `Band ${(9 - offset / 2).toFixed(1)}`;
}

export function scoreCard(grade, questions, {skill, category, part, retrying, continueRetry}) {
  const {score, total, results} = grade;
  const byNumber = new Map(questions.map(q => [q.number,q]));
  const segment = results.filter(r => byNumber.get(r.number).part === part);
  const blank = results.filter(r => !r.response.trim()).length;
  const source = "https://ielts.idp.com/egypt/results/scores/" + skill;
  const groupKeys = new Map();
  for (const q of questions) {
    if (!q.unorderedGroup) continue;
    if (!groupKeys.has(q.unorderedGroup)) groupKeys.set(q.unorderedGroup, []);
    groupKeys.get(q.unorderedGroup).push(q.answer);
  }
  const rows = results.map(r => {
    const group = byNumber.get(r.number).unorderedGroup;
    const official = group ? groupKeys.get(group).join(" · ") : r.answer;
    const verdict = r.correct ? "✓ 答对" : r.response.trim() ? "✗ 答错" : "— 未作答";
    return `<tr data-result-row="${r.number}"><th scope="row"><button data-result-jump="${r.number}" aria-label="查看第 ${r.number} 题">Q${r.number}</button></th>
      <td>${esc(r.response.trim() || "—")}</td><td><span lang="en">${esc(official)}</span>${group ? "（组内顺序不限）" : ""}</td>
      <td class="${r.correct ? "re-right" : "re-miss"}">${verdict}</td></tr>`;
  }).join("");
  return `<section class="re-result panel" data-paper-score tabindex="-1" aria-label="判分结果">
    <div class="re-score-summary"><div><h2>${retrying ? "错题重练" : "本卷成绩"}</h2><strong class="re-total">${score}<small>/${total}</small></strong></div>
      ${retrying ? "" : `<div class="re-band"><span>雅思参考换算</span><strong>${referenceBand(score,skill,category)}</strong>
        <a href="${source}" target="_blank" rel="noopener">IDP 对照表 · 各卷略有浮动</a></div>`}
      <div class="re-score-detail"><b>${skill === "reading" ? "Passage" : "Part"} ${part} · ${segment.filter(r => r.correct).length}/${segment.length}</b>
        <span>答对 ${score}　答错 ${total - blank - score}　未作答 ${blank}</span></div></div>
    <details class="re-answer-key" data-paper-comparison><summary>${retrying ? "重练" : "全卷"} ${total} 题答案对照表</summary>
      <div class="re-answer-scroll" tabindex="0" aria-label="查看全部答案"><table><thead><tr><th>题号</th><th>我的作答</th><th>官方正确答案</th><th>结果</th></tr></thead><tbody>${rows}</tbody></table></div>
    </details>
    <div class="re-actions">${score < total ? `<button class="btn green" data-paper-retry>${continueRetry ? "继续错题重练" : "重做错题"}</button><button class="btn" data-paper-save-errors>错题加入错题本与复习本</button>` : ""}
      ${retrying ? '<button class="btn" data-paper-original>查看整卷结果</button>' : ""}<span data-error-save-status role="status"></span></div></section>`;
}
