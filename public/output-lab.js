import { renderStudyLinks } from "./study-links.js";
import { aiResponse, aiErrorText, renderAIResponse } from "./ai-response.js";
import { AI_MODEL_OPTIONS } from "./ai-model-options.js";
import { esc, icon } from "./icons.js";
import {
  getState,
  saveAttempt,
  saveDraft,
  getDraft,
  resolveConflict,
  putAudio,
  startAccountRecording,
  getAudio,
} from "./sync.js";
import { accountFetch } from "./account-request.js";
import {
  writingBank,
  speakingBank,
  criteria,
  sourceLinks,
  countWords,
  aiContext,
} from "./output-content.js";
import { workedExamples, writingExamples } from "./output-examples.js";
import { writingBands } from "./output-writing.js";
import { speakingBands, speakingParts } from "./output-speaking.js";
import { mountSpeakingComparison, renderSpeakingComparison } from "./speaking-comparison.js";
import {
  createMicMeter, mountSpeakingTools, paintPart2Exam, part2Phase,
  renderCueStarters, renderFluencyPanel, renderMicMeter, renderPart2Exam,
} from "./speaking-pro.js";
import { annotateModelParagraph, minimumWritingWords } from "./writing-diagnostics.js";
import { mountWritingDiagnostics } from "./writing-diagnostics-panel.js";

const ids = {
  map: "Academic Task 1 · 地图",
  chart: "Academic Task 1",
  process: "Academic Task 1 · 流程",
  letter: "General Training Task 1",
  essay: "Task 2",
  speaking: "Speaking",
};
const writingFilters = {
  all: "全部",
  chart: "图表与流程",
  map: "地图",
  letter: "书信",
  essay: "议论文",
};
const speakingCategories = ["人物", "地点", "物品与技术", "经历与事件", "职场与学习", "社会与环境"];
const speakingFilters = {
  all: "全部",
  ...Object.fromEntries(speakingCategories.map((category) => [category, category])),
};
function selectOptions(options, selected) {
  return Object.entries(options).map(([value, label]) =>
    '<option value="' + esc(value) + '"' + (value === selected ? " selected" : "") + ">" + esc(label) + "</option>"
  ).join("");
}
function dataTable(table, caption) {
  if (!table) return "";
  const rows = table.map((row, i) => "<tr>" + row.map((v, j) => {
    const cell = esc(String(v));
    if (!i) return '<th scope="col">' + cell + "</th>";
    return j ? "<td>" + cell + "</td>" : '<th scope="row">' + cell + "</th>";
  }).join("") + "</tr>").join("");
  return '<div class="ol-table"><table><caption>' + esc(caption) + "</caption>" + rows + "</table></div>";
}
function phraseList(pairs) {
  return '<dl class="ol-phrases">' + pairs.map(([en, zh]) =>
    '<div><dt lang="en">' + esc(en) + "</dt><dd>" + esc(zh) + "</dd></div>"
  ).join("") + "</dl>";
}
const time = (n) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
const para = (s) =>
  String(s || "")
    .split(/\n+/)
    .map((v) => "<p>" + esc(v) + "</p>")
    .join("");
const btn = (action, text, active = false) =>
  '<button type="button" class="ol-button ' +
  (active ? "ol-emphasis" : "") +
  '" data-ol="' +
  action +
  '">' +
  esc(text) +
  "</button>";
const source = (entry) =>
  '<a target="_blank" rel="noreferrer" href="' +
  entry[1] +
  '">' +
  esc(entry[0]) +
  " ↗</a>";
const iso = () => new Date().toISOString();
const stageLabel = number => "Part " + number + " · " + speakingParts[number - 1].title;
const fieldLabel = {
  first: "限时初稿",
  second: "修改稿",
  goal: "本次修改目标",
  notes: "准备提纲",
  transcript: "我的转述",
};
const anatomyLabels = {
  thesis: "主旨 / 概述句",
  topic: "段落主题句",
  cohesion: "衔接信号词",
  lexical: "高分学术表达",
};

function modelParagraphs(example, anatomy) {
  return example.paras.map(([paragraph, note], index) =>
    `<div class="ol-model-paragraph"><p lang="en">${anatomy ? annotateModelParagraph(example, index) : esc(paragraph)}</p>` +
    (anatomy ? `<aside class="ol-model-note">${esc(note)}</aside>` : "") + "</div>"
  ).join("");
}

function writingModel(example, currentId) {
  const bodyId = esc("ol-model-" + example.id);
  const legend = Object.entries(anatomyLabels).map(([role, label]) =>
    `<span data-anatomy="${role}">${label}</span>`).join("");
  return `<details class="ol-details ol-model" data-wd-model="${esc(example.id)}">
    <summary>${example.id === currentId ? "" : "同类范文 · "}${esc(example.title)}</summary>
    <div class="wd-anatomy-controls">
      <div class="wd-anatomy-toggle" role="group" aria-label="范文阅读方式">
        <button type="button" data-wd-view="read" aria-controls="${bodyId}" aria-pressed="true">${icon("book", 16)}纯阅读视图</button>
        <button type="button" data-wd-view="anatomy" aria-controls="${bodyId}" aria-pressed="false">${icon("layers", 16)}结构拆解视图</button>
      </div>
      <div class="wd-anatomy-legend" aria-label="结构图例" hidden>${legend}</div>
    </div>
    <div id="${bodyId}" class="wd-anatomy-text" data-wd-mode="read">${modelParagraphs(example, false)}</div>
  </details>`;
}

