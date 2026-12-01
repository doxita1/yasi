import { esc, icon } from "./icons.js";
import { listeningSets } from "./input-listening.js";
import { canonicalInputUnit, setIndex } from "./input-routes.js";
import { loadRealExamIndex } from "./training-catalog.js";
import { loadShard, paperRoute, paperTitle } from "./real-exams-index.js";
import { audioPickers, examAudioUrl, findLocalFile, importExamAudio, scriptNarrator } from "./real-exams-audio.js";
import { tedSentences } from "./ted-segments.js";
import { bindTedStudyAudio } from "./ted-study-audio.js";
import { mountExamVocabDrawer } from "./exam-vocab-drawer.js";
import { mountVocabLens, renderStudyLinks, vocabLensToggle } from "./study-links.js";

export async function loadTranscript(parts) {
  const [kind, id, number, segment, partNumber] = parts;
  const blind = number === "blind" && (parts.length === 3 ||
    (parts.length === 5 && segment === "cue" && /^[1-9]\d*$/.test(partNumber)));
  if (kind === "listening" && (parts.length === 2 || blind) && /^(?:set-)?[1-9]\d*$/.test(id)) {
    const index = setIndex("listening", id, listeningSets.length);
    if (index !== null) {
      const set = listeningSets[index];
      const initialIndex = partNumber ? Number(partNumber) - 1 : undefined;
      if (initialIndex !== undefined && initialIndex >= set.turns.reduce((n, [, line]) => n + tedSentences(line).length, 0))
        throw Error("没有找到这份听力原文。");
      return { title: set.title, set, unit: id, paperKey: "listening/" + canonicalInputUnit("listening", index),
        blind, initialIndex };
    }
  }
  if (kind === "pastpapers" && /^[1-9]\d*$/.test(number) && Number.isSafeInteger(Number(number)) &&
      (parts.length === 3 || (parts.length === 5 && segment === "part" && /^[1-4]$/.test(partNumber)))) {
    const library = await loadRealExamIndex();
    const book = library.books.find(row => row.id === id);
    const info = book?.tests.find(row => row.number === Number(number));
    if (info) {
      const shard = await loadShard(book.shard);
      const test = shard.tests.find(row => row.number === info.number);
      const n = Number(partNumber || 1);
      const part = test?.listening?.parts.find(row => row.number === n) ||
        { number: n, audioscript: test?.audioscripts?.[n] };
      if (part.audioscript?.trim()) return {
        book, info, part, title: paperTitle(book, info.number, "listening"),
        paperKey: paperRoute(book, info.number, "listening"),
      };
    }
  }
  throw Error("没有找到这份听力原文。");
}

function practiceScript(set) {
  let segment = 0;
  return set.turns.map(([speaker, text], turn) => {
    const lines = tedSentences(text);
    const body = lines.map((line, i) => {
      const n = ++segment;
      const cue = i ? `<button type="button" class="ts-sentence-cue" data-transcript-cue="${n - 1}"
        aria-label="播放该句 ${esc(line)}" disabled>▶</button>` : "";
      return `${cue}<span data-script-line data-seek-index="${n - 1}" lang="en">${esc(line)}</span>`;
    }).join(" ");
    return `<section class="ts-turn" data-script-turn="${turn}">
      <header><button type="button" class="ts-cue" data-transcript-cue="${segment - lines.length}" aria-label="播放第 ${turn + 1} 段" disabled>▶</button>
        <span>${esc(speaker)}</span></header>
      <p class="ts-prose">${body}</p>
      ${set.ted ? `<p class="ts-zh" hidden>${esc(set.zhTurns[turn])}</p>` : ""}
      ${set.questions.map((q, i) => q.turn === turn ? `<aside class="ts-evidence" hidden>
        <b>[Q${i + 1} · ${esc(q.answer)}]</b><span>${esc(q.explanation)}</span></aside>` : "").join("")}
    </section>`;
  }).join("");
}

