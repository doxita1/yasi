import { esc, icon } from "./icons.js";
import { dailyDiscoveries, gradeWarmup, pickWarmup, stageProgress } from "./home-learning.js";
import { getState, saveReview } from "./sync.js";

export const warmupPanel = `<section class="panel warmupCard" data-home-warmup aria-labelledby="warmup-title">
  <header class="widgetHeading"><h2 id="warmup-title">${icon("clock", 19)} 今日 15 秒热身小测</h2></header>
  <div data-warmup-body></div></section>`;

export const roadmapPanel = `<section class="panel roadmapCard" data-home-roadmap aria-labelledby="roadmap-title">
  <header class="widgetHeading"><h2 id="roadmap-title">四级 → 雅思四阶通关路线</h2>
    <span class="widgetNote">按各项训练的完成度计算</span></header>
  <ol class="roadmapSteps"></ol></section>`;

export const discoveryPanel = `<section class="discoveryShelf" data-home-discovery aria-labelledby="discovery-title">
  <header class="widgetHeading"><h2 id="discovery-title">每日精选发现架</h2><time class="widgetNote"></time></header>
  <div class="discoveryGrid">
    <article class="panel discoveryCard sentencePick" data-sentence-pick></article>
    <article class="panel discoveryCard talkPick" data-ted-pick></article>
    <article class="panel discoveryCard deskQuote" data-desk-quote></article>
  </div></section>`;

const letters = "ABCD";
const reviewKey = q => "warmup:" + q.id;

function warmupBody(q, selected) {
  const answered = selected != null;
  const correct = answered && gradeWarmup(q, selected);
  const saved = Boolean(getState().review[reviewKey(q)]);
  return `<div class="warmupQuestion" data-warmup-id="${esc(q.id)}">
    <span class="warmupKind">${esc(q.label)}</span>
    ${q.context ? `<p class="warmupContext" lang="en">${esc(q.context)}</p>` : ""}
    <h3 id="warmup-prompt">${esc(q.prompt)}</h3>
    <div class="warmupOptions" role="group" aria-labelledby="warmup-prompt">
    ${q.options.map((option, index) => {
      const verdict = answered && (index === q.answer ? "correct" : index === selected ? "wrong" : "");
      return `<button type="button" data-warmup-option="${index}" ${answered ? "disabled" : ""} ${verdict ? 'data-verdict="' + verdict + '"' : ""}>
        <span aria-hidden="true">${letters[index]}</span>${esc(option)}${verdict ? icon(verdict === "correct" ? "check" : "close", 15) : ""}</button>`;
    }).join("")}</div>
    ${answered ? `<div class="warmupResult" data-warmup-feedback role="status" tabindex="-1">
      <strong>${correct ? "答对了" : "正确答案是 " + letters[q.answer]}</strong><p>${esc(q.explanation)}</p></div>
      <div class="warmupActions"><button type="button" class="deskQuietBtn" data-warmup-next>${icon("review", 14)} 再来一题</button>
      ${correct ? "" : `<button type="button" class="deskQuietBtn" data-warmup-save ${saved ? "disabled" : ""}>${icon(saved ? "check" : "stack", 14)} ${saved ? "已加入复习本" : "加入复习本"}</button>`}</div>` : ""}
  </div>`;
}

const stageIcons = ["leaf", "layers", "chart", "flag"];
function stageDescription({ id, parts }) {
  if (id === 1) return `<a href="#/words">四级 ${parts[0].total} 词</a> · ${parts[1].total} 单元基础语法 · L0 汉译英`;
  if (id === 2) return `雅思核心词头 · ${parts[1].total} 类长难句 · 友好级 TED 精听`;
  return id === 3 ? "限时读听 · 写作二稿 · 口语追问 · 资料精练" : "本地剑雅真题库 · 三轮全真模考";
}
function stageHtml(stage) {
  const counts = stage.parts.map(p => `<li><span>${esc(p.label)}</span><b>${p.done} / ${p.total || "—"}</b></li>`).join("");
  return `<li class="roadStep" data-stage="${stage.id}">
    <div class="roadNode" aria-hidden="true">${icon(stageIcons[stage.id - 1], 19)}</div>
    <div class="roadCopy"><a class="roadLink" href="${stage.href}"><small lang="en">Stage ${stage.id}</small>
      <h3>${esc(stage.title)} ${icon("right", 13)}</h3></a><p>${stageDescription(stage)}</p>
      <details class="roadProgress"><summary aria-label="${esc(stage.title)}，完成 ${stage.percent}%，查看训练明细">
        <progress value="${stage.percent}" max="100" aria-label="${esc(stage.title)}完成度"></progress>
        <b>${stage.percent}%</b>${icon("down", 12)}</summary><ul>${counts}</ul></details>
    </div></li>`;
}

