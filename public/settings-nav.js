import { icon } from "./icons.js";

const tabs = [
  ["appearance", "外观与护眼", "leaf"], ["learning", "学习与计划", "calendar"],
  ["ai", "AI 教练", "spark"], ["notifications", "定时邮件推送", "mail"],
  ["accounts", "账号与切换", "user"],
];

export function mountSettingsNav(main, section) {
  const links = tabs.map(([id, label, glyph]) =>
    `<a href="#/settings/${id}"${section === id ? ' aria-current="page"' : ""}>${icon(glyph, 17)}${label}</a>`
  ).join("");
  main.innerHTML = `<header class="pageHead"><div><span class="eyebrow">PREFERENCES</span><h1>学习设置</h1></div></header>
    <nav class="settingsNav" aria-label="设置分类">${links}</nav><div data-settings-body></div>`;
  return main.lastElementChild;
}
