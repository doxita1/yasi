import { renderStudyLinks, vocabRanges } from "./study-links.js";
import { byId, findWordByTerm } from "./core-word-bank.js";
import { esc, icon } from "./icons.js";
import { rootFamilies, sentencePatterns, sentences, syntaxRoles } from "./sentence-data.js";
import { getAccountScope, getDraft, getState, saveAttempt, saveDraft, saveReview } from "./sync.js";
import { openStudioCoach } from "./studio-tools.js";

const pathFor = (section, id) => "sentences/" + section + "/" + id;
const keyFor = (id) => "sentence-studio:" + id;
const titleOf = (entry) => entry.title || entry.name;
const hasReview = (key) => Object.hasOwn(getState().review, key);
const normalise = (value) => value.trim().toLowerCase().replace(/[.!?]+$/, "");
const topics = [...new Set(sentences.map((s) => s.topic))];
const levels = ["四级衔接", "雅思 6.5", "雅思 7.5+"];
const completed = (s) => Boolean(getState().attempts[keyFor(s.id)]?.completed);
const gapText = (s) => s.text.replace(new RegExp("\\b" + s.cloze.answer + "\\b", "i"), "______");

const patternBanks = new Map(sentencePatterns.map(pattern => {
  const rows = sentences.filter(s => s.pattern === pattern.id);
  const classics = rows.filter(s => s.representative).sort((a, b) => a.representativeOrder - b.representativeOrder);
  return [pattern.id, [...classics, ...rows.filter(s => !s.representative)]];
}));
const representativeBadge = '<span class="ss-representative" data-ss-representative>典范代表句</span>';
const readLink = (s) => "#/" + pathFor("read", s.id);
const rootLink = (s) => "#/" + pathFor("roots", s.id);
const topicLink = (id, topic = "", level = "") => {
  const query = new URLSearchParams();
  if (topic) query.set("topic", topic);
  if (level) query.set("level", level);
  return "#/sentences/browse/" + id + (query.size ? "?" + query : "");
};

// Keep the filters in the hash so going back or reloading restores this exact reading list.
function readingView(section, item = "") {
  const [id, search] = item.split("?");
  if (section === "browse") {
    const params = new URLSearchParams(search);
    const topic = topics.includes(params.get("topic")) ? params.get("topic") : "";
    const level = levels.includes(params.get("level")) ? params.get("level") : "";
    const bank = sentences.filter(s => (!topic || s.topic === topic) && (!level || s.level === level));
    const selection = bank.find(s => s.id === id) || bank[0];
    return { topic, level, bank, selection, link: s => topicLink(s.id, topic, level) };
  }
  const requested = section === "read" && sentences.find(s => s.id === id);
  const patternId = requested?.pattern || (section === "pattern" && id);
  const pattern = sentencePatterns.find(p => p.id === patternId) || sentencePatterns[0];
  const bank = patternBanks.get(pattern.id);
  return { pattern, bank, selection: requested || bank[0], link: readLink };
}

function browsePanel(view) {
  const { pattern, topic, level, selection } = view;
  const patternId = pattern?.id || selection?.pattern || sentencePatterns[0].id;
  const switches = `<nav class="ss-switch" aria-label="精读浏览方式">
      <a href="#/${pathFor("pattern", patternId)}" data-ss-browse="pattern"${pattern ? ' aria-current="page"' : ""}>${icon("layers", 16)}按语法结构</a>
      <a href="${esc(topicLink(selection?.id || "all", topic, level))}" data-ss-browse="topic"${pattern ? "" : ' aria-current="page"'}>${icon("settings", 16)}按话题 / 难度</a>
    </nav>`;
  if (!pattern) {
    const options = (values, selected) => ['<option value="">全部</option>', ...values.map(value =>
      `<option value="${esc(value)}"${value === selected ? " selected" : ""}>${esc(value)}</option>`)].join("");
    return `<section class="ss-browse" aria-label="精读筛选">${switches}
      <div class="ss-filters">
        <label class="ss-select">话题<select data-ss-topic>${options(topics, topic)}</select></label>
        <label class="ss-select">难度<select data-ss-level>${options(levels, level)}</select></label>
      </div></section>`;
  }
  return `<section class="ss-browse" aria-label="精读筛选">${switches}
    <nav class="ss-patterns" aria-label="12 大语法结构">${sentencePatterns.map(p => {
      const rows = patternBanks.get(p.id);
      return `<a href="#/${pathFor("pattern", p.id)}" data-ss-pattern="${p.id}"${p === pattern ? ' aria-current="page"' : ""}>
        <span>${esc(p.name)}</span><small>${rows.length} 句 · 已练 <span data-ss-count="${p.id}">${rows.filter(completed).length}</span></small>
      </a>`;
    }).join("")}</nav>
    <div class="ss-pattern-banner" data-ss-pattern-banner>
      <div class="ss-pattern-heading"><span lang="en">${esc(pattern.enName)}</span><h2>${esc(pattern.name)}</h2><span class="ss-level">${esc(pattern.difficulty)}</span></div>
      <dl><div><dt>结构公式</dt><dd>${esc(pattern.formula)}</dd></div>
      <div><dt>拆句口诀</dt><dd>${esc(pattern.tip)}</dd></div></dl>
    </div></section>`;
}

