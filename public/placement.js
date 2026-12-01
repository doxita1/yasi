import { esc, icon } from "./icons.js";
import { getState, saveAttempt, updateProfile } from "./sync.js";
import { placementQuestions, placementSections, placementPassage, placementPassageTitle } from "./placement-data.js";
import { placementWeights, scorePlacement } from "./placement-engine.js";

const letters = "ABCD";
const skillIcons = { vocabulary: "words", grammar: "grammar", reading: "book", listening: "headphones" };
const questionsFor = (id) => placementQuestions.filter(question => question.section === id);
const clockFace = ms => {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
};

function loadStyle() {
  if (document.querySelector("link[data-placement-style]")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "/placement.css";
  link.dataset.placementStyle = "";
  document.head.append(link);
}

function quizShell() {
  return `<div class="plPage" data-placement-quiz>
    <header class="plCover"><div>
      <p class="plKicker" lang="en">IELTS Placement Test</p>
      <h1>5 分钟定级测试</h1>
      <p class="plIntro">完成 16 道题，了解自己的学习起点，找到第一项练习。</p>
    </div><div class="plTimer">
      <span>${icon("clock", 15)} 可选倒计时</span><output data-placement-clock role="timer" aria-label="剩余时间">05:00</output>
      <button type="button" data-placement-timer>开始计时</button>
    </div></header>
    <div class="plLayout"><aside class="plNavigator" aria-label="测试进度">
      <div class="plNavHead"><h2>答题进度</h2><span data-pl-count></span></div>
      <progress data-pl-progress max="${placementQuestions.length}" value="0" aria-label="已答题数"></progress>
      <nav data-pl-steps aria-label="选择测试部分"></nav>
    </aside><section class="plQuestionCard" data-pl-card></section></div>
  </div>`;
}

function navRows(answers, active) {
  return placementSections.map(section => {
    const questions = questionsFor(section.id);
    const count = questions.filter(question => Object.hasOwn(answers, question.id)).length;
    return `<button type="button" data-pl-section="${section.id}" ${section.id === active ? 'aria-current="step"' : ""}>
      <span class="plSkillIcon">${icon(skillIcons[section.id], 18)}</span>
      <span>${esc(section.label)}</span><small aria-label="已答 ${count} 题，共 ${questions.length} 题">${count} / ${questions.length}</small>
    </button>`;
  }).join("");
}

function passageHtml() {
  return `<details class="plPassage" open><summary>${icon("book", 17)} 阅读原文</summary>
    <div tabindex="0" role="region" aria-label="阅读文章" lang="en"><h3>${esc(placementPassageTitle)}</h3>
    ${placementPassage.split(/\n\s*\n/).map(paragraph => `<p>${esc(paragraph)}</p>`).join("")}</div></details>`;
}

function clipHtml(question, preload = "metadata") {
  return `<div class="plClip"><button type="button" class="btn" data-placement-play="${question.id}">
    ${icon("play", 16)}<span>播放片段</span></button>
    <span data-pl-audio-info role="status">约 ${Math.round(question.end - question.start)} 秒 · 可重听</span>
    <audio preload="${preload}" data-placement-audio data-source="${esc(question.audio)}" src="${esc(question.audio)}#t=${question.start},${question.end}"></audio>
  </div>`;
}

function waitForMedia(audio, event, signal, start) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const listeners = new AbortController();
    const options = { once: true, signal: listeners.signal };
    const done = error => {
      listeners.abort();
      if (error) reject(error);
      else resolve();
    };
    audio.addEventListener(event, () => done(), options);
    audio.addEventListener("error", () => done(Error("Audio unavailable")), options);
    signal.addEventListener("abort", () => done(signal.reason), options);
    try { start?.(); } catch (error) { done(error); }
  });
}

