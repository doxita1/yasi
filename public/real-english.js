import { debates, idioms, dialogues } from "./real-english-data.js";
import { esc, icon } from "./icons.js";
import { getAccountScope, getAudio, getDraft, getState, putAudio, saveAttempt, saveDraft, saveReview, startAccountRecording } from "./sync.js";

const tabs = {
  debates: { label: "思辨对谈库", icon: "globe", items: debates },
  idioms: { label: "习语与动词短语", icon: "chat", items: idioms },
  dialogues: { label: "情景对话跟读", icon: "headphones", items: dialogues },
};
const titleOf = (item) => item.title || item.native;
const itemKey = (item) => "realenglish:" + item.id;
const link = (tab, item) => "#/realenglish/" + tab + (item ? "/" + item.id : "");
const complete = (item) => Boolean(getState().attempts[itemKey(item)]?.completed);
const audio = (url, label) => `<audio controls preload="metadata" aria-label="${esc(label)}" src="${esc(url)}"></audio>`;
const bookmark = (key, attributes) => {
  const saved = Boolean(getState().review[key]);
  return `<button type="button" class="re-bookmark" data-re-bookmark ${attributes} ${saved ? "disabled" : ""}>${icon(saved ? "check" : "review", 14)}${saved ? "已加入复习本" : "加入复习本"}</button>`;
};

export function idiomQuizOptions(item) {
  const within = idioms.filter((other) => other.scene === item.scene);
  const i = within.findIndex((other) => other.id === item.id);
  const choices = [2, 7, 11].map((offset) => within[(i + offset) % within.length]);
  choices.splice((i * 3 + 1) % 4, 0, item);
  return choices;
}

function debateSheet(item) {
  return `<section class="studio-section">
    <span class="studio-chip">思辨对谈</span><h2>${esc(item.title)}</h2>
    <p lang="en" class="re-question">${esc(item.question)}</p><p class="studio-note">${esc(item.background)}</p>
  </section>
  <div class="re-sides studio-section">${[["pro", "支持方"], ["con", "反方"]].map(([side, label]) => `
    <section class="re-argument re-${side}"><h3>${label}短论</h3>
      <p lang="en" class="studio-english">${esc(item[side].text)}</p>${audio(item[side].audio, label + "短论朗读")}
    </section>`).join("")}</div>
  <section class="studio-section"><h3>核心思辨词伙</h3>
    <dl class="re-collocations">${item.collocations.map(({ en, zh }, i) =>
      `<div><dt lang="en">${esc(en)}</dt><dd>${esc(zh)}</dd><dd>${bookmark(itemKey(item) + ":phrase:" + i, 'data-re-phrase="' + i + '"')}</dd></div>`
    ).join("")}</dl></section>
  <section class="studio-section"><h3>逻辑拆解</h3><ul class="re-logic">${item.logic.map((point) => `<li>${esc(point)}</li>`).join("")}</ul></section>
  <section class="studio-section"><label class="re-label" for="re-note">我的立场笔记</label>
    <p class="studio-note">写下立场、一个具体理由，以及你愿意承认的限制。</p>
    <textarea id="re-note" rows="4" maxlength="24000" placeholder="I would support this if…" data-re-note>${esc(getDraft(itemKey(item)) || "")}</textarea>
    <div class="studio-actions re-actions"><button type="button" class="btn green" data-re-finish>${complete(item) ? "已完成本题" : "完成本题研读"}</button><output class="studio-meta" data-re-status aria-live="polite"></output></div>
  </section>`;
}

