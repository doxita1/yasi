import { renderStudyLinks, vocabLensToggle, mountVocabLens } from "./study-links.js";
import { aiResponse, aiErrorText, renderAIResponse, renderFeedback } from "./ai-response.js";
import {
  readingSets,
  readingsForTrack,
  readingFormatTags,
  readingCatalogueProgress,
  readingIdForAttempt,
} from "./reading-lab.js";
import { esc, icon } from "./icons.js";
import { getState, saveAttempt, saveReview } from "./sync.js";
import { cleanAnswer } from "./mock-format.js";
import { accountFetch } from "./account-request.js";
import { mountTedReadingStudy, tedReadingInfo } from "./reading-ted-room.js";
import { mountExamVocabDrawer } from "./exam-vocab-drawer.js";

const allQuestions = (set) =>
  set.groups.flatMap((g) => g.questions.map((q) => ({ ...q, group: g })));
const secondsText = (n) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
const wordCount = (v) =>
  String(v || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
const timestamp = () => new Date().toISOString();
const recordList = (set) =>
  Object.entries(getState().attempts)
    .filter(([, a]) => readingIdForAttempt(a) === set.id)
    .sort((a, b) => String(b[1].startedAt).localeCompare(a[1].startedAt));
function maxWords(group) {
  if (group.maxWords) return group.maxWords;
  const label = group.instruction.toUpperCase();
  return /ONE WORD/.test(label)
    ? 1
    : /TWO WORDS/.test(label)
      ? 2
      : /THREE WORDS/.test(label)
        ? 3
        : Infinity;
}
export function evaluateReading(question, value) {
  const learner = cleanAnswer(value);
  if (!learner) return { correct: false, reason: "未作答" };
  if (
    question.group.type === "text" &&
    wordCount(String(value).replace(/\s*-\s*/g, "-")) > maxWords(question.group)
  )
    return { correct: false, reason: "超过题目限定词数" };
  const correct = [question.answer, ...(question.alternatives || [])].some(
    (v) => cleanAnswer(v) === learner,
  );
  return {
    correct,
    reason: correct
      ? "答对"
      : question.group.type === "text"
        ? "选词或拼写需要复查"
        : "判断与原文证据不一致",
  };
}
function marked(text, parts, evidence) {
  const ranges = parts
    .flatMap((part) => {
      const start = text.indexOf(part);
      return part && start >= 0 ? [[start, start + part.length]] : [];
    })
    .sort((a, b) => a[0] - b[0]);
  function withNotes(from, to) {
    let cursor = from, html = "";
    for (const [start, end] of ranges) {
      const left = Math.max(cursor, start), right = Math.min(to, end);
      if (left >= right) continue;
      html += esc(text.slice(cursor, left)) +
        "<mark>" + esc(text.slice(left, right)) + "</mark>";
      cursor = right;
    }
    return html + esc(text.slice(cursor, to));
  }
  const start = evidence ? text.indexOf(evidence) : -1;
  if (start === -1) return withNotes(0, text.length);
  // A learner's earlier markings may cover part or all of this sentence.
  return withNotes(0, start) +
    '<mark id="reading-evidence" tabindex="-1">' + esc(evidence) + "</mark>" +
    withNotes(start + evidence.length, text.length);
}

function readingCard(set, { latest, scored }) {
  const total = allQuestions(set).length;
  const state = latest?.completed ? "completed" : latest ? "active" : "new";
  const [status, action] = {
    completed: ["已完成", "看解析"],
    active: ["进行中", "继续作答"],
    new: ["未开始", "开始练习"],
  }[state];
  return `<a class="panel paperCard readingCard" href="#/reading/${esc(set.id)}">
    <div class="sectionRow">${set.ted ? '<span class="tedReadBadge">TED 深度精读</span>' : `<span class="roundNum">${set.track === "general" ? "GENERAL TRAINING" : "ACADEMIC READING"}</span>`}
      <span class="practiceStatus" data-state="${state}">${status}</span></div>
    <h2 lang="en">${esc(set.title)}</h2><p>${esc(set.subtitle)}</p>
    ${set.ted ? `<div class="tedReadByline"><strong lang="en">${esc(set.ted.speaker)}</strong><span>${esc(set.ted.topic)}</span></div>` : ""}
    <div class="readingCardMeta"><span class="tedReadLevel">${esc(set.difficulty)}</span><span>${set.wordCount} 词</span></div>
    <div class="readingTypes">${readingFormatTags(set).map((tag) => `<span>${esc(tag)}</span>`).join("")}</div>
    <div class="readingCardFoot"><span class="mutedRow">${set.minutes} 分钟 · ${total} 题</span>
      ${scored ? `<span class="readingScore">最近得分 <b>${scored.correct} / ${scored.total ?? scored.graded ?? total}</b></span>` : ""}
      <b class="readingAction">${action} →</b></div></a>`;
}

const readingFilters = {
  all: "全部", deep: "原创深度长文", ted: "TED 深度精读", academic: "Academic 全部", general: "General G 类",
};
const normalizeSearch = text => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();

function mountReadingCatalogue(container, track) {
  const searchLabel = "搜索标题、讲者、话题或题型";
  let progress = readingCatalogueProgress(getState().attempts);
  const minutes = readingSets.map(set => set.minutes);
  const deep = readingsForTrack("deep");
  const general = readingsForTrack("general").sort((a, b) => a.minutes - b.minutes);
  const challenges = deep.filter(set => set.difficulty !== "雅思 6.5").sort((a, b) => b.minutes - a.minutes);
  const shelves = [deep.filter(set => set.difficulty === "雅思 6.5"), general, challenges, readingsForTrack("ted")];
  const browseOrder = Array.from({ length: Math.max(...shelves.map(shelf => shelf.length)) },
    (_, index) => shelves.map(shelf => shelf[index]).filter(Boolean)).flat();
  const searchText = new Map(readingSets.map(set => [set, normalizeSearch([
    set.id, set.title, set.subtitle, set.ted?.speaker, set.ted?.talkTitle, set.ted?.zhTitle,
    set.ted?.topic, set.difficulty, ...readingFormatTags(set), ...set.groups.map(g => g.title),
  ].join(" "))]));
  container.innerHTML = `<header class="pageHead"><div><span class="eyebrow">IELTS READING</span>
    <h1>阅读训练</h1><p>整篇限时作答。交卷后可逐题对照同义替换与原文证据。</p></div></header>
    <section class="readingProgress" aria-label="阅读进度">
      <div><strong data-reading-completed></strong><span data-reading-accuracy></span></div>
      <progress max="${readingSets.length}" aria-label="已完成阅读篇数"></progress>
      <p>覆盖 ${readingsForTrack("deep").length} 篇深度长文 / ${readingsForTrack("ted").length} 篇 TED / ${readingsForTrack("general").length} 篇 G 类<span>每篇 ${Math.min(...minutes)}–${Math.max(...minutes)} 分钟</span></p>
    </section>
    <div class="readingBrowse"><div class="filters" role="group" aria-label="阅读方向">${Object.entries(readingFilters)
      .map(([key, label]) => `<button class="pill" data-filter="${key}">${label} · <span data-count></span></button>`)
      .join("")}</div><label class="readingSearch">${icon("search", 17)}
      <input type="search" data-reading-search aria-label="${searchLabel}" placeholder="${searchLabel}">
    </label></div><div class="weeksGrid readingGrid" data-reading-cards></div>
    <p data-search-empty role="status" hidden>没有符合条件的文章，请更换关键词或筛选方向。</p>`;
  const input = container.querySelector("[data-reading-search]");
  const cards = container.querySelector("[data-reading-cards]");
  const empty = container.querySelector("[data-search-empty]");
  function renderProgress() {
    container.querySelector("[data-reading-completed]").textContent = `已完成 ${progress.completed} / ${readingSets.length} 篇`;
    container.querySelector("[data-reading-accuracy]").textContent = "平均正确率 " +
      (progress.accuracy === null ? "—" : progress.accuracy + "%");
    container.querySelector(".readingProgress progress").value = progress.completed;
  }
  function render() {
    const terms = normalizeSearch(input.value).split(/\s+/).filter(Boolean);
    const matching = new Set(readingSets.filter(set => terms.every(term => searchText.get(set).includes(term))));
    for (const button of container.querySelectorAll("[data-filter]")) {
      const key = button.dataset.filter;
      const matches = (key === "all" ? browseOrder : readingsForTrack(key)).filter(set => matching.has(set));
      button.querySelector("[data-count]").textContent = matches.length;
      const selected = key === track;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
      if (selected) {
        cards.innerHTML = matches.map(set => readingCard(set, progress.bySet.get(set.id))).join("");
        empty.hidden = matches.length > 0;
      }
    }
  }
  function filter(event) {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    track = button.dataset.filter;
    render();
  }
  function refreshProgress() {
    const focused = cards.contains(document.activeElement) ? document.activeElement.getAttribute("href") : null;
    progress = readingCatalogueProgress(getState().attempts);
    renderProgress();
    render();
    if (focused) Array.from(cards.querySelectorAll("a")).find(a => a.getAttribute("href") === focused)?.focus({ preventScroll: true });
  }
  renderProgress();
  render();
  input.addEventListener("input", render);
  container.addEventListener("click", filter);
  window.addEventListener("remotesync", refreshProgress);
  return () => {
    input.removeEventListener("input", render);
    container.removeEventListener("click", filter);
    window.removeEventListener("remotesync", refreshProgress);
  };
}

export function firstReading(track) {
  const filtered = readingsForTrack(track === "general" ? "general" : "academic");
  return (
    filtered.find((s) => !recordList(s).some(([, r]) => r.completed)) ||
    filtered[0] ||
    readingSets[0]
  );
}
export function mountReadingRoom(container, { setId, question, attemptId }) {
  const set = readingSets.find((s) => s.id === setId);
  if (!set) return mountReadingCatalogue(container, Object.hasOwn(readingFilters, setId) ? setId : "all");
  const qs = allQuestions(set),
    total = qs.length,
    route = "reading/" + set.id;
  const records = recordList(set);
  let chosen;
  try {
    chosen = decodeURIComponent(attemptId || "");
  } catch {}
  let entry = records.find(([k]) => k === chosen) || records[0],
    key = entry?.[0] || "reading:" + set.id + ":1",
    a = entry?.[1] || {},
    index = Math.min(total - 1, a.itemIndex || 0),
    waiting = Boolean(set.ted && !a.startedAt),
    studying = Boolean(set.ted && question === "study" && (waiting || a.completed)),
    stopStudy,
    stopVocab,
    paused = !!a.completed || waiting,
    tab = "questions",
    lastTick = Date.now(),
    remainder = 0,
    elapsed = a.elapsedSeconds || 0,
    disposed = false,
    confirmSubmit = false;
  if (/^q\d+$/.test(question || ""))
    index = Math.min(total - 1, Math.max(0, Number(question.slice(1)) - 1));
  const by = (sel) => container.querySelector(sel);
  function save(patch = {}) {
    a = saveAttempt(key, {
      ...a,
      readingSet: set.id,
      labRoute: route,
      labTitle: set.title,
      labArea: "reading",
      startedAt: a.startedAt || timestamp(),
      track: set.track,
      elapsedSeconds: elapsed,
      itemIndex: index,
      ...patch,
    });
  }
  const value = (i) => a.answers?.[i]?.text || "";
  const answered = () => qs.filter((_, i) => value(i).trim()).length;
  function tick() {
    const t = Date.now();
    if (!paused && !document.hidden && !a.completed) {
      const ms = t - lastTick + remainder;
      elapsed += Math.floor(ms / 1000);
      remainder = ms % 1000;
    }
    lastTick = t;
    const el = by("[data-remaining]");
    if (el)
      el.textContent = secondsText(Math.max(0, set.minutes * 60 - elapsed));
    if (!a.completed && elapsed >= set.minutes * 60) finish();
  }
  function answer(n, text) {
    save({ answers: { ...a.answers, [n]: { text, editedAt: timestamp() } } });
    const b = by('[data-jump="' + n + '"]');
    if (b) b.classList.toggle("answered", !!text.trim());
    const count = by("[data-count]");
    if (count) count.textContent = answered() + " / " + total;
  }
  function finish() {
    if (a.completed) return;
    const checks = qs.map((q, i) => evaluateReading(q, value(i)));
    const results = Object.fromEntries(
      qs.map((q, i) => [
        i,
        {
          ...a.answers?.[i],
          text: value(i),
          submitted: true,
          submittedAt: timestamp(),
          correct: checks[i].correct,
        },
      ]),
    );
    save({
      answers: results,
      completed: true,
      completedAt: timestamp(),
      correct: checks.filter((r) => r.correct).length,
      total,
      graded: total,
    });
    for (const [i, q] of qs.entries())
      if (!checks[i].correct)
        saveReview("reading-" + key + "-" + i, {
          word: q.prompt,
          meaning: q.explanation,
          example: q.evidence,
          labRoute: route,
          labQuestion: i,
          labAttempt: key,
          category: "reading",
          day: null,
          due: new Date(Date.now() + 86400000).toISOString(),
        });
    paused = true;
    confirmSubmit = false;
    index = Math.max(
      0,
      checks.findIndex((r) => !r.correct),
    );
    render(true);
  }
  function passage() {
    return (
      '<section class="readPaper panel"><div class="readTop"><b>阅读原文</b><span>' +
      set.wordCount +
      ' 词</span></div><div class="readArticle" data-passage><span class="roundNum">' +
      (set.track === "general" ? "GENERAL TRAINING" : "ACADEMIC READING") +
      '</span><h2 lang="en">' +
      esc(set.title) +
      "</h2>" +
      set.paragraphs
        .map(
          (p) =>
            '<div class="paragraph" data-par="' +
            esc(p.label) +
            '"><b>' +
            esc(p.label) +
            '</b><p lang="en">' +
            marked(
              p.text,
              a.marks?.[p.label] || [],
              a.completed && p.label === qs[index].paragraph ? qs[index].evidence : "",
            ) +
            "</p></div>",
        )
        .join("") +
      '</div><div class="readActions"><button class="pill" data-act="highlight">标记所选文字</button><button class="pill" data-act="clear">清除标记</button>' +
      (a.completed ? `<button class="pill backToFeedback" data-act="feedback">返回第 ${index + 1} 题解析</button>` : "") +
      '</div></section>'
    );
  }
  function reviewSummary() {
    if (!a.completed) return "";
    return (
      '<div class="panel sheetResult"><div><span class="eyebrow">PASSAGE RESULT</span><h2>' +
      a.correct +
      " / " +
      total +
      ' <small>答对</small></h2><span class="mutedRow">用时 ' +
      secondsText(elapsed) +
      " · 本篇原始分</span></div><div>" +
      set.groups
        .map((g) => {
          const indices = qs.flatMap((q, i) => (q.group === g ? [i] : []));
          return (
            '<div class="sectionRow"><span>' +
            esc(g.title) +
            "</span><b>" +
            indices.filter((i) => a.answers[i].correct).length +
            " / " +
            indices.length +
            "</b></div>"
          );
        })
        .join("") +
      "</div></div>"
    );
  }
  function questionPanel() {
    const q = qs[index],
      g = q.group;
    const opts = q.choices || g.choices;
    const field = opts?.length
      ? '<div class="ep-options">' +
        opts
          .map(
            (s) =>
              '<label class="answerRadio"><input type="radio" name="answer" value="' +
              esc(s) +
              '" ' +
              (value(index) === s ? "checked " : "") +
              (a.completed ? "disabled" : "") +
              "><span>" +
              esc(s) +
              "</span></label>",
          )
          .join("") +
        "</div>"
      : '<label class="field">你的答案<input data-fill autocomplete="off" spellcheck="false" lang="en" value="' +
        esc(value(index)) +
        '" ' +
        (a.completed ? "readonly" : "") +
        "></label>";
    const check = a.completed ? evaluateReading(q, value(index)) : null;
    const feedback = check
      ? '<div class="readFeedback ' +
        (check.correct ? "correct" : "") +
        '"><strong>' +
        esc(check.reason) +
        "</strong><p>你的答案　<b>" +
        esc(value(index) || "未作答") +
        "</b><br>参考答案　<b>" +
        esc(q.answer) +
        '</b></p><div class="evidencePair"><h4>同义替换定位</h4><p class="translationPair">' +
        esc(q.paraphrase) +
        '</p><blockquote lang="en">' +
        esc(q.evidence) +
        '</blockquote><button class="miniAction" data-act="locate" aria-controls="reading-evidence">定位原文 · ' +
        esc(q.paragraph) +
        " 段 →</button></div><p>" +
        esc(q.explanation) +
        "</p>" +
        '<button data-act="ask-coach" class="pill">向 AI 追问这道题</button><div class="formStatus" data-coach aria-live="polite"></div></div>'
      : "";
    return (
      '<section class="panel questionCard"><div class="readTop"><b>' +
      esc(g.title) +
      '</b><button class="pill ' +
      (a.flagged?.[index] ? "active" : "") +
      '" data-act="flag">' +
      (a.flagged?.[index] ? "已标记" : "标记本题") +
      '</button></div><div class="questionBody"><p class="instructions" lang="en">' +
      esc(g.instruction) +
      '</p><span class="roundNum">QUESTION ' +
      String(index + 1).padStart(2, "0") +
      '</span><h3 lang="en">' +
      esc(q.prompt) +
      "</h3>" +
      field +
      feedback +
      '<div class="sectionRow readActions"><button class="btn" data-act="prev" ' +
      (index ? "" : "disabled") +
      '>上一题</button><button class="btn green" data-act="' +
      (index === total - 1 && !a.completed ? "submit" : "next") +
      '" ' +
      (index === total - 1 && a.completed ? "disabled" : "") +
      ">" +
      (index === total - 1 && !a.completed ? "交卷复盘" : "下一题 →") +
      "</button></div><details " +
      (a.notes?.[index] ? "open" : "") +
      '><summary>本题笔记</summary><textarea data-note rows="2" placeholder="记下你定位到的关键词或疑问">' +
      esc(a.notes?.[index] || "") +
      "</textarea></details></div></section>"
    );
  }
  const lens = mountVocabLens(container, {
    selector: ".paragraph p, .tedReadParagraph p[lang=en]", paperKey: route, title: set.title,
    beforePlay: () => by("[data-reading-audio]")?.pause(),
  });
  function render(followEvidence = false) {
    if (disposed) return;
    stopVocab?.();
    renderPassage(followEvidence);
    const toolbar = by(".readTop") || by(".tedReadControls");
    toolbar?.insertAdjacentHTML("beforeend", vocabLensToggle());
    lens.refresh();
    container.insertAdjacentHTML("beforeend", renderStudyLinks({
      page: "reading", paperKey: route, text: [set.title, set.subtitle, set.ted?.topic, set.paragraphs[0]?.text].join(" "),
    }));
    stopVocab = mountExamVocabDrawer(by("[data-vocab-host]"), {
      paperKey: route, title: set.title, isSubmitted: a.completed,
      beforePlay: () => by("[data-reading-audio]")?.pause(),
    });
  }
  function renderPassage(followEvidence) {
    stopStudy?.();
    stopStudy = undefined;
    if (studying || waiting) {
      container.innerHTML = `<div class="sectionRow tedReadNav"><a class="miniAction" href="#/reading">← 全部阅读</a>
        ${studying ? `<button class="pill" data-act="exit-study">${a.completed ? "返回交卷复盘" : "返回练习入口"}</button>` : ""}</div>
        <header class="pageHead readerHeading"><div><span class="eyebrow">ACADEMIC READING</span>
        <h1 lang="en">${esc(set.title)}</h1><p>${esc(set.subtitle)} · ${set.minutes} 分钟 · ${total} 题</p></div></header><div data-vocab-host></div>
        ${studying ? '<div data-reading-study></div>' : tedReadingInfo(set) +
          `<div class="tedReadEntry"><button class="btn green" data-act="start-timed">开始 ${set.minutes} 分钟计时</button>
          <button class="pill" data-act="study">精读双语与听读</button></div>`}`;
      if (studying) stopStudy = mountTedReadingStudy(by("[data-reading-study]"), set);
      return;
    }
    const panel = by("[data-passage]"),
      scroll = panel?.scrollTop || 0;
    container.innerHTML =
      '<div class="sectionRow"><a class="miniAction" href="#/reading">← 全部阅读</a><div class="inlineBtns"><b data-remaining>' +
      secondsText(Math.max(0, set.minutes * 60 - elapsed)) +
      "</b>" +
      (a.completed
        ? (set.ted ? '<button class="pill" data-act="study">精读双语与听读</button>' : "") +
          '<button class="pill" data-act="repeat">重新计时练习</button>'
        : '<button class="pill" data-act="pause">' +
          (paused ? "继续计时" : "暂停") +
          '</button><button class="btn green" data-act="submit">交卷</button>') +
      '</div></div><header class="pageHead readerHeading"><div><span class="eyebrow">IELTS ' +
      (set.track === "general" ? "GENERAL" : "ACADEMIC") +
      " · READING</span><h1>" +
      esc(set.title) +
      "</h1><p>" +
      esc(set.subtitle || "阅读文章并完成题目") +
      " · " +
      total +
      " 题 · " +
      set.minutes +
      " 分钟</p></div></header><div data-vocab-host></div>" +
      reviewSummary() +
      (confirmSubmit
        ? '<div class="submitBanner">已答 ' +
          answered() +
          " / " +
          total +
          ' 题，空题将计为未答。<button class="btn green" data-act="confirm">确认交卷</button><button class="pill" data-act="cancel">继续检查</button></div>'
        : "") +
      '<div class="mobileReadTabs"><button class="pill ' +
      (tab === "passage" ? "active" : "") +
      '" data-tab="passage">阅读原文</button><button class="pill ' +
      (tab === "questions" ? "active" : "") +
      '" data-tab="questions">答题与解析</button></div><div class="readSplit" data-tab="' +
      tab +
      '">' +
      passage() +
      '<div class="readSide">' +
      questionPanel() +
      '<section class="panel numberPanel"><div class="sectionRow"><b>答题卡</b><span class="mutedRow" data-count>' +
      answered() +
      " / " +
      total +
      '</span></div><div class="numberGrid">' +
      qs
        .map(
          (q, i) =>
            '<button aria-label="第 ' +
            (i + 1) +
            ' 题" data-jump="' +
            i +
            '" class="' +
            (i === index ? "current " : "") +
            (value(i) ? "answered " : "") +
            (a.completed && !a.answers[i].correct ? "miss " : "") +
            (a.flagged?.[i] ? "flagged" : "") +
            '">' +
            (i + 1) +
            "</button>",
        )
        .join("") +
      "</div>" +
      (a.completed
        ? '<button class="miniAction" data-act="wrong">下一道错题 →</button>'
        : "") +
      '</section></div></div><p class="pageNote">原创练习 · <a target="_blank" rel="noreferrer" href="https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-reading">官方题型说明 ↗</a></p>';
    const article = by("[data-passage]");
    article.scrollTop = scroll;
    if (followEvidence && article.clientHeight) {
      const evidence = by("#reading-evidence");
      if (evidence) {
        const rect = evidence.getBoundingClientRect();
        article.scrollTop += rect.top - article.getBoundingClientRect().top -
          Math.max(0, (article.clientHeight - rect.height) / 2);
      }
    }
  }
  function select(i) {
    index = Math.max(0, Math.min(total - 1, i));
    save();
    render(true);
  }
  async function click(e) {
    const el = e.target.closest("button");
    if (!el) return;
    if (el.dataset.jump !== undefined) {
      select(Number(el.dataset.jump));
      return;
    }
    if (el.dataset.tab) {
      tab = el.dataset.tab;
      render(true);
      return;
    }
    switch (el.dataset.act) {
      case "study":
        if (!set.ted || (!waiting && !a.completed)) return;
        studying = true;
        render();
        break;
      case "exit-study":
        studying = false;
        render();
        break;
      case "start-timed":
        waiting = false;
        paused = false;
        lastTick = Date.now();
        save();
        render();
        break;
      case "pause":
        tick();
        paused = !paused;
        save();
        render();
        break;
      case "prev":
        select(index - 1);
        break;
      case "next":
        select(index + 1);
        break;
      case "flag":
        save({ flagged: { ...a.flagged, [index]: !a.flagged?.[index] } });
        render();
        break;
      case "submit":
        confirmSubmit = true;
        render();
        by(".submitBanner")?.scrollIntoView({ block: "nearest" });
        break;
      case "cancel":
        confirmSubmit = false;
        render();
        break;
      case "confirm":
        finish();
        break;
      case "locate": {
        tab = "passage";
        render();
        const evidence = by("#reading-evidence");
        evidence?.focus({ preventScroll: true });
        evidence?.scrollIntoView({ block: "center" });
        break;
      }
      case "feedback":
        tab = "questions";
        render();
        by('[data-act="locate"]')?.focus();
        break;
      case "highlight": {
        const sel = window.getSelection();
        const para = sel?.anchorNode?.parentElement?.closest("[data-par]"),
          part = sel?.toString().trim().slice(0, 800);
        if (
          !para ||
          !container.contains(para) ||
          !part ||
          !para.textContent.includes(part)
        ) {
          el.textContent = "请先在一个段落内选中文字";
          return;
        }
        const k = para.dataset.par;
        save({
          marks: {
            ...a.marks,
            [k]: [...new Set([...(a.marks?.[k] || []), part])].slice(-25),
          },
        });
        sel.removeAllRanges();
        render();
        break;
      }
      case "clear":
        save({ marks: {} });
        render();
        break;
      case "wrong": {
        const misses = qs.map((_, i) => i).filter((i) => !a.answers[i].correct);
        if (misses.length) select(misses.find((i) => i > index) ?? misses[0]);
        else el.textContent = "本篇全部答对";
        break;
      }
      case "repeat": {
        key = "reading:" + set.id + ":" + crypto.randomUUID();
        history.replaceState(null, "", "#/" + route);
        a = {};
        index = 0;
        elapsed = 0;
        remainder = 0;
        paused = false;
        lastTick = Date.now();
        save();
        render();
        break;
      }
      case "ask-coach": {
        const output = by("[data-coach]"), q = qs[index];
        el.disabled = true;
        output.textContent = "正在获取反馈…";
        try {
          const r = await accountFetch("/api/coach", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                task: "reading",
                input: "My answer: " + value(index),
                context: [q.prompt, q.answer, q.evidence, q.explanation].join(
                  "\n",
                ),
              }),
            });
          output.innerHTML = renderAIResponse((await aiResponse(r)).text);
        } catch (error) {
          if (error.code === "provider_not_configured") {
            const { analyzeSentence } = await import("./ai-coach-engine.js");
            output.innerHTML = '<h3>精读解析 · 原文证据</h3>' +
              renderFeedback(analyzeSentence(q.evidence)) +
              '<a class="miniAction" href="#/settings">配置 AI 教练，继续追问 →</a>';
          } else output.textContent = aiErrorText(error);
        } finally {
          el.disabled = false;
        }
        break;
      }
    }
  }
  function input(e) {
    if (
      e.target.matches("[data-fill]") ||
      e.target.matches("input[type=radio]")
    ) {
      if (!a.completed) answer(index, e.target.value);
    } else if (e.target.matches("[data-note]"))
      save({ notes: { ...a.notes, [index]: e.target.value } });
  }
  const timer = setInterval(() => {
    tick();
    if (!a.completed && !paused && elapsed % 10 === 0) save();
  }, 1000);
  const away = () => {
    if (!waiting && !a.completed) save();
  };
  const visible = () => {
    lastTick = Date.now();
    if (document.hidden) away();
  };
  const keepSelection = (e) => {
    if (e.target.closest("[data-act=highlight]")) e.preventDefault();
  };
  container.addEventListener("mousedown", keepSelection);
  document.addEventListener("visibilitychange", visible);
  window.addEventListener("pagehide", away);
  container.addEventListener("click", click);
  container.addEventListener("input", input);
  if (!a.startedAt && !waiting) save();
  render(true);
  return () => {
    away();
    disposed = true;
    lens();
    stopVocab?.();
    stopStudy?.();
    clearInterval(timer);
    container.removeEventListener("click", click);
    container.removeEventListener("input", input);
    container.removeEventListener("mousedown", keepSelection);
    document.removeEventListener("visibilitychange", visible);
    window.removeEventListener("pagehide", away);
  };
}
