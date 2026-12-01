import {
  bank,
  byId,
  topics,
  wordBankCounts,
  findTopic,
  modes,
  modeLabels,
  dimensions,
  wordStatus,
  latestReview,
  optionsFor,
  checkAnswer,
  maskedSentence,
  paperLabel,
  wordScopeIds,
  selectWords,
  wordApplications,
  sequence,
  audioUrl,
  seenLegacy,
} from "./core-word-bank.js";
import { getState, saveAttempt, saveReview } from "./sync.js";
import { accountFetch } from "./account-request.js";
import { aiResponse, aiErrorText } from "./ai-response.js";
import { esc, icon } from "./icons.js";
import { catalogueTiers, selectCatalogueWords } from "./core-word-catalog.js";
import { isDifficultWord, loadExamWordIndex, wordPartOfSpeech } from "./exam-vocab-lookup.js";
import { flashcardPracticeRoute, wordStudyRoute as routeFor } from "./word-study-links.js";
import { getWordPersonal, saveWordPersonal, starredWords } from "./wordbook.js";
import { starButton, updateStarButton, noteField } from "./wordbook-controls.js";
import { resolveFlashcard } from "./flashcard-engine.js";
import { renderWordRelations } from "./word-relations.js";
import { wordExportRow, downloadVocabularyCsv } from "./vocab-export.js";

const title = "四级夯基 → 雅思核心词汇";
const topicKinds = ["四级夯基", "词头", "学术搭配", "场景表达", "真题高频", "题目疑难"];
const examBookNotes = {
  reading: ["阅读考点", "从题干的同义替换定位原文"],
  writing: ["写作论证", "历年大作文与剑雅题干用词"],
  advanced: ["7.0–8.5 疑难", "辨析学术段落中的词义与搭配"],
  "exam-exercise-01": ["站内题库", "限时阅读与 TED 双语精读"],
  "exam-exercise-02": ["站内题库", "从听力对话与讲座中辨义"],
  "exam-exercise-03": ["站内题库", "结合长难句辨认修饰关系"],
  "exam-exercise-04": ["站内题库", "在译句与语法题中辨别用法"],
  "exam-trap-01": ["熟词僻义", "用例句辨别一词多义"],
  "exam-trap-02": ["易混词", "区分相近拼写与固定搭配"],
};
function examBookNote(topic, words) {
  if (!topic.id.startsWith("exam-")) return null;
  const section = topic.id.split("-")[1];
  if (section === "listening") {
    const answers = words.filter(w => w.tier === "answer-key").length;
    return ["剑雅听力", `其中 ${answers} 词曾用作听力答案`];
  }
  return examBookNotes[topic.id] || examBookNotes[section];
}
const bankSummary = () =>
  `${wordBankCounts.words.toLocaleString("zh-CN")} 词 / ${wordBankCounts.books} 本词书，含真题高频 ${wordBankCounts.frequent} 词、题目疑难 ${wordBankCounts.difficult} 词。`;
const day = 86400000;
const routeLink = (route, text, cls = "btn") =>
  '<a class="' + cls + '" href="#/' + esc(route) + '">' + esc(text) + "</a>";
function unfinishedRuns() {
  const { attempts, review } = getState();
  let starred;
  return Object.entries(attempts || {})
    .filter(([, a]) => {
      if (!a.coreWordRun || a.completed) return false;
      if (a.scope !== "starred") return true;
      starred ??= new Set(wordScopeIds("starred", undefined, review));
      return a.ids.every(id => starred.has(id));
    })
    .sort((a, b) => String(b[1].updatedAt).localeCompare(a[1].updatedAt));
}
const pageHead = (over, name, sub) =>
  '<header class="pageHead"><div><span class="eyebrow">' +
  esc(over) +
  "</span><h1>" +
  esc(name) +
  "</h1><p>" +
  esc(sub) +
  "</p></div></header>";
const button = (action, label, cls = "btn") =>
  '<button type="button" class="' +
  cls +
  '" data-cw="' +
  action +
  '">' +
  esc(label) +
  "</button>";
const getReview = () => getState().review || {};
const badge = (label, variant = "") => `<span class="cw-badge ${variant}">${esc(label)}</span>`;
const exportButton = (scope, label = "导出 Anki / CSV") =>
  `<button type="button" class="btn" data-word-export="${scope}">${icon("download", 15)} ${label}</button>`;
const emptyWordbook = "还没有收藏词。在词库或闪卡中点「收藏」，就能在这里一起复习。";

function sourceLinks(entry) {
  if (!entry?.refs.length) return "";
  return '<div class="cw-source-links" aria-label="题目出处">' +
    entry.refs.slice(0, 3).map(([route, label]) =>
      routeLink(route, label + " →", "cw-source-link")).join("") + "</div>";
}

