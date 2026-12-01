import { renderStudyLinks } from "./study-links.js";
import { esc, icon } from "./icons.js";
import { checkTranslation, translationLevels, translations } from "./translation-data.js";
import { getAccountScope, getDraft, getState, saveAttempt, saveDraft, saveReview } from "./sync.js";
import { openStudioCoach } from "./studio-tools.js";

const keyFor = item => "translation:" + item.id;
const href = item => "#/translation/" + item.id;
const num = n => String(n).padStart(2, "0");
const levelNames = { L0: "四级夯实句型", L1: "职场与生活", L2: "雅思核心论证", L3: "学术复杂句" };
const hintLabels = ["① 关键英文词伙", "② 推荐句型骨架", "③ 参考译文与四步精析"];
const learningOrder = Object.keys(translationLevels).flatMap(level => translations.filter(row => row.level === level));

function markedTranslation(text, ranges) {
  let html = "", offset = 0;
  for (const { start, end } of ranges) {
    if (end <= offset) continue;
    html += esc(text.slice(offset, Math.max(offset, start))) +
      "<mark>" + esc(text.slice(Math.max(offset, start), end)) + "</mark>";
    offset = end;
  }
  return html + esc(text.slice(offset));
}

function feedbackHTML(text, result) {
  const { hits, missing, coverage, ranges, warnings } = result;
  return `<div class="tr-score"><h3>词伙覆盖率</h3><strong>${coverage}%</strong></div>
    <progress max="100" value="${coverage}" aria-label="词伙覆盖率 ${coverage}%"></progress>
    <p class="studio-note">识别到 ${hits.length} / ${hits.length + missing.length} 组目标表达。其他合适的译法也可能成立。</p>
    <p class="studio-english tr-marked" lang="en">${markedTranslation(text, ranges)}</p>
    ${missing.length ? `<h4>可以再试试</h4><ul class="tr-missing">${missing.map(p => `<li><span lang="en">${esc(p.en)}</span> · ${esc(p.zh)}</li>`).join("")}</ul>` : ""}
    ${warnings.length ? `<h4>回看语法与信息量</h4><ul>${warnings.map(w => "<li>" + esc(w) + "</li>").join("")}</ul>` : ""}
    <button type="button" class="tr-reveal" data-tr-worked>查看本句四步精析 ${icon("down", 14)}</button>`;
}

function hintHTML(item, step) {
  const body = [
    () => `<dl class="tr-phrases">${item.collocations.map(p =>
      `<div><dt lang="en">${esc(p.en)}</dt><dd>${esc(p.zh)}</dd></div>`).join("")}</dl>`,
    () => `<p lang="en" class="studio-english">${esc(item.skeleton)}</p>`,
    () => `<ol data-tr-analysis>
      <li><h4>❌ 常见中式错句</h4><p lang="en" class="studio-english">${esc(item.review.mistake)}</p></li>
      <li><h4>错因拆解</h4><p>${esc(item.review.reason)}</p></li>
      <li><h4>参考译文</h4><p lang="en" class="studio-english">${esc(item.reference)}</p>
        <audio controls preload="metadata" src="${esc(item.audio)}" aria-label="参考译文朗读"></audio>
        <p class="tr-pitfall"><strong>句法要点</strong> ${esc(item.pitfall)}</p></li>
      <li><h4>🚀 雅思 7+ 高分拓展版</h4><p lang="en" class="studio-english">${esc(item.review.upgrade)}</p>
        <p class="tr-pitfall"><strong>升级思路</strong> ${esc(item.review.technique)}</p></li>
    </ol>`,
  ][step]();
  return `<details class="tr-hint" open><summary>${hintLabels[step]}</summary>${body}</details>`;
}

