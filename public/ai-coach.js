import { esc, icon } from "./icons.js";
import { getAccountInfo, getState, saveReview } from "./sync.js";
import { accountFetch } from "./account-request.js";
import { AI_MODEL_OPTIONS, AI_PROVIDER_ORDER } from "./ai-model-options.js";
import { takeStudioCoachInput } from "./studio-tools.js";
import { coachPresets, presetMaterial, presetTemplate } from "./coach-presets.js";
import {
  aiErrorText,
  aiResponse,
  parseCoachResponse,
  renderAIResponse,
  renderFeedback,
} from "./ai-response.js";
import {
  analyzeSentence,
  analyzeWriting,
  conversationTurn,
  diagnoseLearning,
  genres,
  scenes,
  sentenceExamples,
} from "./ai-coach-engine.js";

const modes = {
  sentence: {
    name: "长难句精读",
    icon: "book",
    title: "读透一个长句",
    action: "拆解这个句子",
  },
  polish: {
    name: "作文 / 邮件精修",
    icon: "pen",
    title: "打磨一段英文",
    action: "诊断这篇文字",
  },
  conversation: {
    name: "情景口语陪练",
    icon: "chat",
    title: "接住下一句",
    action: "发送回应",
  },
  diagnose: {
    name: "学习现状处方",
    icon: "chart",
    title: "今天先练什么",
    action: "更新学习处方",
  },
};
const samples = {
  essay:
    "In my personal opinion, libraries should remain open in the evening because many students have no quiet place to study. For example, my local library closes before I finish work.",
  email:
    "Dear Alex,\n\nCould we discuss about the revised timetable on Thursday? I look forward to hear your thoughts on the next milestone.\n\nBest wishes,\nSam",
  letter:
    "Dear Sir or Madam,\n\nI am writing to request more informations about the evening course. Could you confirm whether the fee includes the course books?\n\nYours faithfully,\nSam Lee",
  report:
    "Overall, the proportion of commuters who travelled by bus increased over the period. In 2010, a large number of passengers still relied on private cars.",
};
const option = (value, label, current) =>
  '<option value="' +
  esc(value) +
  '"' +
  (String(value) === String(current) ? " selected" : "") +
  ">" +
  esc(label) +
  "</option>";
const reviewKey = (p) =>
  "coach-phrase:" + p.term.trim().toLowerCase().replace(/\s+/g, " ");
const engineName = (p) => AI_MODEL_OPTIONS[p]?.shortName || "AI";
const snippet = (value) => (typeof value === "string" ? value.trim() : "");
function cloudSource(result) {
  const details = [engineName(result.provider) + " 私教反馈", result.servedModel || result.model];
  if (result.reasoningEffort)
    details.push(result.reasoningEffort === "auto" ? "自动推理" : "推理 " + result.reasoningEffort);
  if (result.serviceTier === "priority") details.push("Fast 优先通道");
  else if (result.fastMode && AI_MODEL_OPTIONS[result.provider]?.supportsFastMode)
    details.push(result.serviceTier ? "实际通道 " + result.serviceTier : "Fast 通道未获确认");
  return details.filter(Boolean).join(" · ");
}
function readDialogue(raw, fallback) {
  try {
    const parsed = JSON.parse(
      raw.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi, ""),
    );
    if (snippet(parsed?.reply) && snippet(parsed?.hint))
      return { reply: parsed.reply, hint: parsed.hint };
  } catch {
    /* Older models may answer in plain English. */
  }
  const parts = raw.split(
    /(?:更地道的说法|表达提示|Natural phrasing)\s*[:：]?\s*/i,
  );
  return {
    reply: parts[0].trim() || fallback.reply,
    hint: parts[1]?.trim() || fallback.hint,
  };
}