function catalogueEntry(w, entry, review, showNote) {
  const personal = getWordPersonal(w, review);
  const badges = [];
  if (entry) {
    badges.push(badge(`真题 ${entry.examCount} 次`, entry.examCount ? "cw-badge-green" : ""));
    if (!entry.examCount && entry.total) badges.push(badge(`站内 ${entry.total} 次`));
  }
  if (entry?.answerCount || (!entry && w.tier === "answer-key")) {
    const listening = entry?.refs.some(([route, label]) => route.endsWith("/listening") && label.endsWith(" · 答案"));
    badges.push(badge(listening ? "听力答案词" : "真题答案词", "cw-badge-warm"));
  }
  if (isDifficultWord(w)) {
    badges.push(badge(w.topic === "exam-trap-01" ? "熟词僻义" : w.topic === "exam-trap-02" ? "易混词" : "疑难词", "cw-badge-warm"));
  }
  return `<article class="cw-entry cw-word-entry" data-word-id="${esc(w.id)}">
    <header><strong lang="en">${esc(w.term)}</strong> <i class="cw-pos">${esc(wordPartOfSpeech(w))}</i>
      <p class="cw-definition">${esc(w.gloss)}</p><small>${esc(findTopic(w.topic)?.title || w.sourceTitle)}</small>
      ${showNote && personal.note ? `<p class="cw-saved-note">${icon("pen", 13)} ${esc(personal.note)}</p>` : ""}</header>
    <section class="cw-word-context"><div class="cw-badges">${badges.join("")}</div>${sourceLinks(entry)}</section>
    <div class="cw-entry-actions">${starButton(w, personal.bookmarked)}
      ${routeLink(w.sourceRoute || "words/card/" + w.id, w.sourceRoute ? "回到原题" : "练这个词", "miniAction cw-practise")}</div></article>`;
}

function evidenceMarkup(entry) {
  if (!entry) return "";
  return `<aside class="cw-evidence"><strong>真题与题目出处</strong>
    <span>真题 ${entry.examCount} 次 · 站内题目 ${entry.total - entry.examCount} 次</span>
    ${sourceLinks(entry)}</aside>`;
}
function routeName(scope) {
  if (scope.startsWith("paper:")) return "本卷重点词专项训练";
  return (
    findTopic(scope)?.title ||
    { errors: "单词错题重练", due: "到期词复习", starred: "我的收藏词" }[scope] ||
    byId.get(scope)?.term ||
    title
  );
}
function suggestedScope() {
  const review = getReview();
  for (const kind of ["四级夯基", "词头", "真题高频", "题目疑难"]) {
    const next = topics.find((t) => t.kind === kind &&
      t.words.some((id) => !wordStatus(byId.get(id), review).attempted));
    if (next) return next.id;
  }
  return topics[0].id;
}

let flashcardStyles;
function loadFlashcardStyles() {
  return flashcardStyles ??= new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/flashcard-studio.css";
    link.dataset.flashcardStyles = "";
    link.onload = resolve;
    link.onerror = () => {
      link.remove();
      flashcardStyles = undefined;
      reject(Error("Flashcard styles unavailable"));
    };
    document.head.append(link);
  });
}

function openFlashcards(container, scope) {
  let active = true, dispose;
  const paperKey = scope.startsWith("paper:") ? scope.slice(6) : null;
  const title = paperKey !== null ? "本卷重点词" : routeName(scope);
  async function load() {
    container.innerHTML = pageHead("FLASHCARDS", title, "正在准备闪卡…");
    try {
      const [{ mountFlashcardStudio }, examIndex] = await Promise.all([
        import("./flashcard-studio.js"), paperKey !== null ? loadExamWordIndex() : undefined, loadFlashcardStyles(),
      ]);
      if (!active) return;
      if (paperKey !== null && !examIndex) throw Error("Paper vocabulary unavailable");
      const deckTitle = examIndex && Object.hasOwn(examIndex.paperWords, paperKey) ? paperLabel(paperKey) + " · 本卷重点词" : title;
      dispose = mountFlashcardStudio(container, { scope, title: deckTitle, examIndex, practiceHref: "#/" + routeFor(scope) });
    } catch {
      if (!active) return;
      container.innerHTML = pageHead("FLASHCARDS", title, "闪卡暂时无法载入。") +
        button("retry-flashcards", "重新载入", "btn green") + routeLink("words", "返回词库");
      container.querySelector("[data-cw=retry-flashcards]").onclick = load;
    }
  }
  void load();
  return () => { active = false; dispose?.(); };
}

