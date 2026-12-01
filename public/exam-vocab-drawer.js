import { byId, wordMp3Url as drawerAudioUrl } from "./core-word-bank.js";
import { isDifficultWord, isHighFrequencyWord, loadExamWordIndex, wordPartOfSpeech } from "./exam-vocab-lookup.js";
import { esc, icon } from "./icons.js";
import { inNotebook } from "./review-notebook.js";
import { getState, saveReview, subscribe } from "./sync.js";
import { wordStudyRoute } from "./word-study-links.js";

export const isPaperAnswer = (index, paperKey, id, isSubmitted) =>
  Boolean(isSubmitted && index?.paperAnswers?.[paperKey]?.includes(id));

export { drawerAudioUrl };

const filters = [
  ["all", "全部", () => true],
  ["difficult", "疑难词", isDifficultWord],
  ["frequent", "真题高频", isHighFrequencyWord],
];
const savedWord = (word, review) => word.reviewKeys.some(key => review[key] && inNotebook(review[key]));
export const savedPaperWord = word => savedWord(word, getState().review);

export function savePaperWord(word, paperKey, title) {
  if (savedPaperWord(word)) return;
  // Enrol an existing dictation or lexis row without overwriting its history.
  const previous = word.reviewKeys.find(key => getState().review[key]);
  saveReview(previous || word.reviewKey, {
    savedPaperWord: paperKey,
    ...(!previous && {
      word: word.term, meaning: word.gloss, example: word.example,
      blockId: "vocab", topic: title, category: "本卷词表",
      due: new Date().toISOString(),
    }),
  });
}

