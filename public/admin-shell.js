import { esc } from "./icons.js";
import { getAccountInfo } from "./sync.js";

export const tabs = {
  overview: "数据总览",
  users: "用户管理",
  activity: "登录与注册流水",
  whitelist: "白名单与访问控制",
};
export const skeleton = '<div class="admSkeleton" role="status" aria-label="正在载入"><i></i><i></i><i></i></div>';

export function createAdminShell(main, section) {
  const tab = Object.hasOwn(tabs, section) ? section : "overview";
  const root = document.createElement("section");
  root.className = "adminStudio";
  const links = Object.entries(tabs).map(([key, title]) =>
    `<a data-tab="${key}" href="#/admin${key === "overview" ? "" : "/" + key}"${key === tab ? ' aria-current="page"' : ""}>${title}</a>`
  ).join("");
  root.innerHTML = `<header class="admHead"><small>SUPER ADMIN　 /　拾阶英语</small><h1>管理后台</h1>
    <div class="admTools"><span>${esc(getAccountInfo().hostEmail)}</span><span data-policy>读取访问模式…</span><button type="button" data-action="refresh">↻ 刷新</button></div></header>
    <nav class="admTabs" aria-label="管理后台导航">${links}</nav><div class="admNotice" role="status"></div>
    <div data-body>${skeleton}</div><dialog class="admDialog" aria-label="用户详情"></dialog>`;
  main.append(root);
  return root;
}
