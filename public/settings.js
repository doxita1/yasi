import { getAccountInfo, getState, subscribe, updateProfile } from "./sync.js";
import { accountFetch as fetch } from "./account-request.js";
import { esc, icon } from "./icons.js";
import { getAppearance, setAppearance } from "./theme.js";
import { renderAppearancePicker, bindAppearancePicker } from "./appearance-picker.js";
import { mountSettingsNav } from "./settings-nav.js";
import { downloadStudyBackup } from "./vocab-export.js";
import { guestEmailGuide, mountNotifications } from "./settings-notifications.js";
import { chatGPTLoginLink, mountAccountSettings } from "./account-switcher.js";
import {
  AI_MODEL_OPTIONS as providers, AI_PROVIDER_GROUPS, AI_PROVIDER_ORDER,
  detectKeyProvider, providerEndpoint,
} from "./ai-model-options.js";
import {
  aiResponse,
  aiErrorText,
  keyInputError,
} from "./ai-response.js";
const protocolLabels = {
  "openai-responses": "OpenAI Responses",
  "openai-chat": "OpenAI Chat Completions",
  "anthropic-messages": "Anthropic Messages",
  "gemini-generate": "Google Gemini",
};
const effortLabels = {
  auto: "自动（由模型默认决定）",
  low: "轻量快速（适合查词、短句）",
  medium: "均衡思考（日常练习推荐）",
  high: "深度推理（作文、长难句精批推荐）",
  xhigh: "超深推理（复杂写作、疑难长句）",
  max: "极限推理（仅高阶推理模型）",
};
const opt = (value, label, sel) =>
  '<option value="' +
  esc(value) +
  '" ' +
  (value === sel ? "selected" : "") +
  ">" +
  esc(label) +
  "</option>";

function modelField(name, label, presets, saved = presets[0]) {
  const selected = presets.includes(saved) ? saved : "custom";
  return `<div class="aiModelField">
    <label>${label}<select name="${name}Preset" aria-controls="aiCustom-${name}">
      ${presets.map((id) => opt(id, id, selected)).join("")}
      ${opt("custom", "自定义模型 ID", selected)}
    </select></label>
    <div class="aiCustomModel" id="aiCustom-${name}"${selected === "custom" ? "" : " hidden"}>
      <label>自定义${label} ID<input name="${name}" maxlength="160" required
        spellcheck="false" autocapitalize="none" autocomplete="off"
        placeholder="填写服务商提供的完整模型 ID"
        value="${esc(saved)}"></label>
    </div>
  </div>`;
}

function testResult(result, requestedEffort) {
  const effort = result.reasoningEffort;
  const adjusted = effort && effort !== requestedEffort ? `（所选 ${requestedEffort}）` : "";
  let fast = "服务商未回报通道";
  if (result.serviceTier === "priority") fast = "已命中 Fast 极速通道（Priority）";
  else if (!providers[result.provider]?.supportsFastMode) fast = "Fast 未启用（速度由模型决定）";
  else if (result.fastMode === false) fast = "Fast 已关闭";
  else if (result.serviceTier) fast = `未命中 Fast 通道（${result.serviceTier}）`;
  else if (result.fastMode === true) fast = "已请求 Fast，服务商未回报通道";
  const model = result.servedModel ? `${result.servedModel}（所选 ${result.model}）` : result.model;
  return `纠错测试成功 · ${model} · 推理强度 ${effort || "未回报"}${adjusted} · ${fast}\n${result.text}`;
}

function providerSelector(provider, states = {}) {
  const configured = AI_PROVIDER_ORDER.filter((id) => states[id]?.configured);
  const pills = configured.map((id) =>
    `<button type="button" data-configured-provider="${id}" aria-pressed="${id === provider}">${esc(providers[id].shortName)}</button>`
  );
  const groups = Object.entries(AI_PROVIDER_GROUPS).map(([group, label]) => {
    const members = AI_PROVIDER_ORDER.filter((id) => providers[id].group === group);
    return `<optgroup label="${esc(label)}">${members.map((id) => opt(id, providers[id].name, provider)).join("")}</optgroup>`;
  });
  return `<div class="aiProviderPills" aria-label="已配置服务商"><span>${configured.length ? "已配置" : "选择服务商并保存第一把密钥，即可在教练页切换使用。"}</span>${pills.join("")}</div>
    <label>服务商<select name="provider">${groups.join("")}</select></label>`;
}

