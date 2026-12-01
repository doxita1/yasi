import { esc, icon } from "./icons.js";
import { getAccountInfo } from "./sync.js";
import { accountFetch } from "./account-request.js";
import { createAdminShell, skeleton, tabs } from "./admin-shell.js";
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
const failureMessages = new Map(Object.entries({
  sign_in_required: "登录状态已过期，请重新登录。",
  forbidden: "当前账号没有管理权限，请确认登录账号。",
  whitelist_required: "当前账号没有访问权限，请联系管理员。",
  account_changed: "登录账号已切换，请刷新后重试。",
  not_found: "这条记录已不存在，请刷新列表。",
  local_only: "仅站内账号支持强制下线。",
  invalid_text: "填写的文字过长或格式有误，请修改后重试。",
  invalid_mode: "请选择有效的访问模式后重试。",
  invalid_entries: "请填写要加入白名单的邮箱或用户名，再次提交。",
  invalid_identifier: "访问标识有误，请核对邮箱或站内用户名。",
  cannot_remove_super_admin: "超级管理员始终保有访问权。",
  invalid_update: "修改内容无效，请核对后再次保存。",
}));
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
          `<article class="admRow"><div><strong>${esc(e.identifier)}</strong> <span class="adTag">${e.entryType === "email" ? "ChatGPT 邮箱" : "站内账号"}</span> <span class="adTag">${e.userExists ? "已出现" : "尚未出现"}</span><small>${e.enabled ? "已启用" : "已暂停"} · 添加人 ${esc(e.addedBy || "—")} · 最近活跃 ${date(e.lastActiveAt)}</small></div><input aria-label="条目备注" data-note="${esc(e.id)}" maxlength="120" value="${esc(e.note)}">${btn("note", "保存备注", e.id)}${btn(e.enabled ? "pause" : "enable", e.enabled ? "暂停" : "启用", e.id)}${btn("remove", "删除", e.id)}</article>`,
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
const tabCache = new Map();
let cacheOwner, openTab;

const ownerOf = account => JSON.stringify([account.hostEmail, account.userId]);

function revokeAccess() {
  tabCache.clear();
  cacheOwner = null;
  openTab?.clearProtectedData();
}
window.addEventListener("accountstale", revokeAccess);
window.addEventListener("accountwillchange", revokeAccess);
window.addEventListener("accountchange", () => {
  const account = getAccountInfo();
  if (cacheOwner && (!account.isSuperAdmin || cacheOwner !== ownerOf(account))) revokeAccess();
});

function invalidateTabs() {
  tabCache.clear();
  return openTab?.load();
}

