import { accountFetch } from "./account-request.js";
import { isLocalPreview } from "./ai-response.js";
import { esc, icon } from "./icons.js";
import { flushSync, getAccountScope } from "./sync.js";

const daysOfWeek = [[1,"周一"],[2,"周二"],[3,"周三"],[4,"周四"],[5,"周五"],[6,"周六"],[0,"周日"]];
const sections = [
  ["plan", "今日学习清单", "学习任务、考试倒计时和连续打卡"],
  ["dueWords", "到期词汇与错题", "释义与例句，最多 10 条"],
  ["dailyPhrase", "每日地道表达", "中式对比、地道用法与例句"],
  ["weeklySummary", "七日学习摘要", "近一周进展和学习室入口"],
];
const endpoint = "/api/notifications";
const statusNames = { sent: "已发送", failed: "失败", sending: "发送中", uncertain: "待核实" };

async function request(suffix = "", method = "GET", body) {
  const response = await accountFetch(endpoint + suffix, {
    method, cache: "no-store", credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => { throw Error("暂时连不上学习室，请检查网络后重试。"); });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) throw Error("请登录当前账号后重试。");
    if (data?.error === "account_changed") throw Error("当前账号已切换，请刷新页面。");
    throw Error(data?.message && /[\u3400-\u9fff]/.test(data.message) ? data.message : "推送服务暂时无法处理请求，请稍后重试。");
  }
  if (!data || typeof data !== "object") throw Error("学习室接口未返回有效结果，请刷新并确认登录状态。");
  return data;
}

function githubWorkflow(config) {
  const [hour, minute] = config.sendTime.split(":").map(Number);
  return `name: IELTS 学习日报
on:
  workflow_dispatch:
  schedule:
    - cron: '${minute} ${hour} * * *'
      timezone: '${config.timezone}'
permissions: {}
jobs:
  dispatch:
    runs-on: ubuntu-latest
    timeout-minutes: 3
    env:
      DISPATCH_URL: \${{ vars.YASI_DISPATCH_URL }}
      CRON_TOKEN: \${{ secrets.YASI_CRON_TOKEN }}
      SITE_ACCESS: \${{ secrets.YASI_SITE_ACCESS_TOKEN }}
    steps:
      - name: 触发当日投递
        shell: bash
        run: |
          headers=(-H "Authorization: Bearer $CRON_TOKEN")
          if [[ -n "$SITE_ACCESS" ]]; then
            headers+=(-H "OAI-Sites-Authorization: Bearer $SITE_ACCESS")
          fi
          code=$(curl --silent --show-error --proto '=https' --max-time 60 \\
            --output /dev/null --write-out '%{http_code}' \\
            --request POST "\${headers[@]}" "$DISPATCH_URL")
          echo "Dispatch HTTP $code"
          test "$code" = 200`;
}

// The task name and credential filename distinguish installations for different Sites accounts.
async function taskName(url) {
  const bytes = new TextEncoder().encode(url + "|" + getAccountScope());
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return "IELTS-Studio-" + Array.from(digest.slice(0, 8), n => n.toString(16).padStart(2, "0")).join("");
}

