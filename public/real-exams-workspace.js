import { esc, icon } from "./icons.js";
import { getState, saveAttempt, saveReview } from "./sync.js";
import { gradeExam } from "./real-exams-grader.js";
import { scoreCard } from "./real-exams-results.js";
import { mountExamVocabDrawer } from "./exam-vocab-drawer.js";
import { downloadPaperProgress, readPaperProgress, mergePaperProgress } from "./real-exams-transfer.js";
import { findLocalFile, mountLocalAudioFiles, scriptNarrator } from "./real-exams-audio.js";
import { mountVocabLens, renderStudyLinks, vocabLensToggle } from "./study-links.js";
import { back } from "./real-exams.js";
import { nativeText, originScan } from "./real-exams-print.js";
import { renderObjectiveGroup } from "./real-exams-layout.js";

const clockText = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
function markedText(text, ranges = [], offset = 0) {
  let start = 0, out = "";
  for (const [original, end] of ranges) {
    const lo = Math.max(0,original - offset), hi = Math.min(text.length,end - offset);
    if (lo < start || hi <= lo) continue;
    out += esc(text.slice(start, lo)) + `<mark data-re-unmark="${original}" title="点击移除划线">${esc(text.slice(lo, hi))}</mark>`;
    start = hi;
  }
  return out + esc(text.slice(start));
}
// Keep the original separators as text nodes so offsets in saved highlights,
// selections and transferred progress still refer to the PDF transcription.
function passageHtml(text, ranges) {
  const parts = text.split(/(\n[ \t]*\n+)/);
  const labelled = new Set();
  const firstB = parts.findIndex((part,i) => i % 2 === 0 && /^B\s+/.test(part));
  if (firstB > 0) {
    const firstA = parts.slice(0,firstB).findLastIndex((part,i) => i % 2 === 0 && /^A\s+/.test(part));
    if (firstA >= 0) {
      let next = 65;
      for (let i = firstA; i < parts.length; i += 2) {
        if (parts[i][0] === String.fromCharCode(next) && /\s/.test(parts[i][1] || "")) {
          labelled.add(i); next++;
        }
      }
    }
  }
  let offset = 0;
  return parts.map((part,i) => {
    const start = offset;
    offset += part.length;
    if (i % 2) return esc(part);
    const label = labelled.has(i) ? `<span class="re-paragraph-label">${markedText(part[0],ranges,start)}</span>` : "";
    const skip = label ? 1 : 0;
    return `<p>${label}${markedText(part.slice(skip),ranges,start + skip)}</p>`;
  }).join("");
}