function urlField(info, saved) {
  const custom = info.requireCustomUrl;
  const input = `<label>接口 Base URL（公网 HTTPS）<input type="url" name="baseUrl" spellcheck="false"
      autocomplete="off" autocapitalize="none" value="${esc(saved || "")}" ${custom ? "required" : ""}
      placeholder="${custom ? "https://your-gateway.example.com/v1" : esc(info.defaultUrl)}"></label>
    <small class="aiFieldHelp">${custom
      ? "填写网关的 /v1 地址会自动补全 /chat/completions，也可填写完整的 /chat/completions 或 /responses。"
      : "留空使用官方接口。使用区域、工作区或代理端点时，请填写受信任的公网 HTTPS 地址。"
    }</small>`;
  return custom ? `<div class="aiRequiredUrl">${input}</div>`
    : `<details class="aiAdvancedUrl"><summary>自定义接口地址 / 区域端点（可选）</summary>${input}</details>`;
}

function providerGuide() {
  return `<details class="aiProviderGuide"><summary>如何选择服务商？</summary>
    <dl><dt>国内免代理 · 日常练习</dt><dd>高性价比选择有 DeepSeek、火山方舟豆包、阿里云百炼通义千问、智谱 GLM、Kimi 和硅基流动。</dd>
    <dt>国际旗舰 · 深度批改</dt><dd>用 OpenAI GPT、Anthropic Claude、Google Gemini 或 xAI Grok 精批作文与长难句。</dd>
    <dt>一站聚合与极速体验</dt><dd>OpenRouter 提供多家模型和 :free 免费通道，Groq 主打极速推理。使用 OneAPI / NewAPI 等中转时，选择自定义接口。</dd></dl>
  </details>`;
}

