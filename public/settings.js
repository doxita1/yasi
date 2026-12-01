import { getAccountInfo, getState, updateProfile } from "./sync.js";
import { accountFetch as fetch } from "./account-request.js";
import { esc, icon } from "./icons.js";
import { getAppearance, setAppearance, THEME_LABELS } from "./theme.js";
import { mountNotifications } from "./settings-notifications.js";
import { chatGPTLoginLink, mountAccountSettings } from "./account-switcher.js";
import { AI_MODEL_OPTIONS } from "./ai-model-options.js";
import {
  aiResponse,
  aiErrorText,
  isLocalPreview,
  keyInputError,
} from "./ai-response.js";
const providers = {
  ark: {
    name: "火山方舟 · 豆包",
    url: "https://ark.cn-beijing.volces.com/api/v3/responses",
    pricing: "https://docs.volcengine.com/docs/ark/model-pricing?lang=zh",
    guide: "https://console.volcengine.com/ark/region:cn-beijing/apiKey",
  },
  openai: {
    name: "OpenAI 官方 GPT",
    url: "https://api.openai.com/v1/responses",
    pricing: "https://developers.openai.com/api/docs/pricing",
    guide: "https://platform.openai.com/api-keys",
  },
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
  else if (result.provider === "ark") fast = "Fast 未启用（速度由豆包模型决定）";
  else if (result.fastMode === false) fast = "Fast 已关闭";
  else if (result.serviceTier) fast = `未命中 Fast 通道（${result.serviceTier}）`;
  else if (result.fastMode === true) fast = "已请求 Fast，服务商未回报通道";
  const model = result.servedModel ? `${result.servedModel}（所选 ${result.model}）` : result.model;
  return `纠错测试成功 · ${model} · 推理强度 ${effort || "未回报"}${adjusted} · ${fast}\n${result.text}`;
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
  const themes = [
    ["paper", "暖米色纸面"],
    ["mint", "浅青绿色纸面"],
    ["night", "深墨色纸面"],
  ];
  const choices = themes.map(([key, description]) =>
    `<button type="button" class="themeChoice" data-value="${key}" aria-pressed="false">
      <i class="themeSwatch" aria-hidden="true"></i><strong>${THEME_LABELS[key]}</strong><small>${description}</small>
    </button>`
  ).join("");
  return `<section class="appearanceCard panel panelBody" aria-labelledby="appearance-title">
    <h2 id="appearance-title" class="cardTitle">外观与护眼</h2>
    <div class="themeChoices" role="group" aria-label="护眼主题">${choices}</div>
    <div class="appearanceControls">
      <label>阅读字号<select name="font"><option value="normal">标准字号</option><option value="large">舒适大字</option></select></label>
      <label>阅读行距<select name="density"><option value="normal">标准行距</option><option value="relaxed">护眼宽行距</option></select></label>
      <label>番茄钟默认时长<select name="focusMinutes"><option value="15">15 分钟</option><option value="25">25 分钟</option><option value="45">45 分钟</option></select></label>
    </div>
    <div class="appearancePreview"><small>正文预览</small><p lang="en">Each time we return to a familiar passage, we notice something new.</p></div>
  </section>`;
}

function bindAppearance(card) {
  function refresh() {
    const { theme, font, density } = getAppearance();
    for (const button of card.querySelectorAll("[data-value]"))
      button.setAttribute("aria-pressed", String(button.dataset.value === theme));
    card.querySelector("[name=font]").value = font;
    card.querySelector("[name=density]").value = density;
    card.querySelector("[name=focusMinutes]").value = String(getState().profile.focusMinutes || 25);
  }
  card.addEventListener("click", (event) => {
    const button = event.target.closest("[data-value]");
    if (button) setAppearance({ theme: button.dataset.value });
  });
  card.addEventListener("change", ({ target }) => {
    if (target.name === "focusMinutes") {
      updateProfile({ focusMinutes: Number(target.value) });
      window.dispatchEvent(new Event("focuspreferencechange"));
    } else if (target.matches("select")) setAppearance({ [target.name]: target.value });
  });
  refresh();
  window.addEventListener("appearancechange", refresh);
  return () => window.removeEventListener("appearancechange", refresh);
}

