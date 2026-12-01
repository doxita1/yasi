import { icon } from "./icons.js";

const scenes = [
  ["off", "静音", "Off"], ["rain", "细雨声", "Rain"],
  ["library", "书馆氛围", "Library"], ["waves", "静谧海浪", "Waves"],
];
const defaults = { soundscape: "off", volume: 40, chime: false };

function preferences(value) {
  return {
    soundscape: scenes.some(([id]) => id === value?.soundscape) ? value.soundscape : defaults.soundscape,
    volume: Number.isFinite(value?.volume) ? Math.round(Math.max(0, Math.min(100, value.volume))) : defaults.volume,
    chime: value?.chime === true,
  };
}

function noiseBuffer(context, scene) {
  const rate = context.sampleRate, length = Math.round(6 * rate), overlap = Math.round(0.12 * rate);
  const buffer = context.createBuffer(1, length, rate), samples = buffer.getChannelData(0);
  let bass = 0, mid = 0, treble = 0, drops = 0;
  const decay = Math.exp(-1 / (rate * 0.045));
  for (let i = 0; i < length + overlap; i++) {
    const white = Math.random() * 2 - 1;
    let sample;
    if (scene === "library") {
      bass = (bass + 0.02 * white) / 1.02;
      sample = bass * 3.5;
    } else {
      // Three pink-noise poles supply progressively shorter correlation times.
      bass = 0.99765 * bass + white * 0.099046;
      mid = 0.963 * mid + white * 0.2965164;
      treble = 0.57 * treble + white * 1.0526913;
      sample = 0.2 * (bass + mid + treble + white * 0.1848);
      if (scene === "rain") {
        drops = Math.random() < 4 / rate ? 0.32 : drops * decay;
        sample *= 0.75 + drops;
      }
    }
    if (i < length) samples[i] = sample;
    else {
      // Continue the tail into the beginning for a seamless loop.
      const j = i - length, blend = j / overlap;
      samples[j] = sample * (1 - blend) + samples[j] * blend;
    }
  }
  return buffer;
}

function soundscape(voice, scene) {
  const { context, gain, sources } = voice;
  const noise = context.createBufferSource();
  sources.push(noise);
  noise.buffer = noiseBuffer(context, scene);
  noise.loop = true;
  const tone = context.createBiquadFilter();
  tone.type = scene === "rain" ? "bandpass" : "highpass";
  tone.frequency.value = scene === "rain" ? 1450 : 35;
  tone.Q.value = 0.55;
  const low = context.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = { rain: 3800, library: 600, waves: 1800 }[scene];
  low.Q.value = 0.65;
  noise.connect(tone);
  tone.connect(low);
  if (scene === "waves") {
    const swell = context.createGain(), depth = context.createGain(), lfo = context.createOscillator();
    sources.push(lfo);
    swell.gain.value = 0.58;
    depth.gain.value = 0.36;
    lfo.frequency.value = 0.12;
    lfo.connect(depth);
    depth.connect(swell.gain);
    low.connect(swell);
    swell.connect(gain);
    lfo.start();
  } else low.connect(gain);
  noise.start();
}