async function request(path, method = "GET", data) {
  const response = await fetch("/api/" + path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  return aiResponse(response);
}

function appearanceCard() {
  return `<section class="appearanceCard panel panelBody" aria-labelledby="appearance-title">
    <h2 id="appearance-title" class="cardTitle">外观与护眼</h2>
    ${renderAppearancePicker()}
    <div class="appearanceControls">
      <label>阅读字号<select name="font"><option value="normal">标准字号</option><option value="large">舒适大字</option></select></label>
      <label>阅读行距<select name="density"><option value="normal">标准行距</option><option value="relaxed">护眼宽行距</option></select></label>
      <label>番茄钟默认时长<select name="focusMinutes"><option value="15">15 分钟</option><option value="25">25 分钟</option><option value="45">45 分钟</option></select></label>
    </div>
  </section>`;
}

function mountStudyBackup(container) {
  container.insertAdjacentHTML("afterbegin", `<section class="panel panelBody studyBackup" aria-labelledby="study-backup-title">
    <div class="studyBackupText"><span class="studyBackupIcon">${icon("layers", 23)}</span><div>
      <h2 class="cardTitle" id="study-backup-title">学习数据导出</h2>
      <p>保存当前学习档案、练习记录、收藏与笔记、专注时段和草稿。</p></div></div>
    <button class="btn green" type="button" data-study-backup>${icon("download", 16)} 导出我的学习记录 (JSON)</button></section>`);
  container.querySelector("[data-study-backup]").onclick = () => downloadStudyBackup(getState());
}

function bindAppearance(card) {
  const unbindPicker = bindAppearancePicker(card);
  function refresh() {
    const { font, density } = getAppearance();
    card.querySelector("[name=font]").value = font;
    card.querySelector("[name=density]").value = density;
    card.querySelector("[name=focusMinutes]").value = String(getState().profile.focusMinutes || 25);
  }
  card.addEventListener("change", ({ target }) => {
    if (target.name === "focusMinutes") {
      updateProfile({ focusMinutes: Number(target.value) });
      window.dispatchEvent(new Event("focuspreferencechange"));
    } else if (target.matches("select")) setAppearance({ [target.name]: target.value });
  });
  refresh();
  window.addEventListener("appearancechange", refresh);
  return () => {
    unbindPicker();
    window.removeEventListener("appearancechange", refresh);
  };
}

export function mountSettings(main, { section } = {}, container = mountSettingsNav(main, section)) {
  const requested = Object.hasOwn(providers, section) ? section : null;
  if (requested) main.querySelector('.settingsNav [href="#/settings/ai"]').setAttribute("aria-current", "page");
  const signedIn = getAccountInfo().authenticated;
  const loginPrompt = '<p class="pageNote">登录站内账号后即可使用这项云端服务。</p><a class="btn green" href="#/settings/accounts">登录 / 注册</a>';
  if (section === "accounts") {
    container.innerHTML = '<div data-account-settings></div>';
    mountStudyBackup(container);
    return mountAccountSettings(container.querySelector("[data-account-settings]"));
  }
  if (section === "notifications") {
    if (!signedIn) {
      container.innerHTML = '<section class="panel panelBody"><h2 class="cardTitle">定时邮件推送</h2>' + loginPrompt + guestEmailGuide() + '</section>';
      return;
    }
    container.innerHTML = '<div id="notificationsPanel"></div>';
    return mountNotifications(container.querySelector("#notificationsPanel"));
  }
  let active = true,
    cfg = null,
    provider = requested || (Object.hasOwn(providers, getState().profile.provider) ? getState().profile.provider : "ark");
  const p = getState().profile,
    bands = Array.from({ length: 13 }, (_, i) => 3 + i / 2),
    presets = [15, 20, 30, 45, 60],
    custom = !presets.includes(p.dailyMinutes);
  container.innerHTML =
    appearanceCard() +
    '<div class="settingGrid"><section class="panel panelBody" data-settings="learning"><div class="sectionRow"><h2 class="cardTitle">学习与计划</h2><a class="btn" href="#/plan">查看智能计划</a></div><form class="goalForm" id="profileForm" style="margin-top:18px"><label>考试方向<select name="track">' +
    [
      ["undecided", "尚未确定 · 先体验两类"],
      ["academic", "A 类 · 学术雅思"],
      ["general", "G 类 · 培训雅思"],
    ]
      .map((x) => opt(...x, p.track))
      .join("") +
    '</select></label><div class="two"><label>目标总分<select name="target">' +
    bands.map((x) => opt(x, x.toFixed(1), p.targetBand)).join("") +
    '</select></label><label>单项最低分<select name="min">' +
    bands.map((x) => opt(x, x.toFixed(1), p.minBand)).join("") +
    '</select></label></div><label>考试日期（选填）<input type="date" name="examDate" max="9999-12-31" value="' +
    esc(p.examDate) + '"></label><label>每日建议时长<select name="dailyMinutes" aria-describedby="minutesHelp">' +
    presets.map((n) => opt(n, n + " 分钟", p.dailyMinutes)).join("") +
    opt("custom", "自定时长", custom ? "custom" : "") +
    "</select></label><div data-custom-minutes" +
    (custom ? "" : " hidden") +
    '><label>自定分钟数（5–180）<input type="number" name="customMinutes" min="5" max="180" step="1" inputmode="numeric" value="' +
    esc(p.dailyMinutes) +
    '" required' +
    (custom ? "" : " disabled") +
    '></label></div><small class="pageNote" id="minutesHelp">用来安排当天的练习和复习，可随时调整。</small><button class="btn green">保存学习目标</button><output class="formStatus" aria-live="polite"></output></form><hr style="border:0;border-top:1px solid var(--line);margin:20px 0"><h2 class="cardTitle">账号与访问</h2><p class="pageNote">用站内账号登录后，练习进度会同步到云端。可在右上角添加或切换账号。</p><div class="inlineBtns"><a class="btn" href="#/settings/accounts">管理站内账号</a>' + chatGPTLoginLink() + '</div></section><section class="panel panelBody"><h2 class="cardTitle">' +
    icon("spark", 17) +
    ' AI 教练</h2><p class="pageNote">基础课程随时可练。需要个性化反馈时，选择服务商并添加个人密钥。</p><div id="aiForm"></div></section></div>';
  if (!section) mountStudyBackup(container);
  const unbindAppearance = bindAppearance(container.querySelector(".appearanceCard"));
  if (["appearance", "learning", "ai"].includes(section)) {
    container.querySelector(".appearanceCard").hidden = section !== "appearance";
    const grid = container.querySelector(".settingGrid");
    grid.hidden = section === "appearance";
    grid.classList.add("settingsSingle");
    grid.firstElementChild.hidden = section !== "learning";
    grid.lastElementChild.hidden = section !== "ai";
  }
  const form = container.querySelector("#profileForm");
  const dateField = form.elements.examDate;
  const unbindDate = subscribe(({ profile }) => {
    if (dateField.defaultValue === profile.examDate) return;
    if (dateField.value === dateField.defaultValue) dateField.value = profile.examDate;
    dateField.defaultValue = profile.examDate;
  });
  const minuteSelect = form.elements.dailyMinutes,
    customMinutes = form.elements.customMinutes;
  minuteSelect.onchange = () => {
    const show = minuteSelect.value === "custom";
    customMinutes.disabled = !show;
    form.querySelector("[data-custom-minutes]").hidden = !show;
    if (show) customMinutes.focus();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const dailyMinutes = Number(
      f.get(minuteSelect.value === "custom" ? "customMinutes" : "dailyMinutes"),
    );
    if (
      !Number.isInteger(dailyMinutes) ||
      dailyMinutes < 5 ||
      dailyMinutes > 180
    ) {
      form.querySelector("output").textContent =
        "请输入 5 至 180 之间的整数分钟。";
      return;
    }
    if (Number(f.get("min")) > Number(f.get("target"))) {
      form.querySelector("output").textContent =
        "单项下限应小于或等于总分目标。";
      return;
    }
    updateProfile({
      track: f.get("track"),
      ...(dateField.value !== dateField.defaultValue ? { examDate: dateField.value } : {}),
      targetBand: Number(f.get("target")),
      minBand: Number(f.get("min")),
      dailyMinutes,
    });
    form.querySelector("output").textContent = "学习目标已保存。";
  };
  const node = container.querySelector("#aiForm");
  function paint(note = "") {
    if (!active) return;
    const v = providers[provider],
      stored = cfg?.providers?.[provider];
    const presets = stored?.presets ?? v.presets;
    // Existing Ark profiles can request xhigh/max; the Responses engine caps both at high.
    const efforts = provider === "ark" ? providers.openai.reasoningEfforts : v.reasoningEfforts;
    const host = "学习室";
    const keyStatus = stored?.configured ? "已保存密钥" : "尚未保存密钥";
    node.innerHTML = `<form class="goalForm aiSettingsForm">
      <fieldset aria-label="AI 教练配置">
        <div class="aiProviderStatus"><span>${host}</span>
          <strong class="${stored?.configured ? "configured" : ""}">${keyStatus}</strong></div>
        <div class="aiSetupColumns"><div class="aiSetupFields">
        ${providerSelector(provider, cfg?.providers)}
        ${urlField(v, stored?.baseUrl)}
        <div class="aiModelGroup">
          ${modelField("model", "日常模型", presets.daily, stored?.model)}
          ${modelField("deep", "深度批改模型", presets.deep, stored?.deepModel)}
        </div>
        <label>模型推理强度（Reasoning Effort）<select name="reasoningEffort">
          ${efforts.map((id) => opt(id, effortLabels[id] + " · " + id, stored?.reasoningEffort ?? "auto")).join("")}
        </select>
          <small class="aiFieldHelp">${provider === "ark" ? "方舟支持到 high。选择 xhigh 或 max 时，实际使用 high。"
            : efforts.length === 1 ? "推理强度由所选模型决定。"
            : "选择自动可使用模型默认设置。可用强度随模型而定。"}</small>
        </label>
        ${v.supportsFastMode || provider === "ark" ? `<label class="aiFastCard">
          <span><strong>优先启用 Fast 极速通道</strong>${v.supportsFastMode ? "<small>OpenAI Priority Tier</small>" : ""}</span>
          <input type="checkbox" role="switch" name="fastMode" aria-label="优先启用 Fast 极速通道"
            aria-describedby="aiFastHelp"${stored?.fastMode ? " checked" : ""}>
          <small id="aiFastHelp">${v.supportsFastMode ? "可降低等待延迟，按服务商极速通道计费。" : "豆包会忽略 Fast 开关。需要更快响应时可选用 Lite 模型。"}</small>
        </label>` : '<small class="aiFieldHelp">此服务商的响应速度由模型决定，Fast 通道不适用。</small>'}
        <label>个人 API 密钥<input type="password" name="key" autocomplete="new-password"
          placeholder="${stored?.configured ? "已配置 · 留空可保留原密钥" : "输入密钥，服务端加密保存"}"></label>
        <div hidden><button type="button" class="btn" data-action="switch-openai" data-key-switch>改用 OpenAI 官方接口</button></div>
        </div><aside class="aiProviderAside">
        <div class="aiConnection pageNote">
          <h3>${esc(v.requireCustomUrl ? v.shortName : v.shortName + " 接口信息")}</h3>
          <div><small>协议</small><strong data-ai-protocol></strong></div>
          <div><small>请求地址（日常模型）</small><code data-ai-endpoint></code></div>
          <span>${esc(v.note)}</span>
          ${v.keyPrefixHint ? `<span>常见密钥前缀　<code>${esc(v.keyPrefixHint)}</code></span>` : ""}
          <div class="aiResourceLinks">
            ${[[v.guide, "管理官方密钥"], [v.pricing, "查看价格"], [v.billing, "API 账单"]].filter(([url]) => url)
              .map(([url, title]) => `<a target="_blank" rel="noreferrer" href="${esc(url)}">${title} ↗</a>`).join("")}
          </div>
          ${v.defaultUrl ? `<div class="aiProbe"><button type="button" class="btn" data-action="network">检查网络（免密钥）</button>
            <small>检查${host}到官方接口的连接，无需模型费用。</small></div>` : ""}
        </div>
        ${providerGuide()}</aside></div>
        <p class="pageNote">测试会先保存到当前登录账号，再向所选模型发送一条纠错示例。测试和练习按 API 用量计费。</p>
        <div class="inlineBtns"><button class="btn green" type="submit">保存 AI 配置</button>
          <button class="btn" type="button" data-action="test">测试日常模型</button>
          <button class="btn" type="button" data-action="test-deep">测试深度模型</button>
          ${stored?.configured ? '<button class="btn" type="button" data-action="clear">删除密钥</button>' : ""}
        </div>
      </fieldset><output class="formStatus" aria-live="polite">${esc(note)}</output></form>`;
    const f = node.querySelector("form"),
      out = f.querySelector("output");
    function showEndpoint() {
      let protocol = v.protocol, url = "";
      const base = f.elements.baseUrl.value.trim();
      try {
        const endpoint = providerEndpoint(provider, base, f.elements.model.value.trim());
        protocol = endpoint.protocol;
        url = endpoint.url;
      } catch { /* Display guidance while the learner is typing an incomplete URL. */ }
      f.querySelector("[data-ai-protocol]").textContent = protocolLabels[protocol];
      f.querySelector("[data-ai-endpoint]").textContent = url || (base ? "请输入完整的公网 HTTPS 地址。" : "填写网关地址后显示。");
    }
    showEndpoint();
    f.elements.baseUrl.oninput = showEndpoint;
    for (const name of ["model", "deep"]) {
      const preset = f.elements[name + "Preset"], input = f.elements[name];
      let customId = preset.value === "custom" ? input.value : "";
      input.oninput = () => { customId = input.value; showEndpoint(); };
      preset.onchange = () => {
        const custom = preset.value === "custom";
        input.value = custom ? customId : preset.value;
        input.closest(".aiCustomModel").hidden = !custom;
        showEndpoint();
        if (custom) input.focus();
      };
    }
    function switchProvider(id) {
      provider = id;
      paint();
      node.querySelector("[name=provider]").focus({ preventScroll: true });
    }
    f.elements.provider.onchange = () => switchProvider(f.elements.provider.value);
    for (const pill of f.querySelectorAll("[data-configured-provider]"))
      pill.onclick = () => switchProvider(pill.dataset.configuredProvider);
    const field = f.elements.key,
      switcher = f.querySelector("[data-action=switch-openai]");
    field.oninput = () => {
      const error = keyInputError(provider, field.value);
      field.setCustomValidity(error);
      const suggested = detectKeyProvider(field.value);
      const mismatch = suggested && suggested !== provider;
      switcher.parentElement.hidden = !mismatch;
      if (mismatch) {
        switcher.dataset.action = "switch-" + suggested;
        switcher.textContent = "改用 " + providers[suggested].shortName + " 官方接口";
      }
      out.textContent = error || (mismatch ? "密钥前缀与 " + providers[suggested].shortName + " 匹配，请核对所选服务商。" : "");
    };
    field.onpaste = (e) => {
      const pasted = e.clipboardData?.getData("text");
      if (pasted && /[\s\\'"`]/.test(pasted)) {
        e.preventDefault();
        field.value = "";
        const message = keyInputError(provider, pasted);
        field.setCustomValidity(message);
        out.textContent = message;
        switcher.parentElement.hidden = true;
      }
    };
    switcher.onclick = () => {
      const entered = field.value;
      const suggested = detectKeyProvider(entered);
      if (!suggested) return;
      provider = suggested;
      paint();
      const next = node.querySelector("[name=key]");
      next.value = entered;
      next.dispatchEvent(new Event("input"));
      next.focus();
    };
    function busy(value) {
      f.querySelector("fieldset").disabled = value;
    }
    function formSettings() {
      return {
        provider,
        model: f.elements.model.value.trim(),
        deepModel: f.elements.deep.value.trim(),
        baseUrl: f.elements.baseUrl.value.trim(),
        reasoningEffort: f.elements.reasoningEffort.value,
        fastMode: Boolean(f.elements.fastMode?.checked),
      };
    }
    async function save(data = formSettings()) {
      if (field.value) data.apiKey = field.value;
      cfg = await request("ai/settings", "PUT", data);
      if (!active) return;
      field.value = "";
      updateProfile({ provider });
    }
    f.onsubmit = async (e) => {
      e.preventDefault();
      busy(true);
      try {
        await save();
        paint(
          cfg.providers[provider].configured
            ? "密钥与模型设置已保存。点击对应模型进行一次真实的纠错测试。"
            : "模型设置已保存。当前服务商尚未添加密钥。",
        );
      } catch (e) {
        out.textContent = aiErrorText(e);
      } finally {
        busy(false);
      }
    };
    async function test(depth) {
      if (!f.reportValidity()) return;
      if (!field.value && !cfg?.providers?.[provider]?.configured) {
        out.textContent = "请先在上方填写当前服务商的密钥。";
        return;
      }
      busy(true);
      out.textContent =
        "正在测试" + (depth === "deep" ? "深度" : "日常") + "模型…";
      let note;
      try {
        const options = formSettings();
        if (
          field.value ||
          cfg?.provider !== provider ||
          options.model !== stored?.model ||
          options.deepModel !== stored?.deepModel ||
          options.baseUrl !== (stored?.baseUrl || "") ||
          options.reasoningEffort !== (stored?.reasoningEffort ?? "auto") ||
          options.fastMode !== (stored?.fastMode ?? false)
        )
          await save(options);
        if (!active) return;
        const r = await request("ai/test", "POST", {
          provider, depth, reasoningEffort: options.reasoningEffort, fastMode: options.fastMode,
        });
        note = testResult(r, options.reasoningEffort);
      } catch (e) {
        note = aiErrorText(e);
      } finally {
        busy(false);
      }
      if (!field.value) paint(note);
      else out.textContent = note;
    }
    f.querySelector("[data-action=test]").onclick = () => test("daily");
    f.querySelector("[data-action=test-deep]").onclick = () => test("deep");
    const probe = f.querySelector("[data-action=network]");
    if (probe)
      probe.onclick = async () => {
        busy(true);
        out.textContent = "正在检查" + host + "到 " + v.shortName + " 官方接口的连接…";
        try {
          const r = await request("ai/network", "POST", provider === "openai" ? undefined : { provider });
          if (r.reachable !== true || !Number.isInteger(r.providerStatus)) {
            out.textContent = "本次检查未能确认网络可达，请稍后再试。";
            return;
          }
          const route = provider === "openai" && Number.isInteger(r.attempts)
            ? "OpenAI POST /v1/responses" : v.shortName + " API";
          const retry = r.attempts === 2 ? "，第二次尝试接通" : "";
          const auth =
            r.providerStatus === 401 ? "这是匿名请求的预期响应。" : "";
          out.textContent =
            host +
            "网络可达 · " +
            route +
            " 返回 HTTP " +
            r.providerStatus +
            retry +
            "。" +
            auth +
            "要验证密钥和模型，请选择「测试日常模型」或「测试深度模型」查看实际纠错。";
        } catch (error) {
          out.textContent = aiErrorText(error);
        } finally {
          busy(false);
        }
      };
    const clear = f.querySelector("[data-action=clear]");
    if (clear)
      clear.onclick = async () => {
        busy(true);
        try {
          cfg = await request("ai/settings", "PUT", {
            provider,
            clearKey: true,
          });
          paint("此账号的该服务商密钥已删除。");
        } catch (e) {
          out.textContent = aiErrorText(e);
        } finally {
          busy(false);
        }
      };
  }
  async function loadProviderSettings() {
    node.innerHTML = '<p class="pageNote" role="status">正在读取 AI 教练配置…</p>';
    try {
      cfg = await request("ai/settings");
      provider = requested || (Object.hasOwn(providers, cfg.provider) ? cfg.provider : provider);
      paint();
    } catch (error) {
      if (!active) return;
      node.innerHTML = `<p class="pageNote" role="status">${esc(aiErrorText(error))}</p><button type="button" class="btn" data-retry-settings>重新读取配置</button>`;
      node.querySelector("[data-retry-settings]").onclick = loadProviderSettings;
    }
  }
  if (!signedIn) node.innerHTML = loginPrompt;
  else if (!node.closest("[hidden]")) void loadProviderSettings();
  return () => {
    active = false;
    unbindDate();
    unbindAppearance();
  };
}