function library(reading, selection, visible, link) {
  const groupLabel = reading ? "精读目录" : "词族目录";
  return `<aside class="studio-library ss-library"><div class="ss-library-head"><h2>${groupLabel}</h2>
    <span class="studio-meta" data-ss-progress></span></div>
    <nav class="studio-list ss-list" aria-label="${groupLabel}">${visible.map((s) =>
      `<a href="${esc(link(s))}"${s === selection ? ' aria-current="page"' : ""}>
        <span class="ss-number">${s.id.slice(1)}</span><span>${esc(titleOf(s))}${s.representative ? representativeBadge : ""}</span>
        <span class="ss-done" data-ss-done="${s.id}" aria-label="${completed(s) ? "已练" : ""}">${completed(s) ? icon("check", 13) : ""}</span>
      </a>`).join("")}</nav>
    <label class="ss-select ss-compact">${reading ? "选句" : "选词族"}<select data-ss-item>
      ${visible.map((s) => `<option value="${s.id}"${s === selection ? " selected" : ""}>${s.id.slice(1)} · ${s.representative ? "典范代表句 · " : ""}${esc(titleOf(s))}</option>`).join("")}
    </select></label></aside>`;
}

function pager(items, item, link, unit) {
  const i = items.indexOf(item), prev = items[i - 1], next = items[i + 1];
  return `<nav class="studio-section ss-pager" aria-label="切换练习">
    ${prev ? `<a href="${esc(link(prev))}">${icon("left", 15)} 上一${unit}</a>` : ""}
    ${next ? `<a href="${esc(link(next))}" class="ss-next">下一${unit} · ${esc(titleOf(next))} ${icon("right", 15)}</a>` : ""}
    </nav>`;
}

function reviewButton(key, action, label = "加入复习本") {
  const saved = hasReview(key);
  return `<button type="button" class="ss-save" ${action}${saved ? " disabled" : ""}>
    ${icon(saved ? "check" : "book", 14)} ${saved ? "已加入复习本" : label}</button>`;
}

function choiceField(q, index, label) {
  return `<fieldset class="ss-quiz"><legend>${label} · ${esc(q.prompt)}</legend>
    <div class="ss-options">${q.options.map((option, n) => `<button type="button" lang="${/[\u3400-\u9fff]/u.test(option) ? "zh-CN" : "en"}" data-ss-question="${index}" data-ss-answer="${n}" aria-pressed="false">${esc(option)}</button>`).join("")}</div>
    <div class="ss-result" data-ss-feedback="${index}" role="status"></div></fieldset>`;
}