function mergeRange(ranges, start, end) {
  const merged = [];
  for (const [lo, hi] of [...ranges,[start,end]].sort((a,b) => a[0]-b[0])) {
    if (merged.length && merged.at(-1)[1] >= lo) merged.at(-1)[1] = Math.max(merged.at(-1)[1],hi);
    else merged.push([lo,hi]);
  }
  return merged;
}
export function mountObjective(root, {library, book, info, skill, paper, meta, question}) {
  const reading = skill === "reading";
  let record = getState().attempts[meta.key] || {};
  let currentPart = record.part || paper.parts[0].number;
  let grade, fileUrl, stopVocab, lens, narrator;
  const store = patch => { record = saveAttempt(meta.key, {labRoute:meta.route,labTitle:meta.title,...patch}); };
  const retrying = () => record.retryNumbers?.length && !record.showOriginal;
  const currentQuestions = () => retrying() ? paper.questions.filter(q => record.retryNumbers.includes(q.number)) : paper.questions;
  const responses = () => (retrying() ? record.retryResponses : record.responses) || {};
  const submitted = () => retrying() ? record.retrySubmitted : record.completed;
  const status = message => {
    const node = root.querySelector("[data-re-status]");
    if (node) node.textContent = message;
  };
  if (reading && !record.completed && !record.deadline) store({deadline:Date.now() + 3600000});
  function stopAudio() {
    narrator?.stop();
    root.querySelector("[data-paper-audio]")?.pause();
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = undefined;
  }
  function timerTick() {
    if (!reading || record.completed) return;
    const remaining = Math.max(0, Math.ceil((record.deadline - Date.now()) / 1000));
    const clock = root.querySelector("[data-paper-clock]");
    if (clock) clock.textContent = clockText(remaining);
    if (!remaining) submit();
  }
  function submit() {
    if (submitted()) return;
    const result = gradeExam(currentQuestions(), responses());
    if (retrying()) {
      const review = {at:new Date().toISOString(),numbers:record.retryNumbers,responses:{...responses()},score:result.score};
      store({retrySubmitted:true,retryHistory:[...(record.retryHistory || []),review]});
    }
    else store({score:result.score,total:result.total,completed:true,completedAt:new Date().toISOString()});
    draw();
    const card = root.querySelector("[data-paper-score]");
    card?.focus({preventScroll:true});
    card?.scrollIntoView({block:"start"});
  }
  function retry() {
    if (record.showOriginal && record.retryNumbers?.length && !record.retrySubmitted) {
      store({showOriginal:false}); draw(); return;
    }
    const wrong = new Set(grade.results.filter(r => !r.correct).map(r => r.number));
    const groups = new Set(paper.questions.filter(q => wrong.has(q.number) && q.unorderedGroup).map(q => q.unorderedGroup));
    const retryNumbers = paper.questions.filter(q => wrong.has(q.number) || (q.unorderedGroup && groups.has(q.unorderedGroup))).map(q => q.number);
    if (!retryNumbers.length) return;
    currentPart = paper.questions.find(q => q.number === retryNumbers[0]).part;
    store({retryNumbers,retryResponses:{},retrySubmitted:false,part:currentPart,showOriginal:false});
    draw();
  }
  function saveErrors() {
    let count = 0;
    for (const r of grade.results.filter(r => !r.correct)) {
      const q = paper.questions.find(q => q.number === r.number), id = `${meta.key}:q${q.number}`;
      if (getState().review[id]) continue;
      const group = paper.groups.find(g => g.id === q.group && g.part === q.part);
      const peers = q.unorderedGroup ? paper.questions.filter(peer => peer.unorderedGroup === q.unorderedGroup) : [];
      const answer = peers.length ? peers.map(peer => peer.answer).join(" / ") + "（组内顺序不限）" : q.answer;
      const context = group?.text && (q.prompt.length < 32 || !/[A-Za-z]{2}/.test(q.prompt)) ? group.text + "\n\n" : "";
      saveReview(id, {word:`${meta.title} · Q${q.number}`, category:"剑雅真题", topic:meta.title,
        meaning:String(answer), example:group?.instruction, labRoute:`${meta.route}/q${q.number}`,
        problem:{prompt:context + q.prompt,correctAnswer:String(answer)},due:new Date().toISOString()});
      count++;
    }
    root.querySelector("[data-error-save-status]").textContent =
      count ? `已将 ${count} 道错题加入雅思错题本与复习本。` : "这些错题已在错题本与复习本中。";
  }
  function groupHtml(group, questions) {
    const members = paper.questions.filter(q => q.group === group.id && q.part === group.part);
    const activeRows = members.filter(q => questions.includes(q));
    return renderObjectiveGroup(group, members, {activeRows, responses:responses(), results:grade?.results, submitted:submitted()});
  }
  function retryHistory(history = record.retryHistory || []) {
    if (!history.length) return "";
    return `<details class="panel re-panel re-history" data-paper-history><summary>错题重练记录（${history.length}）</summary>
      ${history.slice().reverse().map(h => {
        const questions = paper.questions.filter(q => h.numbers.includes(q.number));
        const graded = gradeExam(questions,h.responses);
        return `<details><summary>${esc(new Date(h.at).toLocaleString("zh-CN"))} · ${h.score}/${h.numbers.length}</summary>
          ${graded.results.map(r => `<p>Q${r.number} · ${r.correct ? "答对" : "答错"} · 我的答案 ${esc(r.response || "未作答")}</p>`).join("")}</details>`;
      }).join("")}</details>`;
  }
  function draw() {
    stopVocab?.();
    stopAudio();
    const questions = currentQuestions(), parts = paper.parts.filter(p => questions.some(q => q.part === p.number));
    const part = parts.find(p => p.number === currentPart) || parts[0];
    currentPart = part.number;
    grade = submitted() ? gradeExam(questions, responses()) : undefined;
    const localFile = reading ? null : findLocalFile(info.audio?.[currentPart], library);
    if (localFile) fileUrl = URL.createObjectURL(localFile);
    const groups = paper.groups.filter(g => g.part === currentPart && questions.some(q => q.group === g.id && q.part === g.part));
    const continueRetry = record.showOriginal && record.retryNumbers?.length && !record.retrySubmitted;
    const score = grade ? scoreCard(grade, questions, {skill, category:book.category, part:currentPart, retrying:retrying(), continueRetry}) : "";
    const submitButton = '<button class="btn green re-submit" data-paper-submit>交卷打分 · 查看正确答案</button>';
    const readingPane = `<section class="panel re-source"><header class="re-controls">
      <span>阅读原文</span>${part.text ? '<button class="btn" data-re-font="-1" aria-label="减小原文字号">A−</button><button class="btn" data-re-font="1" aria-label="增大原文字号">A＋</button><button class="btn" data-re-mark>划线</button>' + vocabLensToggle() : ""}</header>
      <h2 lang="en">${esc(part.title)}</h2><div data-re-passage-text lang="en" class="re-passage" style="font-size:${Number(record.font) || 17}px">${passageHtml(part.text || "", record.marks?.[currentPart])}</div>
      ${originScan(part)}</section>`;
    const transcript = part.audioscript || "";
    const audioPane = `<section class="panel re-listen"><header class="re-controls"><span>${icon("headphones",16)} 听力录音</span>${vocabLensToggle()}</header>
      <h2 lang="en">${esc(part.title || `Part ${part.number}`)}</h2>
      ${part.text ? `<div class="re-copy" lang="en">${nativeText(part.text)}</div>` : ""}
      ${info.audio?.[currentPart] ? `<audio data-paper-audio controls preload="metadata" src="${esc(fileUrl || `/api/local-exam-audio/${book.id}/${info.number}/${currentPart}`)}"></audio>
      <p class="re-caption" data-audio-note>${localFile ? "已挂载本机文件" : "本机预览可直接播放"} · ${info.audioLayout === "full-test" ? "整卷录音 · " : ""}${esc(info.audio[currentPart].split(/[\\/]/).at(-1))}</p>` : '<p class="re-caption">本段未匹配到本地 MP3。</p>'}
      <div class="re-actions"><label class="btn re-file">选择本机听力文件夹<input type="file" webkitdirectory multiple accept="audio/*" data-paper-directory aria-label="选择本机 E:\\yasi 听力文件夹加载原版 MP3"></label>
      ${transcript ? `<button class="btn" data-paper-read${window.speechSynthesis ? "" : " disabled"}>朗读本段原文</button>` : ""}</div>
      <a class="re-script-link" data-open-transcript href="#/transcript/pastpapers/${book.id}/${info.number}/part/${currentPart}">${icon("book",18)} Audioscript 原文复盘 ${icon("arrow",16)}</a>
      ${transcript && record.completed ? `<details class="re-transcript"><summary>Audioscript 精听原文</summary><div class="re-prompt" lang="en">${esc(transcript)}</div></details>` : ""}${originScan(part)}</section>`;
    const jump = questions.map(q => {
      const r = grade?.results.find(r => r.number === q.number);
      const state = r ? (r.correct ? "right":"wrong") : responses()[q.number]?.trim() ? "filled":"";
      return `<button data-paper-jump="${q.number}" data-state="${state}" aria-label="跳到第 ${q.number} 题">${q.number}</button>`;
    }).join("");
    root.innerHTML = `${back}<header class="re-head re-paper-toolbar"><h1>${esc(meta.title)}</h1>
      <div class="re-actions">${reading && !record.completed ? '<span class="re-clock" aria-label="阅读剩余时间">'+icon("clock",16)+' <b data-paper-clock>60:00</b></span>' : ""}
      ${!reading && !submitted() && info.audio?.[currentPart] ? '<span class="re-clock">'+icon("headphones",16)+' 录音 <b data-audio-clock>0:00</b></span>' : ""}
      <span data-re-progress></span>${submitted() ? "" : submitButton}</div></header>
      ${meta.sourceNote ? `<p class="re-caption">${esc(meta.sourceNote)}</p>` : ""}
      ${score}<div data-vocab-host></div><div class="re-tabs" role="group" aria-label="试卷分段">${parts.map(p => `<button class="btn" data-paper-part="${p.number}" aria-pressed="${p.number === currentPart}">${reading ? "Passage" : "Part"} ${p.number}</button>`).join("")}</div>
      <div class="re-spread${reading ? "" : " re-audio-spread"}">${reading ? readingPane : audioPane}
      <section class="panel re-questions">${groups.map(g => groupHtml(g, questions)).join("")}</section></div>
      <footer class="panel re-nav"><h2>题号导航</h2><div class="re-jumps">${jump}</div><div class="re-actions">
      ${!submitted() ? submitButton : ""}
      ${retrying() && !submitted() ? '<button class="btn" data-paper-original>返回整卷结果</button>' : ""}
      <span data-re-progress></span></div><details class="re-origin"><summary>原书出处</summary><code>E:\\yasi\\${esc(meta.sourcePath.replaceAll("/","\\"))}</code>
      ${paper.answerPage ? `<p>官方答案见 PDF 第 ${paper.answerPage} 页。</p>` : ""}</details>
      <details class="re-origin re-transfer" data-paper-transfer><summary>迁移本卷进度到其他账号</summary>
      <p>导出整卷作答和划线，在目标账号打开本卷并选择进度文件。导入会保留已有答案，补入空白作答。空白整卷收到已交卷记录时，会按本站答案重新判分。</p>
      <div class="re-actions"><button class="btn" data-paper-export>导出进度 JSON</button>
      <label class="btn re-file">导入本卷进度<input data-paper-import type="file" accept="application/json,.json" aria-label="导入本卷进度 JSON"></label></div>
      </details></footer><div data-re-history-list>${retryHistory()}</div>${renderStudyLinks({page: skill, paperKey: meta.route, part: currentPart, text: part.title + " " + (part.text || "")})}<p class="re-status" data-re-status role="status"></p>`;
    const audio = root.querySelector("[data-paper-audio]");
    stopVocab = mountExamVocabDrawer(root.querySelector("[data-vocab-host]"), {
      paperKey: meta.route, title: meta.title, isSubmitted: submitted(),
      beforePlay() { audio?.pause(); narrator?.stop(); },
    });
    lens ??= mountVocabLens(root, { selector: "[data-re-passage-text], .re-group-text, .re-instruction, .re-bank, .re-question-stem", paperKey: meta.route, title: meta.title,
      beforePlay() { root.querySelector("[data-paper-audio]")?.pause(); narrator?.stop(); } });
    lens.refresh();
    if (!reading) {
      narrator = scriptNarrator(root.querySelector("[data-paper-read]"), () => audio?.pause(), status);
    }
    if (audio) {
      const playbackClock = root.querySelector("[data-audio-clock]");
      if (playbackClock) audio.ontimeupdate = () => { playbackClock.textContent = clockText(Math.floor(audio.currentTime)); };
      audio.onerror = () => {
        const note = root.querySelector("[data-audio-note]");
        if (note) note.textContent = "当前音源无法播放，可选择 E:\\yasi 下的听力文件夹。";
      };
      audio.onplay = () => narrator?.stop();
    }
    updateProgress(); timerTick();
  }
  function updateProgress() {
    const count = currentQuestions().filter(q => responses()[q.number]?.trim()).length;
    for (const slot of root.querySelectorAll("[data-re-progress]")) slot.textContent = `已答 ${count} / ${currentQuestions().length}`;
  }
  function jumpTo(n) {
    const q = currentQuestions().find(q => q.number === n);
    if (!q) return;
    if (currentPart !== q.part) { currentPart = q.part; store({part:currentPart}); draw(); }
    const anchor = root.querySelector(`#paper-question-${n}`);
    const target = anchor?.closest(".re-multiple") || anchor;
    target?.scrollIntoView({block:"center"});
    target?.querySelector("[data-re-option]:not(:disabled), [data-paper-answer]:not([type=hidden]):not(:disabled)")?.focus({preventScroll:true});
  }
  function updateMarks(ranges) {
    store({marks:{...record.marks,[currentPart]:ranges}});
    const pane = root.querySelector("[data-re-passage-text]");
    pane.innerHTML = passageHtml(paper.parts.find(p => p.number === currentPart).text, ranges);
    lens?.refresh();
  }
  function highlight() {
    const selection = window.getSelection(), pane = root.querySelector("[data-re-passage-text]");
    if (!selection?.rangeCount || selection.isCollapsed || !pane.contains(selection.anchorNode) || !pane.contains(selection.focusNode)) {
      status("先在左侧原文中选中需要划线的文字。"); return;
    }
    const range = selection.getRangeAt(0), before = range.cloneRange();
    before.selectNodeContents(pane); before.setEnd(range.startContainer, range.startOffset);
    const start = before.toString().length, end = start + range.toString().length;
    updateMarks(mergeRange(record.marks?.[currentPart] || [], start, end)); selection.removeAllRanges();
  }
  root.onmousedown = event => { if (event.target.closest("[data-re-mark]")) event.preventDefault(); };
  root.onclick = event => {
    const b = event.target.closest("button,mark");
    if (!b) return;
    if (b.hasAttribute("data-paper-export")) {
      downloadPaperProgress(book.id,info.number,skill,paper,record).catch(() => status("未能导出进度文件。")); return;
    }
    if (b.hasAttribute("data-paper-part")) { currentPart = +b.dataset.paperPart; store({part:currentPart}); draw(); }
    else if (b.hasAttribute("data-paper-jump")) jumpTo(+b.dataset.paperJump);
    else if (b.hasAttribute("data-result-jump")) jumpTo(+b.dataset.resultJump);
    else if (b.hasAttribute("data-re-option")) chooseOption(b);
    else if (b.hasAttribute("data-paper-submit")) submit();
    else if (b.hasAttribute("data-paper-retry")) retry();
    else if (b.hasAttribute("data-paper-save-errors")) saveErrors();
    else if (b.hasAttribute("data-paper-original")) { store({showOriginal:true}); draw(); }
    else if (b.hasAttribute("data-paper-read")) narrator?.read(paper.parts.find(p => p.number === currentPart).audioscript);
    else if (b.hasAttribute("data-re-font")) {
      const size = Math.min(27, Math.max(14,(record.font || 17) + 2 * Number(b.dataset.reFont)));
      store({font:size}); root.querySelector("[data-re-passage-text]").style.fontSize = size + "px";
    } else if (b.hasAttribute("data-re-mark")) highlight();
    else if (b.hasAttribute("data-re-unmark")) updateMarks((record.marks?.[currentPart] || []).filter(([lo]) => lo !== +b.dataset.reUnmark));
  };
  function writeAnswers(patch) {
    store({[retrying() ? "retryResponses" : "responses"]:{...responses(), ...patch}});
    for (const [number,value] of Object.entries(patch)) {
      root.querySelector(`[data-paper-jump="${number}"]`).dataset.state = value.trim() ? "filled" : "";
    }
    updateProgress();
  }
  function chooseOption(button) {
    if (submitted()) return;
    const group = button.closest("[data-re-members]");
    const numbers = group.dataset.reMembers.split(",");
    const limit = Number(group.dataset.reLimit), key = button.dataset.reOption;
    const fields = numbers.map(n => root.querySelector(`[data-paper-answer="${n}"]`));
    let selection = fields.flatMap(field => field.value.split(/[\s,;/&]+/)).filter(Boolean);
    if (limit === 1) selection = [key];
    else if (selection.includes(key)) selection = selection.filter(value => value !== key);
    else if (selection.length < limit) selection.push(key);
    else {
      group.closest(".re-multiple").querySelector("[data-re-count]").textContent = `已选 ${limit} 项，更换前请先取消一个选项。`;
      return;
    }
    const patch = {};
    fields.forEach((field,i) => {
      field.value = fields.length === 1 ? selection.join(" ") : selection[i] || "";
      patch[numbers[i]] = field.value;
    });
    group.querySelectorAll("[data-re-option]").forEach(option => option.setAttribute("aria-pressed", String(selection.includes(option.dataset.reOption))));
    const count = group.closest(".re-multiple")?.querySelector("[data-re-count]");
    if (count) count.textContent = `请选择 ${limit} 项 · 已选 ${selection.length} 项`;
    writeAnswers(patch);
    status("");
  }
  function answer(event) {
    const field = event.target.closest("[data-paper-answer]");
    if (!field || submitted() || responses()[field.dataset.paperAnswer] === field.value) return;
    writeAnswers({[field.dataset.paperAnswer]:field.value});
  }
  root.oninput = answer;
  root.onchange = async event => {
    if (event.target.matches("[data-paper-import]")) {
      const input = event.target, file = input.files[0];
      if (!file) return;
      try {
        const data = await readPaperProgress(file,book.id,info.number,skill,paper);
        if (!root.isConnected) return;
        const {patch,added,regrade} = mergePaperProgress(record,data,paper.questions);
        store(patch); draw(); root.querySelector("[data-paper-transfer]").open = true;
        status(`已补入 ${added} 道作答并合并划线。${regrade ? "已按本卷官方答案重新判分。" : ""}`);
      } catch (error) { input.value = ""; status(error.message || "进度文件无效。"); }
      return;
    }
    if (!event.target.matches("[data-paper-directory]")) { answer(event); return; }
    mountLocalAudioFiles(event.target.files);
    draw(); status(fileUrl ? "已挂载本段原版 MP3。" : "所选文件夹中未找到可唯一对应本段的 MP3。请选择 E:\\yasi 或原书的听力文件夹。");
  };
  const deepLink = /^q(\d+)$/.exec(question || "");
  if (deepLink && retrying()) store({showOriginal:true});
  draw();
  if (deepLink) jumpTo(+deepLink[1]);
  function refreshHistory() {
    const history = getState().attempts[meta.key]?.retryHistory || [];
    if (!record.completed || history.length === (record.retryHistory?.length || 0)) return;
    const list = root.querySelector("[data-re-history-list]");
    if (list.contains(document.activeElement)) return;
    const open = list.firstElementChild?.open;
    record = { ...record, retryHistory: history };
    list.innerHTML = retryHistory(history);
    if (open && list.firstElementChild) list.firstElementChild.open = true;
  }
  window.addEventListener("remotesync", refreshHistory);
  const timer = window.setInterval(timerTick, 1000);
  return () => {
    window.removeEventListener("remotesync", refreshHistory);
    clearInterval(timer); stopAudio(); stopVocab?.(); lens?.();
  };
}