export function mountSettings(container, { section } = {}) {
  const requested = Object.hasOwn(providers, section) ? section : null;
  const tabs = [
    ["appearance", "外观与护眼", "leaf"], ["learning", "学习与计划", "calendar"],
    ["ai", "AI 教练", "spark"], ["notifications", "定时邮件推送", "mail"],
    ["accounts", "账号与切换", "user"],
  ];
  const activeTab = requested ? "ai" : section;
  const quickLinks = tabs.map(([id, label, glyph]) =>
    `<a href="#/settings/${id}"${activeTab === id ? ' aria-current="page"' : ""}>${icon(glyph, 17)}${label}</a>`
  ).join("");
  const heading = `<header class="pageHead"><div><span class="eyebrow">PREFERENCES</span><h1>学习设置</h1></div></header>
    <nav class="settingsNav" aria-label="设置分类">${quickLinks}</nav>`;
  const signedIn = getAccountInfo().authenticated;
  const loginPrompt = '<p class="pageNote">登录站内账号后即可使用这项云端服务。</p><a class="btn green" href="#/settings/accounts">登录 / 注册</a>';
  if (section === "accounts") {
    container.innerHTML = heading + '<div data-account-settings></div>';
    return mountAccountSettings(container.querySelector("[data-account-settings]"));
  }
  if (section === "notifications") {
    if (!signedIn) {
      container.innerHTML = heading + '<section class="panel panelBody"><h2 class="cardTitle">定时邮件推送</h2>' + loginPrompt + '</section>';
      return;
    }
    container.innerHTML = heading + '<div id="notificationsPanel"></div>';
    return mountNotifications(container.querySelector("#notificationsPanel"));
  }
  let active = true,
    cfg = null,
    provider = requested || getState().profile.provider || "ark";
  const p = getState().profile,
    bands = Array.from({ length: 13 }, (_, i) => 3 + i / 2),
    presets = [15, 20, 30, 45, 60],
    custom = !presets.includes(p.dailyMinutes);
  container.innerHTML =
    heading +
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
    '</select></label></div><label>每日建议时长<select name="dailyMinutes" aria-describedby="minutesHelp">' +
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
      targetBand: Number(f.get("target")),
      minBand: Number(f.get("min")),
      dailyMinutes,
    });
    form.querySelector("output").textContent = "学习目标已保存。";
  };
  const node = container.querySelector("#aiForm");
  function paint(note = "", loading = false) {
    if (!active) return;
    const v = providers[provider],
      stored = cfg?.providers?.[provider];
    const presets = stored?.presets ?? AI_MODEL_OPTIONS[provider].presets;
    const local = isLocalPreview();
    const host = local ? "本机预览" : "云端学习室";
    const keyStatus = loading ? "读取配置中…" : stored?.configured ? "已保存密钥" : "尚未保存密钥";
    node.innerHTML = `<form class="goalForm aiSettingsForm">
      <fieldset aria-label="AI 教练配置"${loading ? " disabled" : ""}>
        <div class="aiProviderStatus"><span>${host}</span>
          <strong class="${stored?.configured ? "configured" : ""}">${keyStatus}</strong></div>
        <label>服务商<select name="provider">
          ${Object.entries(providers).map(([id, v]) => opt(id, v.name, provider)).join("")}
        </select></label>
        <div class="aiModelGroup">
          ${modelField("model", "日常模型", presets.daily, stored?.model)}
          ${modelField("deep", "深度批改模型", presets.deep, stored?.deepModel)}
        </div>
        <label>模型推理强度（Reasoning Effort）<select name="reasoningEffort">
          ${Object.entries(effortLabels).map(([id, label]) =>
            opt(id, label + " · " + id, stored?.reasoningEffort ?? "auto")).join("")}
        </select>
          ${provider === "ark" ? '<small class="aiFieldHelp">方舟支持到 high。选择 xhigh 或 max 时，实际使用 high。</small>' : ""}
        </label>
        <label class="aiFastCard">
          <span><strong>优先启用 Fast 极速通道</strong><small>OpenAI Priority Tier</small></span>
          <input type="checkbox" role="switch" name="fastMode" aria-label="优先启用 Fast 极速通道"
            aria-describedby="aiFastHelp"${stored?.fastMode ? " checked" : ""}>
          <small id="aiFastHelp">可降低等待延迟，按服务商极速通道计费。火山方舟由模型控制速度，会忽略此选项。日常练习可选豆包 Lite。</small>
        </label>
        <label>个人 API 密钥<input type="password" name="key" autocomplete="new-password"
          placeholder="${stored?.configured ? "已配置 · 留空可保留原密钥" : "输入密钥，服务端加密保存"}"></label>
        <div hidden><button type="button" class="btn" data-action="switch-openai">改用 OpenAI 官方接口</button></div>
        <div class="aiConnection pageNote">
          <span>官方接口　<code>${esc(v.url)}</code></span>
          <span>${local
            ? "本机预览配置保存在这台电脑的本地学习账号。云端学习室使用独立配置。"
            : "配置保存在当前登录账号，可跨设备使用。"}</span>
          <div class="aiResourceLinks"><a target="_blank" rel="noreferrer" href="${v.guide}">管理官方密钥 ↗</a>
            <a target="_blank" rel="noreferrer" href="${v.pricing}">查看价格 ↗</a>
            ${provider === "openai" ? '<a target="_blank" rel="noreferrer" href="https://platform.openai.com/settings/organization/billing/overview">API 账单 ↗</a>' : ""}
          </div>
          ${provider === "openai" ? `<div><button type="button" class="btn" data-action="network">检查网络（免密钥）</button>
            ${host}会匿名访问 <code>POST /v1/responses</code>，不产生模型费用。</div>` : ""}
        </div>
        <p class="pageNote">测试会先保存当前配置，再向所选模型发送一条纠错示例。测试和练习按 API 用量计费，ChatGPT 订阅单独计费。</p>
        <div class="inlineBtns"><button class="btn green" type="submit">保存 AI 配置</button>
          <button class="btn" type="button" data-action="test">测试日常模型</button>
          <button class="btn" type="button" data-action="test-deep">测试深度模型</button>
          ${stored?.configured ? '<button class="btn" type="button" data-action="clear">删除密钥</button>' : ""}
        </div>
      </fieldset><output class="formStatus" aria-live="polite">${esc(note)}</output></form>`;
    const f = node.querySelector("form"),
      out = f.querySelector("output");
    for (const name of ["model", "deep"]) {
      const preset = f.elements[name + "Preset"], input = f.elements[name];
      let customId = preset.value === "custom" ? input.value : "";
      input.oninput = () => { customId = input.value; };
      preset.onchange = () => {
        const custom = preset.value === "custom";
        input.value = custom ? customId : preset.value;
        input.closest(".aiCustomModel").hidden = !custom;
        if (custom) input.focus();
      };
    }
    f.elements.provider.onchange = () => {
      provider = f.elements.provider.value;
      paint();
    };
    const field = f.elements.key,
      switcher = f.querySelector("[data-action=switch-openai]");
    field.oninput = () => {
      const error = keyInputError(provider, field.value);
      field.setCustomValidity(error);
      switcher.parentElement.hidden = !(
        provider === "ark" && /^sk-(?:proj|svcacct)-/.test(field.value)
      );
      out.textContent = error;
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
      provider = "openai";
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
        reasoningEffort: f.elements.reasoningEffort.value,
        fastMode: f.elements.fastMode.checked,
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
        out.textContent = "正在检查" + host + "到 OpenAI 纠错接口的连接…";
        try {
          const r = await request("ai/network", "POST");
          if (r.reachable !== true || !Number.isInteger(r.providerStatus)) {
            out.textContent = "本次检查未能确认网络可达，请稍后再试。";
            return;
          }
          const route = Number.isInteger(r.attempts)
            ? "OpenAI POST /v1/responses"
            : "OpenAI API";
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
  if (!signedIn) node.innerHTML = loginPrompt;
  else if (!node.closest("[hidden]")) {
    paint("", true);
    request("ai/settings")
      .then((r) => {
        cfg = r;
        provider = requested || r.provider || provider;
        paint();
      })
      .catch((e) => paint(aiErrorText(e)));
  }
  return () => {
    active = false;
    unbindAppearance();
  };
}
