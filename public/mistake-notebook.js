import { esc, icon } from "./icons.js";
import { collectMistakes, filterMistakes, mistakeCategories, mistakeStatuses } from "./mistake-data.js";
import { reviewStarterActions } from "./review-notebook.js";
import { getState } from "./sync.js";
import { findTopic, findWordByTerm } from "./core-word-bank.js";
import { getWordPersonal } from "./wordbook.js";
import { downloadVocabularyCsv } from "./vocab-export.js";

const symbols = { vocab: "words", reading: "book", listening: "headphones", grammar: "pen", exam: "flag" };
const label = category => mistakeCategories[category] || "专项练习";
const pageSize = 24;

function mistakeExportRow(item, review) {
  const word = item.category === "vocab" && findWordByTerm(item.title);
  const personalNote = word ? getWordPersonal(word, review).note : "";
  const notes = [personalNote, item.note, item.wrong && "我的答案：" + item.wrong, item.reason && "错因：" + item.reason];
  const topic = item.source !== item.title && item.source || (word && findTopic(word.topic)?.title);
  return {
    Word: item.category === "vocab" ? item.title : item.prompt || item.title,
    PartOfSpeech: word?.pos,
    Meaning: [...new Set([item.answer, item.meaning || word?.gloss].filter(Boolean))].join("\n"),
    Example: item.example || word?.example, Collocation: word?.collocation,
    Note: [...new Set(notes.filter(Boolean))].join("\n"), Topic: topic || label(item.category),
  };
}

function entry(item) {
  const detail = (name, value) => value ? `<div><dt>${name}</dt><dd>${esc(value)}</dd></div>` : "";
  const explanation = item.meaning !== item.answer ? item.meaning : "";
  return `<section class="panel mistakeEntry" data-mistake-key="${esc(item.key)}">
    <div class="mistakeEntryHead"><span class="mistakeBadge" data-kind="${item.category}">${icon(symbols[item.category] || "review", 14)} ${label(item.category)}</span>
    ${item.source && !item.title.includes(item.source) ? `<span class="mistakeOrigin">${esc(item.source)}</span>` : ""}
    <span class="mistakeState" data-state="${item.status}">${mistakeStatuses[item.status]}</span></div>
    <h3>${esc(item.title)}</h3><dl class="mistakeDetails">
      ${detail("题干", item.prompt !== item.title && item.prompt)}${detail("我的答案", item.wrong)}
      ${detail("错因", item.reason)}${detail("复盘笔记", item.note)}
      ${detail("参考答案", item.answer)}${detail(item.category === "vocab" ? "释义" : "解析", explanation)}
      ${detail("原句", item.example !== item.prompt && item.example !== item.title && item.example)}
    </dl><a class="miniAction mistakeSource" href="${esc(item.href)}">回到原题 ${icon("arrow", 14)}</a>
    <div class="mistakePrintCheck" data-mistake-check>[ ] 复盘核对</div></section>`;
}

