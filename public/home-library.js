import { esc, icon } from "./icons.js";
import { loadRealExamIndex, trainingCounts } from "./training-catalog.js";
import { loadShard, paperKey, paperRoute, paperTitle, skills, summarizeExamIndex } from "./real-exams-index.js";

const format = value => value.toLocaleString("zh-CN");

export function trainingOverviewHtml() {
  const c = trainingCounts;
  const metrics = [
    ["headwords", "words", "四级＋雅思 · 词头 / 总词库", format(c.headwords) + " / " + format(c.words)],
    ["grammar", "accuracy", "四级＋雅思 · 语法单元 / 阶梯题", c.grammar + " / " + c.grammarDrills],
    ["sentences", "sentences", c.sentencePatterns + " 类长难句", c.sentences + " 句"],
    ["translation", "translation", "阶梯汉译英", c.translation + " 句"],
    ["reading", "reading", "阅读训练", c.reading + " 篇"],
    ["listening", "listening", "听力训练", c.listening + " 套"],
    ["writing", "writing", "写作题库", c.writing + " 题"],
    ["speaking", "speaking", "口语话题", c.speaking + " 个"],
    ["pastpapers", "pastpapers", "剑雅套数 / 听读题数", c.pastpaperQuestions == null ? "…" : c.pastpapers + " / " + format(c.pastpaperQuestions)],
    ["mocks", "mocks", "全真模考", c.mocks + " 轮"],
    ["materials", "materials", "资料工作坊", c.materials + " 组"],
    ["roots", "sentences/roots", "词根族谱", c.roots + " 组"],
    ["debates", "realenglish/debates", "真实英语 · 思辨议题", c.debates + " 个"],
    ["idioms", "realenglish/idioms", "地道表达", c.idioms + " 条"],
    ["dialogues", "realenglish/dialogues", "情景对话", c.dialogues + " 组"],
  ];
  const ted = `<div class="inventoryTed"><a class="inventoryTedTitle" href="#/listening/ted">${c.tedListening + c.tedReading} 场 TED 精听精读</a>
    <div><a data-training="tedListening" href="#/listening/ted" aria-label="进入 ${c.tedListening} 场 TED 精听"><b>${c.tedListening}</b> 精听</a>
    <a data-training="tedReading" href="#/reading/ted" aria-label="进入 ${c.tedReading} 场 TED 精读"><b>${c.tedReading}</b> 精读</a></div></div>`;
  return `<section class="panel trainingInventory"><h2 class="cardTitle">站内训练资源总览</h2><div>
    ${metrics.map(([key, path, label, count]) => `<a data-training="${key}" href="#/${path}"><span>${label}</span><b>${count}</b></a>`).join("")}
    ${ted}</div><p>词库收录 ${c.wordBooks} 本词书，其中真题高频 ${c.frequentWords} 词、题目疑难 ${c.difficultWords} 词。写作含 ${c.independentWriting} 道独立题与 ${c.writing - c.independentWriting} 道每周配题，A / G 类共用题只计一次。</p></section>`;
}

// The links use the same keys as the exam room, including older attempts without labRoute.
export function paperShortcuts(index, state, essays = []) {
  const attempts = state.attempts || {};
  const track = state.profile?.track === "general" ? "G" : "A";
  const books = [...index.books].sort((a, b) =>
    Number(b.category === track) - Number(a.category === track) || b.number - a.number);
  const available = [];
  for (const book of books) for (const test of book.tests) for (const skill of Object.keys(skills)) {
    if (!test.counts[skill]) continue;
    available.push({key: paperKey(book.id, test.number, skill), skill, category: book.category,
      href: "#/" + paperRoute(book, test.number, skill), title: paperTitle(book, test.number, skill)});
  }
  const next = skill => {
    const all = available.filter(p => p.skill === skill);
    const preferred = all.filter(p => p.category === track);
    const pool = preferred.length ? preferred : all;
    return pool.find(p => !attempts[p.key]) || pool.find(p => !attempts[p.key]?.completed) || pool[0];
  };
  const draftTimes = new Map();
  for (const [key, draft] of Object.entries(state.drafts || {})) {
    if (!key.startsWith("pastpaper:") || !/:task\d+$/.test(key) || !draft?.text?.trim()) continue;
    const paper = key.replace(/:task\d+$/, "");
    draftTimes.set(paper, Math.max(draftTimes.get(paper) || 0, Date.parse(draft.updatedAt) || 0));
  }
  let recent;
  for (const paper of [...available, ...essays.map(essay => ({key: "pastpaper:essay:" + essay.id,
    href: "#/pastpapers/essays/" + encodeURIComponent(essay.id), title: (essay.date || essay.year) + " · " + essay.topic}))]) {
    const record = attempts[paper.key];
    if (!record && !draftTimes.has(paper.key)) continue;
    const at = Math.max(Date.parse(record?.updatedAt || record?.completedAt || record?.startedAt) || 0,
      draftTimes.get(paper.key) || 0);
    if (!recent || at > recent.at) recent = {...paper, at, completed: Boolean(record?.completed)};
  }
  return {reading: next("reading"), listening: next("listening"), recent};
}

