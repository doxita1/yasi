import { esc, icon } from "./icons.js";

export function starButton(word, bookmarked, shortcut = false) {
  return `<button type="button" class="word-star" data-word-star="${esc(word.id)}"
    aria-label="收藏 ${esc(word.term)}" aria-pressed="${Boolean(bookmarked)}"${shortcut ? ' aria-keyshortcuts="S"' : ""}>
    ${icon("star", 16)}<span>${bookmarked ? "已收藏" : "收藏"}</span>${shortcut ? '<kbd aria-hidden="true">S</kbd>' : ""}</button>`;
}

export function updateStarButton(button, bookmarked) {
  button.setAttribute("aria-pressed", String(bookmarked));
  button.querySelector("span").textContent = bookmarked ? "已收藏" : "收藏";
}

export function noteField(word, note) {
  return `<label class="word-note"><span>${icon("pen", 14)}个人助记笔记</span>
    <input type="text" data-word-note="${esc(word.id)}" value="${esc(note)}" placeholder="写下联想、词根或自己的例句" autocomplete="off"></label>`;
}
