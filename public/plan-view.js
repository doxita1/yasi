import { esc, icon } from "./icons.js";
import { examCountdown } from "./exam-countdown.js";
import { planTimeline } from "./smart-planner.js";
import { mountBandCalculator } from "./band-calculator.js";
import { flushSync, getState, localDate, subscribe, updateProfile } from "./sync.js";

const modes = [
  ["sprint30", "30", "天", "冲刺备考"],
  ["boost60", "60", "天", "系统提分"],
  ["steady90", "90", "天", "稳步进阶"],
  ["full26w", "26", "周", "完整打底"],
  ["lifelong", "长期", "", "实用英语精进"],
  ["cet4_to_ielts", "120", "天", "四级→雅思通关"],
];
const subjects = [
  ["listening", "听力"], ["speaking", "口语"], ["reading", "阅读"],
  ["writing", "写作"], ["vocabulary", "词汇"], ["realenglish", "真实英语"],
];
const focusOptions = [...subjects.slice(0, 5), ["grammar", "语法"], subjects[5]];
const stageNotes = [
  "各做一次基线练习，找出最影响成绩的环节。",
  "积累常用词伙，巩固句法与听读基本功。",
  "增加重点科目的练习频率，复盘反复出错的题型。",
  "完成限时训练，用复盘安排下一轮补练。",
];
const lifelongNotes = [
  "听一段对话，录下自己的回应，找到容易卡住的地方。",
  "跟读日常对话，把新词伙写进自己的例句。",
  "围绕选定话题练习复述、翻译与表达观点。",
  "重做月初的情景对话，对照两次表达，定下新的练习重点。",
];
const cetNotes = [
  "从五大基本句型和校园词汇开始，每天练四级基础语法、主题词和 L0 汉译英。",
  "每天拆一句四级衔接长句，逐段精读，再做日常听写。",
  "练习同义定位与限时听读，回听口语录音，完成大作文和口语二稿。",
  "分三轮完成听说读写模考，回到错题本逐项订正。",
];
const modeWeights = {
  sprint30: [21, 17, 23, 23, 9, 7],
  boost60: [21, 16, 20, 20, 14, 9],
  steady90: [19, 16, 19, 18, 17, 11],
  full26w: [18, 15, 18, 17, 20, 12],
  lifelong: [18, 20, 15, 12, 12, 23],
  cet4_to_ielts: [16, 12, 20, 18, 22, 12],
};
const stageWeights = [
  [1, 1, 1, 1, 0, 0], [0, 0, 1, 0, 5, 2],
  [2, 2, 2, 2, 0, 0], [3, 3, 3, 3, 0, 0],
];
const sprintActions = [
  ["mocks", "clock", "全真模考", "按正式考试时间做一套"],
  ["mistakes", "review", "错题卷复盘", "重做错题，对照原文找证据"],
  ["speaking/0/s-patient-teacher/part2", "mic", "口语 Part 2 高频过卡", "准备 1 分钟，开口说 2 分钟"],
  ["guide/examday", "shield", "考场作息与证件", "核对入场时间与证件清单"],
];

function countdownSummary(countdown) {
  const metric = countdown && countdown.daysLeft >= 0;
  return `<div class="examCountdownMetric">${metric ?
    `<span>距考试</span><strong>${countdown.daysLeft} <small>天</small></strong>` : icon("calendar", 30)}</div>
    <div><h2 id="countdown-title">${countdown?.phase ?? "考试倒计时"}</h2>
    <p>${countdown?.focus ?? "填入考试日期，即可查看当前阶段与练习重点。"}</p></div>`;
}

function sprintChecklist() {
  return `<div class="sprintChecklist" data-sprint-actions><h3>考前 14 天冲刺清单</h3>
    <ul>${sprintActions.map(([route, glyph, title, detail]) => `<li><a href="#/${route}">
      ${icon(glyph, 19)}<strong>${title}</strong>${icon("right", 13)}<small>${detail}</small></a></li>`).join("")}</ul></div>`;
}

function allocation(profile, timeline) {
  const weights = subjects.map(([id], index) => {
    const focus = profile.focusSkills.includes(id) ? 10 : 0;
    const grammar = profile.focusSkills.includes("grammar") && ["reading", "writing"].includes(id) ? 5 : 0;
    return modeWeights[timeline.mode][index] + stageWeights[timeline.stageIndex][index] + focus + grammar;
  });
  const total = weights.reduce((sum, value) => sum + value, 0);
  const percentages = weights.map(value => 100 * value / total);
  const whole = percentages.map(Math.floor);
  const remainders = percentages.map((v, index) => ({ index, part: v - whole[index] }))
    .sort((a, b) => b.part - a.part);
  const remaining = 100 - whole.reduce((sum, value) => sum + value, 0);
  for (const { index } of remainders.slice(0, remaining)) whole[index]++;
  return whole;
}

