import { renderStudyLinks } from "./study-links.js";
import { esc, icon } from "./icons.js";
import { getState, getDraft, saveDraft, saveAttempt, putAudio, getAudio, getAccountScope, startAccountRecording } from "./sync.js";
import { openStudioCoach } from "./studio-tools.js";
import { back } from "./real-exams.js";
import { graphic, nativeText, originScan } from "./real-exams-print.js";
import { countWords } from "./writing-words.js";
import { mountWritingDiagnostics } from "./writing-diagnostics-panel.js";

const sourcePage = item => item.sourcePages?.length
  ? `<p class="re-caption">对应原卷第 ${item.sourcePages.map(esc).join("、")} 页</p>` : "";
const tabs = (items, current, label) => `<div class="re-tabs" role="group" aria-label="${label}">${items.map(item =>
  `<button class="btn" data-output-part="${item.number}" aria-pressed="${current === item.number}">${label} ${item.number}</button>`).join("")}</div>`;

function speakingCopy(part) {
  const text = part.prompt.trim();
  if (part.number === 2) {
    const cue = /\bYou should say\s*:/i.exec(text);
    if (!cue) return nativeText(text);
    const topic = nativeText(text.slice(0,cue.index));
    const notes = text.slice(cue.index + cue[0].length).trim()
      .replace(/\b(and explain|when and)\s*\n\s*/gi, "$1 ")
      .split(/\n+/).map(s => s.replace(/^[•●▪]\s*/, "").trim()).filter(Boolean);
    return `${topic}<p class="re-cue-label">${esc(cue[0])}</p><ul class="re-bullets">${notes.map(s => `<li>${esc(s)}</li>`).join("")}</ul>`;
  }
  return text.split(/\n+/).map(line => {
    const pair = /^(.{1,48}?)\s+(Example questions:|(?:What|Where|When|How|Who|Why|Which|Did|Do|Is|Are|Have|Would)\b.+\?.*)$/.exec(line);
    if (pair && !/[?.!]/.test(pair[1]) && !/^(?:What|Where|When|How|Who|Why|Which|Did|Do|Is|Are|Have|Would)\b/i.test(pair[1])) {
      return `<h3>${esc(pair[1])}</h3><p>${esc(pair[2])}</p>`;
    }
    if (/^(?:Discussion topics|Example questions):$/i.test(line)) return `<p class="re-topic-label">${esc(line)}</p>`;
    return nativeText(line);
  }).join("");
}
export function mountWriting(root, {tasks,title,key,route,category}) {
  let record = getState().attempts[key] || {}, number = record.part || tasks[0].number;
  let diagnostics;
  const active = () => tasks.find(task => task.number === number) || tasks[0];
  const draftKey = () => `${key}:task${number}`;
  function store(patch) { record = saveAttempt(key,{labRoute:route,labTitle:title,...patch}); }
  function draw() {
    const task = active();
    number = task.number;
    const text = getDraft(draftKey()) || "", done = record.finished?.includes(number);
    const hasSample = task.sample || task.comment || task.sampleFigures?.length;
    root.innerHTML = `${back}<header class="re-head"><h1>${esc(title)}</h1></header>${tabs(tasks,number,"Task")}
      <div class="re-spread re-writing"><section class="panel re-source">
      <h2>Task ${number}</h2><div class="re-copy re-writing-prompt" lang="en">${nativeText(task.prompt)}</div>${graphic(task)}
      ${originScan(task)}
      ${hasSample ? `<details class="re-sample"><summary>${task.comment ? "原书范文与考官评语" : "原书范文"}</summary><div class="re-copy re-sample-text" lang="en">${nativeText(task.sample)}</div>
      ${task.comment ? `<h3>考官评语</h3><div class="re-copy re-comment" lang="en">${nativeText(task.comment)}</div>` : ""}${originScan({figures:task.sampleFigures})}</details>` : ""}
      ${sourcePage(task)}</section><div class="re-writing-column"><section class="panel re-editor">
        <label for="real-essay-draft">我的作文</label><textarea id="real-essay-draft" data-paper-draft lang="en" placeholder="Write your response here…">${esc(text)}</textarea>
        <div class="re-word-count"><span data-paper-words>${countWords(text)} 词</span><span data-paper-draft-status role="status">${text ? "已保存草稿" : ""}</span></div>
        <div class="re-actions"><button class="btn green" data-paper-coach${text.trim() ? "" : " disabled"}>${icon("spark",16)} 送入 AI 私教精批</button>
        <button class="btn" data-paper-writing-done ${done || !text.trim() ? "disabled" : ""}>${done ? "本题已完成" : "标为已完成"}</button></div>
      </section><div data-wd-host></div></div></div>` + renderStudyLinks({ page: "writing", text: title + " " + task.prompt });
    diagnostics = mountWritingDiagnostics(root.querySelector("[data-wd-host]"), root.querySelector("[data-paper-draft]"), {
      kind: number === 2 ? "essay" : category === "G" ? "letter" : "chart",
      prompt: task.prompt, register: task.register,
    });
  }
  root.oninput = event => {
    if (!event.target.matches("[data-paper-draft]")) return;
    const text = event.target.value;
    saveDraft(draftKey(),text);
    if (!record.updatedAt || record.finished?.includes(number)) store({part:number,finished:(record.finished || []).filter(n => n !== number),completed:false});
    updateEditor(text);
  };
  function updateEditor(text) {
    root.querySelector("[data-paper-coach]").disabled = !text.trim();
    const done = root.querySelector("[data-paper-writing-done]");
    const finished = record.finished?.includes(number);
    done.disabled = finished || !text.trim(); done.textContent = finished ? "本题已完成" : "标为已完成";
    root.querySelector("[data-paper-words]").textContent = `${countWords(text)} 词`;
    root.querySelector("[data-paper-draft-status]").textContent = text ? "已保存草稿" : "";
  }
  function refreshDraft() {
    const field = root.querySelector("[data-paper-draft]");
    const text = getDraft(draftKey()) || "";
    if (root.ownerDocument.activeElement === field || field.value === text) return;
    record = getState().attempts[key] || record;
    field.value = text;
    updateEditor(text);
    diagnostics.refresh();
  }
  root.onclick = event => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-output-part")) { number = +b.dataset.outputPart; store({part:number}); draw(); }
    else if (b.hasAttribute("data-paper-coach")) {
      const text = root.querySelector("[data-paper-draft]").value;
      if (!text.trim()) return;
      const genre = number === 2 ? "essay" : category === "G" ? "letter" : "report";
      openStudioCoach("polish",text,`${title} · Task ${number}\n${active().prompt}\n请按雅思写作四项评分标准点评这篇作答。`, genre);
    } else if (b.hasAttribute("data-paper-writing-done")) {
      const finished = [...new Set([...(record.finished || []),number])];
      const completed = tasks.every(t => finished.includes(t.number));
      store({finished,completed,...(completed && !record.completedAt && {completedAt:new Date().toISOString()})}); draw();
    }
  };
  draw();
  root.ownerDocument?.defaultView?.addEventListener("remotesync", refreshDraft);
  return () => root.ownerDocument?.defaultView?.removeEventListener("remotesync", refreshDraft);
}