export function paperExpressHtml() {
  return `<section class="panel homeLibrary" data-home-library aria-labelledby="home-library-title">
    <header class="homeLibraryHead"><h2 class="cardTitle" id="home-library-title">${icon("book", 21)} 剑雅真题库直通车</h2>
      <a class="miniAction" href="#/pastpapers">全部真题 ${icon("arrow", 14)}</a></header>
    <div data-paper-content><p class="pageNote" role="status">正在读取本地真题目录…</p></div></section>`;
}

function paperContent(stats, shortcuts) {
  const {recent} = shortcuts;
  const lastDate = recent?.at ? new Date(recent.at) : null;
  const metrics = [["books", "册剑雅真题"], ["tests", "套真题"], ["questions", "道听读客观题"], ["essays", "道历年大作文"]];
  const actions = [["reading", "刷一套剑雅阅读", "book"], ["listening", "刷一套剑雅听力", "headphones"],
    ["essays", "刷历年大作文真题", "pen"]];
  return `<dl class="homeLibraryStats">${metrics.map(([key, label]) =>
    `<div><dt>${label}</dt><dd data-paper-stat="${key}">${format(stats[key])}</dd></div>`).join("")}</dl>
    <nav class="homeLibraryActions" aria-label="剑雅真题快捷练习">${actions.map(([key, label, glyph]) => {
      const href = key === "essays" ? stats.essays && "#/pastpapers/essays" : shortcuts[key]?.href;
      return href ? `<a class="btn" data-paper-quick="${key}" href="${esc(href)}">${icon(glyph, 15)} <span>${label}</span> ${icon("right", 13)}</a>` : "";
    }).join("")}</nav>
    ${recent ? `<a class="homeLibraryResume" data-paper-resume href="${esc(recent.href)}">${icon("review", 15)}
      <span>${recent.completed ? "回看最近真题" : "继续上次真题"} · ${esc(recent.title)}</span>
      ${lastDate ? `<time datetime="${lastDate.toISOString()}">${lastDate.toLocaleDateString("zh-CN")}</time>` : ""} ${icon("arrow", 14)}</a>` :
      `<p class="homeLibraryEmpty">${stats.tests || stats.essays ? "首次作答后，可在这里续练上次的真题。" : "当前目录暂无可作答的真题。"}</p>`}`;
}

function paperStateKey(state) {
  const papers = group => Object.entries(group || {}).filter(([id]) => id.startsWith("pastpaper:"));
  return JSON.stringify([
    state.profile?.track,
    papers(state.attempts).map(([id, row]) => [id, row?.updatedAt || row?.completedAt || row?.startedAt, !!row?.completed]),
    papers(state.drafts).map(([id, row]) => [id, row?.updatedAt, !!row?.text?.trim()]),
  ]);
}

export function bindHomeLibrary(container, getState, onIndex) {
  const body = container.querySelector("[data-paper-content]");
  const tally = container.querySelector('[data-training="pastpapers"] b');
  let accountKey, revision = 0, mountedIndex, previousContent;
  function showRetry(message) {
    body.insertAdjacentHTML("beforeend", `<p class="pageNote" role="status">${message}
      <button class="deskQuietBtn" type="button" data-paper-retry>重新读取</button></p>`);
    body.querySelector("[data-paper-retry]").onclick = () => refresh(true);
  }
  async function refresh(force = false) {
    if (!body?.isConnected && !tally?.isConnected) return;
    const key = body ? paperStateKey(getState()) : "inventory";
    if (key === accountKey && !force) return;
    accountKey = key;
    const run = ++revision;
    try {
      const index = await loadRealExamIndex();
      if (run !== revision || (!body?.isConnected && !tally?.isConnected)) return;
      const stats = summarizeExamIndex(index);
      if (index !== mountedIndex) {
        mountedIndex = index;
        onIndex?.(index);
        if (tally?.isConnected) tally.textContent = stats.tests + " / " + format(stats.questions);
      }
      if (!body?.isConnected) return;
      const state = getState();
      const hasEssay = [state.attempts, state.drafts].some(group =>
        Object.keys(group || {}).some(id => id.startsWith("pastpaper:essay:")));
      const essays = hasEssay && stats.essays
        ? await loadShard(index.essays.shard).then(shard => shard.essays).catch(() => null) : [];
      if (run !== revision || !body.isConnected) return;
      const content = paperContent(stats, paperShortcuts(index, getState(), essays || []));
      if (content === previousContent && !force && !body.querySelector("[data-paper-retry]") && essays) return;
      const active = body.contains(document.activeElement) ? document.activeElement : null;
      const focus = active?.dataset.paperQuick ? `[data-paper-quick="${active.dataset.paperQuick}"]` :
        active?.hasAttribute("data-paper-resume") ? "[data-paper-resume]" : null;
      body.innerHTML = previousContent = content;
      if (!essays) showRetry("最近的大作文记录暂时无法核对。");
      if (focus) body.querySelector(focus)?.focus({preventScroll: true});
    } catch {
      if (run !== revision) return;
      if (tally?.isConnected && tally.textContent === "…") tally.textContent = "暂缺";
      if (!body?.isConnected) return;
      previousContent = undefined;
      body.replaceChildren();
      showRetry("真题目录暂时无法读取。");
    }
  }
  void refresh();
  return refresh;
}