function roadmap(profile) {
  const timeline = planTimeline(profile);
  const shares = allocation(profile, timeline);
  const notes = ({ lifelong: lifelongNotes, cet4_to_ielts: cetNotes })[timeline.mode] || stageNotes;
  const rhythm = (timeline.mode === "cet4_to_ielts" ? "四级→雅思 · " : "") + "计划第 " + (timeline.elapsedDays + 1) + " 天";
  return `<section class="planRoadmap panel" aria-labelledby="road-title">
    <div class="planSectionHead"><h2 class="cardTitle" id="road-title">四阶段路线图</h2><span class="planRhythm">${icon("calendar", 14)}${rhythm}</span></div>
    <ol class="planSteps">${timeline.milestones.map((step, index) =>
      `<li class="${index === timeline.stageIndex ? "planCurrent" : index < timeline.stageIndex ? "planPast" : ""}" ${index === timeline.stageIndex ? 'aria-current="step"' : ""}>
        <span class="planNode">${index < timeline.stageIndex ? icon("check", 12) : ""}</span>
        <div><span class="planStepTime">第 ${step.startDay}–${step.endDay} 天</span>
        <h3>${esc(step.name)}${index === timeline.stageIndex ? "<small>当前阶段</small>" : ""}</h3>
        <p>${notes[index]}</p></div></li>`).join("")}</ol>
    ${timeline.mode === "lifelong" ? '<p class="planCycle">每 28 天复盘一次，进入下一轮练习。</p>' : ""}
  </section>
  <section class="planRatios panel" aria-labelledby="ratio-title">
    <div class="planSectionHead"><h2 class="cardTitle" id="ratio-title">每周学习配比</h2><span class="planHours">约 ${profile.dailyMinutes * 7} 分钟 / 周</span></div>
    <ul>${subjects.map(([id, name], i) =>
      `<li data-skill="${id}"><span>${name}</span><i aria-hidden="true"><b style="width:${shares[i]}%"></b></i><strong>${shares[i]}%</strong></li>`).join("")}</ul>
  </section>`;
}

