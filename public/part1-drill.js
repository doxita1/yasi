import { esc, icon } from "./icons.js";
import { getState, saveAttempt, saveReview } from "./sync.js";
import { part1Items } from "./part1-drill-data.js";

const categories = {
  phones: "电话与预约编号",
  numbers: "易混数字与金额",
  dates: "日期、星期与时间",
  spelling: "逐字母拼读与邮编",
};
const modes = { ...categories, mixed: "混合 10 题速测" };
const instructions = {
  phone: "按听到的顺序填写完整号码。空格和连字符均可省略。",
  code: "数字与字母都要填写。大小写、空格和连字符均可灵活处理。",
  integer: "根据表格所问填写数字，留意说话人随后确认的数值。",
  price: "用英镑记录金额，注意便士的位置。英镑符号可省略。",
  quantity: "按题目要求写出数值和单位，留意小数点的位置。",
  date: "写出日和月。可以用英文月份，也可以用日/月格式。",
  weekdayDate: "同时记录星期和日期，序数词词尾可省略。",
  time: "用十二小时制记录时间，也可以写出录音里的报时短语。",
  postcode: "按顺序写出字母与数字。大小写均可，邮编中间的空格可省略。",
  spelling: "逐字母写出名称，留意连续双写。大小写均可。",
};
const itemById = new Map(part1Items.map(item => [item.id, item]));
const months = "january february march april may june july august september october november december".split(" ");

function dateKey(text) {
  const numeric = /^(\d{1,2})\s*\/\s*(\d{1,2})$/.exec(text);
  if (numeric) return Number(numeric[1]) + "/" + Number(numeric[2]);
  const words = /^(?:the )?(\d{1,2})(st|nd|rd|th)? (?:of )?([a-z]+)$/.exec(text);
  const reversed = /^([a-z]+) (?:the )?(\d{1,2})(st|nd|rd|th)?$/.exec(text);
  if (!words && !reversed) return text;
  const day = Number(words ? words[1] : reversed[2]);
  const suffix = words ? words[2] : reversed[3];
  const month = words ? words[3] : reversed[1];
  const ordinal = day >= 11 && day <= 13 ? "th" : ({1: "st", 2: "nd", 3: "rd"}[day % 10] || "th");
  if (suffix && suffix !== ordinal) return text;
  const index = months.findIndex(name => month === name || month === name.slice(0, 3));
  return index >= 0 ? day + "/" + (index + 1) : text;
}

function answerKey(kind, value) {
  const text = String(value ?? "").normalize("NFKC").toLowerCase().trim().replace(/\s+/gu, " ");
  if (kind === "code" || kind === "phone") return text.replace(/[ \-‐‑–—]/gu, "");
  if (kind === "postcode") return text.replaceAll(" ", "");
  if (kind === "date") return dateKey(text);
  if (kind === "time") {
    const time = /^(\d{1,2})[:.]([0-5]\d)$/.exec(text);
    if (time) return Number(time[1]) + ":" + time[2];
  }
  if (kind === "price") {
    const price = /^£?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?$/.exec(text);
    if (price) return price[1].replaceAll(",", "").replace(/^0+(?=\d)/, "") + "." + (price[2] || "").replace(/0+$/, "");
  }
  if (kind === "integer" && /^\d{1,3}(?:,\d{3})+$/.test(text)) return text.replaceAll(",", "");
  return text;
}

