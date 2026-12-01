import { icon, esc } from "./icons.js";
import { getState, saveAttempt, saveReview } from "./sync.js";
import { downloadTableCsv } from "./vocab-export.js";
import {
  SYNONYM_GROUPS, SYNONYM_TOPICS, createSynonymBoard, createSynonymScore, scoreSynonymMatch, synonymAccuracy,
} from "./synonyms-data.js";

const byId = new Map(SYNONYM_GROUPS.map(group => [group.id, group]));
const skillNames = { reading: "阅读定位", listening: "听力替换", writing: "写作升格" };
const topicIcons = ["chart", "leaf", "spark", "book", "compass", "sun", "layers", "globe"];
const modeNames = { timed: "60 秒极速配对", practice: "12 组巩固模式" };
const pageSize = 12;
const normalize = text => text.normalize("NFKC").toLowerCase().replace(/[‐‑–—]/gu, "-").replace(/\s+/gu, " ").trim();
const searchIndex = SYNONYM_GROUPS.map(group => ({
  group, text: normalize([group.stem, ...group.paraphrases, group.zh, group.note, group.topic].join(" ")),
}));
const reviewKey = id => "synonyms:" + id;
const isSaved = id => Boolean(getState().review[reviewKey(id)]);
const topicIcon = topic => topicIcons[SYNONYM_TOPICS.indexOf(topic)];
const pad = value => String(value).padStart(2, "0");

function groupCard(group) {
  const saved = isSaved(group.id);
  return `<article class="syn-card" data-syn-card="${esc(group.id)}">
    <div class="syn-card-top"><span class="syn-topic-label">${icon(topicIcon(group.topic), 14)}${esc(group.topic)}</span>
      <span class="syn-skill-names">${group.skills.map(skill => skillNames[skill].slice(0, 2)).join(" · ")}</span></div>
    <h3 lang="en">${esc(group.stem)}</h3>
    <div class="syn-equivalents"><span class="syn-arrow" aria-label="可替换为">→</span>
      ${group.paraphrases.map(phrase => `<span lang="en" class="syn-chip">${esc(phrase)}</span>`).join("")}</div>
    <p class="syn-gloss">${esc(group.zh)}</p><p class="syn-note">${icon("pen", 14)}<span>${esc(group.note)}</span></p>
    <div class="syn-card-actions"><button type="button" data-syn-action="copy">${icon("stack", 14)}复制</button>
      <button type="button" data-syn-action="save" ${saved ? "disabled" : ""}>${saved ? icon("check", 14) + "已加入复习" : "+ 加入复习"}</button></div>
  </article>`;
}

function saveGroup(group, wrongAnswer) {
  const key = reviewKey(group.id);
  const previous = getState().review[key];
  if (previous && !wrongAnswer) return;
  const answer = group.paraphrases.join(" / ");
  saveReview(key, {
    word: group.stem, meaning: group.zh, topic: group.topic, labRoute: "synonyms/" + group.id,
    labTitle: "同义替换 · " + group.topic, category: "同义替换词汇", blockId: "vocab",
    problem: { prompt: group.stem, correctAnswer: answer, explanation: group.zh + "。" + group.note, ...(wrongAnswer && { userAnswer: wrongAnswer }) },
    ...(wrongAnswer && { tiers: { ...previous?.tiers, 掌握: "learning" }, streak: 0, lastQuickGrade: null }),
    due: new Date().toISOString(),
  });
}

function exportGroups(groups) {
  const columns = ["题干常见词", "原文 / 高分替换", "中文释义", "考试提示", "话题", "技能"];
  const rows = groups.map(group => ({
    题干常见词: group.stem, "原文 / 高分替换": group.paraphrases.join(" / "), 中文释义: group.zh,
    考试提示: group.note, 话题: group.topic, 技能: group.skills.map(skill => skillNames[skill]).join(" / "),
  }));
  downloadTableCsv(columns, rows, "拾阶英语-同义替换表");
}

async function copyGroup(group) {
  const text = group.stem + " → " + group.paraphrases.join(" / ") + "\n" + group.zh + "\n" + group.note;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.className = "syn-sr";
    const focused = document.activeElement;
    document.body.append(field);
    field.select();
    try {
      if (!document.execCommand("copy")) throw new Error("copy");
    } finally {
      field.remove();
      focused?.focus({ preventScroll: true });
    }
  }
}

