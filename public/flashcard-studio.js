import { findTopic, maskedSentence, wordMp3Url } from "./core-word-bank.js";
import { isHighFrequencyWord, loadExamWordIndex, wordPartOfSpeech } from "./exam-vocab-lookup.js";
import {
  selectFlashcards, createSession, flipCard, toggleHint, rateCard,
  saveFlashcardRating, flashcardSchedule, sessionSummary, resolveFlashcard,
} from "./flashcard-engine.js";
import { getState, saveAttempt } from "./sync.js";
import { esc, icon } from "./icons.js";
import { flashcardPracticeRoute } from "./word-study-links.js";
import { renderWordRelations } from "./word-relations.js";
import { getWordPersonal, saveWordPersonal } from "./wordbook.js";
import { noteField, starButton, updateStarButton } from "./wordbook-controls.js";

const ratings = [
  ["again", "忘记"], ["hard", "模糊"], ["good", "认识"], ["easy", "熟练"],
];
const autoplayKey = "yasi-flashcard-autoplay";
const number = n => String(n).padStart(2, "0");
const keycap = key => `<kbd aria-hidden="true">${key}</kbd>`;

function wordTag(word, topic, entry) {
  const listeningAnswer = word.tier === "answer-key" ||
    entry?.refs.some(([route, label]) => route.endsWith("/listening") && label.endsWith(" · 答案"));
  if (listeningAnswer) return "听力答案词";
  if (word.topic === "exam-trap-01") return "熟词僻义";
  if (word.topic === "exam-trap-02") return "易混词";
  if (isHighFrequencyWord(word) || topic?.kind === "真题高频") return "真题高频";
  return topic?.kind || "核心词汇";
}

// Using the authored gap preserves the exact case and inflection in the example.
function highlightedExample(word) {
  const [start, end] = maskedSentence(word).split("____");
  const sentence = word.example || "";
  if (end === undefined || !sentence.startsWith(start) || !sentence.endsWith(end))
    return esc(sentence);
  const target = sentence.slice(start.length, sentence.length - end.length);
  return esc(start) + "<mark>" + esc(target) + "</mark>" + esc(end);
}

function sourceLinks(word, index, paper) {
  const refs = [...(index?.words[word.id]?.refs || [])];
  if (word.sourceRoute) refs.unshift([word.sourceRoute, (word.sourceTitle || "听写练习") + " · 原句"]);
  if (paper && index?.paperWords[paper]?.includes(word.id)) {
    const at = refs.findIndex(([route]) => route === paper);
    refs.unshift(at < 0 ? [paper, "本卷原文"] : refs.splice(at, 1)[0]);
  }
  if (!refs.length) return "";
  const links = refs.slice(0, 3).map(([route, label]) => {
    let source = route;
    if (/^pastpapers\/[^/]+\/\d+\/(?:reading|listening)$/.test(route)) source += "/word/" + word.id;
    else if (route.startsWith("listening/")) source = "transcript/" + route;
    return `<a href="#/${esc(source)}">${esc(label)} ${icon("right", 12)}</a>`;
  });
  return `<div class="fc-source-row"><span>${icon("book", 15)} 题目出处</span>${links.join("")}</div>`;
}

function controls() {
  return `<button type="button" class="fc-switch" data-fc="autoplay" role="switch" aria-checked="false">
    <span class="fc-toggle" aria-hidden="true"></span>自动朗读</button>`;
}

function audioButton() {
  return `<button type="button" data-fc="audio" class="fc-audio" aria-label="朗读英文（R）" title="朗读英文（R）">
    ${icon("headphones", 17)}<span data-fc-audio-label>朗读</span>${keycap("R")}</button>`;
}

function flippedButton(isBack) {
  return `<button type="button" data-fc="flip" class="fc-flip${isBack ? " fc-return" : ""}">
    ${icon("stack", 16)}${isBack ? "返回正面" : "翻卡看释义"}${keycap("Space")}</button>`;
}

