import { esc, icon } from "./icons.js";
import { accountFetch } from "./account-request.js";
import { changeAccount, getAccountInfo, getState, subscribe, switchAccountInPlace } from "./sync.js";

const colors = { forest: "森林绿", sage: "鼠尾草", blue: "雾蓝", plum: "灰紫", amber: "琥珀", rose: "豆沙" };
const primary = { id: "primary", displayName: "主账号", avatarColor: "forest", username: null };
const syncLabels = { synced: "进度已同步", pending: "等待同步", offline: "待联网同步", local: "暂存于浏览器", "storage-error": "浏览器暂时无法保存" };
const errors = {
  whitelist_required: "此账号暂未加入白名单，请联系管理员。",
  username_taken: "这个用户名已经有人使用，请换一个。",
  invalid_credentials: "用户名或密码不正确，请重新输入。",
  invalid_password: "请检查密码，密码长度应为 6–128 位。",
  invalid_current_password: "当前密码不正确，请重新输入。",
  invalid_username: "用户名需要 3–32 位，可用英文字母、数字、点、下划线和短横线。",
  invalid_display_name: "请输入 1–32 个字的昵称。",
  invalid_avatar_color: "请选择下方的头像颜色。",
  account_limit: "快捷切换列表已满 8 个独立账号。移除一个后即可添加新账号。",
  session_required: "此账号的登录已到期，请重新登录。",
  account_changed: "本页账号已变更，请先同步到当前账号。",
  sign_in_required: "登录已到期，请重新登录站内账号或使用 ChatGPT 登录。",
  sync_pending: "学习记录仍在等待同步，请联网后再试。",
  service_unavailable: "暂时无法连接学习室，请稍后再试。",
};
export function chatGPTLoginLink() {
  const hasHost = !!(getAccountInfo()?.hostUserId || getAccountInfo()?.hostEmail);
  const url = hasHost ? "/signout-with-chatgpt" : "/signin-with-chatgpt";
  return `<a class="acctGateway" href="${url}?return_to=/" target="_top">${icon("globe", 15)}${hasHost ? "切换 ChatGPT 登录" : "使用 ChatGPT 登录"} <span aria-hidden="true">↗</span></a>`;
}

function sessionView() {
  const session = getAccountInfo() || {};
  const accounts = session.accounts?.length ? session.accounts : session.userId ? [primary] : [];
  const current = accounts.find(account => account.id === session.activeAccountId) || accounts[0];
  return { accounts, current };
}

function avatar(account) {
  const color = Object.hasOwn(colors, account.avatarColor) ? account.avatarColor : "forest";
  const initial = Array.from(account.displayName.trim())[0] || "学";
  return `<span aria-hidden="true" class="acctAvatar" data-tone="${color}">${esc(initial.toLocaleUpperCase())}</span>`;
}

function identity(account) {
  return `<span class="acctIdentity"><strong>${esc(account.displayName)}</strong>
    <small>${account.id === "primary" ? esc(getAccountInfo()?.hostEmail || "ChatGPT 主账号") : "@" + esc(account.username)}</small></span>`;
}

function currentHeader(account) {
  return `<div class="acctCurrent">${avatar(account)}<div class="acctCurrentCopy"><span>当前账号</span>
    ${identity(account)}</div><small class="acctSync" data-account-sync>${esc(syncLabels[getState().syncStatus] || "正在同步")}</small></div>`;
}

function accountList(accounts, current) {
  return `<ul class="acctList" aria-label="已登录账号">${accounts.map(account => {
    const selected = account.id === current.id;
    return `<li data-account-row="${esc(account.id)}"${selected ? ' class="is-current"' : ""}>
      <button type="button" data-account-switch="${esc(account.id)}" ${selected ? 'aria-current="true" disabled' : ""}
        aria-label="${selected ? "当前账号" : "切换至"} ${esc(account.displayName)}">
        ${avatar(account)}${identity(account)}
        ${selected ? `<span class="acctCheck">${icon("check", 13)}</span>` : ""}
      </button>${account.id === "primary" ? "" : `<button type="button" class="acctRemove" data-account-remove="${esc(account.id)}"
        aria-label="移除 ${esc(account.displayName)}" title="在此浏览器退出账号">移除</button>`}
    </li>`;
  }).join("")}</ul>`;
}

