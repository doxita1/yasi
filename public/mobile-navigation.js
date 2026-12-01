import { icon } from "./icons.js";

const tabs = [
  ["home", "home", "工作台"],
  ["words", "words", "核心词"],
  ["reading", "book", "阅读"],
  ["pastpapers", "stack", "真题"],
  ["report", "chart", "报告"],
];

export function mobileTabForRoute(path = "") {
  const [section = "home", source] = path.replace(/^#/, "").split("/").filter(Boolean);
  if (section === "transcript" && source === "pastpapers") return "pastpapers";
  return tabs.some(([tab]) => tab === section) ? section : null;
}

export function mobileNavigationHtml() {
  const links = tabs.map(([path, symbol, label]) =>
    `<a href="#/${path}" data-mobile-nav="${path}">${icon(symbol, 20)}<span>${label}</span></a>`
  );
  return `<nav class="mobileBottomNav" aria-label="快捷导航">${links.join("")}</nav>`;
}