function sentenceSheet(s, view) {
  const key = keyFor(s.id);
  const pattern = sentencePatterns.find(p => p.id === s.pattern);
  const patternHref = "#/" + pathFor("pattern", s.pattern);
  const source = s.source && (s.source.url
    ? `<a href="${esc(s.source.url)}" target="_blank" rel="noopener noreferrer">${esc(s.source.label)} ↗</a>`
    : esc(s.source.label));
  return `<article class="studio-sheet ss-sheet">
    <section class="studio-section">
      <div class="ss-position"><div class="ss-tags"><span class="studio-chip">${esc(s.topic)}</span><span class="ss-level">${esc(s.level)}</span>${s.representative ? representativeBadge : ""}</div>
        <span class="studio-meta">${view.pattern ? "本类" : "当前列表"} ${view.bank.indexOf(s) + 1} / ${view.bank.length}</span></div>
      <h2>${esc(s.title)}</h2>
      ${source ? `<p class="studio-note">来源 · ${source}</p>` : ""}
      <div class="studio-actions ss-reading-actions">
        <button type="button" data-ss-mode="original" aria-pressed="true">原句阅读</button>
        <button type="button" data-ss-mode="syntax" aria-pressed="false">彩色解剖</button>
        <button type="button" data-ss-mode="cloze" aria-pressed="false">三题微测</button>
        <span class="studio-meta" data-ss-mastery role="status"></span>
      </div>
      <div class="ss-passage"><p class="studio-english" lang="en" data-ss-text>${esc(s.text)}</p>
        <ul class="ss-legend" data-ss-legend hidden>${Object.entries(syntaxRoles).map(([role, label]) =>
          `<li class="ss-span ss-${role}">${label}</li>`).join("")}</ul></div>
      <div data-ss-reading><audio controls preload="metadata" src="${s.audio}" aria-label="${esc(s.title)}朗读"></audio>
        <details class="ss-translation"><summary>查看译文</summary><p>${esc(s.translation)}</p></details>
        <section class="ss-skeleton" data-ss-skeleton>
          <h3>句式骨架与代表性点拨</h3>
          ${location.hash === patternHref ? "" : `<a class="ss-pattern-link" href="${patternHref}">${esc(pattern.name)} ${icon("right", 13)}</a>`}
          <p class="ss-sentence-formula">${esc(s.formula)}</p><p>${esc(s.whyRepresentative)}</p>
        </section>
      </div>
      <div data-ss-test hidden>
        <form class="ss-quiz" data-ss-cloze>
          <label for="ss-answer" class="ss-label">1. 核心词挖空 · 补全原句</label><p class="studio-note">${esc(s.cloze.hint)}</p>
          <div class="studio-actions"><input id="ss-answer" type="text" lang="en" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" required>
            <button class="btn green" type="submit">核对答案</button></div>
          <div data-ss-result class="ss-result" role="status"></div>
        </form>
        ${choiceField(s.quiz[0], 1, "2. 主干与结构辨认")}
        ${choiceField(s.quiz[1], 2, "3. 语境同替")}
        <button type="button" data-ss-reset-quiz hidden>遮住三题答案，再测一次</button>
      </div>
    </section>
    <section class="studio-section" data-ss-vocab><h3>词汇与构词</h3>
      <div class="ss-bank-chips">${[...new Set([...s.words.map(w => findWordByTerm(w.term)?.id), ...vocabRanges(s.text).map(hit => hit.id)].filter(Boolean))].slice(0,8)
        .map(id => `<a href="#/words/card/${esc(id)}" lang="en">${esc(byId.get(id).term)}</a>`).join("")}</div>
      <div class="ss-words">${s.words.map((w, i) => `<div class="ss-word"><div>
        <b lang="en">${esc(w.term)}</b> <span>${esc(w.meaning)}</span>
        <p class="studio-note">${esc(w.root)}</p></div>
        ${reviewButton(key + ":word:" + i, `data-ss-word="${i}" aria-label="${esc(w.term)} 加入复习本"`)}</div>`).join("")}</div>
    </section>
    <section class="studio-section"><h3><label for="ss-imitation">仿写一句</label></h3>
      <p class="studio-note">${esc(s.imitation)}</p>
      <textarea id="ss-imitation" rows="3" maxlength="3000" lang="en" placeholder="Try the same structure in a new setting…">${esc(getDraft(key + ":imitation") || "")}</textarea>
      <div class="studio-actions ss-compose"><button type="button" class="btn" data-ss-coach>${icon("spark", 15)} 送至 AI 私教点评</button>
        <span class="studio-meta" role="status" data-ss-draft-status></span></div>
    </section>${pager(view.bank, s, view.link, "句")}</article>`;
}

function rootSheet(f) {
  const key = keyFor(f.id);
  return `<article class="studio-sheet ss-sheet">
    <section class="studio-section"><div class="ss-position"><span class="studio-chip">核心词根词缀</span>
      <span class="studio-meta">词族 ${f.id.slice(1)} / 24</span></div>
      <h2 class="ss-root-name" lang="en">${esc(f.name)}</h2><p class="ss-origin">${esc(f.origin)}</p>
      <div class="ss-derivatives">${f.words.map((w, i) => `<div class="ss-derivative">
        <h3 lang="en">${esc(w.term)}</h3><p class="ss-formula">${esc(w.formation)}</p>
        <p>${esc(w.meaning)}</p><p class="studio-english" lang="en">${esc(w.example)}</p>
        ${reviewButton(key + ":word:" + i, `data-ss-word="${i}" aria-label="${esc(w.term)} 加入复习本"`)}
        </div>`).join("")}</div>
    </section>
    <section class="studio-section"><div class="ss-library-head"><h3>构词辨义</h3>
      <span class="studio-meta" data-ss-mastery></span></div>
      ${f.quiz.map((q, i) => choiceField(q, i, i + 1)).join("")}
      <button type="button" data-ss-reset-roots hidden>遮住答案，重新自测</button>
    </section>${pager(rootFamilies, f, rootLink, "组")}</article>`;
}