async function seekClip(audio, question, signal) {
  if (audio.readyState < HTMLMediaElement.HAVE_METADATA)
    await waitForMedia(audio, "loadedmetadata", signal, () => audio.load());
  if (!Number.isFinite(audio.duration) || audio.duration < question.end - 0.1)
    throw Error("Cue exceeds the recording");
  if (Math.abs(audio.currentTime - question.start) > 0.025) {
    await waitForMedia(audio, "seeked", signal, () => { audio.currentTime = question.start; });
  } else if (audio.seeking) {
    await waitForMedia(audio, "seeked", signal);
  }
  if (Math.abs(audio.currentTime - question.start) > 0.15) throw Error("Audio seek failed");
}

function questionHtml(index, answers) {
  const question = placementQuestions[index];
  const section = placementSections.find(section => section.id === question.section);
  const last = index === placementQuestions.length - 1;
  return `<div data-placement-question="${question.id}">
    <div class="plEyeline"><span class="plEyebrow">${icon(skillIcons[section.id], 16)} ${esc(section.title)}</span>
    <span class="plBand" lang="en">Band ${question.band.toFixed(1)}</span></div>
    <div class="plQuestionNumber">第 ${index + 1} 题 <span>/ ${placementQuestions.length}</span></div>
    ${question.section === "reading" ? passageHtml() : ""}
    ${question.section === "listening" ? clipHtml(question) : ""}
    <fieldset class="plChoiceSet">
      <legend tabindex="-1" data-pl-prompt>${esc(question.prompt)}</legend>
      ${question.options.map((option, i) => `<label class="plChoice">
        <input type="radio" name="placement-answer" data-choice value="${i}" ${answers[question.id] === i ? "checked" : ""}>
        <span class="plLetter" aria-hidden="true">${letters[i]}</span><span class="plOption">${esc(option)}</span>
      </label>`).join("")}
    </fieldset>
    <div class="plQuestionActions">
      ${last ? "" : '<button type="button" class="plSubmitLink" data-placement-submit>提前交卷</button>'}
      <button type="button" class="btn plPrevious" data-placement-prev ${index === 0 ? "disabled" : ""}>${icon("left", 14)}上一题</button>
      ${last ? `<button type="button" class="btn green" data-placement-submit>提交测评 ${icon("check", 16)}</button>`
        : `<button type="button" class="btn green" data-placement-next>下一题 ${icon("right", 14)}</button>`}
    </div>
    <div class="plConfirm" data-pl-confirm-area hidden></div>
  </div>`;
}

function reviewHtml(question, choice, index) {
  const answered = Number.isInteger(choice) && choice >= 0 && choice < question.options.length;
  const right = choice === question.answer;
  const answerText = i => `${letters[i]}. ${esc(question.options[i])}`;
  const evidence = question.section === "listening" ? "听力依据" : question.section === "reading" ? "原文依据" : "用法示例";
  return `<article class="plReviewItem" data-placement-review="${question.id}">
    <div class="plReviewStatus"><strong>第 ${index + 1} 题</strong><span class="${right ? "plRight" : "plMiss"}">${answered ? right ? "答对" : "答错" : "未作答"}</span></div>
    <h4>${esc(question.prompt)}</h4>
    <dl><div><dt>你的选择</dt><dd>${answered ? answerText(choice) : "未作答"}</dd></div>
    <div><dt>正确答案</dt><dd>${answerText(question.answer)}</dd></div></dl>
    ${question.evidence ? `<p class="plEvidenceLabel">${evidence}</p><blockquote lang="en">${esc(question.evidence)}</blockquote>` : ""}
    <p class="plWhy">${esc(question.explanation)}</p>
    ${question.section === "listening" ? `${clipHtml(question, "none")}<details class="plTranscript" data-placement-transcript><summary>查看听力原文</summary><p lang="en">${esc(question.transcript)}</p></details>` : ""}
  </article>`;
}