function setModelView(button) {
  if (button.getAttribute("aria-pressed") === "true") return;
  const details = button.closest("[data-wd-model]");
  const example = writingExamples.find(entry => entry.id === details.dataset.wdModel);
  const mode = button.dataset.wdView;
  const anatomy = mode === "anatomy";
  for (const control of details.querySelectorAll("[data-wd-view]"))
    control.setAttribute("aria-pressed", String(control === button));
  details.querySelector(".wd-anatomy-legend").hidden = !anatomy;
  const body = details.querySelector(".wd-anatomy-text");
  body.dataset.wdMode = mode;
  body.innerHTML = modelParagraphs(example, anatomy);
}
export const labKey = (mode, id, contextWeek = 0) =>
  ["lab", mode, contextWeek, id].join(":");
export function mountOutputLab(
  container,
  { mode = "writing", track = "undecided", week = 0, topic, startPart2 = false, onNavigate } = {},
) {
  const speaking = mode === "speaking",
    weekNo =
      Number.isInteger(Number(week)) && week >= 1 && week <= 26
        ? Number(week)
        : 0;
  const preferredTrack = track === "general" ? "general" : "academic";
  let selectedTrack = weekNo ? preferredTrack : "all";
  if (
    weekNo && !speaking &&
    typeof topic === "string" &&
    (topic.startsWith("g-") || topic.endsWith("-letter"))
  )
    selectedTrack = "general";
  if (
    weekNo && !speaking &&
    typeof topic === "string" &&
    (topic.startsWith("a-") || topic.endsWith("-chart"))
  )
    selectedTrack = "academic";
  const bank = () =>
    speaking ? speakingBank() : writingBank(selectedTrack, weekNo);
  let selectedFilter = "all";
  const filtered = () => bank().filter((entry) => {
    if (selectedFilter === "all") return true;
    if (speaking) return entry.category === selectedFilter;
    return entry.kind === selectedFilter || (entry.kind === "process" && selectedFilter === "chart");
  });
  const initialBank = bank();
  const initialIds = new Set(initialBank.map((entry) => entry.id));
  const attempts = getState().attempts;
  const latest = Object.values(attempts)
    .filter(
      (a) =>
        a.outputMode === mode &&
        a.contextWeek === weekNo &&
        initialIds.has(a.topicId),
    )
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];
  const defaultItem = speaking ? initialBank[weekNo ? weekNo - 1 : 0] :
    writingBank(selectedTrack === "all" ? preferredTrack : selectedTrack, weekNo)[0];
  let item = initialBank.find((entry) => entry.id === topic) ||
    initialBank.find((entry) => entry.id === latest?.topicId) || defaultItem;
  let key,
    record,
    stage,
    draft,
    timer,
    debounce,
    disposed = false,
    epoch = 0,
    notice = "",
    media = null,
    stream = null,
    playing = null,
    clipURL = null,
    recordingPromise = null,
    micRequest = null,
    captureEndedAt = null,
    playRequest = 0,
    speakingTools = null,
    disposeComparison = null,
    dictation = null,
    ai = null;
  const find = (s) => container.querySelector(s);
  const meter = speaking ? createMicMeter() : null;
  const selText = (k) => getDraft(key + ":" + k) || "";
  const draftId = () => (speaking ? "speech-" + stage : draft);
  const min = () => minimumWritingWords(item.kind);
  function load() {
    key = labKey(mode, item.id, weekNo);
    record = getState().attempts[key] || {};
    stage = [1, 2, 3].includes(Number(record.stage)) ? Number(record.stage) : 1;
    draft = record.draft || "first";
    notice = "";
  }
  function persist(fields = {}) {
    const route = mode + "/" + weekNo + "/" + item.id;
    record = saveAttempt(key, {
      outputMode: mode,
      labArea: mode,
      contextWeek: weekNo,
      week: weekNo,
      topicId: item.id,
      labRoute: route,
      stage,
      draft,
      ...fields,
    });
  }
  function msg(s) {
    notice = s;
    const e = find("[data-ol-status]");
    if (e) e.textContent = s;
  }
  function flush() {
    clearTimeout(debounce);
    const text = find("[data-ol-input]");
    if (!text) return;
    const tag = text.dataset.olInput,
      from = selText(tag);
    if (from !== text.value) {
      saveDraft(key + ":" + tag, text.value);
      persist();
    }
  }
  function flushAll() {
    flush();
    for (const t of container.querySelectorAll("[data-ol-aux]"))
      if (selText(t.dataset.olAux) !== t.value)
        saveDraft(key + ":" + t.dataset.olAux, t.value);
  }
  function resetSound() {
    playRequest++;
    if (playing) {
      playing.pause();
      playing = null;
    }
    if (clipURL) {
      URL.revokeObjectURL(clipURL);
      clipURL = null;
    }
  }
  function timerStart(seconds, label) {
    const started = Date.now();
    persist({
      timer: { end: started + seconds * 1000, label, started, ...(label === "准备" ? { twoPhase: true } : {}) },
    });
    paintTimer();
  }
  function paintTimer() {
    clearTimeout(timer);
    if (disposed) return;
    const now = Date.now(), t = record.timer;
    if (speaking && stage === 2) {
      const state = paintPart2Exam(container, t, now);
      if (state.examiner && t && !t.expired) {
        persist({ timer: { ...t, expired: true } });
        void stopCapture();
      }
      if (state.phase === "prep" || state.phase === "speak") {
        const offset = (t.end - now) % 1000;
        timer = setTimeout(paintTimer, offset > 0 ? offset : 1000 + offset);
      }
      return;
    }
    const slot = find("[data-ol-clock]");
    if (!slot) return;
    const left = t ? Math.max(0, Math.ceil((t.end - now) / 1000)) : null;
    slot.textContent =
      left === null
        ? speaking
          ? "未开始"
          : time((item.kind === "essay" ? 40 : 20) * 60)
        : t.label + " " + time(left);
    if (t && left === 0 && !t.expired) {
      persist({ timer: { ...t, expired: true } });
      flushAll();
      msg("计时结束。当前内容已保留，可继续复盘。");
    }
    if (left > 0) timer = setTimeout(paintTimer, (t.end - now) % 1000 || 1000);
  }
  function durationStage() {
    return stage === 2 ? 120 : stage === 1 ? 240 : 300;
  }
  function stopRecognition() {
    if (dictation) {
      dictation.onresult = null;
      dictation.onend = null;
      dictation.onerror = null;
      try {
        dictation.abort();
      } catch {}
      dictation = null;
      const button = find('[data-ol="dictate"]');
      if (button) button.textContent = "浏览器语音听写（可选）";
    }
  }
  function releaseCapture() {
    meter?.stop();
    stream?.getTracks().forEach(track => track.stop());
    if (captureEndedAt !== null) return;
    captureEndedAt = Date.now();
    if (stage === 2 && record.timer && !record.timer.expired) {
      persist({ timer: { ...record.timer, stoppedAt: captureEndedAt } });
      if (!disposed) paintTimer();
    }
  }
  function stopCapture() {
    const pending = micRequest;
    micRequest = null;
    if (media?.state === "recording") {
      media.stop();
      releaseCapture();
    }
    if (!disposed && (media || pending)) updateRecorderButton();
    return recordingPromise;
  }
  function stopRemote() {
    if (ai) {
      ai.abort();
      ai = null;
    }
    stopRecognition();
    resetSound();
  }
  function adopt(value, startAtPart2 = false) {
    item = value;
    load();
    if (startAtPart2 && stage !== 2) {
      stage = 2;
      record = { ...record, timer: null };
    }
    const route = "#/" + mode + "/" + weekNo + "/" + item.id;
    if (location.hash !== route) {
      history.replaceState(history.state, "", route);
      container.dataset.route = route.slice(2);
    }
    render();
    persist(startAtPart2 ? { timer: record.timer ?? null } : {});
  }
  function writingComparison() {
    const outcome = item.strong;
    const issue = item.issue || "表态或请求笼统，读者看不到理由或下一步。";
    const weak =
      item.weak ||
      "It was a nice experience. I learned a lot and it was very useful.";
    const annotation = item.annotation || "检查英文细节与题目要求的对应关系。";
    const overview = '<div class="ol-example"><h4>' +
        (["chart", "map", "process"].includes(item.kind)
          ? "可核对的概述"
          : item.kind === "letter"
            ? "一种开篇"
            : "一种可辩护的立场") +
        '</h4><p lang="en">' +
        esc(item.overview) +
        "</p></div>";
    return (
      '<details class="ol-details"><summary>看本题的表达对比与讲评</summary>' +
      overview +
      '<div class="ol-dual"><article><h4>展开不足</h4><p lang="en">' +
      esc(weak) +
      "</p><p>" +
      esc(issue) +
      '</p></article><article><h4>有依据的展开</h4><p lang="en">' +
      esc(outcome) +
      "</p><p>" +
      esc(annotation) +
      "</p></article></div></details>"
    );
  }
  function worked() {
    if (!speaking) return writingExamples.filter((x) => x.kind === item.kind)
      .sort((a, b) => Number(b.id === item.id) - Number(a.id === item.id))
      .map(example => writingModel(example, item.id)).join("");
    const x = workedExamples.speaking;
    return (
      '<details class="ol-details"><summary>' +
      esc(x.title) +
      "</summary>" +
      x.paras
        .map(
          ([p, n]) =>
            '<div class="ol-example"><div lang="en">' +
            para(p) +
            "</div><small>" +
            esc(n) +
            "</small></div>",
        )
        .join("") +
      "</details>"
    );
  }
  function languageSupport() {
    if (speaking) return '<details class="ol-details" data-ol-support><summary>本话题的口语表达</summary>' +
      phraseList(item.idioms) + "</details>";
    if (!item.ideas) return "";
    return '<details class="ol-details" data-ol-support><summary>思路灵感库与高分核心词伙</summary><div class="ol-dual">' +
      item.ideas.map(([side, idea]) => "<article><h4>" + esc(side) + "</h4><p>" + esc(idea) + "</p></article>").join("") +
      "</div><h4>可用于本题的词伙</h4>" + phraseList(item.collocations) + "</details>";
  }
  function bandChecklist() {
    const bands = speaking ? speakingBands : writingBands(item.kind);
    const codes = speaking ? ["FC", "LR", "GRA", "P"] : [item.kind === "essay" ? "TR" : "TA", "CC", "LR", "GRA"];
    return '<details class="ol-details" data-ol-bands><summary>官方 6 / 7 / 8 分' +
      (speaking ? "口语自评清单" : "写作自查量表") + '</summary><p class="ol-muted">' +
      (speaking ? "回听本部分录音，勾选能听到证据的描述。发音和停顿需要结合声音核对。" :
        "对照当前草稿勾选有文字证据的描述。初稿和二稿各自保存勾选结果。") +
      "以下为官方标准的中文学习提示。</p>" +
      Object.entries(bands).map(([band, descriptions]) =>
        '<fieldset class="ol-band"><legend>' + band + " 分</legend>" +
        descriptions.map((d, i) => {
          const check = draftId() + "-" + band + "-" + codes[i];
          return '<label class="ol-check"><input type="checkbox" data-ol-band="' + check + '"' +
            (record.bandChecks?.[check] ? " checked" : "") + "><span><b>" +
            codes[i] + " · " + esc(criteria[item.kind][i][0]) + "</b><small>" + esc(d) + "</small></span></label>";
        }).join("") + "</fieldset>"
      ).join("") + "</details>";
  }
  function rubric() {
    const checks = record.checks || {};
    return (
      '<section class="ol-panel"><h2>逐项复核</h2><p class="ol-muted">每项勾选表示你已用本次作品核对该维度。达到哪一分仍需要独立评定。</p>' +
      criteria[item.kind]
        .map(
          ([name, explanation], i) =>
            '<label class="ol-check"><input type="checkbox" data-ol-criterion="' +
            i +
            '" ' +
            (checks[i] ? "checked" : "") +
            "><span><b>" +
            esc(name) +
            "</b><small>" +
            esc(explanation) +
            "</small></span></label>",
        )
        .join("") +
      "</section>"
    );
  }
  function conflictUI(tag) {
    const conflict = getState().conflicts.find(
      (x) => x.key === key + ":" + tag,
    );
    if (!conflict) return "";
    return (
      '<div class="ol-conflict"><h3>两台设备保留了不同文本</h3><div class="ol-dual"><div>' +
      para(conflict.local) +
      btn("conflict:local", "采用浏览器中的草稿") +
      "</div><div>" +
      para(conflict.remote) +
      btn("conflict:remote", "采用另一版本") +
      "</div></div></div>"
    );
  }
  function head() {
    const list = filtered(),
      base = weekNo ? "第 " + weekNo + " 周 · " : "";
    const options = list
      .map(
        (t) =>
          '<option value="' +
          esc(t.id) +
          '" ' +
          (t.id === item.id ? "selected" : "") +
          ">" +
          esc(t.title + (speaking ? "" : " · " + ids[t.kind])) +
          "</option>",
      )
      .join("");
    const tracks = { ...(weekNo ? {} : { all: "A / G 全题库" }), academic: "A 类 Academic", general: "G 类 General Training" };
    const trackSwitch = speaking ? "" : '<label>考试类别<select data-ol-track>' + selectOptions(tracks, selectedTrack) + "</select></label>";
    const filter = '<label>' + (speaking ? "话题类别" : "写作题型") + '<select data-ol-filter>' +
      selectOptions(speaking ? speakingFilters : writingFilters, selectedFilter) + "</select></label>";
    return (
      '<header class="ol-head"><div><p class="ol-label">' +
      base +
      (speaking ? icon("headphones", 16) + " IELTS Speaking Studio" : "IELTS Writing Studio Pro") +
      "</p><h1>" +
      (speaking ? "雅思口语考场" : "雅思写作训练室") +
      "</h1><p>" +
      (speaking
        ? "选择话题，录下回答，再对照转述和示范听一遍。"
        : "对照题目起草，查看用词与衔接反馈，再打磨第二稿。") +
      '</p></div><div class="ol-selects">' +
      trackSwitch +
      filter +
      "<label>训练题目 · " + list.length + " 题<select data-ol-topic>" +
      options +
      "</select></label></div></header>"
    );
  }
  function writing() {
    const txt = selText(draft),
      first = selText("first"),
      second = selText("second"),
      goal = selText("goal"),
      kind = item.kind;
    const spatial = item.maps
      ? '<figure class="ol-map"><figcaption>↑ North　·　West ←　→ East</figcaption><div class="ol-dual">' +
        item.maps
          .map(
            (map) =>
              "<div><h4>" +
              esc(map.year) +
              '</h4><div class="ol-plan" aria-label="从西北角开始逐行排列的九个位置">' +
              map.cells
                .map((v) => '<span lang="en">' + esc(v) + "</span>")
                .join("") +
              "</div></div>",
          )
          .join("") +
        '</div><aside class="ol-proposal"><h4>后续规划</h4><p lang="en">' +
        esc(item.proposal) +
        "</p></aside></figure>"
      : "";
    const flow = item.steps ? '<ol class="ol-process" aria-label="流程图">' + item.steps.map(([title, detail], i) => {
      const branch = item.branchFrom?.[i];
      return '<li>' + (branch === undefined ? "" : '<small>从第 ' + (branch + 1) + " 步分出</small>") +
        '<strong lang="en">' + esc(title) + '</strong><span lang="en">' + esc(detail) + "</span></li>";
    }).join("") + "</ol>" : "";
    const directive =
      kind === "chart" && !/summari[sz]e/i.test(item.prompt)
        ? "Summarise the information by selecting and reporting the main features, and make comparisons where relevant."
        : "";
    return (
      '<div class="ol-writing-spread"><div class="ol-stack"><section class="ol-panel ol-writing-prompt"><div class="ol-label">' +
      ids[kind] +
      (item.essayType || item.register ? " · " + esc(item.essayType || item.register) : "") +
      " · " +
      min() +
      " 词起</div><h2>" +
      esc(item.title) +
      '</h2><div class="ol-question" lang="en">' +
      para(item.prompt + " " + directive) +
      "</div>" +
      spatial + flow +
      dataTable(item.table, item.tableTitle || "题目数据 · 原创示例") +
      dataTable(item.secondTable, item.secondTableTitle) +
      '</section><section class="ol-panel ol-manuscript"><div class="ol-editor-tools"><div class="ol-draft-tabs" role="group" aria-label="选择草稿">' +
      `<button type="button" data-ol="first" aria-pressed="${draft === "first"}">限时初稿</button>` +
      `<button type="button" data-ol="second" aria-pressed="${draft === "second"}">修改稿</button>` +
      '</div><div class="ol-writing-timer">' + icon("clock", 15) + '<span data-ol-clock></span>' +
      btn(
        "timer",
        record.timer && !record.timer.expired
          ? "查看计时"
          : "开始计时",
      ) +
      "</div></div>" +
      conflictUI(draft) +
      '<label for="ol-editor" class="ol-editor-label">' + icon("pen", 16) +
      esc(fieldLabel[draft]) + ' · 正文</label><textarea id="ol-editor" lang="en" rows="9" data-ol-input="' +
      draft +
      '" placeholder="Write your answer in English.">' +
      esc(txt) +
      '</textarea><div class="ol-sub"><span data-ol-words>' +
      countWords(txt) +
      " / " +
      min() +
      ' 词</span><span>自动保存</span></div><label for="ol-goal">本次修改目标</label><textarea id="ol-goal" rows="2" data-ol-aux="goal" placeholder="' +
      esc(item.revision) +
      '">' +
      esc(goal) +
      '</textarea><div class="ol-actions">' +
      (draft === "first" ? btn("second", second ? "继续修改稿" : "带入初稿，开始修改", true) : "") +
      btn("ai", "用 AI 按四维点评") +
      '</div></section></div><div data-wd-host></div></div>' +
      '<section class="ol-model-library" aria-label="范文研读"><h2>' + icon("book", 21) + '范文研读</h2>' +
      worked() + '</section><div class="ol-columns"><div class="ol-stack">' +
      languageSupport() + writingComparison() + bandChecklist() + rubric() +
      '</div><div class="ol-stack"><details class="ol-details" ' +
      (draft === "second" ? "open" : "") +
      '><summary>逐稿对照</summary><div class="ol-dual"><article><h4>初稿 · <span data-ol-count="first">' +
      countWords(first) +
      '</span> 词</h4><div data-ol-first class="ol-copy" lang="en">' +
      para(first || "尚未保存") +
      '</div></article><article><h4>二稿 · <span data-ol-count="second">' +
      countWords(second) +
      '</span> 词</h4><div data-ol-second class="ol-copy" lang="en">' +
      para(second || "尚未开始") +
      "</div></article></div></details>" +
      feedback() +
      btn("finish", "保存本次修订结果", true) +
      "</div></div>"
    );
  }
  function feedback() {
    const data = record.feedback?.[draftId()];
    return data
      ? '<section class="ol-panel"><h3>' + (data.local ? '内置写作诊断' : 'AI 参考反馈') + '</h3><div class="ol-copy">' +
          renderAIResponse(data.text) +
          "</div><small>" +
          (data.local
            ? '按本次文本的语言特征估算练习指标。<a class="miniAction" href="#/settings">配置 AI 教练 →</a>'
            : esc(AI_MODEL_OPTIONS[data.provider]?.shortName || data.provider || "") + " · " + esc(data.model || "")) +
          "</small></section>"
      : "";
  }
  function currentTakes() {
    return (record.takes || []).filter(take => take.stage === stage);
  }
  function clipButtons() {
    return currentTakes().map((take, index) =>
      btn("replay:" + take.id, "回听第 " + (index + 1) + " 次 · " + time(take.seconds))
    ).join("");
  }
  function updateRecorderButton() {
    const button = find('[data-ol="record"]');
    if (!button) return;
    const recording = media?.state === "recording";
    button.dataset.recording = String(recording);
    button.disabled = Boolean(recordingPromise && !recording);
    button.innerHTML = icon("mic", 17) +
      (recording ? "停止并保存录音" : micRequest ? "取消麦克风请求" : button.disabled ? "正在保存录音" : "开始录音");
    if (stage === 2) {
      for (const phase of container.querySelectorAll('[data-ol="prep"], [data-ol="solo"]'))
        phase.disabled = Boolean(recordingPromise || micRequest);
    }
  }
  function speakingView() {
    const shown = (record.followIds || []).map(index => item.follow[index]).filter(Boolean);
    const prompts = stage === 1 ? item.warmups : stage === 2 ? item.bullets : shown;
    const questions = '<ol lang="en">' + prompts.map(prompt => "<li>" + esc(prompt) + "</li>").join("") + "</ol>";
    const notes = stage === 2 ? `<div class="sp-notes">
      <label for="ol-notes">${icon("pen", 15)}准备提纲</label>
      <p id="ol-outline-hint">用关键词记下线索，陈述时沿着提纲展开。</p>
      ${renderCueStarters()}
      <textarea id="ol-notes" rows="3" data-ol-aux="notes" aria-describedby="ol-outline-hint">${esc(selText("notes"))}</textarea>
    </div>` : "";
    const parts = speakingParts.map(({ number, title }) => `<button type="button" data-ol="part:${number}" aria-pressed="${number === stage}">
      <span lang="en">Part ${number}</span> ${title}</button>`).join("");
    const tag = draftId();
    return `
      <div class="sp-nav">
        <div class="sp-parts" role="group" aria-label="口试部分">${parts}</div>
        <div class="sp-jumps">
          <button type="button" data-ol="jump:fluency">${icon("chart", 15)}流利度分析</button>
          <button type="button" data-ol="jump:compare">${icon("book", 15)}示范对读</button>
        </div>
      </div>
      <div class="sp-practice">
        <section class="ol-panel sp-card">
          <div class="sp-card-kicker"><span lang="en">${speakingParts[stage - 1].card}</span><span>${esc(item.category)}</span></div>
          <h2>${esc(item.title)}</h2>
          <div class="ol-question">
            ${stage === 2 ? '<p lang="en" class="sp-question-title">' + esc(item.cue) + "</p>" : ""}
            ${stage === 3 && !shown.length ? "<p>揭示一道追问，先说你的看法，再给出理由。</p>" : ""}
            ${questions}
          </div>
          ${stage === 3 ? btn("surprise", shown.length === 3 ? "已展示本组追问" : "揭示一条临场追问", true) : ""}
          ${notes}
        </section>
        <section class="ol-panel sp-booth">
          ${stage === 2 ? renderPart2Exam() : `<div class="sp-short-timer"><h2>${icon("clock", 20)}本部分计时</h2>
            <div class="ol-clockrow"><span data-ol-clock role="timer"></span>${btn("solo", "开始计时")}</div></div>`}
          <div class="sp-recording">
            <h2>${icon("mic", 19)}录音作答</h2>
            <div class="sp-recorder"><button type="button" class="ol-button ol-emphasis" data-ol="record">开始录音</button>${renderMicMeter()}</div>
            <p class="sp-caption">${stage === 2 ? "陈述满 2 分钟，录音会自动停止并保存。" : "录下这次回答，回听时留意重音和停顿。"}</p>
            <p data-ol-status role="status">${esc(notice)}</p>
            <div class="ol-clips">${clipButtons()}</div>
          </div>
          ${languageSupport()}
        </section>
      </div>
      <div class="sp-review">
        <section class="ol-panel sp-transcript">
          <h2><label for="ol-transcript">${icon("pen", 20)}我的转述</label></h2>
          <p class="sp-caption" id="sp-transcript-hint">回听后按原话写下回答，保留重复和停顿词。</p>
          ${conflictUI(tag)}
          <textarea id="ol-transcript" lang="en" rows="8" data-ol-input="${esc(tag)}" aria-describedby="sp-transcript-hint">${esc(selText(tag))}</textarea>
          <div class="ol-actions">${btn("dictate", dictation ? "结束听写" : "浏览器语音听写（可选）")}${btn("ai", "用 AI 点评转述")}</div>
          <p class="sp-caption">听写使用浏览器语音服务，可能联网。</p>
          ${feedback()}
        </section>
        ${renderFluencyPanel()}
      </div>
      ${renderSpeakingComparison(item)}
      <div class="sp-resources"><div class="ol-stack">${worked()}${bandChecklist()}</div><div class="ol-stack">${rubric()}${btn("finish", "保存本次口试复盘", true)}</div></div>`;
  }
  function render() {
    if (disposed) return;
    speakingTools?.dispose();
    disposeComparison?.();
    container.innerHTML =
      `<div class="ol-root ${speaking ? "sp-room" : "ol-writing-studio"}">` +
      head() +
      (speaking ? "" : '<p data-ol-status role="status">' + esc(notice) + "</p>") +
      (speaking ? speakingView() : writing()) +
      '<footer class="ol-sources">' +
      source(sourceLinks[mode]) +
      " · " +
      source(sourceLinks.bands) +
      " · 本站题目和示例均为原创练习。</footer></div>" +
      renderStudyLinks({ page: mode, text: [item.title, item.topic, item.prompt, item.cue].join(" ") });
    if (speaking) {
      speakingTools = mountSpeakingTools(container, {
        recordedSeconds: currentTakes().at(-1)?.seconds,
        referenceSeconds: record.referenceSeconds?.[stage] || 60,
        onReferenceChange: seconds => persist({ referenceSeconds: { ...record.referenceSeconds, [stage]: seconds } }),
      });
      disposeComparison = mountSpeakingComparison(container, {
        canSpeak: () => !micRequest && !recordingPromise,
        beforeSpeak: () => { resetSound(); stopRecognition(); },
      });
      meter.bind(find("[data-sp-meter]"));
      updateRecorderButton();
    } else mountWritingDiagnostics(find("[data-wd-host]"), find("#ol-editor"), {
      kind: item.kind, prompt: item.prompt, register: item.register,
      draft, otherDraft: selText(draft === "first" ? "second" : "first"),
    });
    paintTimer();
  }
  function listenText() {
    if (dictation) {
      stopRecognition();
      msg("听写已结束。");
      return;
    }
    const C = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!C) {
      msg("此浏览器暂不支持语音转写。你可以回听录音，也可以手动整理发言。");
      return;
    }
    if (recordingPromise || micRequest) {
      msg("请在录音结束后开始听写。");
      return;
    }
    disposeComparison?.stop();
    resetSound();
    const recognizer = new C(),
      e = epoch;
    recognizer.lang = "en-GB";
    recognizer.interimResults = false;
    recognizer.continuous = true;
    recognizer.onresult = (ev) => {
      if (disposed || epoch !== e) return;
      const box = find("[data-ol-input]");
      if (!box) return;
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal)
          box.value = (box.value + " " + ev.results[i][0].transcript).trim();
      }
      flush();
      speakingTools?.refresh();
    };
    recognizer.onerror = () =>
      msg("浏览器听写暂不可用。可保留原录音并手动转述。");
    recognizer.onend = () => {
      if (dictation === recognizer) {
        dictation = null;
        const b = find('[data-ol="dictate"]');
        if (b) b.textContent = "浏览器语音听写（可选）";
      }
    };
    try {
      recognizer.start();
      dictation = recognizer;
      msg("正在听写英文。");
      const b = find('[data-ol="dictate"]');
      if (b) b.textContent = "结束听写";
    } catch {
      msg("无法开始听写，请手动输入。");
    }
  }
  async function capture() {
    if (media?.state === "recording") {
      await stopCapture();
      return;
    }
    if (recordingPromise) return;
    if (micRequest) {
      micRequest = null;
      updateRecorderButton();
      msg("已取消录音。");
      return;
    }
    const serial = epoch,
      target = key,
      targetStage = stage;
    const request = {};
    micRequest = request;
    disposeComparison?.stop();
    resetSound();
    stopRecognition();
    updateRecorderButton();
    msg("正在连接麦克风。");
    let acquired;
    try {
      if (!navigator.mediaDevices || !window.MediaRecorder) throw Error();
      acquired = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (disposed || epoch !== serial || micRequest !== request) {
        acquired.getTracks().forEach((t) => t.stop());
        return;
      }
      const device = new MediaRecorder(acquired),
        chunks = [],
        started = Date.now();
      let resolve;
      device.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      device.onstop = async () => {
        releaseCapture();
        const seconds = Math.max(1, Math.round((captureEndedAt - started) / 1000));
        try {
          const blob = new Blob(chunks, {
            type: device.mimeType || "audio/webm",
          });
          if (!blob.size) throw Error();
          const id = crypto.randomUUID(),
            blobKey = target + ":take:" + id;
          await putAudio(blobKey, blob);
          const current = getState().attempts[target] || {};
          const next = saveAttempt(target, {
            takes: [
              ...(current.takes || []),
              {
                id,
                blobKey,
                seconds,
                stage: targetStage,
                at: iso(),
              },
            ],
          });
          if (target === key) record = next;
          if (!disposed && epoch === serial) {
            msg("本次录音已保存，可回听并整理转述。");
          }
        } catch {
          if (!disposed && epoch === serial) msg("录音未能保存。请重试或输入本段转述。");
        } finally {
          if (media === device) {
            media = null;
            stream = null;
            recordingPromise = null;
          }
          resolve();
          if (!disposed && epoch === serial) {
            find(".ol-clips").innerHTML = clipButtons();
            speakingTools.refresh(currentTakes().at(-1)?.seconds || null);
            updateRecorderButton();
          }
        }
      };
      startAccountRecording(device);
      recordingPromise = new Promise(done => { resolve = done; });
      media = device;
      stream = acquired;
      captureEndedAt = null;
      meter.start(acquired);
      if (stage === 2 && part2Phase(record.timer, started).phase !== "speak")
        timerStart(120, "陈述");
      msg("正在录音。");
    } catch {
      acquired?.getTracks().forEach((t) => t.stop());
      if (!disposed && epoch === serial && micRequest === request)
        msg("当前无法使用麦克风。可用计时器练口述，并手动输入转述。");
    } finally {
      if (micRequest === request) micRequest = null;
      if (!disposed && epoch === serial) updateRecorderButton();
    }
  }
  async function play(id) {
    const serial = epoch,
      t = (record.takes || []).find((x) => x.id === id);
    if (!t) return;
    if (recordingPromise || micRequest) {
      msg("请在录音结束后回听。");
      return;
    }
    disposeComparison?.stop();
    stopRecognition();
    resetSound();
    const request = playRequest;
    const b = await getAudio(t.blobKey);
    if (disposed || serial !== epoch || playRequest !== request) return;
    if (!b) {
      msg("录音尚未同步到这台设备。");
      return;
    }
    clipURL = URL.createObjectURL(b);
    playing = new Audio(clipURL);
    try {
      await playing.play();
      msg("正在回听录音。");
    } catch {
      msg("暂时无法播放这段录音，请重新打开后再试。");
    }
  }
  async function askCoach() {
    if (ai) return;
    flushAll();
    const tag = draftId(),
      txt = selText(tag);
    if (countWords(txt) < 3) {
      msg("先写下自己的英文作答，再请求针对本次作品的反馈。");
      return;
    }
    const serial = epoch,
      task = speaking ? "speaking" : "writing",
      controller = new AbortController();
    ai = controller;
    const questionBundle = speaking
      ? [
          ...item.warmups,
          item.cue,
          ...item.bullets,
          ...(record.followIds || []).map((i) => item.follow[i]),
        ].join("\n")
      : "";
    const frame = aiContext(
      item,
      speaking ? stageLabel(stage) : fieldLabel[draft],
      !speaking && draft === "second" ? selText("first") : "",
      selText("goal"),
    );
    msg("正在向所选服务商提交本次题面和作答。");
    try {
      const r = await accountFetch("/api/coach", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task,
          depth: "deep",
          input: txt.slice(0, 30000),
          context: (frame + "\n" + questionBundle).slice(0, 18000),
        }),
        signal: controller.signal,
      });
      let data;
      try {
        data = await aiResponse(r);
      } catch (error) {
        if (speaking || error.code !== "provider_not_configured") throw error;
        const { analyzeWriting } = await import("./ai-coach-engine.js");
        const genre = ["essay", "letter"].includes(item.kind) ? item.kind : "report";
        data = { text: JSON.stringify(analyzeWriting(txt, genre)), local: true };
      }
      if (disposed || epoch !== serial) return;
      if (!data.text) throw Error();
      persist({
        feedback: {
          ...record.feedback,
          [tag]: {
            text: data.text,
            model: data.model,
            provider: data.provider,
            local: !!data.local,
            at: iso(),
          },
        },
      });
      flushAll();
      notice = "已收到参考反馈。";
      render();
    } catch (error) {
      if (!disposed && epoch === serial) msg(aiErrorText(error));
    } finally {
      if (ai === controller) ai = null;
    }
  }
  function complete() {
    flushAll();
    if (speaking) {
      const missing = [1, 2, 3].filter(
        (i) =>
          !selText("speech-" + i).trim() &&
          !(record.takes || []).some((t) => t.stage === i),
      );
      if (missing.length) {
        msg(
          "请为 Part " +
            missing.join("、") +
            " 留下一段录音或转述，再完成整场复盘。",
        );
        return;
      }
      if (!(record.followIds || []).length) {
        msg("请在 Part 3 揭示一道新问题，再回应它。");
        return;
      }
    } else {
      if (
        countWords(selText("first")) < min() ||
        countWords(selText("second")) < min()
      ) {
        msg(
          "两稿均须达到本题的 " + min() + " 词练习目标。当前文字已自动保存。",
        );
        return;
      }
      if (
        !selText("goal").trim() ||
        selText("first").trim() === selText("second").trim()
      ) {
        msg("请写下一个修改目标，并在第二稿落实一处实质修改。");
        return;
      }
    }
    if (![...Object.values(record.checks || {}), ...Object.values(record.bandChecks || {})].some(Boolean)) {
      msg("请先按一项或多项评分维度核对自己的作品。");
      return;
    }
    persist({ completed: true, completedAt: record.completedAt || iso() });
    msg("本次练习和复盘已保存。");
  }
  async function click(e) {
    const view = e.target.closest("[data-wd-view]");
    if (view) return setModelView(view);
    const b = e.target.closest("[data-ol]");
    if (!b) return;
    const id = b.dataset.ol;
    if (id.startsWith("jump:")) {
      const section = find(id === "jump:compare" ? ".sp-compare" : ".sp-diagnostics");
      if (section) {
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
        section.scrollIntoView({ block: "start" });
      }
      return;
    }
    if (id === "record") return capture();
    if (id.startsWith("replay:")) return play(id.slice(7));
    if (id === "dictate") return listenText();
    if (id === "ai") return askCoach();
    if (id === "finish") return complete();
    if (id === "timer") {
      if (record.timer && !record.timer.expired) {
        msg("计时器已在运行。");
        return;
      }
      timerStart((item.kind === "essay" ? 40 : 20) * 60, "写作");
      return;
    }
    if (id === "prep" || id === "solo") {
      if (stage === 2 && (recordingPromise || micRequest)) return;
      timerStart(
        id === "prep" ? 60 : durationStage(),
        id === "prep" ? "准备" : stage === 2 ? "陈述" : "口述",
      );
      return;
    }
    if (id === "surprise") {
      const seen = record.followIds || [],
        left = [0, 1, 2].filter((i) => !seen.includes(i));
      if (!left.length) {
        msg("本话题的三道追问均已显示。");
        return;
      }
      flushAll();
      const i =
        left[crypto.getRandomValues(new Uint32Array(1))[0] % left.length];
      persist({ followIds: [...seen, i] });
      render();
      return;
    }
    if (id === "first" || id === "second") {
      flushAll();
      stopRemote();
      epoch++;
      if (
        id === "second" &&
        getDraft(key + ":second") === undefined &&
        selText("first").trim()
      )
        saveDraft(key + ":second", selText("first"));
      draft = id;
      persist();
      render();
      return;
    }
    if (id.startsWith("part:")) {
      if (Number(id.slice(5)) === stage) return;
      flushAll();
      const serial = ++epoch;
      await stopCapture();
      if (disposed || epoch !== serial) return;
      stopRemote();
      stage = Number(id.slice(5));
      notice = "";
      persist({ timer: null });
      render();
      return;
    }
    if (id.startsWith("conflict:")) {
      flushAll();
      const cf = getState().conflicts.find(
        (x) => x.key === key + ":" + draftId(),
      );
      if (cf) resolveConflict(cf.id, id.slice(9));
      render();
    }
  }
  async function change(e) {
    const t = e.target;
    if (t.matches("[data-ol-band]")) {
      persist({ bandChecks: { ...record.bandChecks, [t.dataset.olBand]: t.checked } });
      return;
    }
    if (t.matches("[data-ol-criterion]")) {
      persist({
        checks: { ...record.checks, [t.dataset.olCriterion]: t.checked },
      });
      return;
    }
    if (t.matches("[data-ol-topic],[data-ol-track],[data-ol-filter]")) {
      flushAll();
      const serial = ++epoch;
      await stopCapture();
      if (disposed || epoch !== serial) return;
      stopRemote();
      if (t.matches("[data-ol-track]")) {
        selectedTrack = t.value;
        selectedFilter = "all";
        adopt(bank()[0]);
      } else if (t.matches("[data-ol-filter]")) {
        selectedFilter = t.value;
        if (!speaking && selectedTrack !== "all") {
          if (selectedFilter === "letter") selectedTrack = "general";
          if (["chart", "map"].includes(selectedFilter)) selectedTrack = "academic";
        }
        const available = filtered();
        adopt(available.find((entry) => entry.id === item.id) || available[0]);
      } else {
        const next = bank().find((x) => x.id === t.value);
        if (next) adopt(next);
      }
    }
  }
  function input(e) {
    if (!e.target.matches("[data-ol-input],[data-ol-aux]")) return;
    clearTimeout(debounce);
    debounce = setTimeout(flushAll, 240);
    const box = e.target;
    if (box.matches("[data-ol-input]") && !speaking) {
      const words = countWords(box.value);
      find("[data-ol-words]").textContent = words + " / " + min() + " 词";
      find('[data-ol-count="' + draft + '"]').textContent = words;
      const preview = find(
        draft === "first" ? "[data-ol-first]" : "[data-ol-second]",
      );
      if (preview) preview.textContent = box.value;
    }
  }
  const vis = () => {
    if (document.hidden) flushAll();
    else paintTimer();
  };
  const pageHide = () => {
    flushAll();
    stopRemote();
    disposeComparison?.stop();
    void stopCapture();
    clearTimeout(timer);
  };
  container.addEventListener("click", click);
  container.addEventListener("change", change);
  container.addEventListener("input", input);
  window.addEventListener("pagehide", pageHide);
  window.addEventListener("pageshow", paintTimer);
  document.addEventListener("visibilitychange", vis);
  if (speaking && startPart2) adopt(item, true);
  else {
    load();
    render();
    persist();
  }
  return () => {
    flushAll();
    disposed = true;
    epoch++;
    clearTimeout(timer);
    clearTimeout(debounce);
    stopRemote();
    speakingTools?.dispose();
    disposeComparison?.();
    void stopCapture();
    meter?.stop();
    container.removeEventListener("click", click);
    container.removeEventListener("change", change);
    container.removeEventListener("input", input);
    window.removeEventListener("pagehide", pageHide);
    window.removeEventListener("pageshow", paintTimer);
    document.removeEventListener("visibilitychange", vis);
  };
}
