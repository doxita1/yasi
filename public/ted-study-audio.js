// The study player owns its audio, its local object URL and every pending seek.
// The exam player keeps its separate, single-pass playback policy.
export function bindTedStudyAudio({
  audio, set, segments, paragraphButtons = [], rates, loopButton, status, signal, highlight,
}) {
  const listening = Boolean(set.turns);
  const folder = listening ? "/input-audio/" : "/ted-audio/";
  let marks = [], paragraphStarts = [], active = -1, loop = null, clipUrl, boundaryTimer;
  let stopAt = null, pendingRange;
  function showCurrent() {
    clearTimeout(boundaryTimer);
    if (!marks.length) return;
    const now = audio.currentTime;
    if ((loop !== null || stopAt !== null) && !audio.paused && !audio.seeking) {
      const remaining = (stopAt ?? marks[loop + 1] ?? audio.duration) - now;
      if (remaining <= 0.012) {
        if (stopAt !== null) {
          stopAt = null;
          audio.pause();
        } else audio.currentTime = marks[loop];
        return;
      }
      boundaryTimer = setTimeout(showCurrent, Math.max(12, remaining * 1000 / audio.playbackRate));
    }
    const current = Math.max(0, marks.findLastIndex(time => time <= now + 0.00001));
    if (current !== active) {
      highlight(current, active);
      active = current;
    }
  }
  function enableSeek() {
    if (!marks.length || !audio.readyState) return;
    for (const button of segments) button.disabled = false;
    for (const button of paragraphButtons) button.disabled = false;
    loopButton.disabled = false;
    showCurrent();
    if (pendingRange) {
      const range = pendingRange;
      pendingRange = undefined;
      playRange(...range);
    }
  }
  async function play() {
    try { await audio.play(); }
    catch (error) {
      if (error.name !== "AbortError" && !signal.aborted)
        status.textContent = "录音暂时无法播放，请再试一次。";
    }
  }
  function stopRange() {
    pendingRange = undefined;
    stopAt = null;
    loop = null;
    clearTimeout(boundaryTimer);
    loopButton.setAttribute("aria-pressed", "false");
    audio.pause();
  }
  function playRange(first, end, repeat = false) {
    if (!marks.length || !audio.readyState) {
      pendingRange = [first, end, repeat];
      return;
    }
    loop = repeat ? first : null;
    loopButton.setAttribute("aria-pressed", String(repeat));
    stopAt = repeat ? null : marks[end] ?? audio.duration;
    audio.currentTime = marks[first];
    showCurrent();
    play();
  }
  async function loadMarks() {
    try {
      const ielts = listening && !set.ted;
      const response = await fetch(folder + (ielts ? "sentence-marks.json" : "marks.json"), { signal });
      if (!response.ok) throw Error("Missing timestamps");
      const timing = (await response.json())[set.id];
      const starts = ielts ? timing?.flat() : listening || set.ted?.sentenceAudio ? timing?.sentenceMarks?.flat() : timing?.marks;
      if (starts?.length !== segments.length) throw Error("Incomplete timeline");
      if (paragraphButtons.length) {
        paragraphStarts = timing.marks.map(time => starts.indexOf(time));
        if (paragraphStarts.length !== paragraphButtons.length || paragraphStarts.includes(-1)) throw Error("Incomplete paragraph cues");
      }
      marks = starts;
      enableSeek();
    } catch {
      if (!signal.aborted) status.textContent = "文稿定位暂不可用，仍可播放完整录音。";
    }
  }
  // Blob playback stays seekable on static sites without HTTP byte-range support.
  async function loadAudio() {
    try {
      const response = await fetch(set.audioUrl || set.ted?.audioUrl || folder + set.id + ".mp3", { signal });
      if (!response.ok) throw Error("Missing audio");
      const blob = await response.blob();
      if (signal.aborted) return;
      clipUrl = URL.createObjectURL(blob);
      audio.src = clipUrl;
    } catch {
      if (!signal.aborted) status.textContent = "录音暂时无法载入，请刷新后重试。";
    }
  }
  function seekTo(i) {
    stopAt = null;
    if (loop !== null) loop = i;
    audio.currentTime = marks[i];
    showCurrent();
    play();
  }
  for (const [i, button] of segments.entries()) button.addEventListener("click", () => seekTo(i), { signal });
  for (const [i, button] of paragraphButtons.entries())
    button.addEventListener("click", () => seekTo(paragraphStarts[i]), { signal });
  loopButton.addEventListener("click", () => {
    stopAt = null;
    loop = loop === null ? Math.max(0, active) : null;
    loopButton.setAttribute("aria-pressed", String(loop !== null));
    showCurrent();
  }, { signal });
  for (const button of rates) button.addEventListener("click", () => {
    audio.defaultPlaybackRate = audio.playbackRate = Number(button.value);
  }, { signal });
  audio.addEventListener("ratechange", () => {
    for (const button of rates)
      button.setAttribute("aria-pressed", String(audio.playbackRate === Number(button.value)));
    showCurrent();
  }, { signal });
  audio.addEventListener("loadedmetadata", enableSeek, { signal });
  for (const event of ["timeupdate", "playing", "pause", "seeked"])
    audio.addEventListener(event, showCurrent, { signal });
  audio.addEventListener("ended", () => {
    stopAt = null;
    if (loop !== null) {
      audio.currentTime = marks[loop];
      play();
    }
  }, { signal });
  audio.addEventListener("error", () => {
    status.textContent = "录音暂时无法载入，请刷新后重试。";
  }, { signal });
  window.addEventListener("pagehide", () => audio.pause(), { signal });
  signal.addEventListener("abort", () => {
    clearTimeout(boundaryTimer);
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    if (clipUrl) URL.revokeObjectURL(clipUrl);
  }, { once: true });
  loadMarks();
  loadAudio();
  return { play, playRange, stopRange };
}