function powershellTask(config, url, name) {
  const zone = zoneName(config.timezone);
  const sameZone = new Intl.DateTimeFormat().resolvedOptions().timeZone === zone;
  const schedule = sameZone
    ? `-Daily -At '${config.sendTime}'`
    : "-Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)";
  return `& {
  $ErrorActionPreference = 'Stop'
  $secret = Read-Host 'Paste your IELTS cron token' -AsSecureString
  if ($secret.Length -eq 0) { throw 'Missing cron token' }
  $path = Join-Path $env:LOCALAPPDATA '${name}.xml'
  [PSCredential]::new('IELTS', $secret) | Export-Clixml -LiteralPath $path
  $dispatch = {
    try {
      $cred = Import-Clixml -LiteralPath (Join-Path $env:LOCALAPPDATA '${name}.xml')
      $headers = @{ Authorization = 'Bearer ' + $cred.GetNetworkCredential().Password }
      if ($env:YASI_SITE_ACCESS_TOKEN) { $headers['OAI-Sites-Authorization'] = 'Bearer ' + $env:YASI_SITE_ACCESS_TOKEN }
      $r = Invoke-WebRequest -UseBasicParsing -Method Post -Uri '${url.replaceAll("'", "''")}' -Headers $headers -MaximumRedirection 0 -TimeoutSec 60 -ErrorAction Stop
      if ($r.StatusCode -ne 200) { exit 1 }
    } catch { exit 1 }
  }
  $bytes = [Text.Encoding]::Unicode.GetBytes($dispatch.ToString())
  $argsForTask = '-NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand ' + [Convert]::ToBase64String($bytes)
  $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $argsForTask
  $trigger = New-ScheduledTaskTrigger ${schedule}
  $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
  Register-ScheduledTask -TaskName '${name}' -Action $action -Trigger $trigger -Settings $settings -Force
}`;
}

function zoneName(zone) {
  return new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions().timeZone;
}

function logMarkup(logs, timezone) {
  if (!logs?.length) return '<p class="pageNote">暂无推送记录。发送测试邮件后，可在这里查看投递结果。</p>';
  const format = new Intl.DateTimeFormat("zh-CN", {
    timeZone: timezone, dateStyle: "medium", timeStyle: "short",
  });
  return `<ol class="notificationLogs">${logs.map(log => {
    const sentAt = Date.parse(log.sentAt);
    return `<li>
      <div class="logMeta"><span class="deliveryStatus" data-status="${esc(log.status)}">${esc(statusNames[log.status] || log.status)}</span>
        <time datetime="${esc(log.sentAt)}">${Number.isFinite(sentAt) ? esc(format.format(sentAt)) : "—"}</time>
        <span>${log.channel === "resend" ? "Resend" : "Webhook"}</span></div>
      <strong>${esc(log.subject)}</strong>${log.detail ? `<p>${esc(log.detail)}</p>` : ""}
    </li>`;
  }).join("")}</ol>`;
}

async function copyField(field, output, label) {
  try {
    await navigator.clipboard.writeText(field.value);
    output.textContent = `已复制${label}。`;
  } catch {
    field.focus();
    field.select();
    output.textContent = `已选中${label}，请使用系统复制操作。`;
  }
}

function choices(items, config, field, style) {
  return items.map(([value, name, detail]) =>
    `<label class="${style}"><input type="checkbox" name="${field}" value="${value}" ${config.includes(value) ? "checked" : ""}>
      <span>${name}${detail ? `<small>${detail}</small>` : ""}</span></label>`
  ).join("");
}

