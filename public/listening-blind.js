import { findWordByTerm } from "./core-word-bank.js";
import { blindInputLimit, blindSummary } from "./blind-progress.js";
import { diffSentence, firstLetterHint } from "./dictation-diff.js";
import { esc, icon } from "./icons.js";
import { getState, saveAttempt, saveReview, subscribe } from "./sync.js";

const labels = { match: "命中", near: "近拼误差", missing: "漏听", extra: "多余词" };

function tokenHtml({ type, reference, typed }) {
  let body;
  if (type === "near") body = `<small>你写了</small> <del lang="en">${esc(typed)}</del> → <small>正确</small> <b lang="en">${esc(reference)}</b>`;
  else if (type === "extra") body = `<del lang="en">${esc(typed)}</del>`;
  else body = `${type === "match" ? '<i aria-hidden="true">✓</i> ' : ""}<span lang="en">${esc(reference)}</span>`;
  return `<span class="bd-token" data-blind-type="${type}" data-reference="${esc(reference)}" data-typed="${esc(typed)}"><span class="bd-sr">${labels[type]} </span>${body}</span>`;
}

function layout(count) {
  return `<section class="bd-lab" aria-labelledby="bd-step">
    <header class="bd-header">
      <div class="bd-top">
        <div class="bd-position"><span class="bd-symbol">${icon("headphones", 24)}</span><div>
          <p>逐句听写</p><h2 id="bd-step" data-blind-step aria-live="polite"></h2></div></div>
        <nav class="bd-stepper" aria-label="听写句子导航">
          <button type="button" data-blind-prev aria-label="上一句" title="上一句">${icon("left", 17)}</button>
          <label><span>跳至</span><select data-blind-jump aria-label="跳至第几句"></select></label>
          <button type="button" data-blind-next aria-label="下一句" title="下一句">${icon("right", 17)}</button>
        </nav>
      </div>
      <div class="bd-progress"><span data-blind-completed></span><progress value="0" max="${count}" aria-label="已完成听写句数"></progress>
        <span>累计正确率 <strong data-blind-track-accuracy>—</strong></span></div>
    </header>
    <div class="bd-work">
      <div class="bd-tools">
        <button type="button" data-blind-play>${icon("play", 15)} 播放本句</button>
        <button type="button" data-blind-loop aria-pressed="false">${icon("review", 15)} 循环本句</button>
        <div class="bd-aids">
          <button type="button" data-blind-hint aria-expanded="false" aria-controls="bd-hint">首字母提示</button>
          <button type="button" data-blind-original aria-expanded="false" aria-controls="bd-original">查看原句</button>
        </div>
      </div>
      <div class="bd-clue" id="bd-hint" hidden><b>首字母</b><p lang="en" data-blind-hint-text></p></div>
      <div class="bd-clue" id="bd-original" hidden><b>原句</b><p lang="en" data-blind-original-text></p></div>
      <form class="bd-form">
        <label for="bd-answer">我的听写</label>
        <textarea id="bd-answer" data-blind-input lang="en" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="写下听到的英文…" aria-describedby="bd-shortcuts"></textarea>
        <div class="bd-submit-row"><span id="bd-shortcuts"><kbd>Tab</kbd> 重播本句 <span>·</span> <kbd>Esc</kbd> 离开输入框</span>
          <button type="submit" data-blind-check>${icon("check", 16)} 核对听写</button></div>
      </form>
    </div>
    <section class="bd-feedback" data-blind-result aria-label="听写核对结果" hidden></section>
    <p class="bd-sr" role="status" data-blind-notice></p>
  </section>`;
}