export function mountSpeaking(root, {parts,title,key,route,sourceNote}) {
  const scope = getAccountScope();
  let number = getState().attempts[key]?.part || parts[0].number;
  let disposed = false, recorder, captureBusy = false, timer, phase = "", deadline = 0;
  const urls = new Set();
  const record = () => getState().attempts[key] || {};
  const store = patch => saveAttempt(key,{labRoute:route,labTitle:title,...patch});
  function message(text) {
    const node = root.querySelector("[data-record-status]");
    if (node && !disposed) node.textContent = text;
  }
  function stopTimer() { clearInterval(timer); phase = ""; deadline = 0; }
  function stopCapture() { if (recorder?.state === "recording") recorder.stop(); }
  function freeUrls() { for (const url of urls) URL.revokeObjectURL(url); urls.clear(); }
  function timerTick() {
    if (disposed || !phase) return;
    if (Date.now() >= deadline) {
      if (phase === "prep") { phase = "speech"; deadline += 120000; }
      if (Date.now() >= deadline) { stopTimer(); stopCapture(); }
    }
    const sec = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    root.querySelector("[data-speaking-clock]").textContent = phase
      ? `${phase === "prep" ? "准备" : "作答"} ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2,"0")}` : "本次计时结束";
  }
  async function startCapture() {
    if (captureBusy || recorder) return;
    captureBusy = true; draw();
    const n = number;
    let stream;
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw Error("当前浏览器无法录音，请使用支持麦克风的浏览器重试。");
      stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (disposed || n !== number || scope !== getAccountScope()) { stream.getTracks().forEach(t => t.stop()); return; }
      const rec = new MediaRecorder(stream), chunks = [];
      recorder = rec;
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        let note = "";
        try {
          if (scope !== getAccountScope()) return;
          const blob = new Blob(chunks,{type:rec.mimeType || chunks[0]?.type});
          if (!blob.size) throw Error("录音内容为空，请重试。");
          const id = `${key}:part${n}:${crypto.randomUUID()}`;
          await putAudio(id,blob);
          if (scope !== getAccountScope()) return;
          const history = record().recordings || {};
          const recordings = {...history,[n]:[...(history[n] || []),{id,at:new Date().toISOString()}]};
          const completed = parts.every(p => recordings[p.number]?.length);
          const completedAt = completed ? parts.map(p => recordings[p.number][0].at).sort().at(-1) : null;
          store({recordings,completed,...(completedAt && {completedAt})});
          note = "录音已保存。";
        } catch { note = "未能保存这段录音，请检查浏览器存储空间后重试。"; }
        finally {
          recorder = undefined; captureBusy = false;
          if (!disposed) { draw(); message(note); }
        }
      };
      rec.onerror = () => { stopCapture(); message("录音中断，请检查麦克风。"); };
      startAccountRecording(rec); captureBusy = false; draw();
    } catch (error) {
      stream?.getTracks().forEach(t => t.stop());
      recorder = undefined; captureBusy = false;
      if (!disposed) { draw(); message(error.name === "NotAllowedError" ? "请允许浏览器使用麦克风，然后重新开始录音。" : "暂时无法开始录音，请检查麦克风连接后重试。"); }
    }
  }
  function draw() {
    freeUrls();
    const part = parts.find(p => p.number === number) || parts[0];
    number = part.number;
    const recordings = record().recordings?.[number] || [];
    root.innerHTML = `${back}<header class="re-head"><h1>${esc(title)}</h1></header>${sourceNote ? `<p class="re-caption">${esc(sourceNote)}</p>` : ""}${tabs(parts,number,"Part")}
      <div class="re-spread re-speaking"><section class="panel re-source"><h2>Part ${number}</h2>
      <div class="re-copy ${number === 2 ? "re-cue-card" : "re-speaking-prompt"}" lang="en">${speakingCopy(part)}</div>${originScan(part)}${sourcePage(part)}</section>
      <section class="panel re-record"><h2>口语练习</h2>
      ${number === 2 ? `<div class="re-prep"><strong data-speaking-clock>${phase ? "" : "准备 1:00 · 作答 2:00"}</strong>
      <div class="re-actions"><button class="btn" data-speaking-start>开始准备</button><button class="btn" data-speaking-talk>开始两分钟作答</button></div></div>` : ""}
      <div class="re-actions"><button class="btn green" data-paper-record ${captureBusy ? "disabled" : ""}>${icon("mic",16)}
        ${captureBusy ? "正在连接麦克风…" : recorder ? "结束并保存录音" : "开始录音"}</button></div>
      <p data-record-status role="status">${recorder ? "正在录音…" : ""}</p>
      ${recordings.length ? `<h3>本部分录音</h3><ul>${recordings.map((r,i) => `<li><button class="btn" data-play-recording="${esc(r.id)}">播放录音 ${i+1}</button>
       <small>${esc(new Date(r.at).toLocaleString("zh-CN"))}</small></li>`).join("")}</ul>` : ""}</section></div>` + renderStudyLinks({ page: "speaking", text: part.prompt });
    if (captureBusy || recorder) root.querySelectorAll("[data-output-part]").forEach(b => b.disabled = true);
    if (phase) timerTick();
  }
  root.onclick = async event => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-output-part")) { stopTimer(); number = +b.dataset.outputPart; store({part:number}); draw(); }
    else if (b.hasAttribute("data-speaking-start") || b.hasAttribute("data-speaking-talk")) {
      stopTimer(); phase = b.hasAttribute("data-speaking-start") ? "prep" : "speech";
      deadline = Date.now() + (phase === "prep" ? 60000 : 120000);
      timerTick(); timer = setInterval(timerTick,250);
    } else if (b.hasAttribute("data-paper-record")) {
      if (recorder) { b.disabled = true; stopCapture(); } else await startCapture();
    } else if (b.hasAttribute("data-play-recording")) {
      b.disabled = true;
      try {
        const blob = await getAudio(b.dataset.playRecording);
        if (!blob) throw Error("暂时无法读取这段录音。");
        if (!disposed && b.isConnected) {
          const audio = document.createElement("audio"), url = URL.createObjectURL(blob);
          urls.add(url); audio.controls = true; audio.src = url; b.replaceWith(audio);
          await audio.play().catch(() => {});
        }
      } catch { b.disabled = false; message("未能读取这段录音，请再次点击播放。"); }
    }
  };
  draw();
  return () => { disposed = true; stopCapture(); stopTimer(); freeUrls(); };
}