function beats(candidate, best) {
  return !best || candidate.correct > best.correct || candidate.correct === best.correct &&
    (candidate.accuracy > best.accuracy || candidate.accuracy === best.accuracy && candidate.bestCombo > best.bestCombo);
}

function personalBest(mode) {
  const attempts = getState().attempts;
  let best = attempts["synonyms:best"]?.[mode];
  // Round history also preserves records earned offline on another device.
  for (const [key, record] of Object.entries(attempts)) {
    if (/^synonyms:\d+$/u.test(key) && record.mode === mode && beats(record, best)) best = record;
  }
  return best;
}

export function mountSynonymsStudio(container, { groupId } = {}) {
  const abort = new AbortController();
  const options = { signal: abort.signal };
  let tab = "atlas", query = byId.get(groupId)?.stem || "", topic = "", skill = "", visible = [], shown = pageSize;
  let mode = "timed", matchTopic = "", round = null, summary = null;
  let clockTimer, boardTimer, feedbackTimer;
  container.innerHTML = `<section class="syn-studio" data-syn-studio>
    <header class="syn-hero" data-syn-hero></header>
    <div class="syn-tabs" role="tablist" aria-label="同义替换学习模式">
      <button id="syn-tab-atlas" type="button" role="tab" aria-controls="syn-panel" data-syn-tab="atlas">${icon("book", 17)}检索速查库</button>
      <button id="syn-tab-match" type="button" role="tab" aria-controls="syn-panel" data-syn-tab="match">${icon("target", 17)}60 秒极速配对特训</button>
    </div><div id="syn-panel" role="tabpanel"></div><div class="syn-sr" role="status" data-syn-live></div></section>`;
  const studio = container.firstElementChild;
  const find = selector => studio.querySelector(selector);
  const hero = find("[data-syn-hero]");
  const panel = find("#syn-panel");
  const live = find("[data-syn-live]");
  const announce = message => { live.textContent = message; };

  function showHero() {
    const isAtlas = tab === "atlas";
    const clock = !isAtlas && round?.mode === "timed";
    const active = !isAtlas && Boolean(round);
    const finished = !isAtlas && Boolean(summary);
    const sample = SYNONYM_GROUPS[0];
    const heading = isAtlas ? "高频同义替换库" : finished ? "配对成绩单" : "极速配对特训";
    const subtitle = isAtlas ? "从题干用词，找到阅读原文、听力录音与写作中的对应表达。" :
      active ? (matchTopic || "全话题混练") + " · " + modeNames[mode] :
      finished ? (summary.topic || "全话题混练") + " · " + modeNames[summary.mode] : "每板 6 组，选出题干和原文中表达同一意思的词语。";
    let side;
    if (isAtlas) {
      side = `<div class="syn-diagram" aria-label="同义替换示例"><div class="syn-diagram-stem">
        <small>题干常见词</small><b lang="en">${esc(sample.stem)}</b></div><i aria-hidden="true"></i>
        <div class="syn-branches"><small>原文替换</small>${sample.paraphrases.slice(0, 2).map(value =>
          `<b lang="en">${esc(value)}</b>`).join("")}</div></div>`;
    } else {
      const label = clock ? "剩余时间" : active ? "巩固进度" : finished ? "本轮配对" : "每板配对";
      const value = clock ? countdown() : active ? round.score.correct : finished ? summary.correct : "06";
      const unit = clock ? "" : active ? "/ 12" : "组";
      side = `<div class="syn-dial"><small>${icon(clock ? "clock" : "layers", 14)}${label}</small>
        <strong><span data-syn-display>${value}</span><em>${unit}</em></strong></div>`;
    }
    hero.innerHTML = `<div class="syn-hero-copy">
      <div class="syn-hero-meta">${icon(isAtlas ? "layers" : "target", 15)}${isAtlas ? SYNONYM_TOPICS.length + " 个话题 · " + SYNONYM_GROUPS.length + " 组替换" : finished ? "本轮训练已结束" : active ? "配对进行中" : "限时 / 自定节奏"}</div>
      <h1>${heading}</h1><p>${esc(subtitle)}</p></div>${side}`;
  }

  function showAtlas() {
    panel.innerHTML = `<section class="syn-filters" aria-label="检索条件"><div class="syn-filter-row">
      <label class="syn-search">${icon("search", 18)}<input type="search" data-syn-query aria-label="搜索替换词或考点"
        placeholder="搜索英文、中文释义或考试提示" value="${esc(query)}"></label>
      <div class="syn-skills" role="group" aria-label="考试技能">${Object.entries({ "": "全部", ...skillNames }).map(([id, name]) =>
        `<button type="button" data-syn-skill="${id}">${name}</button>`).join("")}</div></div>
      <div class="syn-topics" role="group" aria-label="考试话题">${["", ...SYNONYM_TOPICS].map(name =>
        `<button type="button" data-syn-topic="${esc(name)}">${esc(name || "全话题")} <span></span></button>`).join("")}</div></section>
      <div class="syn-list-head"><div><h2>替换条目</h2><span data-syn-count aria-live="polite"></span></div>
        <button type="button" class="syn-outlined" data-syn-action="export">${icon("download", 15)}导出替换表 CSV</button></div>
      <div class="syn-grid" data-syn-list></div><button type="button" class="syn-more" data-syn-action="more"></button>`;
    filterAtlas();
  }

  function filterAtlas() {
    const words = normalize(query).split(" ").filter(Boolean);
    const matches = searchIndex.filter(({ group, text }) => (!skill || group.skills.includes(skill)) && words.every(word => text.includes(word)));
    const counts = new Map([["", matches.length]]);
    for (const { group } of matches) counts.set(group.topic, (counts.get(group.topic) || 0) + 1);
    for (const button of panel.querySelectorAll("[data-syn-topic]")) {
      const name = button.dataset.synTopic;
      button.querySelector("span").textContent = counts.get(name) || 0;
      button.setAttribute("aria-pressed", String(name === topic));
    }
    for (const button of panel.querySelectorAll("[data-syn-skill]")) button.setAttribute("aria-pressed", String(button.dataset.synSkill === skill));
    visible = matches.map(entry => entry.group).filter(group => !topic || group.topic === topic);
    if (query.trim()) {
      const exact = normalize(query);
      visible.sort((a, b) => Number(normalize(b.stem) === exact) - Number(normalize(a.stem) === exact));
    }
    find("[data-syn-count]").textContent = visible.length + " 组";
    find("[data-syn-action=export]").disabled = !visible.length;
    find("[data-syn-list]").innerHTML = visible.length ? visible.slice(0, shown).map(groupCard).join("") :
      `<div class="syn-empty">${icon("search", 24)}<h3>没有找到对应的替换</h3><button type="button" class="syn-outlined" data-syn-action="reset">清除检索条件</button></div>`;
    updateMore();
  }

  function updateMore() {
    const more = find("[data-syn-action=more]");
    more.hidden = visible.length <= shown;
    more.textContent = "再看 " + Math.min(pageSize, Math.max(0, visible.length - shown)) + " 组替换";
  }

  function showSetup() {
    const cards = [
      ["timed", "clock", "60 秒极速配对", "在 60 秒内尽量多配对，答错后仍可重试。"],
      ["practice", "layers", "12 组巩固模式", "不限时完成两板练习，留出时间辨析词义。"],
    ];
    panel.innerHTML = `<section class="syn-setup"><h2>选择训练模式</h2>
      <div class="syn-mode-grid" role="group" aria-label="训练模式">${cards.map(([id, symbol, name, desc]) =>
        `<button type="button" data-syn-mode="${id}" aria-pressed="${mode === id}"><span class="syn-mode-icon">${icon(symbol, 22)}</span>
          <strong>${name}</strong><span class="syn-mode-desc">${desc}</span><i aria-hidden="true"></i></button>`).join("")}</div>
      <div class="syn-start-row"><label>练习话题<select data-syn-match-topic><option value="">全话题混练</option>
        ${SYNONYM_TOPICS.map(name => `<option ${name === matchTopic ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label>
        <button type="button" class="syn-primary" data-syn-action="start">${icon("play", 16)}开始配对</button></div></section>`;
  }

  function showTab(next) {
    tab = next;
    for (const button of studio.querySelectorAll("[data-syn-tab]")) {
      const selected = button.dataset.synTab === tab;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    panel.setAttribute("aria-labelledby", "syn-tab-" + tab);
    showHero();
    if (tab === "atlas") showAtlas();
    else if (round) showBoard();
    else if (summary) showSummary();
    else showSetup();
  }

  function start() {
    const started = Date.now();
    summary = null;
    round = { mode, started, deadline: started + 60000, score: createSynonymScore(), wrongAnswers: new Map(),
      boardNumber: 0, recentIds: [], matched: new Set(), selection: {}, feedback: "", wrong: {} };
    nextBoard();
    if (mode === "timed") clockTimer = setInterval(tick, 150);
    showHero();
    focusFirst();
  }

  function nextBoard() {
    if (!round) return;
    round.board = createSynonymBoard({ topic: matchTopic, recentIds: round.recentIds });
    round.recentIds.push(...round.board.left.map(card => card.id));
    round.matched.clear();
    round.boardNumber++;
    round.selection = {};
    round.wrong = {};
    round.feedback = "";
    if (tab === "match") showBoard();
  }

  function countdown() {
    const seconds = Math.max(0, Math.ceil((round.deadline - Date.now()) / 1000));
    return pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
  }

  function tick() {
    if (!round || round.mode !== "timed") return;
    if (Date.now() >= round.deadline) return finish();
    const display = find("[data-syn-display]");
    if (tab === "match" && display) display.textContent = countdown();
  }

  function boardColumn(side) {
    const left = side === "left";
    return `<div class="syn-column" role="group" aria-label="${left ? "题干常见词" : "原文 / 高分替换"}"><h3>
      ${icon(left ? "book" : "layers", 16)}${left ? "题干常见词" : "原文 / 高分替换"}</h3>
      ${round.board[side].map((card, index) => {
        const key = left ? String(index + 1) : String.fromCharCode(65 + index);
        return `<button type="button" class="syn-tile" data-syn-side="${side}" data-syn-id="${esc(card.id)}"
          aria-keyshortcuts="${key}"><kbd aria-hidden="true">${key}</kbd><span lang="en">${esc(left ? card.stem : card.phrase)}</span>
          <i aria-hidden="true">${icon("check", 13)}</i></button>`;
      }).join("")}</div>`;
  }

  function showBoard() {
    panel.innerHTML = `<section class="syn-arena" data-syn-board="${round.boardNumber}" aria-label="配对练习">
      <div class="syn-scorebar"><div><h2>第 ${pad(round.boardNumber)} 板</h2><span data-syn-board-progress></span></div>
        <div class="syn-game-stats"><span>已配对 <b data-syn-total></b></span><strong data-syn-combo></strong></div></div>
      <div class="syn-meter" aria-hidden="true">${round.board.left.map(() => "<i></i>").join("")}</div>
      <div class="syn-board-grid">${boardColumn("left")}${boardColumn("right")}</div>
      <div class="syn-arena-foot"><p data-syn-feedback></p><button type="button" class="syn-outlined" data-syn-action="finish">${icon("flag", 15)}提前交卷</button></div></section>`;
    updateBoard();
  }

  function updateBoard() {
    if (!round || tab !== "match" || !find("[data-syn-board]")) return;
    const { matched, score, selection, wrong } = round;
    for (const tile of panel.querySelectorAll("[data-syn-side]")) {
      const { synSide: side, synId: id } = tile.dataset;
      const selected = selection[side] === id;
      tile.dataset.state = matched.has(id) ? "matched" : wrong[side] === id ? "wrong" : selected ? "selected" : "ready";
      tile.setAttribute("aria-pressed", String(selected));
      tile.disabled = matched.has(id);
    }
    find("[data-syn-board-progress]").textContent = matched.size + " / 6 组";
    find("[data-syn-total]").textContent = score.correct;
    find("[data-syn-combo]").textContent = "连击 ×" + score.combo;
    find(".syn-meter").querySelectorAll("i").forEach((segment, i) => segment.classList.toggle("done", i < matched.size));
    const hint = find("[data-syn-feedback]");
    hint.textContent = round.feedback || "左右各选一项，或用键盘 1–6 与 A–F 配对。";
    hint.dataset.kind = wrong.left ? "wrong" : round.feedback && !selection.left && !selection.right ? "correct" : "";
    if (mode === "practice" && find("[data-syn-display]")) find("[data-syn-display]").textContent = score.correct;
  }

  function focusFirst() {
    if (tab === "match") find("[data-syn-side=left]:not(:disabled)")?.focus({ preventScroll: true });
  }

  function choose(side, id, keyboard) {
    if (!round || round.matched.has(id)) return;
    if (mode === "timed" && Date.now() >= round.deadline) return finish();
    clearTimeout(feedbackTimer);
    round.wrong = {};
    const selected = round.selection;
    selected[side] = selected[side] === id ? "" : id;
    if (!selected.left || !selected.right) {
      round.feedback = selected.left ? "请选择右侧的对应表达。" : selected.right ? "请选择左侧的对应题干。" : "";
      updateBoard();
      return;
    }
    const { left, right } = selected;
    round.selection = {};
    round.score = scoreSynonymMatch(round.score, left, right);
    if (left === right) {
      round.matched.add(left);
      round.feedback = "配对正确 · " + byId.get(left).zh;
      announce(round.feedback + "，连击 " + round.score.combo);
    } else {
      round.wrong = { left, right };
      if (!round.wrongAnswers.has(left)) round.wrongAnswers.set(left, round.board.right.find(card => card.id === right).phrase);
      round.feedback = "这两个表达意思不同，再试一次。";
      announce(round.feedback);
      feedbackTimer = setTimeout(() => {
        if (round) { round.wrong = {}; round.feedback = ""; updateBoard(); }
      }, 420);
    }
    updateBoard();
    if (round.matched.size === 6) {
      boardTimer = setTimeout(() => {
        if (!round) return;
        if (mode === "practice" && round.score.correct >= 12 || mode === "timed" && Date.now() >= round.deadline) return finish();
        nextBoard();
        if (keyboard) focusFirst();
        announce("第 " + round.boardNumber + " 板");
      }, 380);
    } else if (keyboard && left === right) focusFirst();
  }

  function clearTimers() {
    clearInterval(clockTimer);
    clearTimeout(boardTimer);
    clearTimeout(feedbackTimer);
  }

  function finish() {
    if (!round) return;
    clearTimers();
    const completedAt = Date.now();
    const { score, started, wrongAnswers } = round;
    const elapsedSeconds = Math.round(Math.max(0, completedAt - started) / 1000);
    const result = { ...score, mode, topic: matchTopic, accuracy: synonymAccuracy(score),
      wrongAnswers: Object.fromEntries(wrongAnswers), elapsedSeconds: mode === "timed" ? Math.min(60, elapsedSeconds) : elapsedSeconds,
      completed: true, completedAt: new Date(completedAt).toISOString(), labArea: "vocabulary", blockId: "vocab", graded: score.tries,
      labTitle: modeNames[mode], labRoute: "synonyms" };
    const previous = personalBest(mode);
    let ts = completedAt;
    while (Object.hasOwn(getState().attempts, "synonyms:" + ts)) ts++;
    round = null;
    saveAttempt("synonyms:" + ts, result);
    const best = beats(result, previous) ? result : previous;
    const record = { correct: best.correct, accuracy: best.accuracy, bestCombo: best.bestCombo };
    saveAttempt("synonyms:best", { [mode]: record });
    summary = { ...result, best: record, savedMisses: false };
    if (tab === "match") {
      showTab("match");
      find("[data-syn-summary] h2").focus({ preventScroll: true });
    }
    announce("训练结束，共完成 " + result.correct + " 组配对。");
  }

  function showSummary() {
    const { correct, accuracy, bestCombo, best, missedIds, wrongAnswers, savedMisses } = summary;
    const stats = [["correct", "总配对数", correct, "组"], ["accuracy", "准确率", accuracy, "%"],
      ["combo", "最高连击", bestCombo, "次"], ["best", "个人最佳记录", best.correct, "组"]];
    panel.innerHTML = `<section class="syn-summary" data-syn-summary><div class="syn-summary-title">
      <h2 tabindex="-1">本轮表现</h2><span>${summary.tries} 次作答 · 用时 ${summary.elapsedSeconds} 秒</span></div>
      <dl class="syn-metrics">${stats.map(([id, label, value, unit]) => `<div><dt>${label}</dt><dd><span data-syn-metric="${id}">${value}</span><small>${unit}</small></dd></div>`).join("")}</dl>
      <div class="syn-recap"><div class="syn-recap-head"><h3>需要再练的词组 <span>${missedIds.length}</span></h3>
        ${missedIds.length ? `<button type="button" class="syn-outlined" data-syn-action="save-missed" ${savedMisses ? "disabled" : ""}>
          ${icon(savedMisses ? "check" : "book", 15)}${savedMisses ? "已全部加入复习本" : "全部加入复习本"}</button>` : ""}</div>
        ${missedIds.length ? `<ul>${missedIds.map(id => {
          const group = byId.get(id);
          return `<li><div><strong lang="en">${esc(group.stem)}</strong><span class="syn-recap-arrow"> → </span>
            <span lang="en">${esc(group.paraphrases.join(" / "))}</span></div><p>误选 <span lang="en">${esc(wrongAnswers[id])}</span> · ${esc(group.zh)}</p></li>`;
        }).join("")}</ul>` : `<p class="syn-no-misses">${summary.tries ? "本轮作答全部正确。" : "本轮还没有作答。"}</p>`}</div>
      <div class="syn-summary-actions"><button type="button" class="syn-primary" data-syn-action="again">${icon("review", 16)}再练一轮</button>
        <button type="button" class="syn-outlined" data-syn-action="configure">更换模式或话题</button>
        <a href="#/review">打开复习本 ${icon("right", 13)}</a></div></section>`;
  }

  function handleAction(action, button) {
    if (action === "start" || action === "again") return start();
    if (action === "finish") return finish();
    if (action === "configure") { summary = null; return showTab("match"); }
    if (action === "save-missed") {
      for (const id of summary.missedIds) saveGroup(byId.get(id), summary.wrongAnswers[id]);
      summary.savedMisses = true;
      showSummary();
      announce("错配词组已加入复习本。");
      return;
    }
    if (action === "reset") { topic = skill = query = ""; shown = pageSize; showAtlas(); return find("[data-syn-query]").focus(); }
    if (action === "more") {
      find("[data-syn-list]").insertAdjacentHTML("beforeend", visible.slice(shown, shown + pageSize).map(groupCard).join(""));
      shown += pageSize;
      return updateMore();
    }
    if (action === "export") return exportGroups(visible);
    const group = byId.get(button.closest("[data-syn-card]")?.dataset.synCard);
    if (!group) return;
    if (action === "save") {
      saveGroup(group);
      button.innerHTML = icon("check", 14) + "已加入复习";
      button.disabled = true;
      announce(group.stem + " 已加入复习本。");
    } else if (action === "copy") {
      copyGroup(group).then(() => {
        if (!button.isConnected || abort.signal.aborted) return;
        button.innerHTML = icon("check", 14) + "已复制";
        announce(group.stem + " 已复制。");
      }).catch(() => {
        if (!button.isConnected || abort.signal.aborted) return;
        button.textContent = "复制失败，重试";
        announce("未能复制，请重试。");
      });
    }
  }

  studio.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const data = button.dataset;
    if (data.synTab) {
      if (tab !== data.synTab) showTab(data.synTab);
    } else if (Object.hasOwn(data, "synTopic") || Object.hasOwn(data, "synSkill")) {
      topic = data.synTopic ?? topic;
      skill = data.synSkill ?? skill;
      shown = pageSize;
      filterAtlas();
    } else if (data.synMode) {
      mode = data.synMode;
      for (const choice of panel.querySelectorAll("[data-syn-mode]")) choice.setAttribute("aria-pressed", String(choice.dataset.synMode === mode));
    } else if (data.synSide) choose(data.synSide, data.synId, event.detail === 0);
    else if (data.synAction) handleAction(data.synAction, button);
  }, options);

  studio.addEventListener("input", event => {
    if (!event.target.matches("[data-syn-query]")) return;
    query = event.target.value;
    shown = pageSize;
    filterAtlas();
  }, options);
  studio.addEventListener("change", event => {
    if (event.target.matches("[data-syn-match-topic]")) matchTopic = event.target.value;
  }, options);
  window.addEventListener("remotesync", () => {
    if (tab === "atlas") {
      for (const button of panel.querySelectorAll("[data-syn-action=save]")) {
        const saved = isSaved(button.closest("[data-syn-card]").dataset.synCard);
        if (button.disabled === saved) continue;
        button.disabled = saved;
        button.innerHTML = saved ? icon("check", 14) + "已加入复习" : "+ 加入复习";
      }
    }
    if (summary) {
      const best = personalBest(summary.mode);
      if (best && beats(best, summary.best)) {
        summary.best = best;
        if (tab === "match") find("[data-syn-metric=best]").textContent = best.correct;
      }
    }
  }, options);
  studio.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.target.closest("[data-syn-tab]") && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      showTab(event.key === "Home" ? "atlas" : event.key === "End" ? "match" : tab === "atlas" ? "match" : "atlas");
      return find(`[data-syn-tab="${tab}"]`).focus();
    }
    if (!round || tab !== "match" || event.repeat) return;
    const key = event.key.toLowerCase();
    const side = /^[1-6]$/u.test(key) ? "left" : /^[a-f]$/u.test(key) ? "right" : "";
    if (!side) return;
    event.preventDefault();
    const index = side === "left" ? Number(key) - 1 : key.charCodeAt(0) - 97;
    choose(side, round.board[side][index].id, true);
  }, options);

  showTab(tab);
  return () => { clearTimers(); abort.abort(); round = null; };
}