const addButtons = `<div class="acctAdd">
  <button type="button" data-account-open="login"><span aria-hidden="true">+</span> 登录已有账号</button>
  <button type="button" data-account-open="register"><span aria-hidden="true">+</span> 注册新账号</button></div>`;

function guestEntry() {
  return `<div class="acctSection"><h2>登录 / 注册</h2><p>注册或登录站内账号，即可跨设备同步学习进度。</p>${addButtons}</div>
    <footer class="acctFooter">${chatGPTLoginLink()}</footer>`;
}

function colorsField(selected) {
  return `<fieldset class="acctColors"><legend>头像色</legend><div>${Object.entries(colors).map(([id, name]) =>
    `<label title="${name}"><input type="radio" name="avatarColor" value="${id}" aria-label="${name}"
      ${selected === id ? "checked" : ""}><span class="acctColor" data-tone="${id}" aria-hidden="true">${icon("check", 14)}</span></label>`
  ).join("")}</div></fieldset>`;
}

function nameField(value = "") {
  return `<label>昵称<input name="displayName" autocomplete="nickname" maxlength="32" required value="${esc(value)}" placeholder="在学习室显示的名字"></label>`;
}

function passwordField(name, label, isNew = false) {
  return `<label>${label}<input name="${name}" type="password" autocomplete="${isNew ? "new-password" : "current-password"}"
    ${isNew ? 'minlength="6" maxlength="128" placeholder="6–128 位密码"' : 'placeholder="输入密码"'} required></label>`;
}

function accountForm(action, fields, submit) {
  return `<form class="acctForm" data-account-form="${action}">${fields}
    <output class="acctError" aria-live="polite"></output><button class="btn green" type="submit">${submit}</button></form>`;
}

function credentialForm(action) {
  const register = action === "register";
  const username = `<label>用户名<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false"
    ${register ? 'pattern="[A-Za-z0-9_.\\-]{3,32}" title="3–32 位英文字母、数字、点、下划线或短横线"' : ""} maxlength="32" required
    placeholder="${register ? "3–32 位字母、数字或 . _ -" : "输入站内用户名"}"></label>`;
  return accountForm(action, username + (register ? nameField() : "") +
    passwordField("password", "密码", register) + (register ? colorsField("forest") : ""),
    register ? "注册并切换" : "登录并切换");
}

function popoverHtml() {
  const { accounts, current } = sessionView();
  if (!current) return guestEntry();
  return `${currentHeader(current)}<div class="acctSection">
    <div class="acctSectionHead"><h2>快捷切换账号</h2><small>${accounts.length} 个账号</small></div>
    ${accountList(accounts, current)}${addButtons}</div>
    <footer class="acctFooter">${getAccountInfo().isSuperAdmin ? '<span class="acctAdminBadge">超级管理员</span><a href="#/admin">管理后台</a>' : ""}<a href="#/settings/accounts">${icon("settings", 15)}账号管理</a>${chatGPTLoginLink()}</footer>`;
}