export function mountCoreWords(
  container,
  { unit = "", view = "", mode = "", onNavigate } = {},
) {
  if (!document.querySelector("link[data-core-words]")) {
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "/core-words.css";
    style.dataset.coreWords = "";
    document.head.append(style);
  }
  const navigate = (route) => {
    if (onNavigate) onNavigate("/" + route);
    else location.hash = "#/" + route;
  };
  if (unit === "start") {
    const paused = unfinishedRuns()[0]?.[1];
    const scope = paused?.scope || suggestedScope();
    navigate(view === "flashcards" ? routeFor(scope, "flashcards")
      : paused?.flashcardPractice ? flashcardPracticeRoute(scope, paused.ids) : routeFor(scope));
    return () => {};
  }
  const pageSize = unit === "all" ? 60 : 24;
  let catalogueWords = [], visibleTopicIds = new Set(), renderedWords = 0, searchTimer;
  let active = true,
    audio = null,
    audioTicket = 0,
    query = "",
    catalogueTab = "全部",
    bookSort = "default",
    wordTier = "全部",
    wordSort = "default",
    errorFilter = "open";
  let examIndex, indexRequest;
  let paperKey = "";
  if (unit === "paper") {
    try { paperKey = decodeURIComponent(view); } catch { /* Show the unavailable-paper state. */ }
  }
  const scope = unit === "paper" ? "paper:" + paperKey : unit === "card" ? view : unit;
  if ((unit === "paper" || unit === "card" ? mode : view) === "flashcards")
    return openFlashcards(container, scope);
  const handoff = mode.startsWith("cards.") ? mode.slice("cards.".length).split(".").slice(0, 3) : null;
  const practiceRoute = handoff ? flashcardPracticeRoute(scope, handoff) : routeFor(scope);
  const backToPaper = () => Object.hasOwn(examIndex?.paperWords || {}, paperKey)
    ? routeLink(paperKey, "← 返回原卷", "miniAction") : "";
  const training =
    unit === "paper" ||
    (unit === "card" && byId.has(view)) ||
    (view === "train" &&
      (!!findTopic(unit) || ["errors", "due", "starred"].includes(unit)));
  let attemptKey,
    run,
    working = false;
  const q = (s) => container.querySelector(s);
  // Resolving the index must not replace a live input, feedback or a later question.
  function requestIndex() {
    indexRequest ??= loadExamWordIndex().then(index => {
      examIndex = index;
      if (!active) return;
      if ((unit === "all" || unit === "starred") && !training) {
        if (!index) {
          wordSort = "default";
          q("[data-word-sort]").value = wordSort;
        }
        catalogue(Math.max(pageSize, renderedWords));
      }
      else if (index) {
        for (const target of container.querySelectorAll("[data-word-evidence]")) {
          target.innerHTML = evidenceMarkup(index.words[target.dataset.wordEvidence]);
        }
        const applications = q("[data-word-applications]");
        if (applications) applications.innerHTML = applicationLinks();
      }
    });
    return indexRequest;
  }
  function wordEvidence(w) {
    if (examIndex === undefined) requestIndex();
    return `<div data-word-evidence="${esc(w.id)}">${evidenceMarkup(examIndex?.words[w.id])}</div>`;
  }
  function stop() {
    audioTicket++;
    if (audio) {
      audio.pause();
      audio = null;
    }
  }
  function persist(patch) {
    run = saveAttempt(attemptKey, { ...run, ...patch });
  }
  function start() {
    const review = getReview();
    let ids;
    if (handoff) {
      // Ratings can clear the due/error queue before the learner starts this quiz.
      const source = ["due", "errors"].includes(scope) ? null : new Set(wordScopeIds(scope, examIndex, review));
      ids = [...new Set(handoff)].filter(id => byId.has(id) && (!source || source.has(id)));
    } else ids = selectWords(scope, review, 3, examIndex);
    // Personal listening and spelling cards outside the published bank can still
    // be recalled from their own cue. Only published words have recorded audio
    // and a book of validated meaning distractors.
    const questions = sequence(handoff ? "train" : scope, ids, review)
      .filter(step => byId.has(step.id) || step.mode === "recall");
    if (!questions.length) {
      run = null;
      return;
    }
    attemptKey = "core-word-run:" + crypto.randomUUID();
    run = {
      coreWordRun: true,
      labArea: "words",
      scope,
      labRoute: practiceRoute,
      ...(handoff && { flashcardPractice: true }),
      labTitle: "词汇 · " + routeName(scope),
      startedAt: new Date().toISOString(),
      seed: Math.floor(Math.random() * 101),
      ids,
      questions,
      index: 0,
      answers: {},
      typed: "",
      plays: 0,
      completed: false,
    };
    persist({});
  }
  function home() {
    const review = getReview(),
      paused = unfinishedRuns()[0],
      due = selectWords("due", review, bank.length).length,
      errors = selectWords("errors", review, bank.length).length;
    const next = paused ? paused[1].scope : suggestedScope();
    container.innerHTML =
      pageHead(
        "VOCABULARY STUDIO",
        title,
        bankSummary(),
      ) +
      '<div class="cw-home"><section class="panel panelBody cw-feature"><span class="eyebrow">每组最多 3 个词</span><h2>' +
      esc(routeName(next)) +
      "</h2><p>" +
      (paused
        ? "上次停在第 " + (paused[1].index + 1) + " 项，继续时保留刚才的作答。"
        : "读句辨义，遮住英文主动回忆，再听录音拼出同一组词。") +
      '</p><div class="cw-feature-actions">' +
      routeLink(
        "words/start",
        paused ? "继续上次练词" : "开始练词",
        "btn green",
      ) +
      routeLink(routeFor(next, "flashcards"), "沉浸闪卡") +
      '</div></section><div class="cw-shortcuts"><a class="panel panelBody" href="#/words/errors">' +
      icon("review", 19) +
      "<b>单词错题本</b><small>待订正 " +
      errors +
      ' 词</small></a><a class="panel panelBody" href="#/words/due/train">' +
      icon("clock", 19) +
      "<b>到期复习</b><small>今天到期 " +
      due +
      ' 词</small></a><section class="panel panelBody cw-starred-shortcut"><h3>' +
      routeLink("words/starred", "我的收藏词 (" + starredWords(review).length + " 词)", "cw-starred-title") +
      '</h3><div class="cw-wordbook-actions">' + routeLink("words/starred/flashcards", "刷收藏词闪卡", "miniAction") +
      exportButton("starred", "导出收藏 CSV") + '</div></section></div></div>' +
      '<section class="panel panelBody cw-topics"><div class="sectionRow"><h2 class="cardTitle">按话题练词</h2><div class="cw-wordbook-actions">' +
      exportButton("topics") +
      routeLink("words/all", "查找全部词条", "miniAction") +
      '</div></div><div class="cw-filters"><div class="cw-tabs" role="group" aria-label="词书分类">' +
      ["全部", ...topicKinds]
        .map(
          (t) =>
            '<button type="button" class="pill" data-category="' +
            t +
            '">' +
            t +
            "</button>",
        )
        .join("") +
      '</div><div class="cw-book-controls"><label class="cw-search">查找词书<input type="search" data-topic-search placeholder="话题、英文词条或中文释义"></label>' +
      '<label class="cw-search">词书排序<select data-book-sort><option value="default">默认话题顺序</option>' +
      '<option value="largest">按词数从多到少</option><option value="smallest">按词数从少到多</option></select></label></div></div>' +
      '<p class="pageNote" role="status" data-topic-count></p><div data-topic-results></div></section>';
    showTopics();
  }
  function showTopics() {
    const review = getReview(),
      needle = query.trim().toLowerCase();
    for (const b of container.querySelectorAll("[data-category]")) {
      const selected = b.dataset.category === catalogueTab;
      b.classList.toggle("active", selected);
      b.setAttribute("aria-pressed", String(selected));
    }
    let count = 0;
    let foundation = "";
    const ielts = [];
    visibleTopicIds = new Set();
    const sortAcrossCategories = catalogueTab === "全部" && bookSort !== "default";
    const combined = [];
    const bySize = (a, b) => bookSort === "smallest" ? a.size - b.size : b.size - a.size;
    const grid = cards => '<div class="cw-grid">' + cards.map(card => card.html).join("") + "</div>";
    for (const kind of topicKinds) {
      if (catalogueTab !== "全部" && kind !== catalogueTab) continue;
      const cards = [];
      const visibleWords = new Set();
      for (const t of topics.filter(topic => topic.kind === kind)) {
        const words = t.words.map((id) => byId.get(id));
        const matches = needle
          ? words.filter((w) => w.term.toLowerCase().includes(needle) || w.gloss.includes(needle))
          : [];
        const note = examBookNote(t, words);
        const topicMatch = [t.id, t.title, kind, t.focus, ...(note || [])].some((s) => s.toLowerCase().includes(needle));
        if (!topicMatch && !matches.length) continue;
        for (const word of topicMatch ? words : matches) visibleTopicIds.add(word.id);
        for (const id of t.words) visibleWords.add(id);
        const preview = (matches.length ? matches : words)
          .slice(0, 3)
          .map((w) => w.term)
          .join(" · ");
        const done = words.filter((w) => wordStatus(w, review).attempted).length;
        const label = note?.[0] || (sortAcrossCategories ? kind : "");
        const html =
          `<div class="cw-book-wrap"><a class="cw-topic cw-book" href="#/${routeFor(t.id)}">` +
          (label ? badge(label, kind === "题目疑难" ? "cw-badge-warm" : "cw-badge-green") : "") +
          `<b>${esc(t.title)}</b>` +
          (note ? `<small class="cw-book-note">${esc(note[1])}</small>` : "") +
          `<span lang="en">${esc(preview)}</span>` +
          `<div class="cw-book-stats"><span class="cw-book-size">${words.length} 词</span><small>${done} / ${words.length} 已练 →</small></div>` +
          (note ? `<progress aria-label="练词进度" value="${done}" max="${words.length}"></progress>` : "") + "</a>" +
          `<a class="cw-book-flash" href="#/${routeFor(t.id, "flashcards")}" aria-label="${esc(t.title)} · 闪卡">闪卡</a></div>`;
        cards.push({ size: words.length, html });
      }
      if (cards.length) {
        count += cards.length;
        if (sortAcrossCategories) {
          combined.push(...cards);
          continue;
        }
        if (bookSort !== "default") cards.sort(bySize);
        const section = `<section class="cw-group"><h3>${kind}<small> · ${cards.length} 本 · ${visibleWords.size} 词</small></h3>` +
          grid(cards) + "</section>";
        if (kind === "四级夯基") foundation = section;
        else ielts.push(section);
      }
    }
    q("[data-topic-count]").textContent = count
      ? "共 " + count + " 本词书" + (count === topics.length ? " · " + bank.length + " 个独立词条" : "")
      : "没有匹配的词书。试试其他关键词，或切换到全部分类。";
    q("[data-topic-results]").innerHTML = sortAcrossCategories ? grid(combined.sort(bySize)) : foundation + (ielts.length
      ? '<section class="cw-group"><h2 class="cardTitle">雅思核心词汇</h2>' + ielts.join("") + "</section>"
      : "");
  }
  function errorEntry(w, s) {
    const r = latestReview(w, getReview()),
      failure = s.core?.lastMiss;
    return (
      '<article class="cw-entry"><div><strong lang="en">' +
      esc(w.term) +
      "</strong><span>" +
      esc(w.gloss) +
      "</span><small>" +
      esc(
        s.open.length
          ? "待订正 · " + s.open.map((m) => modeLabels[m]).join("、")
          : "已订正",
      ) +
      "</small></div><p>" +
      esc(
        failure
          ? "上次错答　" + (failure.input || "未想起") + "　·　" + failure.label
          : r.lastDictation || r.category || "课程复习记录",
      ) +
      "</p>" +
      '<div class="cw-entry-actions">' + starButton(w, getWordPersonal(w).bookmarked) +
      routeLink("words/card/" + w.id, "单独重练", "miniAction") + "</div>" +
      "</article>"
    );
  }
  function appendWords(count = pageSize) {
    const review = getReview();
    const page = catalogueWords.slice(renderedWords, renderedWords + count);
    const cards = page.map(w => unit === "errors"
      ? errorEntry(w, wordStatus(w, review))
      : catalogueEntry(w, examIndex?.words[w.id], review, unit === "starred")).join("");
    renderedWords += page.length;
    const remaining = catalogueWords.length - renderedWords;
    q("[data-cw=more]")?.remove();
    q("[data-list]").insertAdjacentHTML("beforeend", cards + (remaining
      ? button("more", unit === "errors" ? "再显示 24 条" : `加载更多词条（剩余 ${remaining} 词）`)
      : ""));
  }
  function filteredCatalogue(review) {
    const eligible = selectCatalogueWords({ query, tier: wordTier, sort: wordSort, index: examIndex,
      source: unit === "starred" ? starredWords(review) : bank });
    if (unit === "errors")
      return eligible.filter(w => {
        const s = wordStatus(w, review);
        return errorFilter === "past" ? s.ever && !s.open.length : s.open.length;
      });
    return eligible;
  }
  function catalogue(count = pageSize) {
    clearTimeout(searchTimer);
    const errors = unit === "errors", review = getReview(), eligible = filteredCatalogue(review);
    if (!errors) {
      for (const item of container.querySelectorAll("[data-word-tier]")) {
        const selected = item.dataset.wordTier === wordTier;
        item.classList.toggle("active", selected);
        item.setAttribute("aria-pressed", String(selected));
      }
      q("[data-word-sort]").disabled = examIndex === null;
    }
    catalogueWords = eligible;
    renderedWords = 0;
    const results = q("[data-list]");
    results.innerHTML =
      `<p class="pageNote cw-count" role="status">共 ${eligible.length} 条` +
      (errors || examIndex ? "" : examIndex === null
        ? " · 出处索引暂未载入，已展示核心词库。"
        : " · 正在读取真题出处…") + "</p>" +
      (eligible.length ? "" :
        "<p>" +
          esc(
            errors
              ? errorFilter === "open"
                ? "目前没有待订正的单词。答错后，这里会保留错因与复习入口。"
                : "目前没有已订正的历史错词。"
              : unit === "starred" && !starredWords(review).length ? emptyWordbook : "试试另一组中文或英文关键词。",
          ) +
          "</p>");
    appendWords(count);
  }
  function openCatalogue() {
    const errors = unit === "errors";
    container.innerHTML =
      pageHead(
        "WORD BANK",
        errors ? "单词错题本" : unit === "starred" ? "我的收藏词" : "词库检索",
        errors
          ? "这里汇总词汇训练、听写和课程里可识别的词汇错误。"
          : unit === "starred" ? "回顾收藏的词条和自己的笔记。" : bankSummary(),
      ) +
      '<div class="cw-bar">' +
      routeLink("words", "← 核心词汇", "miniAction") +
      (errors
        ? routeLink("words/errors/train", "开始重练待订正词", "btn green") + routeLink("words/errors/flashcards", "用闪卡复习错词")
        : unit === "starred" ? routeLink("words/starred/flashcards", "刷收藏词闪卡", "btn green") +
          routeLink("words/starred/train", "练习收藏词") : "") +
      exportButton("catalogue") +
      '</div><section class="panel panelBody' + (errors ? "" : " cw-catalogue") + '">' +
      (errors
        ? '<div class="cw-tabs">' +
          ["open", "past"]
            .map(
              (t) =>
                '<button class="pill ' +
                (errorFilter === t ? "active" : "") +
                '" data-filter="' +
                t +
                '">' +
                (t === "open" ? "待订正" : "已订正记录") +
                "</button>",
            )
            .join("") +
          "</div>"
        : '<div class="cw-catalogue-controls"><div class="cw-tabs" role="group" aria-label="词条分层">' +
          catalogueTiers.map(tier => `<button type="button" class="pill" data-word-tier="${tier}">${tier}</button>`).join("") +
          '</div><div class="cw-query-row">') +
      '<label class="cw-search">查找词条<input type="search" placeholder="英文或中文" data-search value="' +
      esc(query) +
      '"></label>' +
      (errors ? "" : '<label class="cw-search">排序<select data-word-sort>' +
        '<option value="default">默认顺序</option><option value="frequency">按真题频次从高到低</option></select></label></div></div>') +
      '<div data-list></div></section>';
    catalogue();
    if (!errors) requestIndex();
  }
  function applicationLinks() {
    const links = wordApplications(run.ids.filter(id => byId.has(id)), examIndex, paperKey);
    if (!links.length) return '<p class="pageNote">本组词暂未收录对应的题目出处。</p>';
    return '<h3>趁热打铁 · 在真实题目中检验刚背的词</h3><div class="cw-application-list">' +
      links.map(({route, label, terms, direct}) => '<a href="#/' + esc(route) + '"><b>' + esc(label) +
        ' →</b><small>' + (direct ? '本组词' : '关联词') + ' · ' + esc(terms.join(" / ")) + '</small></a>').join("") + "</div>";
  }
  function trainingPanel() {
    if (!run) {
      container.innerHTML =
        pageHead(
          "WORD PRACTICE",
          routeName(scope),
          unit === "paper" ? examIndex ? "没有找到这份试卷的重点词。" : "词表暂时无法读取，请重试。"
            : scope === "due"
            ? "当前没有到期词条。新练的词会按实际作答时间加入复习。"
            : scope === "starred" ? emptyWordbook
            : "目前没有待订正的词条。",
        ) + (unit === "paper" && !examIndex ? button("retry-paper", "重新载入词表") : "") +
        routeLink("words", "选择一个话题", "btn green");
      return;
    }
    if (run.completed) {
      container.innerHTML =
        pageHead("WORD PRACTICE", "本组完成", routeName(scope)) +
        '<section class="panel panelBody cw-result cw-complete"><span class="eyebrow">首次作答</span><h2>' +
        run.correct +
        " / " +
        run.graded +
        '</h2><div class="cw-tabs">' +
        modes
          .map((m) => {
            const entries = Object.values(run.answers).filter(
              (a) => a.mode === m,
            );
            return entries.length
              ? '<span class="pill">' +
                  modeLabels[m] +
                  " " +
                  entries.filter((a) => a.right).length +
                  "/" +
                  entries.length +
                  "</span>"
              : "";
          })
          .join("") +
        "</div>" +
        run.ids
          .map((id) => {
            const w = resolveFlashcard(id, getReview());
            return "<p><b>" + esc(w.term) + "</b>　" + esc(w.gloss) + "</p>" + wordEvidence(w);
          })
          .join("") +
        '<div class="cw-bar">' +
        button("another", "再练一组", "btn green") +
        backToPaper() +
        routeLink("words/errors", "查看单词错题本") +
        routeLink("words", "全部话题", "miniAction") +
        '</div><section class="cw-applications" aria-label="学以致用" data-word-applications>' + applicationLinks() + "</section></section>";
      return;
    }
    const step = run.questions[run.index],
      w = resolveFlashcard(step.id, getReview()),
      a = run.answers[run.index],
      m = step.mode;
    let field = "";
    if (m === "meaning")
      field =
        '<p lang="en" class="cw-example">' +
        esc(w.example) +
        '</p><p>句中 <b lang="en">' +
        esc(w.term) +
        '</b> 表示什么意思？</p>' +
        (a ? "" : button("listen", "▶ 听发音")) +
        '<div class="cw-choices">' +
        optionsFor(w, run.seed)
          .map(
            (o) =>
              '<button type="button" data-answer="' +
              esc(o) +
              '" ' +
              (a ? "disabled" : "") +
              ' class="' +
              (a && o === w.gloss ? "matched" : "") +
              '">' +
              esc(o) +
              "</button>",
          )
          .join("") +
        "</div>";
    else {
      field =
        m === "audio"
          ? "<p>听录音，输入你听到的英文单词或搭配。</p>" +
            button(
              "listen",
              run.plays
                ? "▶ 再听一次（已播 " + run.plays + " 次）"
                : "▶ 播放录音",
            )
          : '<p class="cw-gloss">' +
            esc(w.gloss) +
            "</p>" +
            (maskedSentence(w)
              ? '<p lang="en" class="cw-example">' +
                esc(maskedSentence(w)) +
                "</p>"
              : "") +
            '<p class="pageNote">写出本组学习的英文表达。</p>';
      field +=
        '<form data-form><label class="cw-search">你的答案<input data-typed lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" value="' +
        esc(a ? a.input : run.typed || "") +
        '" ' +
        (a ? "readonly" : "") +
        "></label>" +
        (a
          ? ""
          : '<div class="cw-bar"><button type="submit" class="btn green">核对答案</button>' +
            button(
              "skip",
              m === "audio" ? "没听出来" : "没想起来",
              "miniAction",
            ) +
            "</div>") +
        "</form>";
    }
    const guide = w.nuance || w.collocation || w.example;
    const feedback = a
      ? '<section class="readFeedback ' +
        (a.right ? "correct" : "") +
        '"><strong>' +
        esc(a.right ? "答对了" : "需要订正 · " + a.label) +
        "</strong><p>你的答案　" +
        esc(a.input || "未答出") +
        '<br>目标表达　<b lang="en">' +
        esc(w.term) +
        "</b>　" +
        esc(w.pos || "") +
        " " +
        esc(w.gloss) +
        "</p><p>" +
        esc(guide) +
        "</p>" +
        (guide !== w.example ? '<p lang="en">' + esc(w.example) + "</p>" : "") +
        wordEvidence(w) +
        '<div class="cw-bar">' +
        button(
          "next",
          run.index === run.questions.length - 1 ? "看本组结果" : "下一题 →",
          "btn green",
        ) +
        (byId.has(w.id) ? button("listen", "▶ 听发音") : "") +
        button("coach", "AI 讲解这个词", "miniAction") +
        '</div><p class="cw-ai" data-coach aria-live="polite"></p></section>'
      : "";
    const personal = getWordPersonal(w);
    const revealed = m === "meaning" || a;
    const references = noteField(w, personal.note) + renderWordRelations(w);
    const tools = '<section class="cw-word-tools">' + starButton(
      revealed ? w : { id: w.id, term: "当前词" }, personal.bookmarked,
    ) + (revealed ? references : "<details><summary>查看助记笔记与关联词</summary>" + references + "</details>") + "</section>";
    container.innerHTML =
      '<div class="cw-bar">' +
      backToPaper() +
      routeLink("words", "← 核心词汇", "miniAction") +
      routeLink(routeFor(scope, "flashcards"), "沉浸闪卡", "miniAction") +
      routeLink("words/errors", "单词错题本", "miniAction") +
      (findTopic(scope) || unit === "paper" ? exportButton("topic") : "") +
      "</div>" +
      pageHead(
        "WORD PRACTICE",
        modeLabels[m],
        (unit === "card" && !a && m !== "meaning" ? "单卡练词" : routeName(scope)) +
          " · 第 " +
          (run.index + 1) +
          " / " +
          run.questions.length +
          " 项",
      ) +
      '<section class="panel panelBody cw-question">' +
      field +
      feedback +
      tools +
      '<p data-notice role="status" class="pageNote"></p></section>';
  }
  function submit(answer) {
    if (working || run.answers[run.index]) return;
    const { id, mode } = run.questions[run.index],
      w = resolveFlashcard(id, getReview());
    if (mode === "audio" && !run.plays) {
      q("[data-notice]").textContent = "请先播放这道题的录音。";
      return;
    }
    working = true;
    try {
      const { right, label } = checkAnswer(w, mode, answer, run.plays),
        at = new Date().toISOString(),
        event = attemptKey + ":" + run.index;
      const review = getReview(),
        key = w.reviewKey,
        prev = review[key] || {},
        s = wordStatus(w, review),
        c = s.core || {},
        open = new Set(s.open);
      const lastMiss = right ? c.lastMiss : { at, mode, input: answer, label };
      if (right) open.delete(mode);
      else open.add(mode);
      const misses = (c.misses || Number(s.ever)) + (right ? 0 : 1),
        streak = right && !open.size ? Math.min(6, (c.streak || 0) + 1) : 0;
      const due = new Date(
        Date.now() +
          (open.size ? 10 * 60000 : day * [1, 1, 3, 7, 14, 21, 30][streak]),
      ).toISOString();
      const result = {
        id,
        mode,
        input: answer,
        right,
        label,
        plays: run.plays,
        at,
      };
      const patch = {
        word: w.term,
        meaning: w.gloss,
        example: w.example,
        blockId: "vocab",
        due,
        tiers: {
          ...prev.tiers,
          [dimensions[mode]]: right ? "practised" : "learning",
        },
        corePractice: {
          at,
          event,
          total: (c.total || 0) + 1,
          misses,
          open: [...open],
          lastMiss,
          streak,
          skills: { ...c.skills, [mode]: { right, at } },
        },
        ...(!right && byId.has(id)
          ? {
              labRoute: "words/card/" + id,
              labQuestion: null,
              labAttempt: null,
              labTitle: w.term,
              category: label,
            }
          : {}),
      };
      patch.corePractice.seenLegacy = seenLegacy(w, review, key, {
        ...prev,
        ...patch,
      });
      saveReview(key, patch);
      persist({
        answers: { ...run.answers, [run.index]: result },
        typed: answer,
      });
      trainingPanel();
    } finally {
      working = false;
    }
  }
  async function play() {
    const { id, mode } = run.questions[run.index];
    stop();
    const t = audioTicket;
    try {
      const url = await audioUrl(byId.get(id));
      if (!active || t !== audioTicket) return;
      audio = new Audio(url);
      await audio.play();
      if (active && t === audioTicket && mode === "audio" && !run.answers[run.index]) {
        persist({ plays: (run.plays || 0) + 1 });
        const b = q("[data-cw=listen]");
        if (b) b.textContent = "▶ 再听一次（已播 " + run.plays + " 次）";
      }
    } catch {
      if (active && t === audioTicket)
        q("[data-notice]").textContent = "录音暂时未能播放，请重试。";
    }
  }
  async function coach(b) {
    const feedback = q("[data-coach]"),
      a = run.answers[run.index];
    if (!feedback || !a) return;
    const w = resolveFlashcard(a.id, getReview());
    b.disabled = true;
    feedback.textContent = "正在获取讲解…";
    try {
      const data = await aiResponse(
        await accountFetch("/api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "vocabulary",
            input: a.input || "我没想起这个词。",
            context:
              "Target: " +
              w.term +
              " (" +
              w.gloss +
              "). Exercise: " +
              modeLabels[a.mode] +
              ". Sentence: " +
              w.example +
              ". Learner outcome: " +
              a.label +
              ". Explain this word and give one new practice question.",
          }),
        }),
      );
      feedback.textContent = data.text || "服务商返回空内容，请重试。";
    } catch (e) {
      feedback.textContent = aiErrorText(e);
    } finally {
      b.disabled = false;
    }
  }
  function exportWords(kind) {
    const review = getReview();
    let words, name;
    if (kind === "catalogue") {
      words = filteredCatalogue(review);
      name = unit === "starred" ? "我的收藏词" : "词库检索";
    } else if (kind === "starred") {
      words = starredWords(review);
      name = "我的收藏词";
    } else if (kind === "topics") {
      words = [...visibleTopicIds].map(id => byId.get(id));
      name = catalogueTab === "全部" ? "雅思词库" : catalogueTab;
    } else {
      words = wordScopeIds(scope, examIndex).map(id => byId.get(id));
      name = unit === "paper" ? paperLabel(paperKey) : routeName(scope);
    }
    const rows = words.map(w => wordExportRow(
      { ...w, pos: wordPartOfSpeech(w) }, getWordPersonal(w, review).note,
      kind === "topic" ? name : findTopic(w.topic)?.title || w.sourceTitle,
    ));
    downloadVocabularyCsv(rows, name);
  }
  function saveNote(input) {
    if (!input?.matches("[data-word-note]") || input.value === input.defaultValue) return;
    const word = resolveFlashcard(input.dataset.wordNote, getReview());
    if (word) {
      saveWordPersonal(word, { note: input.value });
      input.defaultValue = input.value;
    }
  }
  function blur(e) { saveNote(e.target); }
  function keydown(e) {
    if (e.key === "Enter" && !e.isComposing && e.target.matches("[data-word-note]")) {
      e.preventDefault();
      e.target.blur();
    }
  }
  function click(e) {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.wordExport) {
      exportWords(b.dataset.wordExport);
      return;
    }
    if (b.dataset.wordStar) {
      const word = resolveFlashcard(b.dataset.wordStar, getReview());
      const { bookmarked } = saveWordPersonal(word, { bookmarked: !getWordPersonal(word).bookmarked });
      if (unit === "starred" && !training) catalogue(Math.max(pageSize, renderedWords));
      else updateStarButton(b, bookmarked);
      return;
    }
    if (b.dataset.category) {
      catalogueTab = b.dataset.category;
      showTopics();
      return;
    }
    if (b.dataset.wordTier) {
      wordTier = b.dataset.wordTier;
      catalogue();
      return;
    }
    if (b.dataset.filter) {
      errorFilter = b.dataset.filter;
      openCatalogue();
      return;
    }
    if (b.dataset.answer !== undefined) {
      submit(b.dataset.answer);
      return;
    }
    switch (b.dataset.cw) {
      case "retry-paper":
        indexRequest = undefined;
        void enterPaperPractice();
        break;
      case "more":
        appendWords();
        break;
      case "listen":
        void play();
        break;
      case "coach":
        void coach(b);
        break;
      case "skip":
        submit("");
        break;
      case "next": {
        stop();
        if (!run.answers[run.index]) break;
        if (run.index + 1 === run.questions.length) {
          persist({
            completed: true,
            completedAt: new Date().toISOString(),
            correct: Object.values(run.answers).filter((x) => x.right).length,
            graded: run.questions.length,
          });
        } else persist({ index: run.index + 1, plays: 0, typed: "" });
        trainingPanel();
        break;
      }
      case "another":
        stop();
        start();
        trainingPanel();
        break;
    }
  }
  function typing(e) {
    if (e.target.matches("[data-topic-search]")) {
      query = e.target.value;
      showTopics();
    } else if (e.target.matches("[data-search]")) {
      query = e.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(catalogue, 120);
    } else if (e.target.matches("[data-typed]") && !run.answers[run.index])
      persist({ typed: e.target.value });
  }
  function form(e) {
    if (!e.target.matches("[data-form]")) return;
    e.preventDefault();
    if (!run.typed?.trim()) {
      q("[data-notice]").textContent = "先输入英文，或选择下方的未答出按钮。";
      return;
    }
    submit(run.typed.trim());
  }
  function change(e) {
    if (e.target.matches("[data-book-sort]")) {
      bookSort = e.target.value;
      showTopics();
      return;
    }
    if (e.target.matches("[data-word-sort]")) {
      wordSort = e.target.value;
      catalogue();
    }
  }
  container.addEventListener("input", typing);
  container.addEventListener("change", change);
  container.addEventListener("click", click);
  container.addEventListener("submit", form);
  container.addEventListener("focusout", blur);
  container.addEventListener("keydown", keydown);
  function enterTraining() {
    const item = unfinishedRuns().find(([, r]) => r.scope === scope &&
      (handoff ? r.labRoute === practiceRoute : !r.flashcardPractice));
    if (item) [attemptKey, run] = item;
    else start();
    trainingPanel();
  }
  async function enterPaperPractice() {
    container.innerHTML = pageHead("WORD PRACTICE", routeName(scope), "正在读取本卷重点词…");
    await requestIndex();
    if (active) enterTraining();
  }
  if (unit === "paper") {
    void enterPaperPractice();
  } else if (training) {
    enterTraining();
  } else if (["errors", "all", "starred"].includes(unit)) openCatalogue();
  else home();
  return () => {
    if (container.contains(document.activeElement)) saveNote(document.activeElement);
    active = false;
    clearTimeout(searchTimer);
    stop();
    container.removeEventListener("input", typing);
    container.removeEventListener("change", change);
    container.removeEventListener("click", click);
    container.removeEventListener("submit", form);
    container.removeEventListener("focusout", blur);
    container.removeEventListener("keydown", keydown);
  };
}
