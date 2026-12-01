import { esc, icon } from "./icons.js";
import { getAccountInfo } from "./sync.js";
const tabs = {
  overview: "数据总览",
  users: "用户管理",
  activity: "登录与注册流水",
  whitelist: "白名单与访问控制",
};
const metrics = {
  totalUsers: "用户总数",
  activeLast7d: "近七天活跃",
  activeSessionsCount: "有效会话",
  blockedLast7d: "七日拦截",
  hostUsersCount: "ChatGPT 账号",
  localAccountsCount: "站内账号",
  activeLast24h: "今日活跃（24h）",
  newLocal7d: "七日新注册",
  newHost7d: "七日新登录人",
  totalProgressRows: "学习记录",
  totalAttempts: "练习作答",
  totalDrafts: "写作草稿",
  totalRecordings: "口语录音",
  totalRecordingBytes: "录音字节",
  aiConfiguredUsers: "已配置 AI",
  notificationsEnabledUsers: "已启用提醒",
};
const labels = {
  host_login: "ChatGPT 登录",
  local_register: "站内注册",
  local_login: "站内登录",
  local_login_failed: "登录失败",
  local_logout: "站内退出",
  whitelist_blocked: "白名单拦截",
  admin_whitelist_add: "添加白名单",
  admin_whitelist_update: "修改白名单",
  admin_whitelist_remove: "移除白名单",
  admin_whitelist_toggle: "切换访问模式",
  admin_session_revoke: "撤销会话",
};
const filters = {
  all: "全部",
  chatgpt: "ChatGPT 登录人",
  local: "站内注册人",
  admin: "超级管理员",
  whitelisted: "白名单",
  active7d: "近 7 天活跃",
};
const date = (value) =>
  value ? esc(value.replace("T", " ").slice(0, 16)) : "尚无记录";
const btn = (action, title, value = "", cls = "") =>
  `<button type="button" class="${cls}" data-action="${action}" data-value="${esc(value)}">${title}</button>`;
const chips = (options, active) =>
  Object.entries(options)
    .map(
      ([value, title]) =>
        `<button data-filter="${value}" aria-pressed="${value === active}">${title}</button>`,
    )
    .join("");