function mountAdmin(main, section, root = createAdminShell(main, section)) {
  const account = getAccountInfo();
  const owner = ownerOf(account);
  if (owner !== cacheOwner) {
    tabCache.clear();
    cacheOwner = owner;
  }
  const area = root.querySelector("[data-body]");
  const policyPill = root.querySelector("[data-policy]");
  const dialog = root.querySelector("dialog");
  const abort = new AbortController();
  const preferences = {};
  let tab, controls, data, displayedPath, lastMarkup, serial = 0, timer;

  async function api(path, method = "GET", payload) {
    const res = await accountFetch("/api/admin/" + path, {
      method,
      signal: method === "GET" ? abort.signal : undefined,
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    if ((res.status === 401 || res.status === 403) && cacheOwner === owner) revokeAccess();
    const result = await res.json();
    if (!res.ok) throw Error(result?.error);
    return result;
  }
  const notice = (text) => { root.querySelector(".admNotice").textContent = text; };
  const error = (err) => {
    if (abort.signal.aborted) return;
    notice(failureMessages.get(err.message) || "暂时无法完成操作，请检查网络后重试。");
    root.querySelector(".admNotice").insertAdjacentHTML("beforeend", btn("refresh", "重新读取"));
  };

  function renderRows(html) {
    if (lastMarkup === html) return;
    const list = area.querySelector("[data-results]");
    const focused = document.activeElement;
    const restoreFocus = list.contains(focused);
    const notes = [...list.querySelectorAll("[data-note]")].filter(input => input.value !== input.defaultValue);
    lastMarkup = html;
    list.innerHTML = html;
    // A background refresh can arrive while a row note is being edited.
    for (const input of notes) {
      const next = list.querySelector(`[data-note="${CSS.escape(input.dataset.note)}"]`);
      if (next) next.value = input.value;
    }
    if (restoreFocus) {
      let next;
      if (focused.hasAttribute("data-note"))
        next = list.querySelector(`[data-note="${CSS.escape(focused.dataset.note)}"]`);
      else if (focused.dataset.action) {
        const value = CSS.escape(focused.dataset.value);
        next = list.querySelector(`[data-action="${focused.dataset.action}"][data-value="${value}"]`)
          || list.querySelector(`[data-value="${value}"]`);
      }
      next?.focus({ preventScroll: true });
      if (next?.hasAttribute("data-note")) next.setSelectionRange(focused.selectionStart, focused.selectionEnd);
    }
  }

  function renderEntries() {
    if (!data) return;
    const { filter, query } = controls;
    const needle = query.toLowerCase();
    renderRows(entryCards(data.entries.filter(e =>
      (filter === "all" || e.enabled === (filter === "enabled")) &&
      [e.identifier, e.note].some(value => value.toLowerCase().includes(needle))
    )));
  }

  function paint(next, path) {
    const previous = data;
    data = next;
    displayedPath = path;
    const policy = tab === "whitelist" ? data.settings : data.accessPolicy;
    policyPill.textContent = policy.whitelistEnabled ? "白名单模式已开启" : "开放访问中";
    if (tab === "overview") {
      const html = overview(data);
      if (html !== lastMarkup) area.innerHTML = html;
      lastMarkup = html;
    } else if (tab === "whitelist") {
      const form = area.querySelector("[data-form=settings]");
      if (!form) {
        area.innerHTML = whitelist(data);
        area.querySelector("[data-search]").value = controls.query;
        area.querySelector("[data-entry-filter]").value = controls.filter;
      } else {
        const { mode, message } = form.elements;
        if (mode.value === (previous.settings.whitelistEnabled ? "on" : "off"))
          mode.value = policy.whitelistEnabled ? "on" : "off";
        if (message.value === message.defaultValue) message.value = policy.blockedMessage;
        message.defaultValue = policy.blockedMessage;
      }
      renderEntries();
    } else {
      renderRows(tab === "users" ? userCards(data.users) : timeline(data.events));
      if (tab === "users") area.querySelector("[data-action=csv]").disabled = false;
      else {
        area.querySelector("[data-action=prev]").disabled = controls.offset === 0;
        area.querySelector("[data-action=next]").disabled = data.events.length < 80;
      }
    }
  }

  async function load() {
    clearTimeout(timer);
    const requestId = ++serial;
    const { query, filter, sort, offset } = controls;
    const path = tab === "users" || tab === "activity"
      ? tab + "?" + new URLSearchParams({ q: query, type: filter, sort, offset })
      : tab;
    const cached = tabCache.get(path);
    if (cached && cached !== data) paint(cached, path);
    else if (displayedPath !== path && !cached) {
      const list = area.querySelector("[data-results]");
      if (list) {
        list.innerHTML = skeleton;
        data = null;
        displayedPath = null;
        lastMarkup = null;
        area.querySelectorAll("[data-action=csv], [data-action=prev], [data-action=next]").forEach(button => { button.disabled = true; });
      }
    }
    try {
      if (root.querySelector(".admNotice button")) notice("");
      const next = await api(path);
      if (requestId !== serial || abort.signal.aborted) return;
      cacheOwner = owner;
      tabCache.set(path, next);
      // Bound retained searches when a directory is filtered repeatedly.
      if (tabCache.size > 48) tabCache.delete(tabCache.keys().next().value);
      paint(next, path);
    } catch (err) {
      if (requestId !== serial || abort.signal.aborted) return;
      const placeholder = area.querySelector(".admSkeleton");
      placeholder?.remove();
      error(err);
    }
  }

  function selectTab(section, fetchData = true) {
    serial++;
    clearTimeout(timer);
    tab = Object.hasOwn(tabs, section) ? section : "overview";
    controls = preferences[tab] ??= { filter: "all", query: "", sort: "recent", offset: 0 };
    data = null;
    displayedPath = null;
    lastMarkup = null;
    if (dialog.open) dialog.close();
    notice("");
    for (const link of root.querySelectorAll("[data-tab]")) {
      if (link.dataset.tab === tab) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (tab === "users" || tab === "activity") {
      area.innerHTML = `<section class="admPanel"><small>${tab === "users" ? "MEMBER DIRECTORY" : "ACTIVITY JOURNAL"}</small><h2>${tabs[tab]}</h2><div class="admFilters">${chips(tab === "users" ? filters : { all: "全部", ...labels }, controls.filter)}</div><div class="admLine"><input data-search aria-label="搜索" placeholder="搜索用户或登录标识">${tab === "users" ? `<select data-sort aria-label="排序"><option value="recent">最近活跃</option><option value="registered">注册时间</option><option value="activity">学习活动量</option></select>${btn("csv", "导出 CSV")}` : ""}</div><div data-results></div>${tab === "activity" ? btn("prev", "上一页") + btn("next", "下一页") : ""}</section>`;
      area.querySelector("[data-search]").value = controls.query;
      area.querySelectorAll("[data-action=csv], [data-action=prev], [data-action=next]").forEach(button => { button.disabled = true; });
      if (tab === "users") area.querySelector("[data-sort]").value = controls.sort;
    } else area.innerHTML = skeleton;
    if (fetchData) void load();
  }
  async function detail(owner, trigger) {
    const d = await api("users/" + encodeURIComponent(owner)),
      u = d.user;
    if (!trigger.isConnected) return;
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
  async function busy(button, label, task) {
    if (button.hasAttribute("aria-busy")) return;
    const original = button.textContent;
    button.setAttribute("aria-busy", "true");
    button.setAttribute("aria-disabled", "true");
    button.textContent = label;
    try {
      await task();
    } catch (err) {
      if (button.isConnected) error(err);
    } finally {
      button.textContent = original;
      button.removeAttribute("aria-busy");
      button.removeAttribute("aria-disabled");
    }
  }

  root.onclick = async (e) => {
    const el = e.target.closest("button");
    if (!el) return;
    if (el.dataset.filter) {
      controls.filter = el.dataset.filter;
      controls.offset = 0;
      for (const chip of area.querySelectorAll("[data-filter]")) chip.setAttribute("aria-pressed", String(chip === el));
      return load();
    }
    const act = el.dataset.action, v = el.dataset.value;
    if (!act) return;
    if (act === "close") return dialog.close();
    if (act === "detail") return busy(el, "载入中…", () => detail(v, el));
    if (act === "refresh") return busy(el, "刷新中…", invalidateTabs);
    if (act === "csv") return csv(data.users);
    if (act === "next" || act === "prev") {
      controls.offset = Math.max(0, controls.offset + (act === "next" ? 80 : -80));
      return load();
    }
    if (["remove", "revoke"].includes(act) && !confirm(act === "remove"
      ? "确认移除此白名单条目？" : "确认使此账号的所有会话下线？")) return;

    const originatingTab = tab;
    await busy(el, act === "note" ? "保存中…" : "处理中…", async () => {
      if (act === "revoke")
        await api("users/" + encodeURIComponent(v) + "/revoke-sessions", "POST", {});
      else if (act === "remove")
        await api("whitelist/" + encodeURIComponent(v), "DELETE");
      else if (act.startsWith("add"))
        await api("whitelist", "POST", {
          entryType: act === "addEmail" ? "email" : "username",
          identifier: v,
        });
      else
        await api("whitelist/" + encodeURIComponent(v), "PATCH", act === "note"
          ? { note: el.closest("article").querySelector("[data-note]").value }
          : { enabled: act === "enable" });
      if (tab === originatingTab) notice("已保存。");
      await invalidateTabs();
    });
  };
  root.oninput = (e) => {
    if (!e.target.matches("[data-search]")) return;
    controls.query = e.target.value;
    controls.offset = 0;
    if (tab === "whitelist") return renderEntries();
    // Ignore reads for a previous query even during the debounce interval.
    serial++;
    clearTimeout(timer);
    timer = setTimeout(load, 150);
  };
  root.onchange = (e) => {
    if (e.target.matches("[data-sort]")) {
      controls.sort = e.target.value;
      controls.offset = 0;
      void load();
    } else if (e.target.matches("[data-entry-filter]")) {
      controls.filter = e.target.value;
      renderEntries();
    }
  };
  root.onsubmit = (e) => {
    e.preventDefault();
    const form = e.target;
    const values = Object.fromEntries(new FormData(form));
    return busy(form.querySelector("button"), "保存中…", async () => {
      let msg = "设置已保存。";
      if (form.dataset.form === "settings")
        await api("whitelist/settings", "PUT", {
          whitelistEnabled: values.mode === "on",
          blockedMessage: values.message,
        });
      else {
        const result = await api("whitelist", "POST", {
          entryType: values.kind,
          identifiers: values.identifiers.split(/[,，\n]+/).map(v => v.trim()).filter(Boolean),
          note: values.note,
        });
        if (form.elements.identifiers.value === values.identifiers) form.elements.identifiers.value = "";
        if (form.elements.note.value === values.note) form.elements.note.value = "";
        msg = "新增 " + result.results.filter(r => r.status === "added").length + " 条，其余为重复或永久条目。";
      }
      if (form.isConnected) notice(msg);
      await invalidateTabs();
    });
  };

  function clearProtectedData() {
    for (const key of Object.keys(preferences)) delete preferences[key];
    selectTab(tab, false);
    area.querySelector(".admSkeleton")?.remove();
    dialog.replaceChildren();
    policyPill.textContent = "访问受限";
    notice("当前账号的管理访问权限已变更。");
  }
  openTab = { load, clearProtectedData };
  selectTab(section);
  function dispose() {
    clearTimeout(timer);
    abort.abort();
    if (openTab?.load === load) openTab = null;
    root.remove();
  }
  return Object.assign(dispose, { selectTab });
}
export { mountAdmin };