export function mountCoach(container) {
  const configAbort = new AbortController();
  const handoff = takeStudioCoachInput();
  let mode = handoff?.mode || "sentence",
    genre = handoff?.genre || "essay",
    scene = 0,
    active = true,
    busy = false,
    turnId = 0,
    currentRequest;
  const drafts = {
    sentence: sentenceExamples[0].text,
    polish: "",
    conversation: "",
  };
  if (handoff) drafts[mode] = handoff.text;
  let sourceContext = handoff?.context || "";
  let presetId = "", freeMode = mode;
  const draftKey = () => presetId || mode;
  const singleSentenceDraft = () => !presetId && mode === "polish" && handoff?.mode === mode && !handoff.genre && Boolean(sourceContext);
  const chats = scenes.map(() => []);
  const reports = { sentence: { local: analyzeSentence(drafts.sentence) } };
  let provider, preferences, configError = "", configLoaded = false;
  let providerStates = {}, availableProviders = [];
  let chosenDepth = null, reasoningEffort = "auto", fastMode = false, syncDefaults = false;
  let savingDefaults = false, preferenceStatus = "";
  function selectProvider(id) {
    provider = id;
    preferences = providerStates[id] || {};
    const info = AI_MODEL_OPTIONS[id];
    const savedEffort = preferences.reasoningEffort;
    reasoningEffort = info.reasoningEfforts.includes(savedEffort) ? savedEffort
      : id === "ark" && ["max", "xhigh"].includes(savedEffort) ? "high" : "auto";
    fastMode = info.supportsFastMode && preferences.fastMode === true;
  }
  const configRequest = getAccountInfo().authenticated ? accountFetch("/api/ai/settings", {
    credentials: "same-origin",
    cache: "no-store",
    signal: AbortSignal.any([configAbort.signal, AbortSignal.timeout(4000)]),
  }).then(aiResponse) : Promise.resolve(null);
  const configReady = configRequest
    .then((cfg) => {
      if (!cfg) return;
      providerStates = cfg.providers || {};
      availableProviders = AI_PROVIDER_ORDER.filter((id) => providerStates[id]?.configured);
      const preferred = Object.hasOwn(AI_MODEL_OPTIONS, cfg.provider) ? cfg.provider : "ark";
      if (!availableProviders.length) availableProviders = [preferred];
      selectProvider(availableProviders.includes(preferred) ? preferred : availableProviders[0]);
      if (["daily", "deep"].includes(cfg.depth)) chosenDepth = cfg.depth;
    })
    .catch((error) => {
      if (error.code !== "sign_in_required") configError = aiErrorText(error);
    })
    .finally(() => {
      configLoaded = true;
      if (active) updateQuickBar();
    });

  function cancel() {
    turnId++;
    currentRequest?.abort();
    busy = false;
  }
  function currentDepth() {
    if (chosenDepth) return chosenDepth;
    const readingHandoff = !presetId && mode === "sentence" && handoff?.mode === mode && sourceContext;
    return mode === "polish" || readingHandoff ? "deep" : "daily";
  }
  function quickBar() {
    return `<form class="coach-quick" data-coach-quick aria-labelledby="coach-quick-title">
      <div class="coach-quick-info"><h2 id="coach-quick-title">当前模型与速度档位</h2>
        <a class="coach-engine" href="#/settings/ai"><span data-coach-engine></span>${icon("right", 13)}</a>
        <span class="coach-model-id" data-coach-model></span></div>
      <fieldset class="coach-quick-controls" aria-label="本次模型选项">
        <label class="coach-option">服务商<select data-coach-provider></select></label>
        <label class="coach-option">模型档位<select data-coach-depth>${option("daily", "日常", "")}${option("deep", "深度", "")}</select></label>
        <label class="coach-option">推理强度<select data-coach-effort></select></label>
        <label class="coach-fast"><input data-coach-fast type="checkbox" role="switch"/><span>Fast 极速</span></label>
        <div class="coach-quick-actions"><label><input type="checkbox" data-coach-sync/>存为默认</label>
          <button type="submit" class="btn" data-coach-apply>应用</button></div>
      </fieldset>
      <span class="coach-quick-status" data-coach-preference-status role="status"></span>
    </form>`;
  }
  function updateQuickBar() {
    const bar = container.querySelector("[data-coach-quick]");
    if (!bar) return;
    const depth = currentDepth();
    const info = AI_MODEL_OPTIONS[provider];
    bar.querySelector("[data-coach-provider]").innerHTML = availableProviders.length
      ? availableProviders.map((id) => option(id, engineName(id), provider)).join("")
      : option("", "内置智能分析", "");
    bar.querySelector("[data-coach-depth]").value = depth;
    const effort = bar.querySelector("[data-coach-effort]");
    const efforts = info?.reasoningEfforts || ["auto"];
    effort.innerHTML = efforts.map((id) => option(id, id === "auto" ? "自动" : id, reasoningEffort)).join("");
    effort.disabled = efforts.length === 1;
    const fast = bar.querySelector("[data-coach-fast]");
    fast.checked = fastMode;
    fast.disabled = !info?.supportsFastMode;
    bar.querySelector("[data-coach-sync]").checked = syncDefaults;
    bar.querySelector("fieldset").disabled = !provider || busy || savingDefaults;
    let status = "正在读取账号配置…";
    if (configLoaded) {
      const name = provider ? engineName(provider) + " 未配置" : "连接 AI 教练";
      status = preferences?.configured ? engineName(provider) + " 已配置" : name + " · 内置免费分析可用";
    }
    bar.querySelector("[data-coach-engine]").textContent = status;
    bar.querySelector("[data-coach-model]").textContent = provider
      ? preferences[depth === "deep" ? "deepModel" : "model"] || AI_MODEL_OPTIONS[provider].presets[depth][0]
      : "";
    const notes = [preferenceStatus];
    if (info && !info.supportsFastMode) notes.push(engineName(provider) + " 的响应速度由模型决定，Fast 通道不适用。");
    if (info?.reasoningEfforts.length === 1) notes.push("推理强度随模型自动设置。");
    bar.querySelector("[data-coach-preference-status]").textContent = notes.filter(Boolean).join(" ");
  }
  async function applyOptions(depth = currentDepth()) {
    if (savingDefaults || !provider) return;
    chosenDepth = depth;
    if (!syncDefaults) {
      preferenceStatus = "已应用到本次练习。";
      updateQuickBar();
      return;
    }
    savingDefaults = true;
    preferenceStatus = "正在保存默认偏好…";
    updateQuickBar();
    try {
      const saved = await accountFetch("/api/ai/settings", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, depth, reasoningEffort, fastMode }),
        signal: AbortSignal.timeout(10000),
      }).then(aiResponse);
      if (saved.providers) {
        providerStates = saved.providers;
        preferences = providerStates[provider];
      }
      syncDefaults = false;
      preferenceStatus = "已保存默认偏好。";
    } catch (error) {
      preferenceStatus = "默认偏好保存失败。" + aiErrorText(error);
    } finally {
      savingDefaults = false;
      if (active) updateQuickBar();
    }
  }
  function phraseButton(p, index) {
    const known = Object.hasOwn(getState().review, reviewKey(p));
    return (
      '<button class="coach-save" type="button" data-coach-save="' +
      index +
      '" ' +
      (known ? "disabled" : "") +
      ' aria-label="' +
      esc((known ? "已收藏 " : "收藏 ") + p.term) +
      '">' +
      icon(known ? "check" : "book", 15) +
      (known ? "已收藏" : "收藏词伙") +
      "</button>"
    );
  }
  function presetStrip() {
    return `<section class="coach-presets" aria-labelledby="coach-presets-title">
      <h2 id="coach-presets-title">高频备考快捷场景</h2>
      <div class="coach-preset-list">${Object.entries(coachPresets).map(([id, preset]) =>
        `<button type="button" data-coach-preset="${id}" aria-pressed="${presetId === id}">
          <span class="coach-preset-icon">${icon(preset.icon, 19)}</span>
          <span><strong>${esc(preset.title)}</strong><small>${esc(preset.brief)}</small></span>
        </button>`).join("")}</div></section>`;
  }
  function engineLine(note) {
    return (
      '<div class="coach-source">' +
      icon(note?.cloud ? "spark" : "leaf", 15) +
      esc(
        note?.cloud ? cloudSource(note.cloud) : presetId ? "内置练习指导" : "智能学习手记",
      ) +
      "</div>"
    );
  }
  function reportHTML() {
    const note = reports[draftKey()];
    if (!note && presetId)
      return '<div class="coach-source">' + icon("book", 15) + '练习步骤</div>' +
        renderFeedback({ sections: coachPresets[presetId].steps.map(([title, text]) => ({ title, text })) });
    if (!note)
      return (
        '<div class="coach-blank">' +
        icon("pen", 28) +
        "<h3>逐句诊断</h3><p>提交文字后，在这里对照四维指标、改写建议和可收藏的词伙。</p></div>"
      );
    // Keep training controls available even when a provider returns prose or an incomplete schema.
    let report = note.local;
    if (note.parsed) {
      report = { ...report };
      for (const [key, values] of Object.entries(note.parsed)) {
        if (values.length && (key !== "scores" || values.length === 4))
          report[key] = values;
      }
    }
    note.shown = report;
    const links = note.local.routes || [];
    return (
      engineLine(note) +
      (note.warning
        ? '<p class="coach-warning" role="status">' + esc(note.warning) + "</p>"
        : "") +
      (note.raw
        ? renderAIResponse(note.raw) +
          '<h3 class="coach-local-title">内置分析对照</h3>'
        : "") +
      renderFeedback(report, { phraseButton }) +
      (links.length
        ? '<div class="coach-actions">' +
          links
            .map(
              (r) =>
                '<a class="btn" href="' +
                esc(r.href) +
                '">' +
                esc(r.label) +
                icon("right", 14) +
                "</a>",
            )
            .join("") +
          "</div>"
        : "")
    );
  }
  function dialogueHTML() {
    const turns = chats[scene];
    return (
      '<div class="coach-dialogue"><h3>' +
      esc(scenes[scene].role) +
      '</h3><blockquote lang="en">' +
      esc(scenes[scene].opener) +
      "</blockquote>" +
      turns
        .map(
          (r) =>
            '<div class="coach-turn"><small>我的回应</small><p lang="en">' +
            esc(r.input) +
            "</p><small>" +
            esc(r.source) +
            '</small><blockquote lang="en">' +
            esc(r.reply) +
            "</blockquote><aside><strong>更地道的说法</strong><p>" +
            esc(r.hint) +
            "</p></aside>" +
            (r.warning
              ? '<p class="coach-warning">' + esc(r.warning) + "</p>"
              : "") +
            "</div>",
        )
        .join("") +
      "</div>"
    );
  }
  function editor() {
    const maxLength = { sentence: 3000, conversation: 2000 }[mode] || 30000;
    if (presetId) {
      const preset = coachPresets[presetId];
      return `<div class="coach-preset-tools"><label class="coach-input-label" for="coach-input">练习材料与要求</label>
        <button type="button" class="coach-link" data-coach-preset-back>返回原练习</button></div>
        <textarea id="coach-input" data-coach-input lang="zh-CN" required ${busy ? "readonly" : ""}
          rows="9" maxlength="${maxLength}" placeholder="${esc(preset.fields[0][1])}">${esc(drafts[presetId])}</textarea>`;
    }
    if (mode === "diagnose") {
      const stats = reports.diagnose.local.summary;
      return (
        '<div class="coach-figures"><div><strong>' +
        stats.completed +
        "</strong><span>项已完成训练</span></div><div><strong>" +
        stats.graded +
        "</strong><span>道客观作答</span></div><div><strong>" +
        stats.due +
        "</strong><span>项到期复习</span></div></div>" +
        '<p class="coach-help">处方使用当前账号的答题统计、已记录的错题和学习时长。</p>'
      );
    }
    const titles = {
      sentence: "英文原句",
      polish: "英文原稿",
      conversation: "我的英文回应",
    };
    let controls = "";
    if (mode === "sentence")
      controls =
        '<fieldset class="coach-examples"><legend>精选例句</legend>' +
        sentenceExamples
          .map(
            (s, i) =>
              '<button type="button" data-coach-example="' +
              i +
              '" aria-pressed="' +
              (s.text === drafts.sentence) +
              '">' +
              esc(s.label) +
              "</button>",
          )
          .join("") +
        "</fieldset>";
    if (mode === "polish")
      controls =
        '<div class="coach-select"><label for="coach-genre">写作文体</label><select id="coach-genre" data-coach-genre>' +
        Object.entries(genres)
          .map(([v, l]) => option(v, l, genre))
          .join("") +
        '</select><button type="button" class="coach-link" data-coach-sample>填入示例</button></div>';
    if (mode === "conversation")
      controls =
        '<div class="coach-select"><label for="coach-scene">对话场景</label><select id="coach-scene" data-coach-scene>' +
        scenes.map((s, i) => option(i, s.label, scene)).join("") +
        "</select></div>";
    if (mode === "polish" && handoff?.mode === mode && sourceContext)
      controls = '<p class="coach-help">' + esc(sourceContext) + "</p>";
    return (
      controls +
      '<label class="coach-input-label" for="coach-input">' +
      titles[mode] +
      '</label><textarea id="coach-input" data-coach-input lang="en" required ' +
      (busy ? "readonly " : "") +
      'maxlength="' +
      maxLength +
      '" rows="' +
      (mode === "polish" ? 9 : 5) +
      '" placeholder="' +
      (mode === "polish"
        ? "Paste your draft here…"
        : mode === "conversation"
          ? "Write your reply…"
          : "Paste one English sentence…") +
      '">' +
      esc(drafts[mode]) +
      "</textarea>"
    );
  }
  function draw() {
    const preset = coachPresets[presetId];
    const title = singleSentenceDraft()
      ? ({ grammar: "修改我的语法练习句", materials: "精批我的迁移表达" }[handoff.source] || "打磨这句译文")
      : modes[mode].title;
    const action = preset ? "开始这项练习" : modes[mode].action;
    container.innerHTML =
      '<div class="coach-room"><header class="coach-head"><div><span class="eyebrow">PRIVATE TUTOR</span><h1>拾阶 AI 私教工坊</h1>' +
      '<p>读透一个句子，练好一次表达，找到今天最值得做的练习。</p></div></header>' +
      presetStrip() + quickBar() + '<nav class="coach-modes" aria-label="私教模式">' +
      Object.entries(modes)
        .map(
          ([id, m]) =>
            '<button type="button" data-coach-mode="' +
            id +
            '" aria-pressed="' +
            (mode === id) +
            '">' +
            icon(m.icon, 20) +
            "<span>" +
            esc(m.name) +
            "</span></button>",
        )
        .join("") +
      '</nav><div class="coach-grid"><form class="coach-editor" data-coach-form><h2>' +
      esc(preset?.title || title) +
      "</h2>" +
      editor() +
      '<button class="btn green coach-submit" type="submit" data-coach-submit' +
      (busy ? " disabled" : "") +
      ">" +
      icon("spark", 17) +
      (busy ? "正在获取私教反馈…" : action) +
      '</button><span class="coach-status" data-coach-status role="status"></span>' +
      "</form>" +
      '<div class="coach-result" data-coach-result aria-label="私教手记">' +
      (mode === "conversation" && !presetId ? dialogueHTML() : reportHTML()) +
      "</div></div></div>";
    updateQuickBar();
  }

  function presetFeedback(preset, material) {
    const original = material.find(part => !part.label || part.label === preset.fields[0][0])?.text;
    if (original && /[A-Za-z]/.test(original)) {
      if (presetId === "reading-syntax") return analyzeSentence(original);
      if (presetId === "writing-upgrade") return analyzeWriting(original, "essay");
    }
    const sections = preset.steps.map(([title, text], i) => {
      // Pair the error-review prompts directly with the answer and evidence supplied.
      const label = preset.fields[presetId === "mistake-review" ? i + 1 : i]?.[0];
      const source = material.find(part => part.label === label)?.text || (i === 0 && !material[0].label ? original : "");
      const quote = source?.length > 350 ? source.slice(0, 350) + "…" : source;
      return { title, text, quote };
    });
    return { sections };
  }

  async function run() {
    if (busy) return;
    const current = mode, key = draftKey(), preset = coachPresets[presetId];
    const draft = drafts[key]?.trim() || "";
    const material = preset ? presetMaterial(preset, draft) : null;
    const input = material ? material.map(part => [part.label, part.text].filter(Boolean).join("\n")).join("\n\n") : draft;
    if (preset ? !material.length : current !== "diagnose" && !/[A-Za-z]/.test(input)) {
      const out = container.querySelector("[data-coach-status]");
      out.textContent = preset ? "请先把方括号里的提示换成自己的练习材料。" : "先写下一句英文，再继续。";
      container.querySelector("textarea")?.focus();
      return;
    }
    const id = ++turnId;
    busy = true;
    currentRequest = new AbortController();
    const sceneId = scene,
      turns = chats[scene];
    let local,
      context = "";
    if (preset) local = presetFeedback(preset, material);
    else if (mode === "sentence") {
      local = analyzeSentence(input);
      if (handoff?.mode === mode) context = sourceContext;
    } else if (mode === "polish") {
      local = singleSentenceDraft() ? analyzeSentence(input) : analyzeWriting(input, genre);
      context = (handoff?.mode === mode && sourceContext) || "写作文体：" + genres[genre];
    } else if (mode === "diagnose") local = diagnoseLearning(getState());
    else if (mode === "conversation") {
      local = conversationTurn(scene, input, turns);
      context =
        "角色：" +
        scenes[scene].role +
        "；场景：" +
        scenes[scene].label +
        "。根据已有对话回复，只返回 JSON 对象，reply 是角色的英文追问，hint 是保留用户原意的更地道英文说法。开场：" +
        scenes[scene].opener +
        "\n" +
        turns
          .slice(-6)
          .map((r) => "Learner: " + r.input + "\nTutor: " + r.reply)
          .join("\n")
          .slice(-12000);
    }
    const dialogue = !preset && mode === "conversation";
    if (!dialogue) reports[key] = { local };
    draw();
    await configReady;
    if (!active || id !== turnId) return;
    const options = { depth: currentDepth(), reasoningEffort, fastMode };
    if (syncDefaults) await applyOptions(options.depth);
    if (!active || id !== turnId) return;
    let cloud, warning;
    try {
      if (preferences?.configured)
        cloud = await accountFetch("/api/ai", {
          method: "POST",
          credentials: "same-origin",
          signal: AbortSignal.any([
            currentRequest.signal,
            AbortSignal.timeout(60000),
          ]),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: mode,
            ...(preset && { preset: presetId }),
            provider,
            ...options,
            input: !preset && mode === "diagnose" ? JSON.stringify(local.summary) : input,
            context,
          }),
        }).then(aiResponse);
      if (cloud && !snippet(cloud.text)) throw Error("empty_response");
      if (!provider && configError)
        warning = "暂时无法确认模型配置，已使用内置智能分析。";
    } catch (error) {
      cloud = null;
      warning = aiErrorText(error) + " 已显示内置诊断反馈。";
    }
    if (!active || id !== turnId) return;
    if (dialogue) {
      const answer = cloud ? readDialogue(cloud.text, local) : local;
      chats[sceneId].push({
        input,
        ...answer,
        source: cloud ? cloudSource(cloud) : "内置情景陪练",
        warning,
      });
      drafts.conversation = "";
    } else {
      const parsed = cloud ? parseCoachResponse(cloud.text) : null;
      reports[key] = {
        local,
        parsed,
        raw: cloud && !parsed ? cloud.text : "",
        cloud,
        warning,
      };
    }
    busy = false;
    draw();
    if (dialogue)
      container.querySelector("textarea")?.focus({ preventScroll: true });
    container.querySelector("[data-coach-status]").textContent =
      dialogue ? "收到新回应。" : "手记已更新。";
  }

  function click(e) {
    const button = e.target.closest("button");
    if (!button || !container.contains(button)) return;
    if (button.hasAttribute("data-coach-preset")) {
      const next = button.dataset.coachPreset;
      if (!Object.hasOwn(coachPresets, next)) return;
      if (presetId !== next) {
        cancel();
        if (!presetId) freeMode = mode;
        presetId = next;
        mode = coachPresets[next].mode;
        drafts[next] ??= presetTemplate(coachPresets[next]);
        draw();
      }
      const field = container.querySelector("[data-coach-input]");
      field.focus();
      for (const [, hint] of coachPresets[next].fields) {
        const slot = "【" + hint + "】";
        const start = field.value.indexOf(slot);
        if (start < 0) continue;
        field.setSelectionRange(start, start + slot.length);
        break;
      }
    } else if (button.hasAttribute("data-coach-preset-back")) {
      const previous = presetId;
      cancel();
      presetId = "";
      mode = freeMode;
      draw();
      container.querySelector('[data-coach-preset="' + previous + '"]').focus();
    } else if (button.hasAttribute("data-coach-mode")) {
      if (mode === button.dataset.coachMode && !presetId) return;
      cancel();
      presetId = "";
      mode = button.dataset.coachMode;
      if (mode === "diagnose") {
        reports.diagnose = { local: diagnoseLearning(getState()) };
        void run();
      } else draw();
      container
        .querySelector('[data-coach-mode="' + mode + '"]')
        ?.focus({ preventScroll: true });
    } else if (button.hasAttribute("data-coach-example")) {
      if (handoff?.mode === "sentence") sourceContext = "";
      cancel();
      drafts.sentence =
        sentenceExamples[Number(button.dataset.coachExample)].text;
      reports.sentence = { local: analyzeSentence(drafts.sentence) };
      draw();
      container.querySelector("textarea")?.focus();
    } else if (button.hasAttribute("data-coach-sample")) {
      if (handoff?.mode === "polish") sourceContext = "";
      cancel();
      drafts.polish = samples[genre];
      delete reports.polish;
      draw();
      container.querySelector("textarea")?.focus();
    } else if (button.hasAttribute("data-coach-save")) {
      const phrase =
        reports[draftKey()]?.shown?.phrases?.[Number(button.dataset.coachSave)];
      if (!phrase) return;
      const key = reviewKey(phrase);
      if (!Object.hasOwn(getState().review, key))
        saveReview(key, {
          word: phrase.term,
          meaning: phrase.meaning,
          example: phrase.example,
          blockId: "vocab",
          topic: "私教工坊",
          due: new Date().toISOString(),
        });
      button.disabled = true;
      button.innerHTML = icon("check", 15) + "已收藏";
      button.setAttribute("aria-label", "已收藏 " + phrase.term);
      container.querySelector("[data-coach-status]").textContent =
        "已加入复习本。";
    }
  }
  function input(e) {
    if (!e.target.matches("[data-coach-input]")) return;
    drafts[draftKey()] = e.target.value;
    if (mode === "sentence" && !presetId)
      container
        .querySelectorAll("[data-coach-example]")
        .forEach((button) =>
          button.setAttribute(
            "aria-pressed",
            String(
              sentenceExamples[Number(button.dataset.coachExample)].text ===
                drafts.sentence,
            ),
          ),
        );
  }
  function change(e) {
    if (e.target.closest("[data-coach-quick]")) {
      if (e.target.matches("[data-coach-provider]")) selectProvider(e.target.value);
      if (e.target.matches("[data-coach-depth]")) chosenDepth = e.target.value;
      if (e.target.matches("[data-coach-effort]")) reasoningEffort = e.target.value;
      if (e.target.matches("[data-coach-fast]")) fastMode = e.target.checked;
      if (e.target.matches("[data-coach-sync]")) syncDefaults = e.target.checked;
      preferenceStatus = "";
      updateQuickBar();
    } else if (e.target.matches("[data-coach-genre]")) {
      cancel();
      genre = e.target.value;
      delete reports.polish;
      draw();
      container.querySelector("[data-coach-genre]").focus();
    } else if (e.target.matches("[data-coach-scene]")) {
      cancel();
      scene = Number(e.target.value);
      drafts.conversation = "";
      draw();
      container.querySelector("[data-coach-scene]").focus();
    }
  }
  function submit(e) {
    if (e.target.matches("[data-coach-form]")) {
      e.preventDefault();
      void run();
    } else if (e.target.matches("[data-coach-quick]")) {
      e.preventDefault();
      void applyOptions();
    }
  }
  container.addEventListener("click", click);
  container.addEventListener("input", input);
  container.addEventListener("change", change);
  container.addEventListener("submit", submit);
  draw();
  return () => {
    active = false;
    cancel();
    configAbort.abort();
    container.removeEventListener("click", click);
    container.removeEventListener("input", input);
    container.removeEventListener("change", change);
    container.removeEventListener("submit", submit);
  };
}