function resultHtml(result) {
  const { estimatedBand, recommendation: plan, sections, answers } = result;
  const incomplete = result.answered < result.total;
  const bandLabel = result.answered === 0 ? "暂无作答" : incomplete ? "暂估 Band" : "预估 Band";
  return `<div class="plPage" data-placement-result>
    <header class="plCover plResultCover"><div>
      <p class="plKicker" lang="en">Placement Results</p><h1 tabindex="-1">定级测试结果</h1>
      <p class="plIntro">${incomplete ? "提前交卷 · " : ""}已答 ${result.answered} / ${result.total} 题 · 答对 ${result.correct} 题</p>
      ${incomplete ? `<p class="plPartialNote">${result.answered ? "未答题按零分计入总分。完成全部题目可获得更完整的估分。" : "尚无可供估分的答题记录。重新测试后可查看分数。"}</p>` : ""}
      <div class="plCoverLinks"><a href="#/report">查看学习报告 ${icon("arrow", 15)}</a>
      <a href="#/placement/retake">重新测试</a></div>
    </div><div class="plBandScore"><span>${bandLabel}</span><strong>${result.answered ? estimatedBand.toFixed(1) : "—"}</strong></div></header>
    <div class="plResultGrid"><section class="plBreakdown"><h2>分项表现</h2><p>按已作答题目计算正确率</p>
      <div class="plSkillRows">${placementSections.map(section => {
        const score = sections[section.id];
        return `<div class="plSkillRow"><span>${icon(skillIcons[section.id], 15)} ${esc(section.label)}</span>
          <progress aria-label="${esc(section.label)}已答正确率" max="100" value="${score.accuracy}"></progress>
          <b>${score.answered ? score.accuracy + "%" : "待测评"}</b>
          <small>${score.correct} / ${score.answered} 题答对</small></div>`;
      }).join("")}</div>
      <details class="plScoreNote"><summary>估分方法</summary><p>${Object.entries(placementWeights).sort(([a], [b]) => Number(a) - Number(b)).map(([band, weight]) => "Band " + Number(band).toFixed(1) + " 计 " + weight + " 分").join("，")}。将答对题目的分值除以 16 题总分，未答题计零分。所得比例从 4.5 到 7.5 线性换算，再取最近的半分。本次加权正确率为 ${Math.round(result.weightedAccuracy * 100)}%。这项练习估分仅覆盖本次四项，写作和口语需另行测评。</p></details>
    </section><section class="plPlan"><div class="plEyebrow">${icon("target", 17)} 推荐起步方案</div>
      <h2>${esc(plan.stage)} <span>·</span> ${esc(placementSections.find(section => section.id === plan.skill).label)}</h2>
      <p>${esc(plan.reason)}</p>
      <div class="plPlanStats"><span>目标 <b>Band ${plan.targetBand.toFixed(1)}</b></span><span>每天 <b>${plan.dailyMinutes} 分钟</b></span></div>
      <h3>${esc(plan.title)}</h3><p>${esc(plan.activity)}</p>
      <button type="button" class="btn green" data-placement-apply>应用推荐目标与起步方案 ${icon("arrow", 16)}</button>
    </section></div>
    <section class="plReview"><h2>逐题复盘</h2>
      ${placementSections.map((section, i) => `<details class="plReviewSection" ${i === 0 ? "open" : ""}>
        <summary>${icon(skillIcons[section.id], 18)}${esc(section.title)}<span>${sections[section.id].correct} / ${sections[section.id].total} 题答对</span></summary>
        ${placementQuestions.map((question, index) => section.id === question.section ? reviewHtml(question, answers[question.id], index) : "").join("")}
      </details>`).join("")}</section>
  </div>`;
}