function sentenceHtml(s) {
  return `<h3 class="pickHeading">${icon("layers", 17)} 今日代表性长难句</h3>
    <span class="pickBadge">${esc(s.patternName)}</span>
    <blockquote class="pickText" lang="en">${esc(s.text)}</blockquote>
    <div class="pickInset"><b>结构骨架</b><p>${esc(s.formula)}</p></div>
    <div class="pickActions"><button type="button" class="deskQuietBtn" aria-pressed="false" data-sentence-play>${icon("play", 13)} 播放原句</button>
      <a class="miniAction" href="${esc(s.href)}">拆解本句 →</a></div>
    <audio data-sentence-audio src="${esc(s.audio)}" preload="none"></audio><span class="deskAudioStatus" data-sentence-audio-status role="status"></span>`;
}

function tedHtml(t) {
  const mode = t.mode === "listening" ? "精听" : "精读";
  return `<h3 class="pickHeading">${icon(t.mode === "listening" ? "headphones" : "book", 17)} 今日推荐 TED 演讲</h3>
    <div class="talkCover"><div class="talkCredit"><b lang="en">TED</b><span>${esc(t.level)}</span></div>
      <p lang="en">${esc(t.talkTitle)}</p><span class="talkSpeaker" lang="en">${esc(t.speaker)}</span></div>
    <h4>${esc(t.zhTitle)}</h4><p class="talkTopic">${esc(t.topic)}</p>
    <div class="pickActions"><a class="miniAction" href="${esc(t.href)}">${icon(t.mode === "listening" ? "headphones" : "book", 15)} 进入${mode}</a></div>`;
}

function expressionHtml(q) {
  const saved = Boolean(getState().review[q.reviewKey]);
  return `<div class="deskQuoteTop"><h2 class="cardTitle pickHeading">${icon("chat", 17)} 每日一句地道表达</h2>
    <span class="deskQuoteMark" aria-hidden="true">“</span></div>
    <div class="idiomHead"><strong lang="en">${esc(q.word)}</strong></div>
    <blockquote><p lang="en">${esc(q.example)}</p><footer>${esc(q.meaning)}</footer></blockquote>
    <details class="pickInset" open><summary>中式直译对照</summary><p lang="en">${esc(q.literal)}</p></details>
    <a class="deskQuoteSource" href="${esc(q.href)}">${esc(q.source)} · 去练习 ${icon("arrow", 13)}</a>
    <div class="deskQuoteActions"><button type="button" class="deskQuietBtn" data-desk-play aria-pressed="false">${icon("play", 13)} 播放朗读</button>
      <button type="button" class="deskQuietBtn" data-desk-save ${saved ? "disabled" : ""}>${icon(saved ? "check" : "stack", 14)} ${saved ? "已收藏到复习本" : "收藏到复习本"}</button>
      <audio preload="none" src="${esc(q.audio)}" data-desk-audio></audio></div><span class="deskAudioStatus" data-desk-audio-status role="status"></span>`;
}