export function mountExamVocabDrawer(host, { paperKey, title, isSubmitted = false, beforePlay }) {
  host.innerHTML = `<details class="ev-drawer" data-exam-vocab-drawer>
    <summary><span class="ev-symbol">${icon("book", 20)}</span>
      <span class="ev-title">本卷高频与疑难词表 <small data-vocab-count></small></span>
      <span class="ev-hint">展开预习 / 复盘</span><span class="ev-chevron">${icon("down", 16)}</span>
    </summary>
    <div class="ev-body"><div class="ev-toolbar">
      <a class="btn green ev-practice" href="#/${esc(wordStudyRoute("paper:" + paperKey))}">专项练本卷重点词 →</a>
      <a class="btn" href="#/${esc(wordStudyRoute("paper:" + paperKey, "flashcards"))}">本卷闪卡</a>
      <div class="ev-filters" role="group" aria-label="本卷词表筛选">${filters.map(([key, label]) =>
        `<button type="button" data-vocab-filter="${key}" aria-pressed="${key === "all"}">${label}</button>`).join("")}</div>
      <span class="ev-note" data-vocab-note></span>
    </div><div class="ev-grid" role="region" aria-label="${esc(title)}重点词" tabindex="0"></div>
    <p class="ev-status" role="status"></p></div></details>`;
  const drawer = host.firstElementChild;
  const grid = drawer.querySelector(".ev-grid");
  const status = drawer.querySelector(".ev-status");
  let index, words = [], activeFilter = "all", disposed = false, loading = false;
  let audio, playButton, playTicket = 0;

  function stopAudio() {
    ++playTicket;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio = null;
    }
    playButton?.setAttribute("aria-pressed", "false");
    playButton = null;
  }

  async function play(word, button) {
    const sameWord = playButton === button;
    stopAudio();
    if (sameWord) return;
    const ticket = playTicket;
    status.textContent = "";
    playButton = button;
    button.setAttribute("aria-pressed", "true");
    try {
      beforePlay?.();
      const url = await drawerAudioUrl(word);
      if (ticket !== playTicket) return;
      audio = new Audio(url);
      audio.onended = stopAudio;
      await audio.play();
    } catch {
      if (ticket !== playTicket) return;
      stopAudio();
      status.textContent = "发音暂时无法播放，请再试一次。";
    }
  }

  function card(word) {
    const id = esc(word.id), term = esc(word.term);
    const frequency = index.words[word.id]?.examCount || 0;
    const tier = word.tier === "trap" ? "熟词僻义" : isDifficultWord(word) ? "疑难词" : "";
    return `<article class="ev-card" data-vocab-card="${id}">
      <div class="ev-word"><h3 lang="en">${term}</h3>
        <button type="button" class="ev-sound" aria-label="朗读 ${term}" title="朗读发音" data-vocab-play="${id}" aria-pressed="false">${icon("headphones", 17)}</button></div>
      <p class="ev-gloss"><i>${esc(wordPartOfSpeech(word))}</i>${esc(word.gloss)}</p>
      <p class="ev-example" lang="en">${esc(word.collocation || word.example)}</p>
      <div class="ev-tags">${isPaperAnswer(index, paperKey, word.id, isSubmitted) ? '<span data-vocab-answer>本卷答案词</span>' : ""}
        ${tier ? `<span class="ev-difficulty">${tier}</span>` : ""}
        ${frequency ? `<span>真题 ${frequency} 次</span>` : ""}</div>
      <div class="ev-actions"><button type="button" data-vocab-save="${id}">加入复习本</button>
        <a href="#/words/card/${id}">去练这个词 →</a></div></article>`;
  }
  function syncSaved(state) {
    if (!drawer.open) return;
    for (const button of grid.querySelectorAll("[data-vocab-save]")) {
      const saved = savedWord(byId.get(button.dataset.vocabSave), state.review);
      if (saved === button.disabled) continue;
      button.disabled = saved;
      button.textContent = saved ? "已收复习本" : "加入复习本";
    }
  }
  function showWords() {
    if (!drawer.open || !index) return;
    const visible = words.filter(filters.find(([key]) => key === activeFilter)[2]);
    grid.innerHTML = visible.map(card).join("") || '<p class="ev-empty">本卷没有这一类重点词。</p>';
    grid.scrollTop = 0;
    syncSaved(getState());
    const marked = index.paperAnswers?.[paperKey]?.length;
    drawer.querySelector("[data-vocab-note]").textContent = marked
      ? isSubmitted ? "已标出本卷答案词" : "交卷后可查看本卷答案标签"
      : `共 ${visible.length} 词`;
  }

  async function load() {
    if (loading) return;
    loading = true;
    index = await loadExamWordIndex();
    loading = false;
    if (disposed) return;
    if (!index) {
      status.textContent = "词表暂时无法读取，折叠后展开可重试。";
      return;
    }
    words = (index.paperWords[paperKey] || []).map(id => byId.get(id)).filter(Boolean);
    // The reverse index ranks answer keys first. Alphabetise previews so their
    // position cannot identify an answer during a timed paper.
    if (!isSubmitted) words.sort((a, b) => a.term.localeCompare(b.term, "en"));
    drawer.querySelector("[data-vocab-count]").textContent = `· ${words.length} 词`;
    status.textContent = "";
    showWords();
  }

  drawer.ontoggle = () => {
    if (!drawer.open) {
      stopAudio();
      grid.replaceChildren();
      return;
    }
    if (index) showWords();
    else {
      status.textContent = "正在读取词表…";
      void load();
    }
  };
  drawer.onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.vocabFilter) {
      activeFilter = button.dataset.vocabFilter;
      for (const control of drawer.querySelectorAll("[data-vocab-filter]"))
        control.setAttribute("aria-pressed", String(control === button));
      stopAudio();
      showWords();
      return;
    }
    const word = byId.get(button.closest("[data-vocab-card]")?.dataset.vocabCard);
    if (!word) return;
    if (button.hasAttribute("data-vocab-play")) void play(word, button);
    if (button.hasAttribute("data-vocab-save")) {
      savePaperWord(word, paperKey, title);
      syncSaved(getState());
    }
  };
  const unsubscribe = subscribe(syncSaved);
  void load();
  return () => {
    disposed = true;
    unsubscribe();
    stopAudio();
    drawer.onclick = drawer.ontoggle = null;
  };
}