function panel(data) {
  const { set, part, info, book, paperKey, title } = data;
  const unit = set ? "listening/" + data.unit : paperKey;
  const badge = set ? set.ted ? "TED · 演讲精听" : "IELTS · PART " + set.part : "CAMBRIDGE IELTS · PART " + part.number;
  const partNav = set ? "" : `<nav class="ts-parts" aria-label="听力稿分段">${[1,2,3,4].map(n =>
    `<a class="pill" ${n === part.number ? 'aria-current="page"' : ""} href="#/transcript/pastpapers/${book.id}/${info.number}/part/${n}">Part ${n}</a>`).join("")}</nav>`;
  return `<a class="ts-back" href="#/${esc(unit)}">← 返回听力做题页</a>
    <header class="ts-head"><div class="ts-label">${icon("headphones",15)} ${esc(badge)}</div>
      <h1>${esc(title)}</h1><p><span data-ts-caption>${set ? "听力原文复盘" : "Audioscript 原文复盘"}</span>${set?.ted ? " · " + esc(set.ted.speaker) + " · 训练版录音" : ""}</p></header>
    ${partNav}<section class="panel ts-console" aria-label="复盘工具">
      <div class="ts-transport"><audio controls preload="${set ? "auto" : "none"}" aria-label="听力录音"></audio>
      ${set ? `<div class="ts-tools" role="group" aria-label="播放倍速"><span class="ts-rate-label">播放速度</span>${[0.75,0.9,1,1.15,1.25].map(rate =>
          `<button class="pill" type="button" data-ts-rate value="${rate}" aria-pressed="${rate === 1}">${rate === 1 ? "1.0" : rate}×</button>`).join("")}
        <button class="pill" type="button" data-ts-loop aria-pressed="false" disabled>循环复读</button></div>
        <button class="pill ts-mode" type="button" data-ts-blind aria-pressed="false" aria-controls="ts-blind-lab">${icon("headphones", 16)}<span>精听盲听模式</span></button>` :
        `${audioPickers("ts")}
          <button class="btn" type="button" data-ts-read ${window.speechSynthesis ? "" : "disabled"}>朗读本段原文</button>`}</div>
      <div class="ts-tools ts-options"><span class="ts-size" role="group" aria-label="原文字号">
        <button type="button" data-ts-font="-1" aria-label="减小原文字号">A−</button>
        <button type="button" data-ts-font="1" aria-label="增大原文字号">A＋</button></span>
        ${vocabLensToggle("高频/疑难词高亮")}
        ${set ? '<button type="button" class="pill" data-ts-evidence aria-pressed="false">显示题目考点与答案定位</button>' : ""}
        ${set?.ted ? '<button type="button" class="pill" data-ts-bilingual aria-pressed="false">中英对照</button>' : ""}</div>
      <p class="ts-status" role="status"></p></section>
    ${set ? '<div id="ts-blind-lab" hidden></div>' : ""}
    <div class="ts-full"><article class="panel ts-manuscript" aria-label="听力原文">${set ? practiceScript(set) :
      `<div class="ts-past-prose ts-prose" data-script-line lang="en">${esc(part.audioscript)}</div>`}</article>
    <div data-ts-drawer></div>${renderStudyLinks({page:"transcript", paperKey, unit:data.unit,
      part: part?.number, text: set ? title + " " + (set.ted?.topic || set.subtitle || "") : part.audioscript})}</div>`;
}