export function mountAccountSettings(root) {
  root.className = "acctSettings";
  root.dataset.accountSurface = "";
  function render() {
    const { accounts, current } = sessionView();
    if (!current) {
      root.innerHTML = `<section class="panel">${guestEntry()}</section>`;
      return;
    }
    root.innerHTML = `${currentHeader(current)}
      <div class="acctColumns"><div class="acctColumn">
        <section class="panel acctCard"><div class="acctSectionHead"><h2>快捷切换账号</h2><small>${accounts.length} 个账号</small></div>
          <p>选择账号，即可继续它的学习进度。</p>
          ${accountList(accounts, current)}${addButtons}
          ${accounts.some(account => account.id !== "primary") ? '<div class="acctCardFoot"><button type="button" data-account-all>退出全部独立账号</button></div>' : ""}
        </section>
        <section class="panel acctCard"><h2>ChatGPT 登录</h2><p>原有学习记录保存在主账号。跨设备或使用另一个 ChatGPT 账号时，登录同一站内用户名即可续练。</p>${chatGPTLoginLink()}</section>
      </div><div class="acctColumn">
        <section class="panel acctCard"><h2>账号资料</h2>${accountForm("profile", nameField(current.displayName) + colorsField(current.avatarColor), "保存账号资料")}</section>
        ${current.id === "primary" ? "" : `<section class="panel acctCard"><h2>修改密码</h2>
          ${accountForm("password", passwordField("currentPassword", "当前密码") + passwordField("newPassword", "新密码", true) +
          '<p class="acctHelp">改密后，其他设备需重新登录此账号。</p>', "保存新密码")}</section>`}
      </div></div>`;
  }
  render();
  window.addEventListener("accountchange", render);
  return () => window.removeEventListener("accountchange", render);
}

function errorText(error, action) {
  const code = error.body?.error || error.code || error.message;
  if (action === "password" && code === "invalid_credentials") return "当前密码不正确，请重新输入。";
  return errors[code] || "操作暂未完成，请检查网络后重试。";
}