const empty = "<p>暂无符合条件的记录。</p>";
function timeline(list) {
  return (
    list
      .map(
        (e) =>
          `<div class="admRow"><div><strong>${esc(labels[e.eventType] || e.eventType)}</strong><small>${esc([e.username, e.email, e.actorOwner].filter(Boolean).join(" · ") || "访客")}</small></div><small>${date(e.createdAt)}</small>${e.eventType === "whitelist_blocked" && !e.isWhitelisted && (e.username || e.email) ? btn(e.pausedEntryId ? "enable" : e.username ? "addUsername" : "addEmail", "一键加入白名单", e.pausedEntryId || e.username || e.email) : ""}</div>`,
      )
      .join("") || empty
  );
}
function overview(data) {
  const max = Math.max(
    1,
    ...data.dailyActivity.map((day) => day.logins + day.registrations),
  );
  const cards = (entries) =>
    entries
      .map(
        ([key, title]) =>
          `<article class="admMetric"><span>${title}</span><strong>${data.metrics[key].toLocaleString()}</strong></article>`,
      )
      .join("");
  const values = Object.entries(metrics);
  return `<div class="admGrid admPrimaryMetrics">${cards(values.slice(0, 4))}</div>
    <section class="admPanel"><small>ACTIVITY　/　14 DAYS</small><h2>近十四日登录与注册</h2><p>每日登录与新注册次数 · ${data.dailyActivity[0].day} — ${data.dailyActivity.at(-1).day}</p><div class="admBars">${data.dailyActivity.map((day) => `<div title="${day.day} · 登录 ${day.logins} / 注册 ${day.registrations} / 活跃 ${day.activeUsers}">${day.logins + day.registrations}<i style="height:${2 + (76 * (day.logins + day.registrations)) / max}px"></i>${day.day.slice(-2)}</div>`).join("")}</div></section>
    <div class="admSplit"><section class="admPanel"><small>ACCESS POLICY</small><h2>${data.accessPolicy.whitelistEnabled ? "仅限白名单" : "开放访问中"}</h2><p>两位超级管理员始终保有访问权。</p><a href="#/admin/whitelist">管理访问权限 →</a></section><section class="admPanel"><small>RECENT EVENTS</small><h2>最近注册与拦截</h2>${timeline(data.highlights)}</section></div>
    <section class="admPanel"><small>STUDIO RECORDS</small><h2>账号与学习统计</h2><div class="admGrid">${cards(values.slice(4))}</div></section>`;
}
function userCards(list) {
  return (
    list
      .map(
        (u) =>
          `<article class="admRow"><div><strong>${esc(u.displayName)}</strong> <span class="adTag">${u.isSuperAdmin ? "超级管理员" : u.kind === "local" ? "站内账号" : "ChatGPT"}</span><small>${esc(u.email || u.username || u.owner)} · 登录 ${u.loginCount} 次</small><small>注册 ${date(u.registeredAt)}　最近活跃 ${date(u.lastActiveAt)}</small><small>学习记录 ${u.stats.progressCount}　作答 ${u.stats.attemptsCount}　录音 ${u.stats.recordingsCount}</small></div>${btn("detail", "查看详情", u.owner)}${u.isSuperAdmin ? "" : u.whitelistEntryId && u.isWhitelisted ? btn("remove", "移出白名单", u.whitelistEntryId) : u.whitelistEntryId ? btn("enable", "加入白名单", u.whitelistEntryId) : u.email || u.username ? btn(u.username ? "addUsername" : "addEmail", "加入白名单", u.username || u.email) : ""}${u.kind === "local" ? btn("revoke", "强制下线", u.owner) : ""}</article>`,
      )
      .join("") || empty
  );
}
function whitelist(data) {
  const settings = data.settings;
  return `<div class="admSplit"><section class="admPanel"><small>01　/　PERMANENT ACCESS</small><h2>永久保护名单</h2><p>即使清空白名单，以下管理员仍可进入管理后台。</p>${data.superAdmins.map((email) => `<div class="admRow">${icon("shield", 17)} <b>${esc(email)}</b> <small>永久锁定</small></div>`).join("")}</section><section class="admPanel"><small>02　/　ACCESS POLICY</small><h2>访问模式</h2><form data-form="settings"><label>应用级访问权限<select name="mode"><option value="off">开放访问</option><option value="on" ${settings.whitelistEnabled ? "selected" : ""}>白名单模式</option></select></label><label>限制页提示<input name="message" maxlength="240" value="${esc(settings.blockedMessage)}" placeholder="留空使用默认提示"></label><button class="admPrimary">保存访问设置</button></form><p>仅更改应用的 D1 白名单，不更改 ChatGPT Sites 的 public 网关策略。</p></section></div><section class="admPanel"><small>03　/　INVITATIONS</small><h2>添加白名单</h2><form data-form="add"><label>标识类型<select name="kind"><option value="email">ChatGPT 邮箱</option><option value="username">站内用户名</option></select></label><label>访问标识<textarea name="identifiers" required rows="2" placeholder="每行一个，或使用逗号分隔"></textarea></label><label>备注<input name="note" maxlength="120"></label><button class="admPrimary">加入白名单</button></form></section><section class="admPanel"><h2>白名单条目</h2><div class="admFilters"><input data-search placeholder="搜索标识或备注" aria-label="搜索白名单"><select data-entry-filter aria-label="条目状态"><option value="all">全部状态</option><option value="enabled">已启用</option><option value="paused">已暂停</option></select></div><div data-results></div></section>`;
}
function entryCards(entries) {
  return (
    entries
      .map(
        (e) =>
          `<article class="admRow"><div><strong>${esc(e.identifier)}</strong> <span class="adTag">${e.entryType === "email" ? "ChatGPT 邮箱" : "站内账号"}</span> <span class="adTag">${e.userExists ? "已出现" : "尚未出现"}</span><small>${e.enabled ? "已启用" : "已暂停"} · 添加人 ${esc(e.addedBy || "—")} · 最近活跃 ${date(e.lastActiveAt)}</small></div><input aria-label="条目备注" data-note maxlength="120" value="${esc(e.note)}">${btn("note", "保存备注", e.id)}${btn(e.enabled ? "pause" : "enable", e.enabled ? "暂停" : "启用", e.id)}${btn("remove", "删除", e.id)}</article>`,
      )
      .join("") || empty
  );
}
function csv(users) {
  const keys = [
    "owner",
    "kind",
    "displayName",
    "username",
    "email",
    "registeredAt",
    "lastActiveAt",
    "loginCount",
    "activeSessionsCount",
    "progressCount",
    "attemptsCount",
    "draftsCount",
    "recordingsCount",
  ];
  const quote = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^(\s*[=+@-]|[\t\r\n])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  const blob = new Blob(
      [
        "\uFEFF" +
          [keys, ...users.map((u) => keys.map((k) => u[k] ?? u.stats[k]))]
            .map((row) => row.map(quote).join(","))
            .join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    ),
    url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = "拾阶英语-用户.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function mountAdmin(main, section) {
  const tab = Object.hasOwn(tabs, section) ? section : "overview",
    root = document.createElement("section"),
    abort = new AbortController();
  root.className = "adminStudio";
  main.append(root);
  let data,
    mode,
    filter = "all",
    query = "",
    sort = "recent",
    offset = 0,
    serial = 0,
    timer;
  const api = async (path, method = "GET", payload) => {
    const res = await fetch("/api/admin/" + path, {
        method,
        signal: abort.signal,
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: payload === undefined ? undefined : JSON.stringify(payload),
      }),
      result = await res.json();
    if (!res.ok) throw Error(result.error);
    return result;
  };
  const notice = (text) => {
    const out = root.querySelector(".admNotice");
    if (out) out.textContent = text;
  };
  const error = (err) => {
    if (!abort.signal.aborted) notice("操作未完成：" + err.message);
  };
  function queryString() {
    return new URLSearchParams({
      q: query,
      type: filter,
      sort,
      offset,
    }).toString();
  }
  async function results() {
    const current = ++serial;
    if (tab === "whitelist") {
      root.querySelector("[data-results]").innerHTML = entryCards(
        data.entries.filter(
          (e) =>
            (filter === "all" || e.enabled === (filter === "enabled")) &&
            [e.identifier, e.note].some((s) =>
              s.toLowerCase().includes(query.toLowerCase()),
            ),
        ),
      );
      return;
    }
    const next = await api(tab + "?" + queryString());
    if (serial !== current) return;
    data = next;
    root.querySelector("[data-results]").innerHTML =
      tab === "users" ? userCards(data.users) : timeline(data.events);
  }
  async function draw() {
    mode = await api("whitelist");
    data = mode;
    root.innerHTML = `<header class="admHead"><small>SUPER ADMIN　 /　拾阶英语</small><h1>管理后台</h1><div class="admTools"><span>${esc(getAccountInfo().hostEmail)}</span><span>${mode.settings.whitelistEnabled ? "白名单模式已开启" : "开放访问中"}</span>${btn("refresh", "↻ 刷新")}</div></header><nav class="admTabs" aria-label="管理后台导航">${Object.entries(
      tabs,
    )
      .map(
        ([key, title]) =>
          `<a href="#/admin${key === "overview" ? "" : "/" + key}" ${tab === key ? 'aria-current="page"' : ""}>${title}</a>`,
      )
      .join(
        "",
      )}</nav><div class="admNotice" role="status"></div><div data-body></div><dialog class="admDialog" aria-label="用户详情"></dialog>`;
    const area = root.querySelector("[data-body]");
    if (tab === "overview") {
      data = await api("overview");
      area.innerHTML = overview(data);
      return;
    }
    if (tab === "whitelist") area.innerHTML = whitelist(mode);
    else
      area.innerHTML = `<section class="admPanel"><small>${tab === "users" ? "MEMBER DIRECTORY" : "ACTIVITY JOURNAL"}</small><h2>${tabs[tab]}</h2><div class="admFilters">${chips(tab === "users" ? filters : { all: "全部", ...labels }, filter)}</div><div class="admLine"><input data-search aria-label="搜索" placeholder="搜索用户或登录标识">${tab === "users" ? `<select data-sort aria-label="排序"><option value="recent">最近活跃</option><option value="registered">注册时间</option><option value="activity">学习活动量</option></select>${btn("csv", "导出 CSV")}` : ""}</div><div data-results></div>${tab === "activity" ? btn("prev", "上一页") + btn("next", "下一页") : ""}</section>`;
    root.querySelector("[data-search]").value = query;
    if (tab === "users") root.querySelector("[data-sort]").value = sort;
    if (tab === "whitelist")
      root.querySelector("[data-entry-filter]").value = filter;
    await results();
  }
  async function detail(owner) {
    const d = await api("users/" + encodeURIComponent(owner)),
      dialog = root.querySelector("dialog"),
      u = d.user;
    const fields = {
      sessions: "有效会话",
      progress: "最近学习记录",
      attempts: "最近作答",
      drafts: "草稿摘要",
      recordings: "录音摘要",
      providers: "AI 服务",
      linkedAccounts: "关联站内账号",
      authEvents: "登录与管理记录",
    };
    dialog.innerHTML = `<header class="admHead">${btn("close", "关闭")}<small>MEMBER PROFILE</small><h2>${esc(u.displayName)}</h2><p>${esc(u.email || u.username || owner)}</p></header><dl>${Object.entries(
      {
        注册时间: date(u.registeredAt),
        最近活跃: date(u.lastActiveAt),
        学习记录: u.stats.progressCount,
        已完成单元: u.stats.completedUnitsCount,
        目标分数: u.stats.targetBand,
        每日分钟: u.stats.dailyMinutes,
        通知渠道: d.notification.enabled ? d.notification.channel : "未启用",
      },
    )
      .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v ?? "—")}</dd>`)
      .join("")}</dl>${Object.entries(fields)
      .map(
        ([key, title]) =>
          `<details><summary>${title} · ${d[key].length}</summary>${
            d[key]
              .map(
                (row) =>
                  `<p>${Object.entries(row)
                    .filter(([, v]) => v != null)
                    .map(([k, v]) => esc(k) + ": " + esc(v))
                    .join(" · ")}</p>`,
              )
              .join("") || empty
          }</details>`,
      )
      .join("")}`;
    dialog.showModal();
  }
  root.onclick = async (e) => {
    const el = e.target.closest("button");
    if (!el) return;
    try {
      if (el.dataset.filter) {
        filter = el.dataset.filter;
        offset = 0;
        root
          .querySelectorAll("[data-filter]")
          .forEach((ch) => ch.setAttribute("aria-pressed", String(ch === el)));
        return await results();
      }
      const act = el.dataset.action,
        v = el.dataset.value;
      if (!act) return;
      if (act === "close") return root.querySelector("dialog").close();
      if (act === "detail") return await detail(v);
      if (act === "refresh") return await draw();
      if (act === "csv") return csv(data.users);
      if (act === "next" || act === "prev") {
        if (act === "next" && data.events.length < 80) return;
        offset = Math.max(0, offset + (act === "next" ? 80 : -80));
        return await results();
      }
      if (
        ["remove", "revoke"].includes(act) &&
        !confirm(
          act === "remove"
            ? "确认移除此白名单条目？"
            : "确认使此账号的所有会话下线？",
        )
      )
        return;
      el.disabled = true;
      if (act === "revoke")
        await api(
          "users/" + encodeURIComponent(v) + "/revoke-sessions",
          "POST",
          {},
        );
      else if (act === "remove")
        await api("whitelist/" + encodeURIComponent(v), "DELETE");
      else if (act.startsWith("add"))
        await api("whitelist", "POST", {
          entryType: act === "addEmail" ? "email" : "username",
          identifier: v,
        });
      else
        await api(
          "whitelist/" + encodeURIComponent(v),
          "PATCH",
          act === "note"
            ? { note: el.closest("article").querySelector("[data-note]").value }
            : { enabled: act === "enable" },
        );
      await draw();
      notice("已保存。");
    } catch (err) {
      error(err);
    } finally {
      el.disabled = false;
    }
  };
  root.oninput = (e) => {
    if (!e.target.matches("[data-search]")) return;
    query = e.target.value;
    offset = 0;
    clearTimeout(timer);
    timer = setTimeout(() => results().catch(error), 150);
  };
  root.onchange = (e) => {
    if (e.target.matches("[data-sort]")) sort = e.target.value;
    else if (e.target.matches("[data-entry-filter]")) filter = e.target.value;
    else return;
    results().catch(error);
  };
  root.onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target,
      values = Object.fromEntries(new FormData(form));
    try {
      let msg = "设置已保存。";
      if (form.dataset.form === "settings")
        await api("whitelist/settings", "PUT", {
          whitelistEnabled: values.mode === "on",
          blockedMessage: values.message,
        });
      else {
        const result = await api("whitelist", "POST", {
          entryType: values.kind,
          identifiers: values.identifiers
            .split(/[,，\n]+/)
            .map((v) => v.trim())
            .filter(Boolean),
          note: values.note,
        });
        msg =
          "新增 " +
          result.results.filter((r) => r.status === "added").length +
          " 条，其余为重复或永久条目。";
      }
      await draw();
      notice(msg);
    } catch (err) {
      error(err);
    }
  };
  draw().catch((err) => {
    if (!abort.signal.aborted)
      root.textContent = "管理后台暂时无法载入：" + err.message;
  });
  return () => {
    clearTimeout(timer);
    abort.abort();
    root.remove();
  };
}
export { mountAdmin };