export function mountBlindDictation(host, { data, sentences, initialIndex, playSentence, stopSentence, onNavigateSentence,
  route = "transcript/" + data.paperKey + "/blind" }) {
  const key = "blind:" + data.paperKey;
  const getAttempt = () => getState().attempts[key] || {};
  const reviewKey = word => "blind-word:" + data.paperKey + ":" + word.toLowerCase();
  const validIndex = i => Number.isInteger(i) && i >= 0 && i < sentences.length;
  let index = validIndex(initialIndex) ? initialIndex : validIndex(getAttempt().currentIndex) ? getAttempt().currentIndex : 0;
  let loop = false, result;
  const drafts = new Map();
  const abort = new AbortController(), options = { signal: abort.signal };
  host.innerHTML = layout(sentences.length);
  const find = selector => host.querySelector(selector);
  const input = find("[data-blind-input]"), jump = find("[data-blind-jump]");
  const feedback = find("[data-blind-result]"), notice = find("[data-blind-notice]");
  const hint = find("[data-blind-hint]"), original = find("[data-blind-original]");
  const loopButton = find("[data-blind-loop]");
  for (let i = 0; i < sentences.length; i++) jump.add(new Option(`第 ${i + 1} 句`, i));

  function showProgress() {
    const { completedIndices, accuracy } = blindSummary(getAttempt().sentences || {}, sentences.length);
    const completed = new Set(completedIndices);
    find("[data-blind-completed]").textContent = `已完成 ${completed.size} / ${sentences.length} 句`;
    find("progress").value = completed.size;
    find("[data-blind-track-accuracy]").textContent = completed.size ? accuracy + "%" : "—";
    for (const option of jump.options) option.text = `第 ${Number(option.value) + 1} 句${completed.has(Number(option.value)) ? " ✓" : ""}`;
  }

  function syncChips() {
    for (const button of feedback.querySelectorAll("[data-blind-save]")) {
      const saved = Boolean(getState().review[reviewKey(button.dataset.blindSave)]);
      button.disabled = saved;
      button.querySelector("small").textContent = saved ? "已加入复习 ✓" : "+ 加入复习";
    }
  }

  function showResult() {
    feedback.hidden = !result;
    if (!result) { feedback.replaceChildren(); return; }
    const counts = { match: 0, near: 0, missing: 0, extra: 0 };
    for (const token of result.tokens) counts[token.type]++;
    feedback.innerHTML = `<div class="bd-feedback-head"><h3>逐词核对</h3>
      <p><strong data-blind-accuracy>${result.accuracy}%</strong> 本句正确率</p></div>
      <div class="bd-legend" aria-label="词数统计">${Object.entries(labels).map(([type, label]) =>
        `<span class="bd-legend-item" data-kind="${type}">${label} <b>${counts[type]}</b></span>`).join("")}</div>
      <div class="bd-tokens">${result.tokens.map(tokenHtml).join(" ")}</div>
      ${result.reviewWords.length ? `<div class="bd-review"><h4>${icon("book", 16)} 待复习词 <span>${result.reviewWords.length}</span></h4>
        <div class="bd-chips">${result.reviewWords.map(word => `<button type="button" data-blind-save="${esc(word)}"><b lang="en">${esc(word)}</b><small>+ 加入复习</small></button>`).join("")}</div></div>` : ""}`;
    syncChips();
  }

  function showClue(button, panel, text = "") {
    button.setAttribute("aria-expanded", String(Boolean(text)));
    panel.hidden = !text;
    panel.querySelector("p").textContent = text;
  }

  function showSentence() {
    const sentence = sentences[index];
    const saved = getAttempt().sentences?.[index];
    jump.value = String(index);
    find("[data-blind-step]").textContent = `第 ${index + 1} / ${sentences.length} 句 · ${sentence.speaker}`;
    find("[data-blind-prev]").disabled = index === 0;
    find("[data-blind-next]").disabled = index === sentences.length - 1;
    loopButton.setAttribute("aria-pressed", String(loop));
    showClue(hint, find("#bd-hint"));
    showClue(original, find("#bd-original"));
    notice.textContent = "";
    input.maxLength = blindInputLimit(sentence.text, sentences.length);
    input.value = drafts.get(index) ?? saved?.typed ?? "";
    result = saved && input.value === saved.typed ? diffSentence(sentence.text, saved.typed) : null;
    showResult();
    showProgress();
  }

  function goTo(next) {
    if (!validIndex(next) || index === next) return;
    stopSentence();
    loop = false;
    drafts.set(index, input.value);
    index = next;
    saveAttempt(key, { currentIndex: index, sentenceCount: sentences.length });
    showSentence();
    onNavigateSentence?.(index);
  }

  function addWord(word) {
    if (!result?.reviewWords.includes(word) || getState().review[reviewKey(word)]) return;
    const example = sentences[index].text, token = result.tokens.find(t =>
      (t.type === "missing" || t.type === "near") && t.reference.toLowerCase() === word.toLowerCase());
    const term = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const gap = example.replace(new RegExp("(?<![a-z])" + term + "(?![a-z])", "gi"), "____");
    saveReview(reviewKey(word), {
      blindDictation: true, word, meaning: findWordByTerm(word)?.gloss || gap, gap, example,
      blockId: "vocab", topic: data.title, labTitle: data.title, labRoute: route + "/cue/" + (index + 1),
      category: token?.type === "near" ? "听写近拼误差" : "听写漏听",
      lastSpelling: token?.typed || "", due: new Date().toISOString(),
    });
    syncChips();
    notice.textContent = word + " 已加入复习";
  }

  find("form").addEventListener("submit", event => {
    event.preventDefault();
    result = diffSentence(sentences[index].text, input.value);
    const rows = { ...getAttempt().sentences, [index]: {
      typed: input.value, matched: result.matched, totalRefWords: result.totalRefWords, updatedAt: new Date().toISOString(),
    } };
    saveAttempt(key, { sentences: rows, sentenceCount: sentences.length, currentIndex: index, ...blindSummary(rows, sentences.length) });
    showResult();
    showProgress();
    notice.textContent = `本句正确率 ${result.accuracy}%，命中 ${result.matched} 个词。`;
  }, options);
  input.addEventListener("input", () => {
    if (result) { result = null; showResult(); notice.textContent = ""; }
  }, options);
  input.addEventListener("keydown", event => {
    if (event.isComposing || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Tab") { event.preventDefault(); if (!event.repeat) playSentence(index, loop); }
    if (event.key === "Escape") { event.preventDefault(); find("[data-blind-check]").focus(); }
  }, options);
  jump.addEventListener("change", () => goTo(Number(jump.value)), options);
  host.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    if (button.hasAttribute("data-blind-play")) playSentence(index, loop);
    if (button === loopButton) {
      loop = !loop;
      loopButton.setAttribute("aria-pressed", String(loop));
      if (loop) playSentence(index, true);
      else stopSentence();
    }
    if (button.hasAttribute("data-blind-prev")) goTo(index - 1);
    if (button.hasAttribute("data-blind-next")) goTo(index + 1);
    if (button === hint) showClue(hint, find("#bd-hint"), find("#bd-hint").hidden ? firstLetterHint(sentences[index].text) : "");
    if (button === original) showClue(original, find("#bd-original"), find("#bd-original").hidden ? sentences[index].text : "");
    if (button.hasAttribute("data-blind-save")) addWord(button.dataset.blindSave);
  }, options);

  showSentence();
  input.focus({ preventScroll: true });
  const unsubscribe = subscribe(() => { showProgress(); syncChips(); });
  return () => { abort.abort(); unsubscribe(); stopSentence(); host.replaceChildren(); };
}