function bindPractice(root, set, signal) {
  const audio = root.querySelector("audio");
  const lines = [...root.querySelectorAll("[data-seek-index]")];
  // Play controls sit beside the text, keeping the prose selectable and allowing
  // inline dictionary buttons without nested interactive elements.
  const buttons = [...root.querySelectorAll("[data-transcript-cue]")];
  const player = bindTedStudyAudio({
    set, audio, segments:buttons, loopButton:root.querySelector("[data-ts-loop]"),
    rates:root.querySelectorAll("[data-ts-rate]"), status:root.querySelector(".ts-status"), signal,
    highlight(i, prev) {
      lines[prev]?.closest(".ts-turn").removeAttribute("data-current");
      lines[i]?.closest(".ts-turn").setAttribute("data-current", "");
      buttons[prev]?.removeAttribute("aria-current");
      buttons[i]?.setAttribute("aria-current", "true");
      lines[prev]?.removeAttribute("data-current");
      lines[i]?.setAttribute("data-current", "");
    },
  });
  root.addEventListener("click", event => {
    const line = event.target.closest("[data-seek-index]");
    if (line && !event.target.closest("button,a") && !window.getSelection()?.toString()) {
      buttons[Number(line.dataset.seekIndex)].click();
    }
  }, {signal});
  return player;
}

let blindStyle;
function loadBlindStyle() {
  return blindStyle ??= new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/listening-blind.css";
    link.onload = resolve;
    link.onerror = () => { blindStyle = undefined; link.remove(); reject(Error("stylesheet")); };
    document.head.append(link);
  });
}

function bindBlindMode(root, data, player, signal) {
  const button = root.querySelector("[data-ts-blind]");
  const host = root.querySelector("#ts-blind-lab");
  const fullOnly = root.querySelectorAll(".ts-full, .ts-options, audio, [data-ts-loop]");
  const sentences = [...root.querySelectorAll("[data-seek-index]")].map(line => ({
    text: line.textContent,
    speaker: data.set.turns[Number(line.closest("[data-script-turn]").dataset.scriptTurn)][0],
  }));
  const route = "transcript/listening/" + data.unit;
  function replaceRoute(path) {
    history.replaceState(history.state, "", "#/" + path);
    root.parentElement.dataset.route = path;
  }
  let active = false, revision = 0, unmount;
  async function select(blind, updateUrl) {
    const ticket = ++revision;
    active = blind;
    unmount?.();
    unmount = undefined;
    player.stopRange();
    button.setAttribute("aria-pressed", String(blind));
    button.querySelector("span").textContent = blind ? "返回完整原文" : "精听盲听模式";
    root.querySelector("[data-ts-caption]").textContent = blind ? "精听盲听模式" : "听力原文复盘";
    root.toggleAttribute("data-blind-mode", blind);
    for (const el of fullOnly) el.hidden = blind;
    host.hidden = !blind;
    if (updateUrl) replaceRoute(route + (blind ? "/blind" : ""));
    if (!blind) return;
    root.querySelector("[data-ts-drawer] details").open = false;
    host.innerHTML = '<p role="status">正在打开逐句听写…</p>';
    try {
      const [{mountBlindDictation}] = await Promise.all([import("./listening-blind.js"), loadBlindStyle()]);
      if (signal.aborted || ticket !== revision) return;
      unmount = mountBlindDictation(host, {
        data, sentences, initialIndex: !updateUrl ? data.initialIndex : undefined,
        onNavigateSentence() {
          // After following a notebook citation, subsequent navigation resumes
          // from the learner's saved position, including on a page reload.
          if (location.hash.includes("/blind/cue/")) replaceRoute(route + "/blind");
        },
        playSentence: (i, loop) => player.playRange(i, i + 1, loop), stopSentence: player.stopRange,
      });
    } catch {
      if (signal.aborted || ticket !== revision) return;
      host.innerHTML = '<p role="alert">逐句听写暂时无法打开。</p><button type="button" class="btn" data-blind-retry>重新加载</button>';
      host.querySelector("button").addEventListener("click", () => select(true, false), {once:true, signal});
    }
  }
  button.addEventListener("click", () => select(!active, true), {signal});
  signal.addEventListener("abort", () => unmount?.(), {once:true});
  if (data.blind) void select(true, false);
}