function idiomSheet(item) {
  return `<span class="studio-chip">${esc(item.scene)}</span><h2 lang="en" class="re-expression">${esc(item.native)}</h2>
    <p class="studio-note">${esc(item.meaning)}。${esc(item.intent)}</p>
    <div class="re-forms studio-section">
      <div class="re-literal"><h3>直译尝试 · Chinglish</h3><p lang="en">${esc(item.literal)}</p></div>
      <div class="re-native"><h3>自然表达 · Native</h3><p lang="en">${esc(item.example)}</p>${audio(item.audio, "地道例句朗读")}</div>
    </div>
    <div class="studio-actions re-actions">
      <a class="btn green" href="${link("quiz", item)}">场景四选一</a>${bookmark(itemKey(item), "")}
      <output data-re-status class="studio-meta" aria-live="polite"></output>
    </div>`;
}

function quizSheet(item) {
  return `<span class="studio-chip">${esc(item.scene)}</span><h2>场景四选一</h2>
    <p class="re-prompt">${esc(item.intent)}</p>
    <div class="re-options" role="group" aria-label="选择最贴合这个意图的表达">${idiomQuizOptions(item).map((choice, i) =>
      `<button type="button" data-re-choice="${choice.id}"><span>${String.fromCharCode(65 + i)}</span><b lang="en">${esc(choice.native)}</b></button>`
    ).join("")}</div><div class="re-quiz-feedback" data-re-feedback hidden></div>
    <div class="studio-actions re-actions"><a class="miniAction" href="${link("idioms", item)}">查看表达讲解</a></div>`;
}

function dialogueSheet(item) {
  return `<section class="studio-section"><span class="studio-chip">情景对话</span><h2>${esc(item.title)}</h2>
      <p class="studio-note">${esc(item.setting)}</p>
      <p class="studio-meta">A · ${esc(item.roles[0])}　 /　 B · ${esc(item.roles[1])}</p>
      ${audio(item.audio, "完整情景对话朗读")}</section>
    <section class="studio-section"><div class="re-rowhead"><h3>对话脚本</h3>
      <button type="button" aria-pressed="false" class="re-role" data-re-role>角色扮演 · 遮挡 B 台词</button></div>
      <ol class="re-lines">${item.turns.map((turn, i) => `<li class="re-turn re-${turn.role}">
        <span class="re-speaker" aria-label="${esc(item.roles[turn.role === "A" ? 0 : 1])}">${turn.role}</span>
        <div><p class="studio-english" lang="en" id="re-line-${i}" data-re-en>${esc(turn.en)}</p>
          <p class="studio-note re-intent">${esc(turn.intent)}</p><div class="studio-actions">
          ${turn.role === "B" ? `<button type="button" hidden class="re-reveal" data-re-reveal="${i}" aria-expanded="true" aria-controls="re-line-${i}">对照英文</button>` : ""}
          ${bookmark(itemKey(item) + ":turn:" + i, 'data-re-turn="' + i + '"')}</div>
        </div></li>`).join("")}</ol></section>
    <section class="studio-section"><h3>我的跟读录音</h3><p class="studio-note">读出 B 的回应，录完后回听语气与停顿。</p>
      <div class="studio-actions re-actions"><button type="button" class="btn" data-re-record>${icon("mic", 16)} 开始录音</button>
        <button type="button" class="btn green" data-re-finish>${complete(item) ? "已完成跟读" : "完成本组跟读"}</button></div>
      <audio controls hidden preload="none" aria-label="回听我的录音" data-re-playback></audio>
      <output data-re-status class="studio-meta" aria-live="polite"></output></section>`;
}