export function mountTranslationStudio(container, { id } = {}) {
  const item = translations.find(row => row.id === id) || translations[0];
  const bank = translations.filter(row => row.level === item.level);
  const levelIndex = bank.indexOf(item);
  const courseIndex = learningOrder.indexOf(item);
  const key = keyFor(item), route = "translation/" + item.id;
  const scope = getAccountScope();
  const record = () => getState().attempts[key] || {};
  const complete = row => !!getState().attempts[keyFor(row)]?.completed;
  const savedReview = () => Object.hasOwn(getState().review, key);
  const draft = getDraft(key) || "";
  let steps = 0, debounce, dirty = false;
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const levelProgress = () => `本级已练 ${bank.filter(complete).length} / ${bank.length}`;

  const tabLinks = Object.keys(translationLevels).map(level =>
    `<a href="${href(translations.find(row => row.level === level))}"${level === item.level ? ' aria-current="page"' : ""}>${level} · ${levelNames[level]}</a>`).join("");
  const indexLinks = bank.map((row, i) =>
    `<a href="${href(row)}"${row === item ? ' aria-current="page"' : ""}>
    <span class="tr-number">${num(i + 1)}</span><span>${esc(row.topic)}</span>
    <span data-tr-done="${row.id}" aria-label="${complete(row) ? "已练" : ""}">${complete(row) ? icon("check", 14) : ""}</span></a>`).join("");
  const next = learningOrder[courseIndex + 1], prev = learningOrder[courseIndex - 1];
  container.innerHTML = `<div class="studio-room translation-room">
    <header class="studio-head"><h1>顾家北式汉译英与词伙造句馆</h1>
      <p>从四级主谓宾练到雅思学术论证，共 80 句。先写自己的译文，再对照典型错句、参考译文和高分拓展。</p></header>
    <nav class="studio-tabs" aria-label="汉译英练习级别">${tabLinks}</nav>
    <div class="studio-layout">
      <aside class="studio-library tr-library"><div class="tr-library-head"><h2>${esc(translationLevels[item.level])}</h2>
        <span data-tr-progress class="studio-meta">${levelProgress()}</span></div>
        <nav class="studio-list tr-index" aria-label="本级练习目录">${indexLinks}</nav>
        <label class="tr-compact-index">选择练习<select data-tr-select>
          ${bank.map((row, i) => `<option value="${row.id}"${row === item ? " selected" : ""}>${num(i + 1)} · ${esc(row.topic)}</option>`).join("")}
        </select></label>
      </aside>
      <article class="studio-sheet">
        <section class="studio-section">
          <div class="tr-position"><span class="studio-chip">${item.level} · ${esc(item.topic)}</span>
            <span class="studio-meta">第 ${levelIndex + 1} / ${bank.length} 句</span></div>
          <h2 class="tr-source">${esc(item.zh)}</h2>
          <form data-tr-form><label class="tr-label" for="tr-draft">我的译文</label>
            <textarea id="tr-draft" data-tr-draft lang="en" rows="4" maxlength="3000" placeholder="Write your translation here…">${esc(draft)}</textarea>
            <div class="studio-actions tr-buttons">
              <button type="submit" class="btn green">${icon("check", 16)}检验译文</button>
              <button type="button" class="btn" data-tr-coach>${icon("spark", 16)}送至 AI 私教润色</button>
              <button type="button" class="btn" data-tr-review${savedReview() ? " disabled" : ""}>${savedReview() ? icon("check", 15) + "已加入复习本" : icon("book", 15) + "加入复习本"}</button>
            </div><p data-tr-status role="status" class="studio-note tr-status"></p>
          </form>
          <div class="tr-feedback" data-tr-feedback hidden></div>
        </section>
        <section class="studio-section" aria-label="渐进提示"><h3>渐进提示</h3>
          <div data-tr-hints></div><button type="button" class="tr-reveal" data-tr-hint>${hintLabels[0]} ${icon("down", 14)}</button>
        </section>
        <nav class="studio-section tr-navigation" aria-label="切换练习">
          ${prev ? `<a href="${href(prev)}">${icon("left", 14)} 上一句</a>` : ""}
          ${next ? `<a class="tr-next" href="${href(next)}">下一句 · ${esc(next.topic)} ${icon("right", 14)}</a>` : ""}
        </nav>
      </article>
    </div></div>` + renderStudyLinks({ page: "translation", text: item.topic + " " + item.reference });
  const select = s => container.querySelector(s);
  const field = select("[data-tr-draft]"), status = select("[data-tr-status]");
  const feedback = select("[data-tr-feedback]");
  const showResult = (text, result) => {
    feedback.innerHTML = feedbackHTML(text, result);
    feedback.hidden = false;
  };
  if (record().completed && record().checkedText === draft)
    showResult(draft, checkTranslation(item, draft));

  function flushDraft() {
    clearTimeout(debounce);
    if (!dirty || getAccountScope() !== scope) return;
    if (field.value !== (getDraft(key) || ""))
      saveDraft(key, field.value);
    dirty = false;
  }
  function hasEnglish() {
    if (/[A-Za-z]/.test(field.value)) return true;
    status.textContent = "先写下英文译文，再继续。";
    field.focus();
    return false;
  }
  field.addEventListener("input", () => {
    dirty = true;
    clearTimeout(debounce);
    debounce = setTimeout(flushDraft, 300);
    status.textContent = "";
    feedback.hidden = true;
  }, options);
  field.addEventListener("blur", flushDraft, options);
  window.addEventListener("pagehide", flushDraft, options);
  select("[data-tr-select]").addEventListener("change", event => {
    flushDraft();
    location.hash = "#/translation/" + event.target.value;
  }, options);
  select("[data-tr-form]").addEventListener("submit", event => {
    event.preventDefault();
    if (!hasEnglish() || getAccountScope() !== scope) return;
    flushDraft();
    const result = checkTranslation(item, field.value);
    saveAttempt(key, {
      title: item.topic, topicId: item.id, blockId: "writing", labArea: "translation",
      labRoute: route, completed: true, completedAt: record().completedAt || new Date().toISOString(),
      checkedText: field.value, coverage: result.coverage, total: item.collocations.length,
      hitCount: result.hits.length,
    });
    showResult(field.value, result);
    select("[data-tr-progress]").textContent = levelProgress();
    const done = select('[data-tr-done="' + item.id + '"]');
    done.innerHTML = icon("check", 14);
    done.setAttribute("aria-label", "已练");
    status.textContent = "已记录本次练习，词伙覆盖率 " + result.coverage + "%。";
  }, options);
  function revealNextHint() {
    if (steps >= hintLabels.length) return;
    const button = select("[data-tr-hint]");
    const hints = select("[data-tr-hints]");
    hints.insertAdjacentHTML("beforeend", hintHTML(item, steps));
    steps++;
    if (steps === hintLabels.length) button.hidden = true;
    else button.innerHTML = hintLabels[steps] + " " + icon("down", 14);
    return hints.lastElementChild;
  }
  select("[data-tr-hint]").addEventListener("click", () => {
    revealNextHint()?.querySelector("summary").focus({ preventScroll: true });
  }, options);
  feedback.addEventListener("click", event => {
    if (!event.target.closest("[data-tr-worked]")) return;
    while (steps < hintLabels.length) revealNextHint();
    const hints = select("[data-tr-hints]");
    for (const hint of hints.children) hint.open = hint === hints.lastElementChild;
    hints.lastElementChild.querySelector("summary").focus();
    hints.lastElementChild.scrollIntoView({ block: "start" });
  }, options);
  select("[data-tr-review]").addEventListener("click", event => {
    if (getAccountScope() !== scope) return;
    flushDraft();
    saveReview(key, {
      word: item.zh, meaning: item.reference, topic: item.topic, blockId: "writing", labRoute: route,
      category: "汉译英", due: new Date().toISOString(),
      problem: { prompt: item.zh, userAnswer: field.value, correctAnswer: item.reference, explanation: item.pitfall },
    });
    event.currentTarget.disabled = true;
    event.currentTarget.innerHTML = icon("check", 15) + "已加入复习本";
    status.textContent = "这道汉译英练习已加入复习本。";
  }, options);
  select("[data-tr-coach]").addEventListener("click", () => {
    if (!hasEnglish() || getAccountScope() !== scope) return;
    flushDraft();
    openStudioCoach("polish", field.value, "汉译英原句：" + item.zh + "。请保留原意，并点评英语词伙和句法。");
  }, options);
  return () => {
    flushDraft();
    abort.abort();
    container.querySelector("audio")?.pause();
  };
}