function resendLink(path, label) {
  return `<a href="https://resend.com/${path}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
}

const emailSteps = [
  {
    title: "免费注册 Resend 并创建密钥", field: "secret", action: "填写 Resend API Key",
    text: `<p>免费额度每月 3,000 封、每日 100 封，足够每天接收一封学习日报。</p>
      <p>在左侧 <b>API Keys → Create API Key</b>，Name 可填 IELTS，Permission 选 <b>Sending access</b>。复制 <code>re_</code> 开头的密钥，粘贴到下方的 Resend API Key。</p>
      <div class="emailGuideLinks">${resendLink("signup", "前往 Resend 注册")}${resendLink("api-keys", "打开 API Keys 控制台")}</div>`,
  },
  {
    title: "填写收件邮箱", field: "email", action: "填写收件邮箱",
    text: `<div class="emailGuideTip"><strong>没有域名也能免费试用</strong>
      <p><b>发件人地址留空</b>，学习室会使用 <code>onboarding@resend.dev</code>。在「收件邮箱」填写<b>注册 Resend 时用的同一个邮箱</b>。此时填其他地址会收到 HTTP 403。</p></div>`,
  },
  {
    title: "保存设置、预览并发送测试邮件", field: "test", action: "前往测试邮件按钮",
    text: `<p>填好收件邮箱和 Resend API Key，点击绿色的<b>「保存推送设置」</b>。点「预览今日日报邮件」确认排版，再点<b>「立即发送测试邮件」</b>。</p>
      <p>页面底部「最近推送记录」会显示结果。首次收信请也看看垃圾邮件箱，并将发件人加入联系人或白名单。</p>`,
  },
  {
    title: "开启定时推送", field: "enabled", action: "前往启用定时推送开关",
    text: `<p>打开表单顶部的<b>「启用定时推送」</b>，选择时间（如 08:30）、时区（默认 Asia/Shanghai）、推送星期和日报内容，再保存。</p>
      <p>云端学习室会按设定时间自动发送。你可以在「最近推送记录」查看当日的投递结果。</p>`,
  },
];

export function guestEmailGuide() {
  return `<section class="emailGuestGuide" data-email-tutorial aria-label="免费 Resend 配置指南">
    <h3>邮箱推送 3 分钟上手教程</h3>
    <ol><li>免费注册 Resend，在 API Keys 中创建具有 Sending access 权限的密钥。</li>
      <li>登录学习室，填入密钥和 Resend 注册邮箱。发件人地址可留空，无需购买域名。</li>
      <li>保存推送设置，预览今日日报，再发送一封测试邮件。</li>
      <li>启用定时推送，选好时间、时区、星期和日报内容，保存后由云端自动投递。</li></ol>
    <div class="emailGuideLinks">${resendLink("signup", "前往 Resend 注册")}</div>
  </section>`;
}

function emailTutorial() {
  return `<section class="panel panelBody emailGuide" data-email-tutorial aria-labelledby="emailGuideTitle">
    <header class="emailGuideHead"><h2 id="emailGuideTitle">邮箱推送 3 分钟上手教程<span>（免费 Resend 配置指南）</span></h2>
      <span class="emailGuideProgress" role="status" data-email-progress></span></header>
    <ol class="emailGuideSteps">${emailSteps.map((step, i) => `<li data-email-step>
      <header><h3><small>步骤 ${i + 1}</small>${step.title}</h3>
        <button type="button" class="emailStepStatus" data-email-field="${step.field}" title="${step.action}" aria-controls="notificationForm">
          <span data-email-state></span>${icon("down", 12)}</button></header>
      ${step.text}</li>`).join("")}</ol>
    <div class="emailGuideReferences">
      <details><summary>进阶：绑定自己的域名（发给 QQ / 163 / 任意邮箱）</summary>
        <ol><li>在 Resend Domains 点击 Add Domain，填写自己拥有的域名。${resendLink("domains", "打开 Resend Domains")}</li>
          <li>在域名服务商的 DNS 管理中，按 Resend 给出的名称和值添加 SPF、DKIM 所需的 TXT / MX 记录。</li>
          <li>回到 Domains 点击验证，等待状态变为 <b>Verified</b>。</li>
          <li>在本页「发件人地址」填写已验证域名下的地址，如 <code>ielts@你的域名</code>。保存后即可向任意收件邮箱发送日报。</li></ol>
      </details>
      <details><summary>免邮箱替代方案：推送到飞书 / 企业微信 / 钉钉 / iOS Bark</summary>
        <p>在表单中将「投递通道」切为<b>通用 Webhook</b>。从以下服务任选一个获取地址，粘贴进「Webhook URL（公网 HTTPS）」，保存后点击「立即发送测试邮件」测试该通道。</p>
        <dl><dt>飞书群机器人</dt><dd>在目标群打开「设置 → 群机器人 → 添加机器人 → 自定义机器人」，添加后复制 Webhook 地址。若使用自定义关键词，可填「学习日报」。</dd>
          <dt>企业微信群机器人</dt><dd>在群聊右上角打开群设置，通过「群机器人」添加机器人，在机器人资料里复制包含 <code>key=</code> 的完整 Webhook 地址。</dd>
          <dt>钉钉自定义机器人</dt><dd>在支持此功能的群中打开「群设置 → 智能群助手 → 自定义机器人」，安全设置选自定义关键词「学习日报」。复制包含 <code>access_token=</code> 的完整 Webhook。</dd>
          <dt>iOS Bark</dt><dd>在 iPhone 上打开 Bark 并允许通知。从首页复制推送示例地址，仅保留服务器和设备密钥，如 <code>https://api.day.app/你的设备密钥</code>。</dd></dl>
      </details>
      <details><summary>常见问题与报错速查（FAQ）</summary>
        <dl><dt>HTTP 403</dt><dd>使用默认发件人时，收件人须为 Resend 注册邮箱。使用自有域名时，请在 Domains 确认 DNS 已验证，且发件人域名完全一致。</dd>
          <dt>HTTP 401</dt><dd>核对 API Key 是否完整、是否已被撤销，并确认密钥有 Sending access 权限。必要时重新创建密钥，粘贴后保存。</dd>
          <dt>提示「请先保存推送设置」</dt><dd>修改字段后，先点「保存推送设置」，再点「立即发送测试邮件」。</dd>
          <dt>邮件进入垃圾箱</dt><dd>将发件地址加入联系人或白名单，也可绑定已配置 SPF / DKIM 的自有域名。</dd>
          <dt>到点没收到邮件</dt><dd>检查「启用定时推送」已开启、推送星期包含今天、时区正确，再到「最近推送记录」查看具体报错。</dd></dl>
      </details>
    </div>
  </section>`;
}

function panel(config, dispatchUrl) {
  const c = config;
  return `<div class="notificationLayout">
    ${emailTutorial()}
    <section class="panel panelBody"><h2 class="cardTitle">${icon("mail", 19)} 定时邮件推送</h2>
      <form id="notificationForm" class="goalForm notificationForm">
        <label class="notifySwitch"><input type="checkbox" name="enabled" role="switch" ${c.enabled ? "checked" : ""}> 启用定时推送</label>
        <label>投递通道<select name="channel"><option value="resend">Resend 邮箱直发</option><option value="webhook">通用 Webhook</option></select></label>
        <div class="two" data-email-fields>
          <label>收件邮箱<input type="email" name="email" maxlength="254" value="${esc(c.email)}" placeholder="you@example.com"></label>
          <label>发件人地址<input type="email" name="fromEmail" maxlength="254" value="${esc(c.fromEmail)}" placeholder="onboarding@resend.dev"></label>
          <small class="pageNote">留空使用 Resend 测试发件人，仅可发给 Resend 账号邮箱。向其他邮箱投递时，请填写已验证域名的地址。</small>
        </div>
        <label><span data-secret-title></span><input type="password" name="secret" autocomplete="new-password" spellcheck="false" autocapitalize="none"></label>
        <label class="notifyInline" data-clear-field><input type="checkbox" name="clearSecret">清除已保存的密钥并关闭定时推送</label>
        <div class="two"><label>推送时间<input type="time" name="sendTime" value="${esc(c.sendTime)}" required></label>
        <label>时区<input name="timezone" list="notificationZones" value="${esc(c.timezone)}" required spellcheck="false" autocomplete="off"></label></div>
        <datalist id="notificationZones"></datalist>
        <fieldset><legend>推送星期</legend><div class="dayChoices">${choices(daysOfWeek, c.days, "days", "dayChoice")}</div></fieldset>
        <fieldset><legend>日报内容</legend><div class="sectionChoices">${choices(sections, c.sections, "sections", "sectionChoice")}</div></fieldset>
        <div class="inlineBtns"><button type="submit" class="btn green">保存推送设置</button>
          <button type="button" class="btn" data-notify="preview">预览今日日报邮件</button>
          <button type="button" class="btn" data-notify="test">立即发送测试邮件</button></div>
        <output class="formStatus" aria-live="polite"></output>
      </form>
    </section>
    <section class="panel panelBody automationPanel"><h2 class="cardTitle">${icon("clock", 18)} ${isLocalPreview() ? "定时投递" : "云端自动投递"}</h2>
      <p class="pageNote">${isLocalPreview() ? "保持学习室运行，日报会按已保存的星期、时间和时区发送。" : "启用定时推送并保存后，云端会按你选择的星期、时间和时区发送日报。关闭浏览器后也能收到。"}</p>
      <details${isLocalPreview() ? " open" : ""}><summary>自定义定时触发方式</summary>
      <p class="pageNote">外部定时任务向下方地址发送 POST 请求，使用专属令牌授权。学习室会按保存的星期和时间投递。</p>
      <label class="field">触发地址<input data-copy-field="url" readonly value="${esc(dispatchUrl)}"></label>
      <div class="inlineBtns"><button class="btn" type="button" data-copy="url">复制地址</button>
        <button class="btn" type="button" data-notify="token">${c.hasCronToken ? "轮换专属令牌" : "生成专属令牌"}</button></div>
      <p class="pageNote" data-token-note>${c.hasCronToken ? "此账号已有专属令牌。轮换后，原令牌立即失效。" : "生成后请复制令牌，并保存在定时任务的密钥设置中。"}</p>
      <div data-token-field hidden><label class="field">专属令牌（仅本次可复制）<input type="password" readonly autocomplete="off" data-copy-field="token"></label>
        <button class="btn" type="button" data-copy="token">复制专属令牌</button></div>
      <details><summary>GitHub Actions 每日任务</summary><p class="pageNote">在云端学习室签发令牌，将其存入仓库 Secret <code>YASI_CRON_TOKEN</code>。把云端触发地址填入仓库 Variable <code>YASI_DISPATCH_URL</code>。私有 Sites 网关如需访问令牌，可添加 Secret <code>YASI_SITE_ACCESS_TOKEN</code>。</p>
        <p class="pageNote">将以下内容保存到默认分支的 <code>.github/workflows/ielts-daily.yml</code>。修改推送时间或时区后，请同步更新任务。</p>
        <textarea readonly aria-label="GitHub Actions YAML" data-copy-field="github"></textarea><button class="btn" type="button" data-copy="github">复制 GitHub Actions YAML</button>
      </details>
      ${isLocalPreview() ? `<details><summary>Windows 计划任务</summary><p class="pageNote" data-task-note></p><p class="pageNote">使用当前 Windows 账号在 PowerShell 粘贴执行，再输入专属令牌。令牌由 Windows 加密保存。如网关要求访问令牌，请设置用户环境变量 <code>YASI_SITE_ACCESS_TOKEN</code>。</p>
        <textarea readonly aria-label="Windows PowerShell 命令" data-copy-field="windows"></textarea><button class="btn" type="button" data-copy="windows">复制 PowerShell 命令</button>
      </details>` : ""}
      <output class="formStatus" data-automation-status aria-live="polite"></output>
      </details>
    </section>
    <section class="panel panelBody notificationPreview" data-notification-preview hidden><h2 class="cardTitle">今日日报预览</h2>
      <p class="pageNote" data-mail-subject></p><iframe title="学习日报邮件预览" sandbox="" referrerpolicy="no-referrer"></iframe>
    </section>
    <section class="panel panelBody recentNotifications"><h2 class="cardTitle">最近推送记录</h2><div data-notification-logs></div></section>
  </div>`;
}

export function mountNotifications(root) {
  let active = true, config, savedForm, windowsTask;
  const url = new URL(endpoint + "/dispatch", location.origin).href;
  const q = selector => root.querySelector(selector);
  const all = selector => [...root.querySelectorAll(selector)];

  function refreshDeliveryState({ config, logs }) {
    q("[data-notification-logs]").innerHTML = logMarkup(logs, config.timezone);
    const emailChannel = config.channel === "resend";
    const done = [
      emailChannel && config.hasSecret,
      Boolean(config.email),
      logs.some(log => log.channel === "resend" && log.status === "sent" && log.subject.startsWith("[测试]")),
      emailChannel && config.enabled,
    ];
    all("[data-email-step]").forEach((row, i) => {
      const status = done[i] ? "已完成" : "待配置";
      row.dataset.complete = String(done[i]);
      row.querySelector("[data-email-state]").textContent = status;
      row.querySelector("button").setAttribute("aria-label", `步骤 ${i + 1}，${status}。${emailSteps[i].action}`);
    });
    q("[data-email-progress]").textContent = `已完成 ${done.filter(Boolean).length} / 4 步`;
  }
  function refreshAutomation() {
    q('[data-copy-field="github"]').value = githubWorkflow(config);
    if (!isLocalPreview()) return;
    q('[data-copy-field="windows"]').value = powershellTask(config, url, windowsTask);
    const local = new Intl.DateTimeFormat().resolvedOptions().timeZone === zoneName(config.timezone);
    q("[data-task-note]").textContent = local
      ? `在本机每日 ${config.sendTime}（${config.timezone}）触发。修改时间或时区后，请重新运行此命令。`
      : `本机与推送时区不同。任务每 5 分钟检查一次，按 ${config.timezone} 的推送设置投递。`;
  }

  async function load() {
    root.innerHTML = '<p class="pageNote" role="status">正在读取当前账号的推送设置…</p>';
    try {
      const data = await request();
      if (isLocalPreview()) windowsTask = await taskName(url);
      if (!active) return;
      config = data.config;
      root.innerHTML = panel(config, url);
      refreshDeliveryState(data);
      refreshAutomation();
      bind();
    } catch (e) {
      if (!active) return;
      root.innerHTML = `<p role="status">${esc(e.message)}</p><button type="button" class="btn">重新读取</button>`;
      q("button").onclick = load;
    }
  }

  function bind() {
    const form = q("#notificationForm"), f = form.elements, out = form.querySelector("output");
    const tokenButton = q('[data-notify="token"]'), autoStatus = q("[data-automation-status]");
    let busy = false;
    f.channel.value = config.channel;
    const zones = new Set(["Asia/Shanghai", "Asia/Hong_Kong", "Asia/Tokyo", "Australia/Sydney", "Europe/London", "America/New_York", "UTC", ...(Intl.supportedValuesOf?.("timeZone") || [])]);
    q("#notificationZones").innerHTML = [...zones].map(z => `<option value="${esc(z)}"></option>`).join("");

    function selection(name) {
      return [...form.querySelectorAll(`input[name="${name}"]:checked`)].map(el => el.value);
    }
    function formValues() {
      const data = {
        enabled: f.enabled.checked, channel: f.channel.value,
        email: f.email.value.trim(), fromEmail: f.fromEmail.value.trim(),
        sendTime: f.sendTime.value, timezone: f.timezone.value.trim(),
        days: selection("days").map(Number), sections: selection("sections"),
      };
      if (f.clearSecret.checked) data.clearSecret = true;
      if (f.secret.value) data.secret = f.secret.value;
      return data;
    }
    function channelFields() {
      const resend = f.channel.value === "resend";
      const hasSecret = f.channel.value === config.channel && config.hasSecret;
      q("[data-email-fields]").hidden = !resend;
      f.email.disabled = f.fromEmail.disabled = !resend;
      f.email.required = resend && f.enabled.checked;
      q("[data-secret-title]").textContent = resend ? "Resend API Key" : "Webhook URL（公网 HTTPS）";
      f.secret.placeholder = hasSecret ? "已加密保存，留空保留" : (resend ? "re_…" : "https://…");
      q("[data-clear-field]").hidden = !hasSecret;
      if (!hasSecret) f.clearSecret.checked = false;
      f.secret.disabled = f.clearSecret.checked;
      f.secret.required = f.enabled.checked && !hasSecret;
    }

    function validSelections() {
      if (!selection("sections").length) throw Error("请至少选择一个日报内容板块。");
      try { zoneName(f.timezone.value.trim()); } catch { throw Error("请输入有效的 IANA 时区，例如 Asia/Shanghai。"); }
    }
    async function run(action) {
      if (busy) return;
      busy = true;
      const controls = [...form.querySelectorAll("input,select,button")].filter(el => !el.disabled);
      controls.forEach(el => el.disabled = true);
      try { await action(); } catch (e) { if (active) out.textContent = e.message; }
      finally {
        busy = false;
        if (active) {
          controls.forEach(el => el.disabled = false);
          channelFields();
        }
      }
    }
    channelFields();
    all("[data-email-field]").forEach(button => {
      button.onclick = () => {
        const field = button.dataset.emailField;
        const control = f.channel.value !== "resend" ? f.channel
          : field === "test" ? q('[data-notify="test"]') : f[field];
        const target = control.disabled ? f.channel : control;
        target.scrollIntoView({ block: "center" });
        target.focus({ preventScroll: true });
      };
    });
    savedForm = JSON.stringify(formValues());
    f.channel.onchange = () => { f.secret.value = ""; f.clearSecret.checked = false; channelFields(); };
    f.enabled.onchange = () => { if (f.enabled.checked) f.clearSecret.checked = false; channelFields(); };
    f.clearSecret.onchange = () => {
      if (f.clearSecret.checked) { f.secret.value = ""; f.enabled.checked = false; }
      channelFields();
    };
    form.onsubmit = e => {
      e.preventDefault();
      void run(async () => {
        validSelections();
        if (!selection("days").length) throw Error("请至少选择一个推送星期。");
        const values = formValues();
        out.textContent = "正在保存…";
        const result = await request("", "PUT", values);
        if (!active) return;
        config = result.config;
        f.secret.value = "";
        f.clearSecret.checked = false;
        channelFields();
        savedForm = JSON.stringify(formValues());
        refreshDeliveryState(result);
        refreshAutomation();
        out.textContent = "推送设置已保存。";
      });
    };
    q('[data-notify="preview"]').onclick = () => run(async () => {
      validSelections();
      out.textContent = "正在生成今日日报…";
      const synced = await flushSync();
      if (!active) return;
      const data = await request("/preview", "POST", { sections: selection("sections"), timezone: f.timezone.value.trim() });
      if (!active) return;
      q("[data-mail-subject]").textContent = data.subject;
      q("iframe").srcdoc = data.html;
      q("[data-notification-preview]").hidden = false;
      q("[data-notification-preview]").scrollIntoView({ block: "start" });
      out.textContent = synced ? "今日日报预览已更新。" : "已按服务器最近同步的学习记录生成预览。";
    });
    q('[data-notify="test"]').onclick = () => run(async () => {
      if (JSON.stringify(formValues()) !== savedForm) throw Error("请先保存推送设置，再测试当前通道。");
      out.textContent = "正在发送测试日报…";
      let feedback;
      try {
        await flushSync();
        if (!active) return;
        const result = await request("/test", "POST");
        feedback = result.sent === true ? "测试日报已发送，请查收。" : "本次投递已跳过，请刷新设置后重试。";
      } catch (e) { feedback = e.message; }
      if (!active) return;
      out.textContent = feedback;
      try {
        const data = await request();
        if (active) refreshDeliveryState(data);
      } catch { if (active) out.textContent = feedback + " 最近推送记录暂时无法刷新。"; }
    });
    tokenButton.onclick = async () => {
      tokenButton.disabled = true;
      try {
        const { cronToken } = await request("/token", "POST");
        if (!active) return;
        config.hasCronToken = true;
        q('[data-copy-field="token"]').value = cronToken;
        q("[data-token-field]").hidden = false;
        tokenButton.textContent = "轮换专属令牌";
        q("[data-token-note]").textContent = "轮换后，原令牌立即失效。离开本页前请复制新令牌。";
        autoStatus.textContent = "专属令牌已生成。";
      } catch (e) { if (active) autoStatus.textContent = e.message; }
      finally { tokenButton.disabled = false; }
    };
    all("[data-copy]").forEach(button => {
      button.onclick = () => copyField(q(`[data-copy-field="${button.dataset.copy}"]`), autoStatus, button.textContent.replace(/^复制/, ""));
    });
  }
  void load();
  return () => { active = false; root.replaceChildren(); };
}
