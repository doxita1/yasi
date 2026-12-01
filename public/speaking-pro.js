import { esc, icon } from "./icons.js";

const cueStarters = ["背景/对象", "经过细节", "转折/感受", "总结/影响"];
const fillerTerms = ["um", "uh", "er", "like", "you know", "actually", "basically", "very", "so"];
const discourse = [
  {
    id: "opening", name: "起承 / 引出观点", phrase: "To be honest",
    pattern: /\b(?:honestly|to\s+be\s+honest|generally\s+speaking)\b/gi,
    example: "To be honest, I nearly turned round and went home.",
    hint: "想说出真实想法时，先用这几个词起头。",
  },
  {
    id: "example", name: "举例子", phrase: "For instance",
    pattern: /\b(?:for\s+instance|take\s+(?:[\p{Script=Latin}\d'’-]+[,\s]+){1,24}as\s+an\s+example)\b/giu,
    example: "For instance, my sister cycles to work even when it rains.",
    hint: "先点出一个人或一件事，再讲一个看得见的细节。",
  },
  {
    id: "contrast", name: "转折 / 权衡", phrase: "Having said that",
    pattern: /\b(?:having\s+said\s+that|on\s+the\s+other\s+hand|though)\b/gi,
    example: "It was a lovely flat. Having said that, the buses stopped at eight.",
    hint: "给出第一印象后，补上让你犹豫的另一面。",
  },
  {
    id: "reflection", name: "收尾 / 反思", phrase: "Looking back",
    pattern: /\b(?:looking\s+back|all\s+in\s+all|in\s+the\s+long\s+run)\b/gi,
    example: "Looking back, I wish I'd asked her for help a bit sooner.",
    hint: "回到当时的选择，说说你现在怎么看。",
  },
];

const paceLabels = {
  empty: "待转述", slow: "语速较慢", measured: "稍慢于参考区间",
  natural: "自然语速", brisk: "稍快于参考区间", rushed: "语速较快",
};
const paceTips = {
  empty: "写下自己的英语原话，再对照时长回听。",
  slow: "回听两句之间的空白，试着把一个完整意思连起来说。",
  measured: "试着把一个具体细节接在观点后面，听听停顿是否自然。",
  natural: "回听时留意重音和意群，听者能跟上你的思路吗？",
  brisk: "在转折或换例子之前留半拍，让意思更清楚。",
  rushed: "选一句信息最密的话，在两个意群之间停一下再说。",
};

export function classifyPace(wpm) {
  if (!Number.isFinite(wpm) || wpm < 0) return "empty";
  if (wpm < 105) return "slow";
  if (wpm < 120) return "measured";
  if (wpm <= 160) return "natural";
  return wpm <= 180 ? "brisk" : "rushed";
}

const fillerPattern = /(?<![\p{L}\p{N}_-])(?:um|uh|er|like|you\s+know|actually|basically|very|so)(?![\p{L}\p{N}_-])/giu;
const normalize = phrase => phrase.toLowerCase().replace(/\s+/g, " ");

export function analyzeFluency(text, seconds) {
  const answer = String(text ?? "");
  const words = (answer.match(/[\p{Script=Latin}\d]+(?:['’-][\p{Script=Latin}\d]+)*/gu) || []).length;
  const rate = words && Number.isFinite(seconds) && seconds > 0 ? words * 60 / seconds : null;
  const wpm = rate === null ? null : Math.round(rate);
  const fillers = Object.fromEntries(fillerTerms.map(term => [term, 0]));
  for (const [term] of answer.matchAll(fillerPattern)) fillers[normalize(term)]++;
  const markers = Object.fromEntries(discourse.map(({ id, pattern }) =>
    [id, (answer.match(pattern) || []).map(normalize)]));
  const coverage = Object.values(markers).filter(matches => matches.length).length;
  return { words, wpm, pace: classifyPace(rate), fillers, markers, coverage };
}

// The stored deadline is authoritative, even after a hidden tab misses a tick.
export function part2Phase(timer, now = Date.now()) {
  const ready = { phase: "ready", elapsed: 0, remaining: 60, minimum: false, examiner: false };
  if (!Number.isFinite(timer?.end) || !["准备", "陈述"].includes(timer.label)) return ready;
  // Older preparation timers expired at 60 s and never started a speech.
  if (timer.label === "准备" && timer.expired && !timer.twoPhase) return ready;
  const stopped = Number.isFinite(timer.stoppedAt);
  const at = stopped ? timer.stoppedAt : now;
  const speechStart = timer.label === "准备" ? timer.end : timer.end - 120_000;
  if (timer.label === "准备" && at < speechStart) {
    const remaining = Math.min(60, Math.ceil((speechStart - at) / 1000));
    return { ...ready, phase: "prep", elapsed: 60 - remaining, remaining };
  }
  const elapsed = Math.min(120, Math.max(0, Math.floor((at - speechStart) / 1000)));
  const examiner = elapsed >= 120;
  return {
    phase: examiner ? "finished" : stopped ? "stopped" : "speak",
    elapsed, remaining: 120 - elapsed, minimum: elapsed >= 60, examiner,
  };
}

const clock = seconds => [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");

export function renderPart2Exam() {
  return `<section class="sp-exam" data-sp-exam data-phase="ready" aria-label="Part 2 模拟考场">
    <div class="sp-exam-head"><h3>Part 2 模拟计时</h3><span class="sp-clock" data-ol-clock><span class="sp-clock-label"></span> <b class="sp-clock-value"></b></span></div>
    <div class="sp-phases" role="group" aria-label="选择计时阶段">
      <button type="button" class="sp-phase" data-ol="prep" data-phase="prep" aria-pressed="false" aria-label="开始 1 分钟审题提纲"><span>01:00</span><b>开始审题</b></button>
      <button type="button" class="sp-phase" data-ol="solo" data-phase="speak" aria-pressed="false" aria-label="开始 2 分钟正式陈述"><span>02:00</span><b>开始陈述</b></button>
    </div>
    <div class="sp-track" data-sp-track role="progressbar" aria-label="陈述时长（秒）" aria-valuemin="0" aria-valuemax="120" aria-valuenow="0"><i class="sp-fill"></i></div>
    <div class="sp-marks"><span>01:00 达标线</span><span>02:00 考官叫停线</span></div>
    <p class="sp-prompt" data-sp-prompt role="status"></p>
  </section>`;
}

export function renderCueStarters() {
  return `<div class="sp-cues" role="group" aria-label="添加提纲提示">${cueStarters.map((label, index) =>
    `<button type="button" class="sp-chip" data-sp-cue="${index}" aria-label="添加提纲提示 · ${label}"><span aria-hidden="true">＋</span>${label}</button>`).join("")}</div>`;
}

const phasePrompts = {
  ready: "先开始审题，1 分钟后自动进入陈述。",
  prep: "记下关键词，把最想讲的一个细节放在提纲里。",
  speak: "现在开始陈述，可以录下自己的回答。",
  minimum: "已过 1 分钟达标线，继续自然展开细节",
  finished: "已满 2 分钟，可自然收尾并停止录音",
  stopped: "本次陈述已结束，可以回听并整理转述。",
};

export function paintPart2Exam(container, timer, now = Date.now()) {
  const state = part2Phase(timer, now);
  const host = container.querySelector("[data-sp-exam]");
  if (!host) return state;
  const { phase, elapsed, minimum, remaining } = state;
  // Render once per visible second. Keep the live status quiet between milestones.
  const stamp = phase + "-" + remaining;
  if (host.dataset.tick === stamp) return state;
  host.dataset.tick = stamp;
  host.dataset.phase = phase;
  const isPrep = phase === "prep" || phase === "ready";
  const seconds = isPrep ? 0 : elapsed;
  const label = isPrep ? "准备" : phase === "stopped" ? "已陈述" : "陈述";
  host.querySelector(".sp-clock-label").textContent = label;
  host.querySelector(".sp-clock-value").textContent = clock(phase === "stopped" ? elapsed : remaining);
  host.querySelector('[data-phase="prep"]').setAttribute("aria-pressed", String(phase === "prep"));
  host.querySelector('[data-phase="speak"]').setAttribute("aria-pressed", String(phase === "speak"));
  host.querySelector(".sp-fill").style.width = (seconds / 120 * 100) + "%";
  host.querySelector("[data-sp-track]").setAttribute("aria-valuenow", seconds);
  const prompt = host.querySelector("[data-sp-prompt]");
  const message = phasePrompts[phase === "speak" && minimum ? "minimum" : phase];
  if (prompt.textContent !== message) prompt.textContent = message;
  return state;
}

export function renderMicMeter() {
  return `<div class="sp-meter" data-sp-meter data-active="false" data-reduced="false">
    <span class="sp-bars" aria-hidden="true">${'<i class="sp-bar"></i>'.repeat(24)}</span>
    <span class="sp-level" aria-hidden="true"><i class="sp-level-fill"></i></span>
    <small class="sp-meter-label">输入电平</small>
  </div>`;
}

// The recorder owns the stream. This meter borrows its audio without playing it back.
export function createMicMeter() {
  let context, source, analyser, samples, frame, preference, host, levelBar;
  let bars = [], reduced = false, unavailable = false, lastPaint = -Infinity;
  function updateState() {
    if (!host) return;
    host.dataset.active = String(Boolean(analyser));
    host.dataset.reduced = String(reduced);
    host.querySelector(".sp-meter-label").textContent = unavailable ? "电平不可用" : analyser ? "实时电平" : "输入电平";
  }
  function bind(element) {
    host = element;
    bars = Array.from(host?.querySelectorAll(".sp-bar") || []);
    levelBar = host?.querySelector(".sp-level-fill");
    updateState();
  }
  function stop() {
    if (frame != null) window.cancelAnimationFrame(frame);
    frame = null;
    try { source?.disconnect(); } catch {}
    try { analyser?.disconnect(); } catch {}
    try { if (context && context.state !== "closed") context.close().catch(() => {}); } catch {}
    context = source = analyser = samples = preference = null;
    unavailable = reduced = false;
    lastPaint = -Infinity;
    for (const bar of bars) bar.style.removeProperty("transform");
    levelBar?.style.removeProperty("transform");
    updateState();
  }
  function fail() {
    stop();
    unavailable = true;
    updateState();
  }
  function tick(timestamp) {
    try {
      if (reduced !== Boolean(preference?.matches)) {
        reduced = Boolean(preference?.matches);
        updateState();
      }
      if (host && timestamp - lastPaint >= (reduced ? 250 : 32)) {
        lastPaint = timestamp;
        analyser.getByteTimeDomainData(samples);
        // RMS per slice gives quiet speech a visible shape without amplifying clicks.
        const size = Math.floor(samples.length / 24);
        let total = 0;
        for (let bar = 0; bar < 24; bar++) {
          let energy = 0;
          for (let k = bar * size; k < (bar + 1) * size; k++) {
            energy += ((samples[k] - 128) / 128) ** 2;
          }
          total += energy;
          if (!reduced && bars[bar]) {
            const height = Math.min(1, 0.08 + 2.8 * Math.sqrt(energy / size));
            bars[bar].style.transform = "scaleY(" + height.toFixed(3) + ")";
          }
        }
        if (reduced && levelBar) {
          const level = Math.min(1, 2.8 * Math.sqrt(total / (size * 24)));
          levelBar.style.transform = "scaleX(" + level.toFixed(2) + ")";
        }
      }
      frame = window.requestAnimationFrame(tick);
    } catch { fail(); }
  }
  function start(stream) {
    stop();
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return fail();
      const active = context = new Audio();
      source = context.createMediaStreamSource(stream);
      analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      samples = new Uint8Array(analyser.fftSize);
      preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
      reduced = Boolean(preference?.matches);
      if (active.state === "suspended") active.resume().catch(() => { if (active === context) fail(); });
      updateState();
      frame = window.requestAnimationFrame(tick);
    } catch { fail(); }
  }
  return { bind, start, stop };
}

export function renderFluencyPanel() {
  return `<section class="sp-diagnostics" data-sp-diagnostics aria-label="流利度诊断">
    <header class="sp-section-head"><h2>${icon("chart", 19)} 流利度诊断</h2>
      <label class="sp-duration">参考时长<select data-sp-duration aria-label="转述参考时长">
      ${[60, 90, 120].map(n => `<option value="${n}">${n} 秒</option>`).join("")}</select></label>
      <small class="sp-rec-duration" data-sp-recorded hidden></small>
    </header>
    <div class="sp-pace-block"><div class="sp-wpm"><small>估计语速</small><div><strong data-sp-wpm>—</strong> <span lang="en">WPM</span></div></div>
      <div class="sp-pace-detail"><b data-sp-pace></b><p data-sp-pace-tip></p></div></div>
    <div class="sp-range" aria-hidden="true"><i class="sp-range-target"></i><i class="sp-range-pin" hidden></i></div>
    <div class="sp-range-labels"><span data-sp-word-count></span><span>自然参考区间 120–160 WPM</span></div>
    <section class="sp-analysis-row"><h3>口语填充词</h3><div class="sp-filler-list" data-sp-fillers></div><p class="sp-note" data-sp-filler-tip></p></section>
    <section class="sp-analysis-row"><div class="sp-section-head"><h3>自然口语衔接</h3><small data-sp-coverage></small></div>
      <div class="sp-markers">${discourse.map(({ id, name, phrase }) => `<button type="button" class="sp-marker" data-sp-marker="${id}" data-covered="false" aria-expanded="false" aria-controls="sp-inspiration"><span class="sp-marker-name"><span class="sp-marker-icon" aria-hidden="true">＋</span>${name}</span><span class="sp-marker-phrase" lang="en">${phrase}</span></button>`).join("")}</div>
      <p class="sp-note">点选一类衔接词，看看它在句子里怎么用。</p>
      <div id="sp-inspiration" class="sp-inspiration" data-sp-inspiration hidden><p lang="en"></p><small></small></div>
    </section>
  </section>`;
}

function fillerTip(sorted) {
  if (!sorted.length) return "这段转述中没有出现常见填充词。";
  const [first, count] = sorted[0];
  if (count === 1) return "回听这些词出现的位置，有实际意思的表达可以保留。";
  if (["um", "uh", "er", "you know"].includes(first)) return "下次说到「" + first + "」时，试着用一次短暂停顿替代。";
  if (first === "very") return "回听「very」后面的形容词，挑一处用具体细节说清程度。";
  return "回听「" + first + "」出现的几处，试着省去一处，再听句意是否完整。";
}

export function mountSpeakingTools(container, { recordedSeconds, referenceSeconds = 60, onReferenceChange } = {}) {
  const host = container.querySelector("[data-sp-diagnostics]");
  const transcript = container.querySelector("#ol-transcript");
  const notes = container.querySelector("#ol-notes");
  const at = name => host.querySelector(`[data-sp-${name}]`);
  const duration = at("duration");
  duration.value = String([60, 90, 120].includes(Number(referenceSeconds)) ? Number(referenceSeconds) : 60);
  const markerButtons = Array.from(host.querySelectorAll("[data-sp-marker]"));
  let selectedMarker, matches = {};
  function paintExample() {
    const box = at("inspiration");
    box.hidden = !selectedMarker;
    if (!selectedMarker) return;
    const entry = discourse.find(item => item.id === selectedMarker);
    const used = [...new Set(matches[entry.id])];
    box.querySelector("p").textContent = entry.example;
    box.querySelector("small").textContent = (used.length ? "转述中出现了「" + used.join("」、「") + "」。" : "") + entry.hint;
  }
  function refresh(nextSeconds) {
    if (nextSeconds !== undefined) recordedSeconds = nextSeconds;
    const hasTake = Number.isFinite(recordedSeconds) && recordedSeconds > 0;
    const seconds = hasTake ? recordedSeconds : Number(duration.value);
    const metrics = analyzeFluency(transcript.value, seconds);
    matches = metrics.markers;
    duration.closest("label").hidden = hasTake;
    duration.disabled = hasTake;
    at("recorded").hidden = !hasTake;
    at("recorded").textContent = "最近录音 " + clock(Math.round(seconds));
    // Show the threshold direction when rounding would suggest the adjacent band.
    const nearBoundary = { slow: "<105", measured: "<120", brisk: ">160", rushed: ">180" };
    at("wpm").textContent = metrics.pace === classifyPace(metrics.wpm)
      ? metrics.wpm ?? "—" : nearBoundary[metrics.pace];
    at("pace").dataset.pace = metrics.pace;
    at("pace").textContent = paceLabels[metrics.pace];
    at("pace-tip").textContent = paceTips[metrics.pace];
    at("word-count").textContent = metrics.words + " 词 / " + seconds + " 秒";
    const pin = host.querySelector(".sp-range-pin");
    pin.hidden = metrics.wpm === null;
    pin.style.left = Math.min(100, Math.max(0, ((metrics.wpm || 0) - 60) / 160 * 100)) + "%";
    const sorted = Object.entries(metrics.fillers).filter(([, count]) => count).sort((a,b) => b[1] - a[1]);
    at("fillers").innerHTML = sorted.map(([term, count]) =>
      `<span class="sp-filler" data-sp-filler="${esc(term)}"><b lang="en">${esc(term)}</b> × ${count}</span>`).join("");
    at("filler-tip").textContent = metrics.words ? fillerTip(sorted) : "转述时保留原话里的 um、like 等词，回听时更容易找到重复的地方。";
    at("coverage").textContent = metrics.coverage + " / 4 类";
    for (const [index, button] of markerButtons.entries()) {
      const { id, name, phrase } = discourse[index];
      const covered = metrics.markers[id].length > 0;
      button.dataset.covered = String(covered);
      button.querySelector(".sp-marker-icon").textContent = covered ? "✓" : "＋";
      button.querySelector(".sp-marker-phrase").textContent = metrics.markers[id][0] || phrase;
      button.setAttribute("aria-label", name + (covered ? "，转述中已使用" : "，转述中尚未使用") + "，查看说法");
    }
    if (selectedMarker) paintExample();
  }
  const onInput = () => refresh();
  function onChange() {
    onReferenceChange?.(Number(duration.value));
    refresh();
  }
  function onClick(event) {
    const cue = event.target.closest("[data-sp-cue]");
    if (cue && notes) {
      const label = cueStarters[Number(cue.dataset.spCue)];
      if (!label) return;
      const prefix = notes.value && !notes.value.endsWith("\n") ? "\n" : "";
      notes.setRangeText(prefix + label + "：", notes.value.length, notes.value.length, "end");
      notes.focus({ preventScroll: true });
      notes.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    const button = event.target.closest("[data-sp-marker]");
    if (!button) return;
    const active = button.getAttribute("aria-expanded") !== "true";
    markerButtons.forEach(b => b.setAttribute("aria-expanded", String(b === button && active)));
    selectedMarker = active ? button.dataset.spMarker : null;
    paintExample();
  }
  container.addEventListener("click", onClick);
  duration.addEventListener("change", onChange);
  transcript.addEventListener("input", onInput);
  refresh();
  return { refresh, dispose() {
    container.removeEventListener("click", onClick);
    duration.removeEventListener("change", onChange);
    transcript.removeEventListener("input", onInput);
  } };
}