function bindPaper(root, data, signal) {
  const { info, book, part } = data;
  const audio = root.querySelector("audio");
  const status = msg => { root.querySelector(".ts-status").textContent = msg; };
  const read = root.querySelector("[data-ts-read]");
  const narrator = scriptNarrator(read, () => audio.pause(), status);
  let url;
  function release() {
    audio.pause();
    narrator.stop();
    if (url) URL.revokeObjectURL(url);
    url = undefined;
  }
  function attach(mounted) {
    release();
    const file = findLocalFile(book.id, info, part.number);
    if (file) url = URL.createObjectURL(file);
    const src = examAudioUrl(book.id, info, part.number, url);
    if (src) audio.src = src;
    else audio.removeAttribute("src");
    audio.hidden = !src;
    status(url ? "已导入本段原版听力音频。" : mounted ? "未找到对应音频，请单独选择本段 MP3。" :
      "支持导入自备原版听力 MP3 随卷播放。" + (info.audioLayout === "full-test" ? " 本卷使用整卷录音。" : ""));
  }
  read.addEventListener("click", () => narrator.read(part.audioscript), {signal});
  audio.addEventListener("play", narrator.stop, {signal});
  audio.addEventListener("error", () => status("当前录音无法播放，请导入原版 MP3，或选择朗读本段原文。"), {signal});
  root.addEventListener("change", event => {
    if (!event.target.matches("[data-ts-directory], [data-ts-track]") || !event.target.files.length) return;
    importExamAudio(event.target, book.id, info, part.number);
    attach(true);
  }, {signal});
  signal.addEventListener("abort", release, {once:true});
  attach(false);
  return () => { audio.pause(); narrator.stop(); };
}

export function mountListeningTranscript(container, parts) {
  const root = document.createElement("section");
  root.className = "ts-page";
  container.replaceChildren(root);
  const abort = new AbortController(), {signal} = abort;
  let stopDrawer, stopLens;
  async function open() {
    const data = await loadTranscript(parts);
    if (signal.aborted) return;
    root.innerHTML = panel(data);
    const player = data.set && bindPractice(root, data.set, signal);
    const pause = player ? player.stopRange : bindPaper(root, data, signal);
    const options = {paperKey: data.paperKey, title: data.title, beforePlay: pause};
    stopLens = mountVocabLens(root, {...options, selector: "[data-script-line]"});
    stopDrawer = mountExamVocabDrawer(root.querySelector("[data-ts-drawer]"), options);
    if (player) bindBlindMode(root, data, player, signal);
    let font = 19;
    root.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-ts-font")) {
        font = Math.min(29, Math.max(15, font + Number(button.dataset.tsFont) * 2));
        root.style.setProperty("--ts-font-size", font + "px");
      }
      const evidence = button.hasAttribute("data-ts-evidence");
      if (evidence || button.hasAttribute("data-ts-bilingual")) {
        const on = button.getAttribute("aria-pressed") !== "true";
        button.setAttribute("aria-pressed", String(on));
        for (const row of root.querySelectorAll(evidence ? ".ts-evidence" : ".ts-zh")) row.hidden = !on;
      }
    }, {signal});
  }
  function load() {
    root.innerHTML = '<p role="status">正在打开听力原文…</p>';
    open().catch(error => {
      if (signal.aborted) return;
      const message = error.message === "没有找到这份听力原文。" ? error.message : "听力原文暂时无法加载，请检查网络连接后重试。";
      root.innerHTML = `<a class="ts-back" href="#/${parts[0] === "pastpapers" ? "pastpapers" : "listening"}">← 返回听力目录</a>
        <p role="alert">${esc(message)}</p><button type="button" class="btn" data-ts-retry>重新加载</button>`;
      root.querySelector("[data-ts-retry]").addEventListener("click", load, {once:true, signal});
    });
  }
  load();
  return () => { abort.abort(); stopLens?.(); stopDrawer?.(); root.remove(); };
}