export function mountRealEnglish(container, { tab = "debates", item: itemId } = {}) {
  const quiz = tab === "quiz";
  if (quiz) tab = "idioms";
  if (!Object.hasOwn(tabs, tab)) tab = "debates";
  const config = tabs[tab];
  const item = config.items.find((entry) => entry.id === itemId) || config.items[0];
  const quizTab = quiz ? "quiz" : tab;
  const key = itemKey(item);
  const route = link(tab, item).slice(2);
  const scope = getAccountScope();
  const select = (query) => container.querySelector(query);
  const events = new AbortController();
  let closed = false;
  const sameAccount = () => getAccountScope() === scope;
  const record = () => getState().attempts[key] || {};
  const reviewRoute = { labRoute: route, topic: item.scene || titleOf(item), blockId: "vocab", category: config.label };
  const visible = tab === "idioms" ? idioms.filter((entry) => entry.scene === item.scene) : config.items;
  const index = visible.indexOf(item);
  const progress = () => config.items.filter(complete).length + " / " + config.items.length + " 已完成";
  const displayName = (entry, i) => quiz ? "情境 " + (i + 1) : titleOf(entry);
  const optionList = visible.map((entry, i) =>
    `<option value="${link(quizTab, entry)}" ${entry === item ? "selected" : ""}>${esc(displayName(entry, i))}</option>`
  ).join("");
  const library = `<aside class="studio-library re-library" aria-label="${config.label}目录">
    <div class="re-rowhead"><h2>${config.label}</h2><span data-re-progress class="studio-meta">${progress()}</span></div>
    ${tab === "idioms" ? `<label class="re-select">使用场景<select data-re-nav>${[...new Set(idioms.map((entry) => entry.scene))].map((scene) =>
      `<option value="${link(quizTab, idioms.find((entry) => entry.scene === scene))}" ${scene === item.scene ? "selected" : ""}>${esc(scene)}</option>`).join("")}</select></label>` : ""}
    <label class="re-select re-mobile">选择${quiz ? "情境" : tab === "debates" ? "议题" : tab === "idioms" ? "表达" : "剧本"}<select data-re-nav>${optionList}</select></label>
    <nav class="studio-list re-index" aria-label="本栏条目">${visible.map((entry, i) =>
      `<a href="${link(quizTab, entry)}" ${entry === item ? 'aria-current="page"' : ""}>
        <span class="re-index-number">${String(i + 1).padStart(2, "0")}</span><span ${tab === "idioms" && !quiz ? 'lang="en"' : ""}>${esc(displayName(entry, i))}</span>
        <span class="re-index-done" data-done="${entry.id}">${complete(entry) ? icon("check", 13) : ""}</span>
      </a>`).join("")}</nav></aside>`;
  container.innerHTML = `<div class="studio-room re-room">
    <header class="studio-head"><h1>真实英语思辨与地道表达馆</h1><p>读一组对立观点，为自己的立场找依据。也可以从一个生活场景开始，练习下一句怎么说。</p></header>
    <nav class="studio-tabs" aria-label="真实英语训练类型">${Object.entries(tabs).map(([name, group]) =>
      `<a href="${link(name)}" ${name === tab ? 'aria-current="page"' : ""}>${icon(group.icon, 16)} ${group.label}</a>`).join("")}</nav>
    <div class="studio-layout">${library}<article class="studio-sheet">
      ${quiz ? quizSheet(item) : tab === "debates" ? debateSheet(item) : tab === "idioms" ? idiomSheet(item) : dialogueSheet(item)}
      <nav class="re-page" aria-label="相邻练习">${index ? `<a class="miniAction" href="${link(quizTab, visible[index - 1])}">← 上一${tab === "dialogues" ? "组" : "条"}</a>` : "<span></span>"}
        <span class="studio-meta">${index + 1} / ${visible.length}</span>
        ${index < visible.length - 1 ? `<a class="miniAction" href="${link(quizTab, visible[index + 1])}">下一${tab === "dialogues" ? "组" : "条"} →</a>` : "<span></span>"}</nav>
    </article></div></div>`;
  const currentLink = select('.re-index [aria-current="page"]');
  const list = select(".re-index");
  if (currentLink && list.scrollHeight > list.clientHeight)
    list.scrollTop = currentLink.offsetTop - list.offsetTop - list.clientHeight / 3;
  const status = (value) => { if (!closed && select("[data-re-status]")) select("[data-re-status]").textContent = value; };
  function persist(patch) {
    if (!sameAccount()) return;
    const previous = record();
    saveAttempt(key, {
      title: titleOf(item), labTitle: titleOf(item), labArea: "realenglish", labRoute: route,
      blockId: tab === "debates" ? "writing" : "speaking",
      startedAt: previous.startedAt || new Date().toISOString(), ...patch,
    });
  }
  function finish(patch = {}) {
    persist({ completed: true, completedAt: record().completedAt || new Date().toISOString(), ...patch });
    select("[data-re-progress]").textContent = progress();
    select('[data-done="' + item.id + '"]').innerHTML = icon("check", 13);
  }
  function addReview(targetKey, word, meaning, example, prompt = meaning) {
    if (!sameAccount()) return;
    saveReview(targetKey, {
      ...reviewRoute, word, meaning, example,
      problem: { prompt, correctAnswer: word, explanation: meaning },
      due: getState().review[targetKey]?.due || new Date().toISOString(),
    });
  }
  function onBookmark(button) {
    if (button.hasAttribute("data-re-turn")) {
      const index = Number(button.dataset.reTurn);
      const turn = item.turns[index];
      addReview(key + ":turn:" + index, turn.en, turn.intent, item.setting);
    } else if (button.hasAttribute("data-re-phrase")) {
      const index = Number(button.dataset.rePhrase);
      const { en, zh } = item.collocations[index];
      addReview(key + ":phrase:" + index, en, zh, item.question);
    } else {
      addReview(key, item.native, item.meaning, item.example, item.intent);
    }
    button.disabled = true;
    button.innerHTML = icon("check", 14) + "已加入复习本";
    status("可在复习本中回顾这条表达。");
  }
  function grade(choice) {
    const correct = choice === item.id;
    finish({
      correct: Number(correct), graded: 1,
      answers: { 0: { selected: choice, submitted: true, correct, submittedAt: new Date().toISOString() } },
    });
    for (const btn of container.querySelectorAll("[data-re-choice]")) {
      btn.disabled = true;
      if (btn.dataset.reChoice === item.id) btn.classList.add("re-correct");
      else if (btn.dataset.reChoice === choice) btn.classList.add("re-wrong");
    }
    const feedback = select("[data-re-feedback]");
    feedback.hidden = false;
    feedback.setAttribute("role", "status");
    feedback.innerHTML = `<strong>${correct ? "答对了" : "这个情境更适合"}</strong><p lang="en">${esc(item.native)}</p>
      <p class="studio-english" lang="en">${esc(item.example)}</p>${audio(item.audio, "答案例句朗读")}
      <div class="studio-actions re-actions">${bookmark(key, "")}</div>`;
  }
  const note = select("[data-re-note]");
  let draftTimer;
  function flushNote() {
    clearTimeout(draftTimer);
    if (note && sameAccount() && note.value !== (getDraft(key) || "")) {
      saveDraft(key, note.value);
      status("立场笔记已保存。");
    }
  }
  note?.addEventListener("input", () => {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(flushNote, 280);
  }, { signal: events.signal });
  note?.addEventListener("blur", flushNote, { signal: events.signal });
  window.addEventListener("pagehide", flushNote, { signal: events.signal });

  // Each visit owns its microphone and blob URL. A late permission response must
  // release its tracks even if the learner has already opened a different lesson.
  let recorder = null, pendingMic = false, saveInFlight = false, playbackUrl = "", playbackVersion = 0;
  const release = (stream) => stream?.getTracks().forEach((track) => track.stop());
  function setPlayback(blob) {
    if (closed || !blob?.size) return;
    const player = select("[data-re-playback]");
    if (!player) return;
    if (playbackUrl) URL.revokeObjectURL(playbackUrl);
    playbackUrl = URL.createObjectURL(blob);
    player.src = playbackUrl;
    player.hidden = false;
  }
  if (tab === "dialogues" && record().audioKey) {
    const version = playbackVersion;
    void getAudio(record().audioKey).then((blob) => {
      if (version === playbackVersion && sameAccount()) setPlayback(blob);
    }).catch(() => status("暂时无法读取上次录音。"));
  }
  async function capture(button) {
    if (recorder?.state === "recording") { recorder.stop(); return; }
    if (pendingMic || saveInFlight) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      status("此页面无法使用麦克风。可在 HTTPS 或本机浏览器中打开并允许录音。");
      return;
    }
    pendingMic = true;
    button.disabled = true;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed || !sameAccount()) { release(stream); return; }
      container.querySelectorAll("audio").forEach((element) => element.pause());
      const device = new MediaRecorder(stream);
      const chunks = [];
      device.ondataavailable = (event) => { if (event.data?.size) chunks.push(event.data); };
      device.onstop = async () => {
        release(stream);
        recorder = null;
        saveInFlight = true;
        button.disabled = true;
        const blob = new Blob(chunks, { type: device.mimeType || "audio/webm" });
        try {
          if (!sameAccount()) return;
          if (!blob.size) { status("没有采集到声音，请重新录制。"); return; }
          const id = crypto.randomUUID();
          playbackVersion++;
          try {
            await putAudio(id, blob);
            persist({ audioKey: id });
            status("录音已保存，可以回听。");
          } catch (error) {
            status(error.message);
          }
          if (sameAccount()) setPlayback(blob);
        } finally {
          saveInFlight = false;
          if (!closed) { button.disabled = false; button.innerHTML = icon("mic", 16) + " 重新录音"; }
        }
      };
      device.onerror = () => { release(stream); status("录音中断，请检查麦克风后重试。"); };
      startAccountRecording(device, 300);
      recorder = device;
      button.textContent = "停止并回听";
      status("正在录音…");
    } catch {
      release(stream);
      status("未能使用麦克风，请检查权限和输入设备后重试。");
    } finally {
      pendingMic = false;
      if (!closed && !saveInFlight) button.disabled = false;
    }
  }
  container.addEventListener("change", (event) => {
    if (event.target.matches("[data-re-nav]")) location.hash = event.target.value;
  }, { signal: events.signal });
  container.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled || !sameAccount()) return;
    if (button.hasAttribute("data-re-bookmark")) return onBookmark(button);
    if (button.hasAttribute("data-re-choice")) return grade(button.dataset.reChoice);
    if (button.hasAttribute("data-re-record")) return void capture(button);
    if (button.hasAttribute("data-re-finish")) {
      flushNote();
      finish();
      button.textContent = tab === "debates" ? "已完成本题" : "已完成跟读";
      status("本次练习已计入学习记录。");
    }
    if (button.hasAttribute("data-re-role")) {
      const masked = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(masked));
      button.textContent = masked ? "退出角色扮演" : "角色扮演 · 遮挡 B 台词";
      for (const row of container.querySelectorAll(".re-B")) {
        const reveal = row.querySelector("[data-re-reveal]");
        row.querySelector("[data-re-en]").hidden = masked;
        row.querySelector("[data-re-bookmark]").hidden = masked;
        reveal.hidden = !masked;
        reveal.setAttribute("aria-expanded", String(!masked));
        reveal.textContent = "对照英文";
      }
    }
    if (button.hasAttribute("data-re-reveal")) {
      const line = container.querySelector("#re-line-" + button.dataset.reReveal);
      line.hidden = !line.hidden;
      button.closest(".re-turn").querySelector("[data-re-bookmark]").hidden = line.hidden;
      button.setAttribute("aria-expanded", String(!line.hidden));
      button.textContent = line.hidden ? "对照英文" : "再次遮挡";
    }
  }, { signal: events.signal });
  return () => {
    flushNote();
    closed = true;
    events.abort();
    if (recorder?.state === "recording") recorder.stop();
    container.querySelectorAll("audio").forEach((element) => element.pause());
    if (playbackUrl) URL.revokeObjectURL(playbackUrl);
  };
}