export function mountSentenceStudio(container, { section, item } = {}) {
  const isRoot = section === "roots";
  const view = isRoot
    ? { bank: rootFamilies, selection: rootFamilies.find(f => f.id === item) || rootFamilies[0], link: rootLink }
    : readingView(section, item);
  const { bank, selection, link } = view;
  const scope = getAccountScope(), abort = new AbortController();
  const opts = { signal: abort.signal };
  const select = (s) => container.querySelector(s);
  container.innerHTML = `<div class="studio-room ss-room"><header class="studio-head">
    <h1>长难句精读与词根词族工坊</h1><p>从四级衔接到雅思学术阅读，沿 12 大语法结构练习拆句、听读与仿写。</p></header>
    <nav class="studio-tabs" aria-label="句法与词族练习">
      <a href="#/sentences/read" ${isRoot ? "" : 'aria-current="page"'}>${icon("book", 17)} 长难句精读 · ${sentences.length}</a>
      <a href="#/sentences/roots" ${isRoot ? 'aria-current="page"' : ""}>${icon("layers", 17)} 词根族谱 · 24</a></nav>
    ${isRoot ? "" : browsePanel(view)}
    ${selection ? `<div class="studio-layout">${library(!isRoot, selection, bank, link)}${isRoot ? rootSheet(selection) : sentenceSheet(selection, view)}</div>`
      : `<div class="studio-sheet ss-empty"><h2>当前组合暂无例句</h2><a href="${topicLink("all")}">查看全部长难句 ${icon("arrow", 15)}</a></div>`}</div>`;
  if (!isRoot && selection) container.insertAdjacentHTML("beforeend", renderStudyLinks({
    page: "sentences", pattern: selection.pattern, text: selection.topic + " " + selection.text,
  }));
  function filterReadings() {
    const topic = select("[data-ss-topic]").value, level = select("[data-ss-level]").value;
    const matches = s => (!topic || s.topic === topic) && (!level || s.level === level);
    const next = selection && matches(selection) ? selection : sentences.find(matches);
    location.hash = topicLink(next?.id || "all", topic, level);
  }
  select("[data-ss-topic]")?.addEventListener("change", filterReadings, opts);
  select("[data-ss-level]")?.addEventListener("change", filterReadings, opts);
  if (!selection) return () => abort.abort();

  const choiceOffset = isRoot ? 0 : 1;
  const total = selection.quiz.length + choiceOffset;
  const key = keyFor(selection.id), route = pathFor(isRoot ? "roots" : "read", selection.id);
  const record = () => getState().attempts[key] || {};
  const answers = () => record().answers || {};
  let mode = "original", draftTimer;
  let visibleAnswers = Object.fromEntries(Object.entries(answers()).map(([i, a]) => [i, a.value]));
  let showClozeResult = Boolean(answers()[0]?.submitted);

  const activeChip = select('[data-ss-pattern][aria-current="page"]');
  if (activeChip && activeChip.offsetLeft + activeChip.offsetWidth > activeChip.parentElement.clientWidth)
    activeChip.parentElement.scrollLeft = activeChip.offsetLeft;

  function updateProgress() {
    const count = bank.filter(completed).length;
    select("[data-ss-progress]").textContent = "已练 " + count + " / " + bank.length;
    if (view.pattern)
      select('[data-ss-count="' + view.pattern.id + '"]').textContent = count;
    const marker = select('[data-ss-done="' + selection.id + '"]');
    if (record().completed && marker) {
      marker.innerHTML = icon("check", 13);
      marker.setAttribute("aria-label", "已练");
    }
  }
  function submitAnswer(index, value, correct) {
    const title = titleOf(selection);
    const latest = { ...answers(), [index]: { value, correct, submitted: true, submittedAt: new Date().toISOString() } };
    const marked = Object.values(latest).filter(a => a.submitted);
    // A completed one-question session remains part of the learner's study history.
    const completed = Boolean(record().completed || marked.length === total);
    saveAttempt(key, {
      labArea: "sentences", blockId: isRoot ? "vocab" : "grammar", title, labTitle: title,
      labRoute: route, topicId: selection.id, answers: latest, completed,
      graded: marked.length, total, correct: marked.filter(a => a.correct).length,
      ...(completed && { completedAt: record().completedAt || new Date().toISOString() }),
    });
    updateProgress();
  }
  function addReview(reviewKey, fields, button) {
    if (!hasReview(reviewKey))
      saveReview(reviewKey, {
        topic: titleOf(selection), labTitle: titleOf(selection), labRoute: route,
        blockId: "vocab", due: new Date().toISOString(), ...fields,
      });
    if (button) {
      button.disabled = true;
      button.innerHTML = icon("check", 14) + " 已加入复习本";
      button.setAttribute("aria-label", fields.word + " 已加入复习本");
    }
  }
  function saveClozeReview(button) {
    addReview(key + ":cloze", {
      word: selection.cloze.answer, meaning: selection.cloze.hint, example: selection.text,
      category: "长句挖空", blockId: "grammar",
      problem: { prompt: gapText(selection), correctAnswer: selection.cloze.answer, userAnswer: answers()[0]?.value, explanation: selection.cloze.hint },
    }, button);
  }
  function saveChoiceReview(index, button) {
    const q = selection.quiz[index - choiceOffset], answer = q.options[q.answer];
    const category = isRoot ? "构词辨义" : index === 1 ? "长句主干与指代" : "长句语境同替";
    addReview(key + ":quiz:" + index, {
      word: answer, meaning: q.explanation, category, blockId: isRoot ? "vocab" : "grammar",
      example: isRoot ? selection.words.find(w => w.term === answer).example : selection.text,
      problem: {
        kind: "choice", prompt: isRoot ? q.prompt : selection.text + " " + q.prompt, options: q.options,
        answer: q.answer, correctAnswer: answer, userAnswer: q.options[answers()[index]?.value], explanation: q.explanation,
      },
    }, button);
  }
  function clozeFeedback() {
    const answer = answers()[0], box = select("[data-ss-result]");
    if (!showClozeResult) { box.replaceChildren(); return; }
    box.innerHTML = `<p>${answer?.correct ? "✓ 答对了" : "✗ 再看一下原词"} · <b lang="en">${esc(selection.cloze.answer)}</b>　${esc(selection.cloze.hint)}</p>
      <div class="studio-actions">${answer?.correct ? "" : reviewButton(key + ":cloze", "data-ss-cloze-review", "错题加入复习本")}
      <button type="button" data-ss-reset-cloze>遮住答案，重新自测</button></div>`;
  }
  function changeMode(next) {
    mode = next;
    const s = selection, testing = mode === "cloze", syntax = mode === "syntax";
    container.querySelectorAll("[data-ss-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ssMode === mode)));
    select("[data-ss-text]").innerHTML = syntax ? s.segments.map((seg) =>
      `<span class="ss-span ss-${seg.role}" title="${esc(syntaxRoles[seg.role])}">${esc(seg.text)}</span>`).join(" ") :
      esc(testing ? gapText(s) : s.text);
    select("[data-ss-legend]").hidden = !syntax;
    select("[data-ss-test]").hidden = !testing;
    select("[data-ss-reading]").hidden = testing;
    select("[data-ss-vocab]").hidden = testing;
    if (testing) {
      select("audio").pause();
      clozeFeedback();
      select("#ss-answer").focus({ preventScroll: true });
    }
  }
  function choiceFeedback() {
    const right = Object.values(answers()).filter(a => a.correct).length;
    select("[data-ss-mastery]").textContent = "掌握 " + right + " / " + total;
    select(isRoot ? "[data-ss-reset-roots]" : "[data-ss-reset-quiz]").hidden = !Object.keys(visibleAnswers).length;
    for (const [offset, q] of selection.quiz.entries()) {
      const i = offset + choiceOffset;
      const chosen = visibleAnswers[i], feedback = select('[data-ss-feedback="' + i + '"]');
      const ok = chosen === q.answer;
      container.querySelectorAll('[data-ss-question="' + i + '"]').forEach((b) => {
        const selected = Number(b.dataset.ssAnswer) === chosen;
        b.setAttribute("aria-pressed", String(selected));
        b.classList.toggle("ss-choice-right", selected && ok);
        b.classList.toggle("ss-choice-wrong", selected && !ok);
      });
      if (!Number.isInteger(chosen)) { feedback.replaceChildren(); continue; }
      feedback.innerHTML = `<p>${ok ? "✓ 答对了" : "✗ 再辨一辨"} · <b>${esc(q.options[q.answer])}</b>　${esc(q.explanation)}</p>
        ${ok ? "" : reviewButton(key + ":quiz:" + i, `data-ss-quiz-review="${i}"`, "错题加入复习本")}`;
    }
  }
  const field = select("#ss-imitation");
  function flushDraft() {
    clearTimeout(draftTimer);
    if (field && getAccountScope() === scope && field.value !== (getDraft(key + ":imitation") || "")) {
      saveDraft(key + ":imitation", field.value);
      const status = select("[data-ss-draft-status]");
      if (status) status.textContent = "草稿已保存";
    }
  }
  field?.addEventListener("input", () => {
    clearTimeout(draftTimer);
    select("[data-ss-draft-status]").textContent = "";
    draftTimer = setTimeout(flushDraft, 250);
  }, opts);
  field?.addEventListener("blur", flushDraft, opts);
  window.addEventListener("pagehide", flushDraft, opts);
  select("[data-ss-item]").addEventListener("change", (event) => {
    const next = bank.find(s => s.id === event.target.value);
    if (next) location.hash = link(next);
  }, opts);
  container.addEventListener("click", (event) => {
    const b = event.target.closest("button");
    if (!b || getAccountScope() !== scope) return;
    if (b.hasAttribute("data-ss-word")) {
      const i = Number(b.dataset.ssWord), w = selection.words[i];
      addReview(key + ":word:" + i, { word: w.term, meaning: w.meaning + " · " + (w.root || w.formation), example: w.example || selection.text }, b);
    } else if (b.hasAttribute("data-ss-mode")) {
      changeMode(b.dataset.ssMode);
    } else if (b.hasAttribute("data-ss-coach")) {
      flushDraft();
      const text = field.value.trim() || selection.text;
      openStudioCoach("sentence", text, field.value.trim() ?
        "请点评仿写中的句法与表达，并与此原句对照：" + selection.text : "请拆解主干、修饰语与逻辑关系。");
    } else if (b.hasAttribute("data-ss-question")) {
      const i = Number(b.dataset.ssQuestion);
      visibleAnswers[i] = Number(b.dataset.ssAnswer);
      const ok = visibleAnswers[i] === selection.quiz[i - choiceOffset].answer;
      submitAnswer(i, visibleAnswers[i], ok);
      if (!isRoot && !ok) saveChoiceReview(i);
      choiceFeedback();
    } else if (b.hasAttribute("data-ss-reset-roots")) {
      visibleAnswers = {};
      choiceFeedback();
      select("[data-ss-question]").focus();
    } else if (b.hasAttribute("data-ss-reset-quiz") || b.hasAttribute("data-ss-reset-cloze")) {
      if (b.hasAttribute("data-ss-reset-quiz")) visibleAnswers = {};
      else delete visibleAnswers[0];
      showClozeResult = false;
      select("#ss-answer").value = "";
      clozeFeedback();
      choiceFeedback();
      select("#ss-answer").focus();
    } else if (b.hasAttribute("data-ss-quiz-review")) {
      saveChoiceReview(Number(b.dataset.ssQuizReview), b);
    } else if (b.hasAttribute("data-ss-cloze-review")) {
      saveClozeReview(b);
    }
  }, opts);
  select("[data-ss-cloze]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (getAccountScope() !== scope) return;
    const field = select("#ss-answer"), response = field.value.trim();
    if (!response) { field.focus(); return; }
    const actual = normalise(response), expected = normalise(selection.cloze.answer);
    const ok = actual === expected || (expected === "organise" && actual === "organize");
    submitAnswer(0, response, ok);
    visibleAnswers[0] = response;
    if (!ok) saveClozeReview();
    showClozeResult = true;
    clozeFeedback();
    choiceFeedback();
  }, opts);
  choiceFeedback();
  if (!isRoot) select("#ss-answer").value = answers()[0]?.value || "";
  updateProgress();
  if (section === "read" && item === selection.id) select(".ss-sheet").scrollIntoView({ block: "start" });
  return () => {
    flushDraft();
    abort.abort();
    select("audio")?.pause();
  };
}