export function mountPlanView(container, { section } = {}) {
  const initial = getState().profile;
  container.innerHTML = `<header class="pageHead"><div><h1>智能计划</h1>
    <p>选好学习周期与重点科目，让每天的练习跟上你的节奏。</p></div></header>
    <form class="planStudio">
      <section class="examCountdown panel" aria-labelledby="countdown-title">
        <div class="examCountdownTop"><div class="examCountdownSummary"></div>
          <div class="examDateEditor"><label for="plan-date">考试日期 <small>选填</small></label>
            <div><input type="date" name="examDate" id="plan-date" max="9999-12-31" value="${esc(initial.examDate)}">
            <button class="btn" type="button" data-save-exam-date>保存日期</button></div>
            <p class="planNotice" data-date-notice role="status"></p>
          </div></div>
        <div data-sprint-slot></div>
      </section>
      <div data-band-mount></div>
      <fieldset class="planModes panel"><legend class="planVisuallyHidden">计划模式</legend>
        <h2 class="cardTitle" aria-hidden="true">选择学习周期</h2>
        <div class="planModeGrid">${modes.map(([id, size, unit, label]) => `<label class="planMode">
          <input class="planVisuallyHidden" type="radio" name="planMode" value="${id}" ${initial.planMode === id ? "checked" : ""}>
          <strong>${size}<small>${unit}</small></strong><span>${label}</span></label>`).join("")}</div>
      </fieldset>
      <div class="planLayout">
        <section class="planControls panel" aria-labelledby="plan-goals"><h2 class="cardTitle" id="plan-goals">我的学习安排</h2>
          <div class="planTimeHead"><label class="planFieldTitle" for="plan-minutes">${icon("clock", 17)}每日建议时长</label>
            <output for="plan-minutes" data-minutes></output></div>
          <input type="range" name="dailyMinutes" id="plan-minutes" min="5" max="180" step="1" value="${initial.dailyMinutes}">
          <div class="planPresets" role="group" aria-label="每日时长预设">${[15, 30, 45, 60, 90].map(n =>
            `<button type="button" data-minutes-preset="${n}">${n} 分钟</button>`).join("")}</div>
          <fieldset class="planFocus"><legend class="planFieldTitle">${icon("target", 17)}重点加强项 <small>可多选</small></legend>
            <div>${focusOptions.map(([id, title]) => `<label>
              <input type="checkbox" class="planVisuallyHidden" name="focusSkills" value="${id}" ${initial.focusSkills.includes(id) ? "checked" : ""}>
              ${icon("check", 13)}${title}</label>`).join("")}</div>
          </fieldset>
          <div class="planSave"><button class="btn green" type="submit">保存计划 ${icon("check", 15)}</button>
            <a class="miniAction" href="#/home">查看今日任务 ${icon("arrow", 14)}</a></div>
          <p class="planNotice" role="status"></p>
        </section>
        <div class="planPreview" aria-label="计划预览"></div>
      </div>
    </form>`;
  const form = container.querySelector(".planStudio");
  const preview = form.querySelector(".planPreview");
  const notice = form.querySelector(".planSave + .planNotice");
  const dateNotice = form.querySelector("[data-date-notice]");
  const dateField = form.elements.examDate;
  let today = localDate();
  function showCountdown(examDate) {
    const countdown = examCountdown(examDate, today);
    form.querySelector(".examCountdownSummary").innerHTML = countdownSummary(countdown);
    form.querySelector("[data-sprint-slot]").innerHTML = countdown?.isSprint ? sprintChecklist() : "";
  }
  function values() {
    const data = new FormData(form);
    const planMode = data.get("planMode");
    return {
      planMode,
      ...(planMode !== getState().profile.planMode ? { planStartDate: localDate() } : {}),
      dailyMinutes: Number(data.get("dailyMinutes")),
      examDate: data.get("examDate"),
      focusSkills: data.getAll("focusSkills"),
    };
  }
  let saving = "";
  function showPreview() {
    const draft = values();
    form.querySelector("[data-minutes]").value = draft.dailyMinutes + " 分钟";
    for (const button of form.querySelectorAll("[data-minutes-preset]"))
      button.setAttribute("aria-pressed", String(Number(button.dataset.minutesPreset) === draft.dailyMinutes));
    preview.innerHTML = roadmap({ ...getState().profile, ...draft });
  }
  function edit(event) {
    saving = "";
    dateNotice.textContent = "";
    if (event?.target !== dateField) notice.textContent = "计划已调整，保存后将更新今日任务。";
    showPreview();
  }
  function onState(state) {
    const date = state.profile.examDate;
    if (date !== dateField.defaultValue) {
      if (dateField.value === dateField.defaultValue) dateField.value = date;
      dateField.defaultValue = date;
      showCountdown(date);
      showPreview();
    }
    if (saving === "date") {
      dateNotice.textContent = ({
        synced: "考试日期已同步。", local: "考试日期已保存。", offline: "日期已保存，联网后将同步。",
        "storage-error": "保存失败，请检查浏览器的存储权限。",
      })[state.syncStatus] || "正在同步考试日期…";
    } else if (saving === "plan") notice.textContent = ({
      synced: "计划已同步，今日任务已更新。",
      local: "计划暂存于浏览器，今日任务已更新。",
      offline: "暂存于浏览器，网络恢复后将同步。",
      "storage-error": "计划未能保存，请检查浏览器的存储权限后重试。",
    })[state.syncStatus] || "今日任务已更新，正在同步计划…";
  }
  form.addEventListener("input", edit);
  function saveDate() {
    if (!dateField.reportValidity()) return;
    saving = "date";
    updateProfile({ examDate: dateField.value });
    void flushSync();
  }
  form.querySelector("[data-save-exam-date]").addEventListener("click", saveDate);
  dateField.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    saveDate();
  });
  form.addEventListener("click", event => {
    const preset = event.target.closest("[data-minutes-preset]");
    if (preset) {
      form.elements.dailyMinutes.value = preset.dataset.minutesPreset;
      edit();
    }
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    saving = "plan";
    notice.textContent = dateNotice.textContent = "";
    updateProfile(values());
    void flushSync();
  });
  showCountdown(initial.examDate);
  showPreview();
  const bandMount = container.querySelector("[data-band-mount]");
  const unmountCalculator = mountBandCalculator(bandMount);
  if (section === "calculator") {
    bandMount.scrollIntoView({ block: "start" });
    bandMount.querySelector("h2").focus({ preventScroll: true });
  }
  const unsubscribe = subscribe(onState);
  let timer;
  function refreshDay() {
    clearTimeout(timer);
    const day = localDate();
    if (day !== today) {
      today = day;
      showCountdown(getState().profile.examDate);
      showPreview();
    }
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    timer = setTimeout(refreshDay, Math.max(1, midnight - Date.now()));
  }
  refreshDay();
  document.addEventListener("visibilitychange", refreshDay);
  return () => {
    unmountCalculator();
    unsubscribe();
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", refreshDay);
  };
}