export function mountAccountSwitcher(root) {
  root.dataset.accountSurface = "";
  root.innerHTML = `<button type="button" class="avatar acctTrigger" aria-controls="account-popover" aria-haspopup="dialog" aria-expanded="false"></button>
    <section id="account-popover" class="acctPopover" role="dialog" aria-label="账号切换" hidden></section>
    <dialog class="acctDialog" aria-labelledby="acct-dialog-title"></dialog>
    <div class="acctToast" role="status"></div>
    <div class="acctStale" role="status" hidden><span>此浏览器已切换账号。</span><button type="button" data-account-reconcile>同步至当前账号</button></div>`;
  const trigger = root.querySelector(".acctTrigger"), popover = root.querySelector(".acctPopover");
  const dialog = root.querySelector("dialog"), toast = root.querySelector(".acctToast"), stale = root.querySelector(".acctStale");
  const controller = new AbortController(), options = { signal: controller.signal };
  let busy = false, returnFocus, toastTimer;

  function tell(message) {
    toast.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.textContent = ""; }, 4000);
  }
  function refresh() {
    const { current } = sessionView();
    trigger.classList.toggle("acctGuest", !current);
    trigger.innerHTML = `${current ? avatar(current) : ""}<span class="acctTriggerName">${esc(current?.displayName || "登录 / 注册")}</span>${icon("down", 13)}`;
    trigger.setAttribute("aria-label", current ? "切换账号，当前为" + current.displayName : "登录 / 注册");
    if (!popover.hidden) popover.innerHTML = popoverHtml();
  }
  function setOpen(open, focus = false) {
    popover.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open) {
      popover.innerHTML = popoverHtml();
      popover.querySelector("button:enabled, a[href]")?.focus({ preventScroll: true });
    } else if (focus) trigger.focus({ preventScroll: true });
  }
  function openDialog(action, source) {
    returnFocus = popover.contains(source) ? trigger : source;
    setOpen(false);
    const register = action === "register";
    dialog.innerHTML = `<div class="acctDialogBody"><header><h2 id="acct-dialog-title">${register ? "注册新账号" : "登录已有账号"}</h2>
      <button type="button" class="acctClose" data-account-close aria-label="关闭">${icon("close", 18)}</button></header>
      <p>${register ? "创建独立的学习记录，可在其他设备上用同一账号续练。" : "登录后，此账号会加入快捷切换列表，方便下次继续学习。"}</p>
      ${credentialForm(action)}</div>`;
    dialog.showModal();
    dialog.querySelector("input").focus();
  }

  window.addEventListener('accountlogin', () => openDialog('login', document.activeElement), options);
  async function run(action, data, source) {
    if (busy) return;
    if (!stale.hidden && action !== "reconcile") {
      stale.querySelector("button").focus();
      return;
    }
    busy = true;
    const form = source.closest("form");
    const button = form?.querySelector("[type=submit]") || source;
    const output = form?.querySelector("output");
    if (output) output.textContent = "";
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    try {
      let session;
      if (action === "reconcile") {
        const response = await accountFetch("/api/session", {
          cache: "no-store", headers: { "X-Yasi-Include-State": "1" },
        });
        if (!response.ok) throw new Error(response.status === 401 ? "sign_in_required" : "service_unavailable");
        session = await switchAccountInPlace(await response.json());
      } else {
        session = await changeAccount(action, data);
      }
      const account = session.accounts?.find(item => item.id === session.activeAccountId);
      const switched = ["register", "login", "switch", "reconcile"].includes(action);
      if (dialog.open) dialog.close();
      if (switched) setOpen(false, true);
      else if (!popover.hidden) popover.querySelector("button:enabled")?.focus({ preventScroll: true });
      if (action === "password") form?.reset();
      tell(!session.authenticated ? "已返回访客模式" : switched ? "已切换至 " + account.displayName :
        action === "profile" ? "账号资料已保存" :
        action === "password" ? "新密码已保存" : data.all ? "已退出全部独立账号" : "已从快捷切换列表移除账号");
    } catch (error) {
      const message = errorText(error, action);
      if (output?.isConnected) output.textContent = message;
      else tell(message);
    } finally {
      busy = false;
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  }
  trigger.onclick = () => setOpen(popover.hidden);
  document.addEventListener("click", event => {
    const target = event.target.closest("[data-account-surface] button, [data-account-surface] a");
    if (!target || target === trigger) return;
    if (target.matches("[data-account-open]")) openDialog(target.dataset.accountOpen, target);
    else if (target.matches("[data-account-close]")) dialog.close();
    else if (target.matches("[data-account-reconcile]")) void run("reconcile", null, target);
    else if (target.matches("[data-account-switch]")) void run("switch", { accountId: target.dataset.accountSwitch }, target);
    else if (target.matches("[data-account-remove]")) void run("logout", { accountId: target.dataset.accountRemove }, target);
    else if (target.matches("[data-account-all]")) void run("logout", { all: true }, target);
    else if (target.matches("a")) setOpen(false);
  }, options);
  document.addEventListener("submit", event => {
    const form = event.target.closest("[data-account-form]");
    if (!form) return;
    event.preventDefault();
    void run(form.dataset.accountForm, Object.fromEntries(new FormData(form)), form);
  }, options);
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); }, options);
  dialog.addEventListener("close", () => {
    dialog.replaceChildren();
    (returnFocus?.isConnected ? returnFocus : trigger).focus({ preventScroll: true });
  }, options);
  document.addEventListener("pointerdown", event => {
    if (!popover.hidden && !root.contains(event.target)) setOpen(false);
  }, options);
  document.addEventListener("focusin", event => {
    if (!popover.hidden && !root.contains(event.target)) setOpen(false);
  }, options);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !popover.hidden) {
      event.preventDefault();
      setOpen(false, true);
    }
  }, options);
  window.addEventListener("hashchange", () => {
    setOpen(false);
    if (dialog.open) dialog.close();
  }, options);
  window.addEventListener("accountstale", () => {
    stale.hidden = false;
    setOpen(false);
    if (dialog.open) dialog.close();
  }, options);
  window.addEventListener("accountchange", () => {
    stale.hidden = true;
    refresh();
  }, options);
  window.addEventListener("accountmetadata", refresh, options);
  const unsubscribe = subscribe(state => {
    for (const node of document.querySelectorAll("[data-account-sync]")) node.textContent = syncLabels[state.syncStatus] || "正在同步";
  });
  refresh();
  return () => {
    controller.abort();
    unsubscribe();
    clearTimeout(toastTimer);
    if (dialog.open) dialog.close();
    root.replaceChildren();
  };
}
