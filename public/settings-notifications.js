import { accountFetch } from "./account-request.js";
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
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) throw Error("请登录当前账号后重试。");
    if (data?.error === "account_changed") throw Error("当前账号已切换，请刷新页面。");
    throw Error(data?.message || `请求失败（HTTP ${response.status}），请稍后重试。`);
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

function panel(config, dispatchUrl) {
  const c = config;
  return `<div class="notificationLayout">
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
    <section class="panel panelBody automationPanel"><h2 class="cardTitle">${icon("clock", 18)} 自动化定时触发</h2>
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
      <details><summary>Windows 计划任务</summary><p class="pageNote" data-task-note></p><p class="pageNote">使用当前 Windows 账号在 PowerShell 粘贴执行，再输入专属令牌。令牌由 Windows 加密保存在本机。如网关要求访问令牌，请设置用户环境变量 <code>YASI_SITE_ACCESS_TOKEN</code>。</p>
        <textarea readonly aria-label="Windows PowerShell 命令" data-copy-field="windows"></textarea><button class="btn" type="button" data-copy="windows">复制 PowerShell 命令</button>
      </details>
      <output class="formStatus" data-automation-status aria-live="polite"></output>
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

  function paintLogs(data) {
    q("[data-notification-logs]").innerHTML = logMarkup(data.logs, data.config.timezone);
  }
  function refreshAutomation() {
    q('[data-copy-field="github"]').value = githubWorkflow(config);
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
      windowsTask = await taskName(url);
      if (!active) return;
      config = data.config;
      root.innerHTML = panel(config, url);
      paintLogs(data);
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
        paintLogs(result);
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
        if (active) paintLogs(data);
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