export function gradePart1Answer(item, userInput) {
  const key = answerKey(item.kind, userInput);
  return Boolean(key) && [item.answer, ...(item.alternatives || [])].some(value => answerKey(item.kind, value) === key);
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sequenceFor(mode, single) {
  if (single) return [single.id];
  const ids = group => part1Items.filter(item => item.category === group).map(item => item.id);
  if (mode !== "mixed") return ids(mode);
  return shuffle(shuffle(Object.keys(categories)).flatMap((group, i) => shuffle(ids(group)).slice(0, i < 2 ? 3 : 2)));
}

// Mark only the differing span, retaining the spelling the learner entered.
function difference(value, other) {
  const a = [...value], b = [...other];
  let first = 0, tail = 0;
  while (first < Math.min(a.length, b.length) && a[first].toLowerCase() === b[first].toLowerCase()) first++;
  while (tail < Math.min(a.length, b.length) - first && a[a.length - 1 - tail].toLowerCase() === b[b.length - 1 - tail].toLowerCase()) tail++;
  const middle = a.slice(first, a.length - tail).join("");
  return esc(a.slice(0, first).join("")) + (middle ? "<mark>" + esc(middle) + "</mark>" : "") + esc(a.slice(a.length - tail).join(""));
}

// An independent clip gives the native pitch-preserving player a sample-accurate
// end, even when a suspended tab throttles timeupdate events and timers.
function clipAudio(buffer, cue) {
  const pcm = buffer.getChannelData(0);
  const from = Math.max(0, Math.round(cue.start * buffer.sampleRate));
  const end = Math.min(pcm.length, Math.round(cue.end * buffer.sampleRate));
  const length = end - from;
  if (length <= 0) throw Error("Empty cue");
  const data = new DataView(new ArrayBuffer(44 + length * 2));
  function label(at, string) {
    for (let i = 0; i < string.length; i++) data.setUint8(at + i, string.charCodeAt(i));
  }
  label(0, "RIFF");
  data.setUint32(4, 36 + length * 2, true);
  label(8, "WAVEfmt ");
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, buffer.sampleRate, true);
  data.setUint32(28, buffer.sampleRate * 2, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  label(36, "data");
  data.setUint32(40, length * 2, true);
  const peaks = new Float32Array(64);
  for (let i = 0; i < length; i++) {
    const sample = Math.max(-1, Math.min(1, pcm[from + i]));
    data.setInt16(44 + i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
    const bin = Math.floor(i * peaks.length / length);
    peaks[bin] = Math.max(peaks[bin], Math.abs(sample));
  }
  return { blob: new Blob([data.buffer], { type: "audio/wav" }), peaks, duration: length / buffer.sampleRate };
}

export function mountPart1Drill(container, { question, attemptKey } = {}) {
  const controller = new AbortController(), { signal } = controller;
  const sprites = new Map();
  let timeline, clipUrl, loading, loadedId, peaks, duration, token = 0;
  let rate = 1, draftTimer, key, run, hintOpen, single = attemptKey ? null : part1Items[question];
  container.innerHTML = '<section class="p1-arena" aria-label="Part 1 速记专项"><div data-p1-content></div><audio preload="auto" hidden aria-label="本题英式录音"></audio></section>';
  const section = container.querySelector(".p1-arena");
  const content = section.querySelector("[data-p1-content]");
  const audio = section.querySelector("audio");
  const q = selector => content.querySelector(selector);
  const current = () => itemById.get(run.sequence[run.pos]);
  const result = () => run.answers[run.pos];
  const counts = () => {
    const answers = Object.values(run.answers).filter(r => r.submitted);
    return { answered: answers.length, correct: answers.filter(r => r.correct).length, hints: answers.filter(r => r.hinted).length };
  };
  const attempts = () => Object.entries(getState().attempts || {}).filter(([, record]) =>
    record.part1Drill && Array.isArray(record.sequence) && record.sequence.length &&
    record.sequence.every(id => itemById.has(id)) && record.sequence[record.pos] && record.answers)
    .sort((a, b) => String(b[1].updatedAt).localeCompare(String(a[1].updatedAt)));
  function persist(patch = {}) {
    clearTimeout(draftTimer);
    draftTimer = null;
    const next = { ...run, ...patch };
    const saved = getState().attempts[key] || {};
    // A sync response can arrive between keypresses. Keep its submitted rows.
    const answers = { ...next.answers, ...saved.answers };
    const marked = Object.values(answers).filter(a => a.submitted);
    const completed = marked.length === next.sequence.length;
    run = saveAttempt(key, { ...next, answers, itemIndex: next.pos, total: next.sequence.length,
      graded: marked.length, correct: marked.filter(a => a.correct).length, completed,
      ...(completed && { completedAt: saved.completedAt || next.completedAt || new Date().toISOString() }) });
  }
  function flushDraft() { if (draftTimer) persist(); }
  function choose(mode, resume) {
    flushDraft();
    stopAudio();
    const match = resume && attempts().find(([k, a]) => attemptKey ? k === attemptKey : a.part1Mode === mode);
    if (match) {
      [key, run] = match;
      if (attemptKey && run.sequence[question] && (run.answers[question] || Number(question) === run.pos)) {
        run = { ...run, pos: Number(question), summary: false };
      }
      if (run.part1Mode === "single") single = itemById.get(run.sequence[0]);
    } else {
      key = "part1:" + crypto.randomUUID();
      run = {
        part1Drill: true, part1Mode: mode, sequence: sequenceFor(mode, single), answers: {}, pos: 0,
        labArea: "dictation", labRoute: "dictation/part1",
        labTitle: "Part 1 速记 · " + (modes[mode] || categories[single.category]),
        currentInput: "", hinted: false, summary: false, completed: false, startedAt: new Date().toISOString(),
      };
    }
    hintOpen = Boolean(run.hinted);
    draw();
  }
  function message(text) {
    const output = q("[data-p1-status]");
    if (output) output.textContent = text;
  }
  function stopAudio() {
    token++;
    loading = loadedId = peaks = duration = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    if (clipUrl) URL.revokeObjectURL(clipUrl);
    clipUrl = null;
  }
  async function loadCue(item) {
    const checked = async url => {
      const response = await fetch(url, { signal });
      if (!response.ok) throw Error("Audio unavailable");
      return response;
    };
    timeline ??= checked("/input-audio/part1-drills.json").then(r => r.json()).then(cues => new Map(cues.map(cue => [cue.id, cue])))
      .catch(error => { timeline = null; throw error; });
    const cue = (await timeline).get(item.id);
    if (!cue || signal.aborted) throw Error("Missing cue");
    if (!sprites.has(cue.audio)) {
      const decoded = checked(cue.audio).then(r => r.arrayBuffer()).then(bytes =>
        new OfflineAudioContext(1, 1, 22050).decodeAudioData(bytes)).catch(error => { sprites.delete(cue.audio); throw error; });
      sprites.set(cue.audio, decoded);
    }
    return { buffer: await sprites.get(cue.audio), cue };
  }
  async function prepare(item) {
    if (loadedId === item.id) return true;
    if (loading) return loading;
    const generation = token;
    loading = (async () => {
      try {
        const { buffer, cue } = await loadCue(item);
        if (generation !== token || signal.aborted) return false;
        const clip = clipAudio(buffer, cue);
        clipUrl = URL.createObjectURL(clip.blob);
        loadedId = item.id;
        peaks = clip.peaks;
        duration = clip.duration;
        audio.src = clipUrl;
        audio.defaultPlaybackRate = audio.playbackRate = rate;
        updateWave();
        return true;
      } catch {
        if (generation === token && !signal.aborted) message("录音暂时无法载入，点击播放可重试。");
        return false;
      } finally {
        if (generation === token) loading = null;
      }
    })();
    return loading;
  }
  async function play(replay = false) {
    if (!audio.paused && !replay) { audio.pause(); return; }
    const generation = token;
    if (!await prepare(current()) || generation !== token || signal.aborted || document.hidden) return;
    if (replay || audio.ended) audio.currentTime = 0;
    try { await audio.play(); }
    catch (error) { if (generation === token && error.name !== "AbortError") message("录音暂时无法播放，请再试一次。"); }
  }
  const clock = t => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  function updateWave() {
    const wave = q("[data-p1-wave]");
    if (wave && peaks) {
      const max = Math.max(...peaks, .01);
      wave.innerHTML = Array.from(peaks, peak => `<i style="--amp:${Math.max(5, Math.round(peak / max * 100))}%"></i>`).join("");
    }
    updatePlayer();
  }
  function updatePlayer() {
    const label = !audio.paused ? "暂停录音" : audio.ended ? "重听录音" : "播放录音";
    const button = q("[data-p1-play]");
    if (!button) return;
    button.setAttribute("aria-label", label);
    button.innerHTML = audio.paused ? icon("play", 23) : '<span aria-hidden="true">Ⅱ</span>';
    q("[data-p1-clock]").textContent = duration ? clock(audio.currentTime) + " / " + clock(duration) : "录音准备中";
    q("[data-p1-wave]").style.setProperty("--played", (duration ? 100 * audio.currentTime / duration : 0) + "%");
  }

  function scorecard() {
    const { answered, correct, hints } = counts();
    return `<div class="p1-score"><div><small>本轮正确率</small><strong>${answered ? Math.round(correct * 100 / answered) + "%" : "—"}</strong></div>
      <div class="p1-score-count">${correct} / ${answered} 答对${hints ? " · " + hints + " 题看过提示" : ""}</div></div>`;
  }
  function feedback(item, answer) {
    const saved = getState().review?.["part1:" + item.id];
    const mine = answer.correct ? esc(answer.text) : difference(answer.text, item.answer);
    const expected = answer.correct ? esc(item.answer) : difference(item.answer, answer.text);
    return `<aside class="p1-card p1-feedback" data-p1-feedback="${answer.correct ? "correct" : "incorrect"}" aria-label="答案核对">
      <div class="p1-verdict">${icon(answer.correct ? "check" : "search", 18)} ${answer.correct ? "答对了" : "再听辨一次"}${answer.hinted ? " · 看过提示" : ""}</div>
      <dl class="p1-answers"><div><dt>你的答案</dt><dd lang="en">${mine}</dd></div><div><dt>标准答案</dt><dd lang="en">${expected}</dd></div></dl>
      <h3>录音原文</h3><p class="p1-transcript" lang="en">${esc(item.transcript)}</p>
      <h3>听辨要点</h3><p class="p1-trap">${esc(item.trap)}</p>
      <button type="button" class="p1-link" data-p1-save ${saved ? "disabled" : ""}>${saved ? "已加入复习本" : "+ 加入复习本"}</button></aside>`;
  }
  function guide(item) {
    return `<aside class="p1-card p1-guide"><h2>作答提示</h2><p>${esc(instructions[item.kind])}</p>
      <button type="button" class="p1-link" data-p1-hint aria-keyshortcuts="H Alt+H" aria-expanded="${hintOpen}">${hintOpen ? "收起录音原文" : "查看录音原文"} <kbd>H</kbd></button>
      ${hintOpen ? `<p class="p1-transcript" lang="en">${esc(item.transcript)}</p>` : ""}
      <div class="p1-keys"><span><kbd>R</kbd> 重播</span><span><kbd>Enter</kbd> 提交 / 下一题</span><small>输入答案时，用 Alt + R 重播，Alt + H 看原文。</small></div></aside>`;
  }
  function practice() {
    const item = current(), answer = result();
    return `<div class="p1-layout"><article class="p1-card p1-practice">
      <div class="p1-question-meta"><span>${categories[item.category]}</span><span>第 ${run.pos + 1} / ${run.sequence.length} 题</span></div>
      <h2 lang="en" id="p1-prompt">${esc(item.prompt)}</h2>
      <div class="p1-player"><button class="p1-play" data-p1-play type="button" aria-label="播放录音" aria-keyshortcuts="R Alt+R">${icon("play", 23)}</button>
        <div class="p1-sound"><div class="p1-track-head"><b>英式录音</b><span data-p1-clock></span></div><div class="p1-wave" data-p1-wave aria-hidden="true"></div></div></div>
      <div class="p1-rates" role="group" aria-label="播放速度"><span>语速</span>${[.85, 1, 1.15].map(r =>
        `<button type="button" data-p1-rate="${r}" aria-pressed="${r === rate}">${r === 1 ? "1.0" : r}×</button>`).join("")}</div>
      <form class="p1-form"><label for="p1-answer">我的答案</label>
        <input id="p1-answer" data-p1-answer lang="en" type="text" maxlength="96" autocapitalize="off" autocomplete="off" spellcheck="false" aria-describedby="p1-prompt" placeholder="填写听到的信息" value="${esc(answer?.text ?? run.currentInput)}" ${answer ? "readonly" : ""}>
        <button class="p1-primary" type="submit" data-p1-submit>${answer ? run.pos === run.sequence.length - 1 ? "查看本轮成绩" : "下一题" : "核对答案"} ${icon("arrow", 16)}</button></form>
      <p role="status" data-p1-status></p></article>${answer ? feedback(item, answer) : guide(item)}</div>`;
  }
  function summary() {
    const { answered, correct, hints } = counts();
    return `<section class="p1-card p1-summary"><h2>本轮成绩</h2>
      <p>完成 ${answered} 题，答对 ${correct} 题，其中 ${hints} 题作答前看过原文。</p>
      <ol>${run.sequence.map((id, i) => {
        const item = itemById.get(id), r = run.answers[i];
        return `<li><span>${r.correct ? "✓ 答对" : "待巩固"}</span><strong lang="en">${esc(item.answer)}</strong>
          <span lang="en">${r.correct ? "" : "← " + esc(r.text)}</span></li>`;
      }).join("")}</ol><button type="button" class="p1-primary" data-p1-restart>${run.part1Mode === "mixed" ? "再测 10 题" : "再练一轮"} ${icon("arrow", 16)}</button></section>`;
  }
  function draw() {
    content.innerHTML = `<a class="p1-back" href="#/dictation">${icon("left", 15)} 全部听写</a>
      <header class="p1-header"><div><h1>Part 1 速记专项</h1><p>听懂对话里的关键信息，把它准确填进表格。</p></div>${scorecard()}</header>
      <div class="p1-modes" role="group" aria-label="专项题型">${Object.entries(modes).map(([mode, label]) =>
        `<button type="button" data-p1-mode="${mode}" aria-pressed="${run.part1Mode === mode}">${mode === "mixed" ? icon("layers", 15) : ""}${label}</button>`).join("")}</div>
      ${run.summary ? summary() : practice()}`;
    if (!run.summary) {
      updateWave();
      void prepare(current());
    }
  }

  function submit() {
    if (run.summary) return;
    const item = current();
    if (result()) {
      stopAudio();
      if (run.pos === run.sequence.length - 1 && run.completed) persist({ summary: true });
      else persist({ pos: run.pos + 1, currentInput: "", hinted: false });
      hintOpen = false;
      draw();
      (q("[data-p1-play]") || q("[data-p1-restart]"))?.focus({ preventScroll: true });
      return;
    }
    const input = q("[data-p1-answer]").value.trim();
    if (!input) { message("请先写下听到的信息。"); q("[data-p1-answer]").focus(); return; }
    const correct = gradePart1Answer(item, input);
    const answers = { ...run.answers, [run.pos]: { text: input, correct, hinted: run.hinted,
      submitted: true, submittedAt: new Date().toISOString() } };
    persist({ answers, currentInput: input });
    draw();
    message(correct ? "答对了。" : "已核对，请查看标准答案和听辨要点。");
    q("[data-p1-submit]").focus({ preventScroll: true });
  }
  function toggleHint() {
    if (result() || run.summary) return;
    hintOpen = !hintOpen;
    if (hintOpen && !run.hinted) persist({ hinted: true });
    draw();
  }
  function saveItem() {
    const item = current(), r = result(), id = "part1:" + item.id;
    if (!r || getState().review[id]) return;
    saveReview(id, {
      word: item.answer, meaning: item.trap, example: item.transcript,
      category: categories[item.category], labTitle: run.labTitle,
      labRoute: "dictation/part1/q" + (part1Items.indexOf(item) + 1),
      blockId: "exam", tiers: { 掌握: "learning" }, due: new Date().toISOString(),
      savedExpression: r.correct,
      problem: { prompt: item.prompt + "\n" + item.transcript, correctAnswer: item.answer, userAnswer: r.text, explanation: item.trap },
    });
    const button = q("[data-p1-save]");
    button.disabled = true;
    button.textContent = "已加入复习本";
    message("已加入复习本。");
  }
  section.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-p1-play")) void play();
    else if (button.hasAttribute("data-p1-hint")) { toggleHint(); q("[data-p1-hint]").focus({ preventScroll: true }); }
    else if (button.hasAttribute("data-p1-save")) saveItem();
    else if (button.hasAttribute("data-p1-restart")) choose(run.part1Mode, false);
    else if (button.dataset.p1Mode) {
      if (button.dataset.p1Mode === run.part1Mode) return;
      if (single || attemptKey) {
        history.replaceState(history.state, "", "#/dictation/part1");
        container.dataset.route = "dictation/part1";
      }
      single = null;
      attemptKey = null;
      choose(button.dataset.p1Mode, true);
      q(`[data-p1-mode="${button.dataset.p1Mode}"]`).focus({ preventScroll: true });
    } else if (button.dataset.p1Rate) {
      rate = Number(button.dataset.p1Rate);
      audio.defaultPlaybackRate = audio.playbackRate = rate;
      for (const b of section.querySelectorAll("[data-p1-rate]")) b.setAttribute("aria-pressed", String(Number(b.dataset.p1Rate) === rate));
    }
  }, { signal });
  section.addEventListener("submit", e => { e.preventDefault(); submit(); }, { signal });
  section.addEventListener("input", e => {
    if (!e.target.matches("[data-p1-answer]") || result()) return;
    run = { ...run, currentInput: e.target.value };
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => persist(), 300);
  }, { signal });
  document.addEventListener("keydown", e => {
    if (signal.aborted || run.summary || e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.metaKey ||
      (e.target !== document.body && e.target !== container && !section.contains(e.target))) return;
    const editing = e.target.matches?.("input:not([readonly]),textarea,select,[contenteditable=true]");
    if (e.key === "Enter" && !e.target.closest?.("button,a") && !e.altKey) {
      e.preventDefault(); submit(); return;
    }
    if (editing && !e.altKey) return;
    if (e.key.toLowerCase() === "r") { e.preventDefault(); void play(true); }
    if (e.key.toLowerCase() === "h" && !result()) {
      e.preventDefault(); toggleHint();
      q(editing ? "[data-p1-answer]" : "[data-p1-hint]")?.focus({ preventScroll: true });
    }
  }, { signal });
  for (const event of ["timeupdate", "play", "pause", "ended", "loadedmetadata"]) audio.addEventListener(event, updatePlayer, { signal });
  audio.addEventListener("error", () => { if (loadedId) message("录音暂时无法播放，请重新进入本题。"); }, { signal });
  function suspend() { flushDraft(); audio.pause(); }
  window.addEventListener("pagehide", suspend, { signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) suspend(); }, { signal });
  const latest = attempts().find(([, a]) => Object.hasOwn(modes, a.part1Mode));
  choose(single ? "single" : latest?.[1].part1Mode || "phones", !single);
  return () => { flushDraft(); controller.abort(); stopAudio(); sprites.clear(); };
}
