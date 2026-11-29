import { esc, icon } from "./icons.js";
import { rootFamilies, sentences, syntaxRoles } from "./sentence-data.js";
import { getAccountScope, getDraft, getState, saveAttempt, saveDraft, saveReview } from "./sync.js";
import { openStudioCoach } from "./studio-tools.js";

const pathFor = (section, id) => "sentences/" + section + "/" + id;
const keyFor = (id) => "sentence-studio:" + id;
const titleOf = (entry) => entry.title || entry.name;
const hasReview = (key) => Object.hasOwn(getState().review, key);
const normalise = (value) => value.trim().toLowerCase().replace(/[.!?]+$/, "");
const topics = [...new Set(sentences.map((s) => s.topic))];
const gapText = (s) => s.text.replace(new RegExp("\\b" + s.cloze.answer + "\\b", "i"), "______");

function library(section, selection, items) {
  const reading = section === "read";
  const groupLabel = reading ? "精读目录" : "词族目录";
  const visible = reading ? items.filter((s) => s.topic === selection.topic) : items;
  const groupSelect = reading ? `<label class="ss-select">主题<select data-ss-topic>
    ${topics.map((topic) => `<option${topic === selection.topic ? " selected" : ""}>${esc(topic)}</option>`).join("")}
    </select></label>` : "";
  return `<aside class="studio-library ss-library"><div class="ss-library-head"><h2>${groupLabel}</h2>
    <span class="studio-meta" data-ss-progress></span></div>
    ${groupSelect}
    <nav class="studio-list ss-list" aria-label="${groupLabel}">${visible.map((s) =>
      `<a href="#/${pathFor(section, s.id)}"${s === selection ? ' aria-current="page"' : ""}>
        <span class="ss-number">${s.id.slice(1)}</span><span>${esc(titleOf(s))}</span>
        <span class="ss-done" data-ss-done="${s.id}">${getState().attempts[keyFor(s.id)]?.completed ? icon("check", 13) : ""}</span>
      </a>`).join("")}</nav>
    <label class="ss-select ss-compact">${reading ? "选句" : "选词族"}<select data-ss-item>
      ${visible.map((s) => `<option value="${s.id}"${s === selection ? " selected" : ""}>${s.id.slice(1)} · ${esc(titleOf(s))}</option>`).join("")}
    </select></label></aside>`;
}

function pager(items, item, section) {
  const i = items.indexOf(item), prev = items[i - 1], next = items[i + 1];
  return `<nav class="studio-section ss-pager" aria-label="切换练习">
    ${prev ? `<a href="#/${pathFor(section, prev.id)}">${icon("left", 15)} 上一${section === "read" ? "句" : "组"}</a>` : ""}
    ${next ? `<a href="#/${pathFor(section, next.id)}" class="ss-next">下一${section === "read" ? "句" : "组"} · ${esc(titleOf(next))} ${icon("right", 15)}</a>` : ""}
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

function sentenceSheet(s) {
  const key = keyFor(s.id);
  const source = s.source && (s.source.url
    ? `<a href="${esc(s.source.url)}" target="_blank" rel="noopener noreferrer">${esc(s.source.label)} ↗</a>`
    : esc(s.source.label));
  return `<article class="studio-sheet ss-sheet">
    <section class="studio-section">
      <div class="ss-position"><span class="studio-chip">${esc(s.topic)}</span><span class="studio-meta">精读 ${s.id.slice(1)} / ${sentences.length}</span></div>
      <h2>${esc(s.title)}</h2>
      ${source ? `<p class="studio-note">${s.source.url ? "演讲原句" : "真题来源"} · ${source}</p>` : ""}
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
      </div>
      <div data-ss-test hidden>
        <form class="ss-quiz" data-ss-cloze>
          <label for="ss-answer" class="ss-label">1. 核心词挖空 · 补全原句</label><p class="studio-note">${esc(s.cloze.hint)}</p>
          <div class="studio-actions"><input id="ss-answer" type="text" lang="en" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" required>
            <button class="btn green" type="submit">核对答案</button></div>
          <div data-ss-result class="ss-result" role="status"></div>
        </form>
        ${choiceField(s.quiz[0], 1, "2. 主干与指代")}
        ${choiceField(s.quiz[1], 2, "3. 语境同替")}
        <button type="button" data-ss-reset-quiz hidden>遮住三题答案，再测一次</button>
      </div>
    </section>
    <section class="studio-section" data-ss-vocab><h3>词汇与构词</h3>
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
    </section>${pager(sentences, s, "read")}</article>`;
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
    </section>${pager(rootFamilies, f, "roots")}</article>`;
}

export function mountSentenceStudio(container, { section, item } = {}) {
  const isRoot = section === "roots";
  section = isRoot ? "roots" : "read";
  const items = isRoot ? rootFamilies : sentences;
  const selection = items.find((entry) => entry.id === item) || items[0];
  const choiceOffset = isRoot ? 0 : 1;
  const total = selection.quiz.length + choiceOffset;
  const key = keyFor(selection.id), route = pathFor(section, selection.id);
  const scope = getAccountScope(), abort = new AbortController();
  const opts = { signal: abort.signal };
  const record = () => getState().attempts[key] || {};
  const select = (s) => container.querySelector(s);
  let mode = "original", draftTimer;
  const answers = () => record().answers || {};
  let visibleAnswers = Object.fromEntries(Object.entries(answers()).map(([i, a]) => [i, a.value]));
  let showClozeResult = Boolean(answers()[0]?.submitted);
  container.innerHTML = `<div class="studio-room ss-room"><header class="studio-head">
    <h1>长难句精读与词根词族工坊</h1><p>从四级衔接句读到雅思真题和 TED 演讲，用三道微测检验词义、主干与同义表达。</p></header>
    <nav class="studio-tabs" aria-label="句法与词族练习">
      <a href="#/sentences/read" ${isRoot ? "" : 'aria-current="page"'}>${icon("book", 17)} 长难句精读 · ${sentences.length}</a>
      <a href="#/sentences/roots" ${isRoot ? 'aria-current="page"' : ""}>${icon("layers", 17)} 词根族谱 · 24</a></nav>
    <div class="studio-layout">${library(section, selection, items)}${isRoot ? rootSheet(selection) : sentenceSheet(selection)}</div></div>`;

  function updateProgress() {
    select("[data-ss-progress]").textContent = "已练 " + items.filter((s) => getState().attempts[keyFor(s.id)]?.completed).length + " / " + items.length;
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
  select("[data-ss-topic]")?.addEventListener("change", (event) => {
    const first = sentences.find((s) => s.topic === event.target.value);
    if (first) location.hash = "#/" + pathFor("read", first.id);
  }, opts);
  select("[data-ss-item]").addEventListener("change", (event) => {
    location.hash = "#/" + pathFor(section, event.target.value);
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
  return () => {
    flushDraft();
    abort.abort();
    select("audio")?.pause();
  };
}