export function createFocusAudio({
  storage, storageKey = "yasi-focus-audio-v1", AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext,
  onPlayingChange = () => {},
} = {}) {
  let config = { ...defaults }, voice, running = false, disposed = false, playing = false;
  try {
    storage ??= globalThis.localStorage;
    config = preferences(JSON.parse(storage?.getItem(storageKey) || "null"));
  } catch { /* Preferences remain usable when storage is unavailable. */ }

  function announce() {
    const audible = Boolean(voice && voice.kind !== "bell" && voice.context.state === "running");
    if (playing !== audible) { playing = audible; onPlayingChange(playing); }
  }
  function release() {
    if (!voice) return;
    const { context, sources, gain } = voice;
    voice = undefined;
    context.onstatechange = null;
    for (const source of sources) {
      source.onended = null;
      try { source.stop(); } catch { /* An unfinished graph may contain an unstarted source. */ }
      source.disconnect();
    }
    gain?.disconnect();
    if (context.state !== "closed") void context.close().catch(() => {});
    announce();
  }
  function setVolume() {
    const level = (config.volume / 100) ** 1.5 * 0.55;
    voice.gain.gain.setTargetAtTime(level, voice.context.currentTime, 0.035);
  }
  function open(kind, build) {
    release();
    if (disposed || !AudioContext) return;
    try {
      const context = new AudioContext();
      const current = voice = { context, sources: [], kind };
      current.gain = context.createGain();
      current.gain.gain.value = 0;
      current.gain.connect(context.destination);
      setVolume();
      build(current);
      context.onstatechange = announce;
      if (context.state !== "running") void context.resume().catch(() => { if (voice === current) release(); });
      announce();
    } catch { release(); }
  }
  function sync() {
    if (disposed) return;
    if (!config.volume) return release();
    if (!running || config.soundscape === "off") {
      if (voice?.kind === "bell" && config.chime) setVolume();
      else release();
    } else if (voice?.kind === config.soundscape) setVolume();
    else open(config.soundscape, current => soundscape(current, config.soundscape));
  }
  function playCompletionChime() {
    if (!config.chime || !config.volume) return;
    open("bell", current => {
      const { context, gain, sources } = current, now = context.currentTime;
      for (const [frequency, level, duration] of [[523.25, 0.22, 1.4], [1046.50, 0.07, 0.95], [1569.75, 0.035, 0.58]]) {
        const note = context.createOscillator(), envelope = context.createGain();
        sources.push(note);
        note.frequency.value = frequency;
        envelope.gain.setValueAtTime(0.0001, now);
        envelope.gain.exponentialRampToValueAtTime(level, now + 0.025);
        envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        note.connect(envelope);
        envelope.connect(gain);
        if (frequency === 523.25) note.onended = () => { if (voice === current) release(); };
        note.start(now);
        note.stop(now + duration);
      }
    });
  }
  return {
    get config() { return { ...config }; },
    get playing() { return playing; },
    configure(patch) {
      config = preferences({ ...config, ...patch });
      try { storage?.setItem(storageKey, JSON.stringify(config)); } catch { /* Keep settings for this session. */ }
      sync();
    },
    setRunning(active) {
      if (voice?.kind === "bell") release();
      running = Boolean(active);
      sync();
    },
    playCompletionChime,
    dispose() { disposed = true; release(); },
  };
}

const sceneGlyphs = {
  off: '<path d="M11 5 6 9H3v6h3l5 4zM16 9l6 6m0-6-6 6"/>',
  rain: '<path d="M6 14a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.3 1A3.5 3.5 0 1 1 18 14M7 17l-1 3m6-3-1 3m6-3-1 3"/>',
  waves: '<path d="M2 7q2.5 3 5 0t5 0t5 0t5 0M2 12q2.5 3 5 0t5 0t5 0t5 0M2 17q2.5 3 5 0t5 0t5 0t5 0"/>',
};

export function mountFocusSoundscapes(root, storageKey, onPlayingChange) {
  const q = selector => root.querySelector(selector);
  const available = Boolean(globalThis.AudioContext || globalThis.webkitAudioContext);
  root.innerHTML = `<div class="st-room-head"><h3>专注白噪音</h3><small data-focus-audio-status></small></div>
    <div class="st-scenes" role="group" aria-label="环境音选择">${scenes.map(([id, label, english]) => {
      const glyph = id === "library" ? icon("book", 18) :
        `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${sceneGlyphs[id]}</svg>`;
      return `<button type="button" data-focus-scene="${id}">${glyph}<span>${label}<small lang="en">${english}</small></span></button>`;
    }).join("")}</div>
    <label class="st-volume">音量<input type="range" min="0" max="100" step="1" data-focus-volume><output data-focus-level></output></label>
    <label class="st-chime"><input type="checkbox" data-focus-chime>结束时轻响</label>`;
  let running = false;
  const audio = createFocusAudio({ storageKey, onPlayingChange(playing) { onPlayingChange(playing); render(); } });
  function render() {
    const { soundscape, volume, chime } = audio.config;
    for (const button of root.querySelectorAll("[data-focus-scene]")) {
      button.setAttribute("aria-pressed", String(button.dataset.focusScene === soundscape));
      button.disabled = !available;
    }
    q("[data-focus-volume]").value = volume;
    q("[data-focus-volume]").setAttribute("aria-valuetext", volume + "%");
    q("[data-focus-level]").value = volume + "%";
    q("[data-focus-chime]").checked = chime;
    q("[data-focus-volume]").disabled = q("[data-focus-chime]").disabled = !available;
    q("[data-focus-audio-status]").textContent = !available ? "当前浏览器无法播放" : audio.playing ? "正在播放" :
      soundscape === "off" || volume === 0 ? "已静音" : running ? "等待播放" : "随计时播放";
  }
  function change(patch) { audio.configure(patch); render(); }
  root.onclick = (event) => {
    const choice = event.target.closest("[data-focus-scene]");
    if (choice) change({ soundscape: choice.dataset.focusScene });
  };
  q("[data-focus-volume]").oninput = event => change({ volume: Number(event.target.value) });
  q("[data-focus-chime]").onchange = event => change({ chime: event.target.checked });
  render();
  return {
    setRunning(value) { running = value; audio.setRunning(value); render(); },
    playCompletionChime: audio.playCompletionChime,
    dispose: audio.dispose,
  };
}