export function mountMistakeNotebook(container) {
  let items, category = "all", status = "all", query = "";
  let visible = [], shown = pageSize;
  const abort = new AbortController();
  const select = selector => container.querySelector(selector);
  container.innerHTML = `<div class="mistakeNotebook">
    <header class="pageHead mistakeHead"><div><span class="eyebrow">Mistake notebook</span>
      <h1>雅思错题本</h1><p>重看错因与原题，把仍不熟悉的考点再练一遍。</p></div>
      <div class="inlineBtns"><button class="btn mistakePrintBtn" type="button" data-mistake-print>${icon("book", 16)} 打印 / 导出错题精炼卷</button>
      <button class="btn" type="button" data-mistake-export>${icon("download", 16)} 导出 Anki / CSV</button></div></header>
    <a class="mistakeDiagnosis" href="#/report/question-types">${icon("chart", 19)}<strong>听读题型诊断</strong><span>查看各题型正确率与优先攻克项 →</span></a>
    <div class="mistakePrintHead"><span>拾阶英语 · IELTS Studio</span><h1>错题精炼卷</h1><p data-mistake-print-summary></p></div>
    <div class="panel mistakeDesk" data-mistake-filters>
      <div class="mistakeDrill"><div class="mistakeTotals" data-mistake-totals></div><div class="mistakeActions" data-mistake-actions></div></div>
      <div class="mistakeFilterBody"><div class="mistakeSearchRow">
        <label class="mistakeSearch">${icon("search", 17)}<input type="search" aria-label="搜索错题" placeholder="搜索词条、题干或解析" data-mistake-search></label>
        <div class="mistakeStatuses" role="group" aria-label="攻克状态">${Object.entries(mistakeStatuses).map(([id, name]) =>
          `<button type="button" data-mistake-status="${id}" aria-pressed="${status === id}">${name}</button>`).join("")}</div></div>
        <div class="mistakeCategories" role="group" aria-label="错题分类">${Object.entries(mistakeCategories).map(([id, name]) =>
          `<button type="button" data-mistake-category="${id}" aria-pressed="${category === id}">${name} <span>0</span></button>`).join("")}</div>
      </div></div>
    <div class="mistakeListHead"><h2>复盘清单</h2><span role="status" aria-live="polite" data-mistake-count></span></div>
    <div class="mistakeList" data-mistake-list></div>
    <button class="btn mistakeMore" type="button" data-mistake-more hidden></button>
    <nav class="mistakeFooter" aria-label="更多复习"><a class="miniAction" href="#/review">打开我的复习本 ${icon("right", 13)}</a>
    <a class="miniAction" href="#/words/errors">单词错题本 ${icon("right", 13)}</a></nav></div>`;

  function updateMore() {
    const more = select("[data-mistake-more]");
    more.hidden = visible.length <= shown;
    if (!more.hidden) more.textContent = "显示更多错题（剩余 " + (visible.length - shown) + " 条）";
  }
  function applyFilters() {
    const matches = filterMistakes(items, { status, query });
    const counts = { all: matches.length };
    for (const item of matches) counts[item.category] = (counts[item.category] || 0) + 1;
    for (const button of container.querySelectorAll("[data-mistake-category]")) {
      const id = button.dataset.mistakeCategory;
      button.querySelector("span").textContent = counts[id] || 0;
      button.setAttribute("aria-pressed", String(category === id));
    }
    for (const button of container.querySelectorAll("[data-mistake-status]"))
      button.setAttribute("aria-pressed", String(status === button.dataset.mistakeStatus));
    visible = category === "all" ? matches : matches.filter(item => item.category === category);
    select("[data-mistake-export]").disabled = visible.length === 0;
    updateMore();
    select("[data-mistake-count]").textContent = "共 " + visible.length + " 条";
    select("[data-mistake-print-summary]").textContent = [category === "all" ? "全部分类" : label(category),
      status === "all" ? "全部状态" : mistakeStatuses[status], query.trim() && "关键词「" + query.trim() + "」", visible.length + " 条"].filter(Boolean).join(" · ");
    const list = select("[data-mistake-list]");
    if (visible.length) list.innerHTML = visible.slice(0, shown).map(entry).join("");
    else if (items.length) list.innerHTML = `<div class="panel mistakeEmpty"><h3>没有符合条件的错题</h3><button type="button" class="btn" data-mistake-reset>清除筛选</button></div>`;
    else list.innerHTML = `<div class="panel mistakeEmpty"><h3>从第一篇练习开始积累错题</h3><p>做一篇限时阅读。交卷后，你可以从这里回到错题，找到支持答案的原文。</p>${reviewStarterActions(getState().profile.track)}</div>`;
  }

  function refresh() {
    const { review, attempts } = getState();
    items = collectMistakes(review, attempts);
    const pending = items.filter(item => item.status === "open");
    select("[data-mistake-totals]").innerHTML = `<span class="mistakeDeskIcon">${icon("review", 21)}</span>
      <div><b>${pending.length}</b> 待攻克 <span class="mistakeDivider"></span> <b>${items.length - pending.length}</b> 已巩固</div>`;
    select("[data-mistake-actions]").innerHTML = (pending.some(item => item.flashcardId) ?
      `<a class="btn green" href="#/words/errors/flashcards" data-mistake-flashcards>${icon("stack", 15)} 用闪卡专刷错词</a>` : "") +
      (pending.length ? `<a class="btn" href="${esc(pending[0].href)}" data-mistake-next>打开下一道待攻克错题 ${icon("arrow", 15)}</a>` : "");
    applyFilters();
  }
  const options = { signal: abort.signal };
  select("[data-mistake-search]").addEventListener("input", event => {
    query = event.target.value;
    shown = pageSize;
    applyFilters();
  }, options);
  container.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-mistake-print")) return window.print();
    if (button.hasAttribute("data-mistake-export")) {
      const { review } = getState();
      return downloadVocabularyCsv(visible.map(item => mistakeExportRow(item, review)), "拾阶英语-错题复盘");
    }
    if (button.hasAttribute("data-mistake-more")) {
      select("[data-mistake-list]").insertAdjacentHTML("beforeend", visible.slice(shown, shown + pageSize).map(entry).join(""));
      shown += pageSize;
      updateMore();
      return;
    }
    if (button.dataset.mistakeCategory) category = button.dataset.mistakeCategory;
    else if (button.dataset.mistakeStatus) status = button.dataset.mistakeStatus;
    else if (button.hasAttribute("data-mistake-reset")) {
      category = status = "all";
      query = "";
      select("[data-mistake-search]").value = "";
      select("[data-mistake-search]").focus();
    } else return;
    shown = pageSize;
    applyFilters();
  }, options);
  window.addEventListener("beforeprint", () => {
    if (visible.length > shown) select("[data-mistake-list]").innerHTML = visible.map(entry).join("");
  }, options);
  window.addEventListener("afterprint", () => {
    if (visible.length > shown) applyFilters();
  }, options);
  window.addEventListener("remotesync", refresh, options);
  refresh();
  return () => abort.abort();
}