export function mountFlashcardStudio(container, { scope, title, practiceHref, examIndex }) {
  const seen = new Set();
  const paper = scope.startsWith("paper:") ? scope.slice(6) : "";
  let session, indexRequest, audio, audioTicket = 0, audioState = "", active = true, autoplay = false;
  try { autoplay = localStorage.getItem(autoplayKey) === "1"; } catch { /* Storage is optional. */ }
  const selectBatch = () => selectFlashcards(scope, getState().review, { index: examIndex, exclude: seen, attempts: getState().attempts });
  const practiceLink = (text, cls, href = practiceHref) =>
    `<a class="${cls}" href="${esc(href)}" data-fc-practice>${text} ${icon("right", 14)}</a>`;

  container.innerHTML = `<section class="fc-studio" data-fc-studio aria-labelledby="fc-title">
    <nav class="fc-nav" aria-label="词汇学习"><a href="#/words">${icon("left", 15)}返回词库</a>
      ${practiceLink("题型巩固", "fc-nav-practice")}</nav>
    <header class="fc-heading"><div><h1 id="fc-title">沉浸闪卡</h1>
      <p>${icon("layers", 16)}${esc(title)}</p></div>${controls()}</header>
    <div data-fc-stage></div><span class="fc-sr" role="status" data-fc-live></span></section>`;
  const studio = container.firstElementChild;
  const stage = studio.querySelector("[data-fc-stage]");
  const live = studio.querySelector("[data-fc-live]");
  const switchButton = studio.querySelector("[data-fc=autoplay]");
  switchButton.setAttribute("aria-checked", String(autoplay));
  const resolve = id => resolveFlashcard(id, getState().review);
  const current = () => resolve(session?.queue[0]);

  function requestSources() {
    if (examIndex !== undefined) return;
    indexRequest ??= loadExamWordIndex().then(index => {
      if (!active) return;
      examIndex = index || undefined;
      indexRequest = undefined;
      const target = stage.querySelector("[data-fc-sources]");
      if (target && current()) target.innerHTML = sourceLinks(current(), index, paper);
    });
  }

  function paintAudio() {
    const button = stage.querySelector("[data-fc=audio]");
    if (!button) return;
    button.dataset.playing = String(audioState === "playing");
    button.querySelector("[data-fc-audio-label]").textContent =
      audioState === "playing" ? "朗读中" : audioState === "error" ? "重试朗读" : "朗读";
  }

  function stopAudio() {
    audioTicket++;
    if (audio) {
      audio.onended = audio.onerror = null;
      audio.pause();
      audio = null;
    }
    audioState = "";
    paintAudio();
  }

  async function play(automatic = false) {
    const card = current();
    if (card?.blindDictation && !session.flipped) return;
    const word = card?.blindDictation || card?.notebookWord ? card.pronunciation : card;
    if (!word) return;
    stopAudio();
    const ticket = audioTicket;
    try {
      const url = await wordMp3Url(word);
      if (!active || ticket !== audioTicket) return;
      audio = new Audio(url);
      audio.onended = () => { audioState = ""; paintAudio(); };
      audio.onerror = () => {
        audioState = "error";
        paintAudio();
        live.textContent = "录音暂时无法播放，可以重试。";
      };
      await audio.play();
      if (!active || ticket !== audioTicket || audio.ended) return;
      audioState = "playing";
      paintAudio();
    } catch (error) {
      if (!active || ticket !== audioTicket) return;
      if (automatic && error.name === "NotAllowedError") return;
      audioState = "error";
      paintAudio();
      live.textContent = "录音暂时无法播放，可以重试。";
    }
  }

  function showProgress(summary) {
    const done = summary.total - summary.remaining;
    return `<div class="fc-progress"><div><span>已掌握 <b>${summary.mastered}</b> / ${summary.total}</span>
      <span>本轮剩 <b>${summary.remaining}</b> 词</span></div>
      <progress aria-label="本轮进度" value="${done}" max="${summary.total}"></progress></div>`;
  }

  function faceLabel(word, bookmarked, isBack, order, total, revisiting) {
    return `<div class="fc-face-meta"><span class="fc-side">${icon(isBack ? "book" : "stack", 16)}
      ${isBack ? "背面 · 释义与用法" : revisiting ? "正面 · 再次回忆" : "正面 · 主动回忆"}</span>
      <div class="fc-face-tools">${starButton(!isBack && word.blindDictation ? { id: word.id, term: "当前听写词" } : word, bookmarked, true)}
      <span class="fc-index" aria-label="第 ${order} 张，共 ${total} 张"><b>${number(order)}</b><i>/</i>${number(total)}</span></div></div>`;
  }

  function card(word, summary) {
    const isBack = session.flipped;
    const personal = getWordPersonal(word);
    const hint = maskedSentence(word);
    const topic = findTopic(word.topic);
    const tags = word.notebookWord ? '<span class="fc-word-tag">错题本</span>' :
      word.blindDictation ? '<span class="fc-word-tag">听写复习词</span>' : `<span class="fc-pos">${esc(wordPartOfSpeech(word))}</span>
      <span class="fc-word-tag">${esc(wordTag(word, topic, examIndex?.words[word.id]))}</span>`;
    const audio = (word.blindDictation || word.notebookWord) && !word.pronunciation ? "" : audioButton();
    const term = `<h2 lang="en" data-fc-term class="${word.term.length > 22 ? "fc-long-term" : ""}">${esc(word.term)}</h2>`;
    let body;
    if (isBack) {
      const cue = word.collocation || word.nuance || word.definition || topic?.title;
      body = `<div class="fc-back-word"><div><div class="fc-tags">${tags}</div>${term}
        ${word.gloss !== word.gap ? `<p class="fc-gloss">${esc(word.gloss)}</p>` : ""}</div>${audio}</div>
        <div class="fc-study-notes"><div><h3>语境例句</h3><p class="fc-example" lang="en">${highlightedExample(word)}</p></div>
        ${cue ? `<div class="fc-usage"><h3>${word.collocation ? "常用搭配" : cue === topic?.title ? "使用场景" : "用法提示"}</h3>
          <p ${word.collocation || word.definition === cue ? 'lang="en"' : ""}>${esc(cue)}</p></div>` : ""}</div>
        <div data-fc-sources>${sourceLinks(word, examIndex, paper)}</div>
        ${renderWordRelations(word.pronunciation || word)}
        ${noteField(word, personal.note)}
        <div class="fc-back-footer">${flippedButton(true)}</div>`;
    } else if (word.blindDictation) {
      body = `<div class="fc-recall"><div class="fc-tags">${tags}</div>
        <h2 class="fc-cloze" data-fc-cue lang="en">${esc(hint)}</h2>
        <a class="miniAction" href="#/${esc(word.sourceRoute)}">${icon("headphones", 16)} 回听原句</a></div>
        <div class="fc-actions">${flippedButton(false)}</div>`;
    } else {
      body = `<div class="fc-deck-art" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="fc-recall"><div class="fc-tags">${tags}</div>${term}${audio}
        ${session.hint && hint ? `<p lang="en" class="fc-context" data-fc-hint>${esc(hint)}</p>` : ""}</div>
        <div class="fc-actions">${hint ? `<button type="button" data-fc="hint" class="fc-hint" aria-expanded="${session.hint}">
          ${icon("chat", 16)}${session.hint ? "收起提示" : "语境提示"}${keycap("H")}</button>` : ""}
          ${flippedButton(false)}</div>`;
    }
    return `<article tabindex="-1" aria-label="${!isBack && word.blindDictation ? "听写词" : esc(word.term)}${isBack ? "背面" : "正面"}" data-fc-card
      data-face="${isBack ? "back" : "front"}" data-word-id="${esc(word.id)}" class="fc-card">
      ${faceLabel(word, personal.bookmarked, isBack, session.ids.indexOf(word.id) + 1, summary.total, session.presentations[word.id])}${body}</article>`;
  }

  function ratingControls(word) {
    const review = getState().review;
    const buttons = ratings.map(([rating, label], i) => {
      const { intervalLabel } = flashcardSchedule(word, review, rating);
      return `<button type="button" data-fc-rating="${rating}" class="fc-rate" aria-label="${i + 1} · ${label}，${esc(intervalLabel)}复习">
        <span>${keycap(i + 1)}<b>${label}</b></span><small>${esc(intervalLabel)}</small></button>`;
    });
    return `<section class="fc-grades" aria-label="回忆评分"><h3>刚才记得有多清楚？</h3><div>${buttons.join("")}</div></section>`;
  }

  function summaryView(summary) {
    const count = Object.values(summary.counts).reduce((a, b) => a + b, 0);
    const practiceIds = [...summary.difficultIds, ...session.ids];
    const practice = "#/" + (resolve(practiceIds[0])?.sourceRoute || flashcardPracticeRoute(scope, practiceIds));
    const bars = ratings.map(([rating, label]) => {
      const n = summary.counts[rating] || 0;
      return `<li data-score="${rating}"><span>${label}</span><span class="fc-meter"><i style="width:${100 * n / (count || 1)}%"></i></span><b>${n} 次</b></li>`;
    }).join("");
    const difficult = summary.difficultIds.map(resolve).filter(Boolean).map(word => {
      return `<li><b lang="en">${esc(word.term)}</b><span>${esc(word.gloss)}</span></li>`;
    });
    return `<section class="fc-summary" data-fc-summary tabindex="-1" aria-labelledby="fc-result-title">
      <div class="fc-result-head"><span class="fc-done-mark">${icon("check", 22)}</span>
      <div><h2 id="fc-result-title">本轮学习完成</h2><p>本轮学习 <b>${summary.total}</b> 词 · 评分 ${count} 次</p></div></div>
      <div class="fc-result-grid"><div class="fc-result-rate"><h3>一次记住率</h3>
      <p>${summary.retention}<span>%</span></p><small>首次回忆时选「认识」或「熟练」的词占比</small></div>
      <div class="fc-distribution"><h3>本轮评分分布</h3><ul>${bars}</ul></div></div>
      ${difficult.length ? `<div class="fc-difficult"><h3>模糊与陌生词 <small>${difficult.length} 词</small></h3>
      <ul>${difficult.join("")}</ul></div>` : ""}
      <div class="fc-summary-actions">${difficult.length ? '<button type="button" class="btn green" data-fc="retry">仅重刷模糊/陌生词</button>' : ""}
      ${practiceLink("进入题型听写巩固", difficult.length ? "btn" : "btn green", practice)}
      ${selectBatch().length ? '<button type="button" class="btn" data-fc="next">再来一组新词</button>' : ""}
      <a class="fc-library" href="#/words">返回词库</a></div></section>`;
  }

  function render(focus = false) {
    const word = current();
    const summary = sessionSummary(session);
    const nav = studio.querySelector(".fc-nav-practice");
    const sourceCard = word || (!summary.remaining && resolve(session.ids[0]));
    const source = sourceCard?.sourceRoute;
    const linkText = sourceCard?.notebookWord ? "回到原题" : "回到听写";
    nav.href = source ? "#/" + source : practiceHref;
    nav.innerHTML = (source ? linkText : "题型巩固") + " " + icon("right", 14);
    if (word) {
      stage.innerHTML = showProgress(summary) + card(word, summary) +
        (session.flipped ? ratingControls(word) : "");
      if (session.flipped && !word.blindDictation) requestSources();
      paintAudio();
      if (focus) stage.querySelector("[data-fc-card]").focus({ preventScroll: true });
    } else if (summary.total) {
      stage.innerHTML = summaryView(summary);
      if (focus) stage.firstElementChild.focus({ preventScroll: true });
    } else {
      const message = scope === "due" ? "当前没有到期词" : scope === "errors" ? "当前没有待订正的单词" :
        scope === "starred" ? "还没有收藏词" : "当前词表没有可学习的词";
      stage.innerHTML = `<div class="fc-empty">${icon(scope === "starred" ? "star" : "book", 28)}<h2>${message}</h2>
        ${scope === "starred" ? '<p>在词条或闪卡上点「收藏」，就能在这里一起复习。</p><a class="btn" href="#/words/all">去词库选词</a>' :
          '<a class="btn" href="#/words">返回词库选一本词书</a>'}</div>`;
    }
  }

  function begin(ids, focus = false) {
    stopAudio();
    for (const id of ids) seen.add(id);
    session = createSession(ids);
    render(focus);
    if (autoplay && current()) void play(true);
  }

  function action(name) {
    if (name === "autoplay") {
      autoplay = !autoplay;
      try { localStorage.setItem(autoplayKey, autoplay ? "1" : "0"); } catch { /* Still applies for this visit. */ }
      switchButton.setAttribute("aria-checked", String(autoplay));
      if (autoplay) void play(true);
      else stopAudio();
      return;
    }
    if (name === "retry" || name === "next") {
      begin(name === "retry" ? sessionSummary(session).difficultIds : selectBatch(), true);
      return;
    }
    const word = current();
    if (!word) return;
    if (name === "star") {
      const bookmarked = !getWordPersonal(word).bookmarked;
      saveWordPersonal(word, { bookmarked });
      updateStarButton(stage.querySelector("[data-word-star]"), bookmarked);
      live.textContent = bookmarked ? "已加入我的收藏词" : "已移出我的收藏词";
      return;
    }
    if (name === "audio") { void play(); return; }
    if (name === "flip") {
      session = flipCard(session);
      render(true);
    } else if (name === "hint" && !word.blindDictation && !session.flipped && maskedSentence(word)) {
      session = toggleHint(session);
      render(true);
      live.textContent = session.hint ? maskedSentence(word) : "";
    } else if (session.flipped && ratings.some(([rating]) => rating === name)) {
      saveFlashcardRating(word, name);
      stopAudio();
      session = rateCard(session, name);
      if (!session.queue.length) {
        saveAttempt("flashcard-round:" + crypto.randomUUID(), {
          flashcardRound: true, completed: true, completedAt: new Date().toISOString(),
          wordCount: session.ids.length, labArea: "words", labRoute: "words", labTitle: "闪卡记忆",
        });
      }
      render(true);
      if (current() && autoplay) void play(true);
    }
  }

  function click(event) {
    if (event.target.closest(".word-note")) return;
    const control = event.target.closest("button, a");
    if (control) {
      if (control.hasAttribute("data-word-star")) action("star");
      else if (control.dataset.fc || control.dataset.fcRating) action(control.dataset.fc || control.dataset.fcRating);
      return;
    }
    if (event.target.closest("[data-fc-card]") && !window.getSelection()?.toString()) action("flip");
  }
  function saveNote(field) {
    if (!field?.matches("[data-word-note]") || field.value === field.defaultValue) return;
    const word = current();
    if (!word || field.dataset.wordNote !== word.id) return;
    saveWordPersonal(word, { note: field.value });
    field.defaultValue = field.value;
    live.textContent = "助记笔记已保存";
  }
  function blur(event) { saveNote(event.target); }
  function keydown(event) {
    if (event.target.matches?.("[data-word-note]") && studio.contains(event.target) &&
        event.key === "Enter" && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      event.target.blur();
      stage.querySelector("[data-fc-card]")?.focus({ preventScroll: true });
      return;
    }
    if (!current() || event.isComposing || event.defaultPrevented || event.repeat ||
        event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest?.("input,textarea,select,[contenteditable]:not([contenteditable=false])") ||
        document.querySelector("dialog[open], #study-help-panel:not([hidden])")) return;
    const key = event.key.toLowerCase();
    if (event.shiftKey && !["r", "h", "s"].includes(key)) return;
    let name;
    if (key === " " || key === "enter") {
      // Native controls must remain activatable when tabbing through the card.
      if (event.target.closest?.("button, a, summary")) return;
      name = "flip";
    } else if (key === "h" && !session.flipped) name = "hint";
    else if (key === "r") name = "audio";
    else if (key === "s") name = "star";
    else if (session.flipped && /^[1-4]$/.test(key)) name = ratings[Number(key) - 1][0];
    if (name) { event.preventDefault(); action(name); }
  }
  begin(selectBatch());
  studio.addEventListener("click", click);
  studio.addEventListener("focusout", blur);
  document.addEventListener("keydown", keydown);
  return () => {
    if (studio.contains(document.activeElement)) saveNote(document.activeElement);
    active = false;
    stopAudio();
    studio.removeEventListener("click", click);
    studio.removeEventListener("focusout", blur);
    document.removeEventListener("keydown", keydown);
  };
}