export function mountPlacement(container, { retake = false } = {}) {
  loadStyle();
  let index = 0, result = null, deadline = 0, remaining = 300000;
  let timerHandle = 0, clipHandle = 0, playing = null, loadedClip = null;
  const answers = {};
  const controller = new AbortController();
  const events = { signal: controller.signal };
  const latest = getState().attempts["placement:latest"];

  function stopClip() {
    clearTimeout(clipHandle);
    if (!playing) return;
    const { audio, button, request } = playing;
    playing = null;
    request.abort();
    audio.pause();
    button.querySelector("span").textContent = "重播片段";
  }

  function releaseClip() {
    stopClip();
    if (!loadedClip) return;
    const { audio, url, original } = loadedClip;
    loadedClip = null;
    audio.preload = "none";
    audio.src = original;
    URL.revokeObjectURL(url);
  }

  async function playClip(button) {
    const sameClip = playing?.button === button && (!playing.started || !playing.audio.paused);
    stopClip();
    if (sameClip) return;
    const clip = button.closest(".plClip");
    const audio = clip.querySelector("audio");
    if (loadedClip && loadedClip.audio !== audio) releaseClip();
    const question = placementQuestions.find(item => item.id === button.dataset.placementPlay);
    const current = { audio, button, request: new AbortController(), started: false };
    const { signal } = current.request;
    playing = current;
    const stopAtEnd = () => {
      if (current !== playing) return;
      const ms = (question.end - audio.currentTime) * 1000;
      if (ms <= 5 || audio.ended || audio.paused) stopClip();
      else clipHandle = setTimeout(stopAtEnd, Math.max(6, Math.min(250, ms)));
    };
    try {
      button.querySelector("span").textContent = "取消播放";
      let ready = false;
      if (audio.seekable.length && audio.seekable.end(audio.seekable.length - 1) >= question.end - 0.1) {
        try {
          await seekClip(audio, question, signal);
          ready = true;
        } catch {
          signal.throwIfAborted();
        }
      }
      if (!ready) {
        // A server may deliver the MP3 as a single unseekable HTTP 200.
        // A complete Blob can seek to the verified cue even on that host.
        if (!loadedClip) {
          const response = await fetch(question.audio, { signal });
          if (!response.ok) throw Error("Audio unavailable");
          const blob = await response.blob();
          signal.throwIfAborted();
          const url = URL.createObjectURL(blob);
          loadedClip = { audio, url, original: audio.src };
          audio.preload = "metadata";
          await waitForMedia(audio, "loadedmetadata", signal, () => {
            audio.src = url;
            audio.load();
          });
        }
        await seekClip(audio, question, signal);
      }
      signal.throwIfAborted();
      button.querySelector("span").textContent = "停止播放";
      await audio.play();
      if (current !== playing) return;
      current.started = true;
      clip.querySelector("[data-pl-audio-info]").textContent = `约 ${Math.round(question.end - question.start)} 秒 · 可重听`;
      stopAtEnd();
    } catch {
      if (current !== playing) return;
      stopClip();
      clip.querySelector("[data-pl-audio-info]").textContent = "暂时无法播放，请重试。";
    }
  }

  function refreshClock() {
    const ms = deadline ? Math.max(0, deadline - Date.now()) : remaining;
    const clock = container.querySelector("[data-placement-clock]");
    if (!clock) return;
    clock.textContent = clockFace(ms);
    const toggle = container.querySelector("[data-placement-timer]");
    if (ms === 0) {
      clearInterval(timerHandle);
      deadline = remaining = 0;
      toggle.textContent = "时间到，可继续作答";
      toggle.disabled = true;
    } else toggle.textContent = deadline ? "暂停计时" : remaining < 300000 ? "继续计时" : "开始计时";
  }

  function refreshProgress() {
    const count = Object.keys(answers).length;
    container.querySelector("[data-pl-count]").textContent = `${count} / ${placementQuestions.length}`;
    container.querySelector("[data-pl-progress]").value = count;
    container.querySelector("[data-pl-steps]").innerHTML = navRows(answers, placementQuestions[index].section);
  }

  function drawQuestion(next, focus = true) {
    releaseClip();
    index = next;
    container.querySelector("[data-pl-card]").innerHTML = questionHtml(index, answers);
    refreshProgress();
    if (focus) {
      const card = container.querySelector("[data-pl-card]");
      // On a small screen the previous question's controls may have been a
      // screenful below its prompt. Keep the new prompt and source within reach.
      if (card.getBoundingClientRect().top < 35) card.scrollIntoView({ block: "start" });
      card.querySelector("[data-pl-prompt]").focus({ preventScroll: true });
    }
  }

  function showResult(snapshot) {
    clearInterval(timerHandle);
    releaseClip();
    result = snapshot.sections && snapshot.recommendation ? snapshot :
      { ...scorePlacement(snapshot.answers), answers: snapshot.answers, timestamp: snapshot.timestamp };
    container.innerHTML = resultHtml(result);
  }

  function finish() {
    if (result) return;
    let timestamp = Date.now();
    const attempts = getState().attempts;
    while (Object.hasOwn(attempts, "placement:" + timestamp)) timestamp++;
    const snapshot = {
      ...scorePlacement(answers), answers: { ...answers }, completed: true,
      timestamp, completedAt: new Date(timestamp).toISOString(),
    };
    saveAttempt("placement:" + timestamp, snapshot);
    saveAttempt("placement:latest", snapshot);
    showResult(snapshot);
    if (retake) location.replace("#/placement");
    container.querySelector("h1").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function requestSubmit() {
    const missing = placementQuestions.length - Object.keys(answers).length;
    if (!missing) return finish();
    const area = container.querySelector("[data-pl-confirm-area]");
    area.hidden = false;
    area.innerHTML = `<p>还有 ${missing} 题未答。现在交卷，未答题将按零分计入总分。</p>
      <button type="button" class="btn" data-pl-cancel>继续作答</button>
      <button type="button" class="btn green" data-placement-confirm>确认交卷</button>`;
    area.querySelector("button").focus();
  }

  container.addEventListener("change", event => {
    if (!event.target.matches("input[data-choice]") || result) return;
    answers[placementQuestions[index].id] = Number(event.target.value);
    container.querySelector("[data-pl-confirm-area]").hidden = true;
    refreshProgress();
  }, events);
  container.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-placement-play")) return void playClip(button);
    if (button.hasAttribute("data-placement-apply") && result) {
      const { targetBand, dailyMinutes, route } = result.recommendation;
      updateProfile({ targetBand, dailyMinutes });
      location.hash = route;
      return;
    }
    if (result) return;
    if (button.hasAttribute("data-placement-next")) drawQuestion(index + 1);
    else if (button.hasAttribute("data-placement-prev")) drawQuestion(index - 1);
    else if (button.hasAttribute("data-pl-section")) {
      const first = placementQuestions.findIndex(question => question.section === button.dataset.plSection);
      const pending = placementQuestions.findIndex(question => question.section === button.dataset.plSection && !Object.hasOwn(answers, question.id));
      drawQuestion(pending === -1 ? first : pending);
    } else if (button.hasAttribute("data-placement-timer")) {
      if (deadline) {
        remaining = Math.max(0, deadline - Date.now());
        deadline = 0;
        clearInterval(timerHandle);
      } else {
        deadline = Date.now() + remaining;
        timerHandle = setInterval(refreshClock, 250);
      }
      refreshClock();
    } else if (button.hasAttribute("data-placement-submit")) requestSubmit();
    else if (button.hasAttribute("data-placement-confirm")) finish();
    else if (button.hasAttribute("data-pl-cancel")) {
      container.querySelector("[data-pl-confirm-area]").hidden = true;
      container.querySelector("[data-pl-prompt]").focus();
    }
  }, events);
  window.addEventListener("pagehide", stopClip, events);
  window.addEventListener("remotesync", () => {
    const synced = getState().attempts["placement:latest"];
    if (result && synced?.completed && synced.answers && synced.timestamp !== result.timestamp) showResult(synced);
  }, events);
  if (latest?.completed && latest.answers && !retake) showResult(latest);
  else {
    container.innerHTML = quizShell();
    drawQuestion(0, false);
  }
  return () => {
    releaseClip();
    clearInterval(timerHandle);
    controller.abort();
  };
}