export function bindHomeWidgets(container, { today, readChoices, rememberChoices, signal, onReview }) {
  const select = s => container.querySelector(s);
  const stageCounts = [];
  let date, mode, discoveries, examIndex, question, turn, selected;
  const audioName = el => el.hasAttribute("data-desk-audio") ? "desk" : "sentence";
  const audios = () => container.querySelectorAll("[data-sentence-audio], [data-desk-audio]");

  function drawWarmup() {
    select("[data-warmup-body]").innerHTML = warmupBody(question, selected);
  }
  function rememberWarmup() {
    rememberChoices({ ...readChoices(date), warmup: { turn, id: question.id, selected } });
  }
  function drawStages() {
    const list = select(".roadmapSteps");
    const stages = stageProgress(getState(), examIndex);
    stages.forEach((stage, i) => {
      const previous = list.children[i];
      // Preserve the open disclosure and its focus during unrelated sync notifications.
      const signature = JSON.stringify(stage.parts);
      if (stageCounts[i] === signature) return;
      const wasOpen = previous?.querySelector("details").open;
      const focused = previous?.querySelector("summary") === document.activeElement;
      if (previous) previous.outerHTML = stageHtml(stage);
      else list.insertAdjacentHTML("beforeend", stageHtml(stage));
      const row = list.children[i];
      stageCounts[i] = signature;
      if (wasOpen) row.querySelector("details").open = true;
      if (focused) row.querySelector("summary").focus({ preventScroll: true });
    });
  }
  function refresh() {
    const state = getState(), nextDate = today();
    if (date !== nextDate) {
      const saved = readChoices(nextDate).warmup;
      turn = Number.isSafeInteger(saved?.turn) && saved.turn >= 0 ? saved.turn : 0;
      question = pickWarmup(state, nextDate, turn, saved?.id);
      selected = saved?.id === question.id && Number.isInteger(saved.selected) && question.options[saved.selected] !== undefined ? saved.selected : null;
      drawWarmup();
    }
    if (nextDate !== date || mode !== state.profile.planMode) {
      const next = dailyDiscoveries(state, nextDate);
      if (nextDate !== date) {
        audios().forEach(audio => audio.pause());
        select("[data-sentence-pick]").innerHTML = sentenceHtml(next.sentence);
        select("[data-desk-quote]").innerHTML = expressionHtml(next.expression);
        const time = select(".discoveryShelf time");
        time.dateTime = nextDate;
        time.textContent = new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "long" }).format(new Date(nextDate + "T12:00:00"));
      }
      select("[data-ted-pick]").innerHTML = tedHtml(next.ted);
      discoveries = next;
      mode = state.profile.planMode;
      date = nextDate;
    }
    for (const [selector, key, label] of [
      ["[data-desk-save]", discoveries.expression.reviewKey, "收藏到复习本"],
      ["[data-warmup-save]", reviewKey(question), "加入复习本"],
    ]) {
      const button = select(selector), saved = Boolean(state.review[key]);
      if (button && button.disabled !== saved) {
        button.disabled = saved;
        button.innerHTML = icon(saved ? "check" : "stack", 14) + (saved ? " 已" : " ") + label;
      }
    }
    drawStages();
  }
  refresh();
  for (const type of ["play", "pause", "ended"]) {
    container.addEventListener(type, e => {
      if (!e.target.matches("[data-sentence-audio], [data-desk-audio]")) return;
      const name = audioName(e.target), playing = !e.target.paused;
      const button = select(`[data-${name}-play]`);
      button.setAttribute("aria-pressed", String(playing));
      button.innerHTML = icon(playing ? "headphones" : "play", 13) + (playing ? " 暂停朗读" : name === "desk" ? " 播放朗读" : " 播放原句");
    }, { capture: true, signal });
  }
  container.addEventListener("click", async event => {
    const control = event.target.closest("button");
    if (!control || control.disabled || !control.closest("[data-home-discovery], [data-home-warmup]")) return;
    if (date !== today()) { refresh(); return; }
    if (control.hasAttribute("data-warmup-option") && selected == null) {
      selected = Number(control.dataset.warmupOption);
      rememberWarmup();
      drawWarmup();
      select("[data-warmup-feedback]").focus({ preventScroll: true });
    } else if (control.hasAttribute("data-warmup-next")) {
      question = pickWarmup(getState(), date, ++turn);
      selected = null;
      rememberWarmup();
      drawWarmup();
      select("[data-warmup-option]").focus({ preventScroll: true });
    } else if (control.matches("[data-warmup-save], [data-desk-save]")) {
      const q = question, expr = discoveries.expression;
      const warmup = control.hasAttribute("data-warmup-save");
      const key = warmup ? reviewKey(q) : expr.reviewKey;
      if (!getState().review[key]) {
        const fields = warmup ? {
          word: q.prompt, meaning: q.options[q.answer], example: q.context, category: q.label,
          blockId: q.kind === "grammar" ? "grammar" : "exam", labRoute: q.href.slice(2), homeWarmup: true,
          problem: { prompt: q.prompt, context: q.context, options: q.options, answer: q.answer, explanation: q.explanation },
        } : { word: expr.word, meaning: expr.meaning, example: expr.example, category: expr.source,
          blockId: "vocab", labRoute: expr.href.slice(2), savedExpression: true };
        saveReview(key, { ...fields, due: new Date().toISOString() });
      }
      onReview();
    } else if (control.matches("[data-desk-play], [data-sentence-play]")) {
      const name = control.hasAttribute("data-desk-play") ? "desk" : "sentence";
      const audio = select(`[data-${name}-audio]`);
      if (!audio.paused) { audio.pause(); return; }
      audios().forEach(other => { if (other !== audio) other.pause(); });
      const status = select(`[data-${name}-audio-status]`);
      status.textContent = "";
      try { await audio.play(); }
      catch { if (audio.isConnected) status.textContent = "朗读暂时无法播放，请再试一次。"; }
    }
  }, { signal });
  signal.addEventListener("abort", () => audios().forEach(audio => audio.pause()), { once: true });
  return { refresh, setExamIndex(index) { examIndex = index; drawStages(); } };
}
