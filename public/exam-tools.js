import { esc } from "./icons.js";

const colors = { yellow: "暖黄", mint: "青绿", pink: "樱粉" };
const fonts = { sm: "A-", md: "A", lg: "A+" };
const preferenceKey = "ielts.examDeskPrefs";

// Text-only notes from older attempts resolve to their first occurrence,
// just as they did in the original reading room. New notes carry an offset.
export function normalizeHighlights(items) {
  if (!Array.isArray(items)) return [];
  return items.flatMap(item => {
    const entry = typeof item === "string" ? { text: item } : item;
    if (typeof entry?.text !== "string" || !entry.text.trim()) return [];
    const note = { text: entry.text, color: Object.hasOwn(colors, entry.color) ? entry.color : "yellow" };
    if (entry.scope != null) note.scope = String(entry.scope);
    if (Number.isSafeInteger(entry.start) && entry.start >= 0) note.start = entry.start;
    return [note];
  });
}

// Painting over part of a note keeps its two unpainted ends independent.
export function putHighlight(items, entry) {
  const notes = normalizeHighlights(items), [paint] = normalizeHighlights([entry]);
  if (!paint) return notes;
  const end = paint.start + paint.text.length;
  const kept = notes.flatMap(note => {
    if (note.scope !== paint.scope) return [note];
    if (note.start == null || paint.start == null) return note.text === paint.text ? [] : [note];
    const stop = note.start + note.text.length;
    if (stop <= paint.start || end <= note.start) return [note];
    const pieces = [];
    if (note.start < paint.start) pieces.push({ ...note, text: note.text.slice(0, paint.start - note.start) });
    if (stop > end) pieces.push({ ...note, start: end, text: note.text.slice(end - note.start) });
    return pieces;
  });
  return normalizeHighlights([...kept, paint]);
}

export function removeHighlight(items, index) {
  return normalizeHighlights(items).filter((_, i) => i !== index);
}

export function renderHighlights(text, items, { scope, offset = 0, evidence = "" } = {}) {
  const ranges = [];
  normalizeHighlights(items).forEach((note, index) => {
    if (note.scope != null && note.scope !== String(scope)) return;
    const lo = note.start == null ? text.indexOf(note.text) : note.start - offset;
    if (note.start == null && lo < 0) return;
    const start = Math.max(0, lo), end = Math.min(text.length, lo + note.text.length);
    if (end > start && text.slice(start, end) === note.text.slice(start - lo, end - lo)) {
      ranges.push({ start, end, index, color: note.color });
    }
  });
  ranges.sort((a, b) => a.start - b.start);
  function slice(from, to) {
    let cursor = from, html = "";
    for (const note of ranges) {
      const left = Math.max(cursor, note.start), right = Math.min(to, note.end);
      if (left >= right) continue;
      html += esc(text.slice(cursor, left)) + `<mark class="exam-highlight" data-color="${note.color}" data-exam-note="${note.index}" data-re-unmark tabindex="0">${esc(text.slice(left, right))}</mark>`;
      cursor = right;
    }
    return html + esc(text.slice(cursor, to));
  }
  const start = evidence ? text.indexOf(evidence) : -1;
  if (start < 0) return slice(0, text.length);
  return slice(0, start) + `<mark id="reading-evidence" tabindex="-1">${esc(evidence)}</mark>` +
    slice(start + evidence.length, text.length);
}

export function clampSplit(value) {
  return Number.isFinite(value) ? Math.round(Math.min(66, Math.max(36, value)) * 10) / 10 : 50;
}

export function stepSplit(value, key) {
  const step = key === "ArrowLeft" ? -2 : key === "ArrowRight" ? 2 : 0;
  return clampSplit(clampSplit(value) + step);
}

export function normalizeDeskPrefs(prefs) {
  return {
    fontScale: Object.hasOwn(fonts, prefs?.fontScale) ? prefs.fontScale : "md",
    split: clampSplit(prefs?.split),
  };
}

function readPrefs() {
  try { return normalizeDeskPrefs(JSON.parse(localStorage.getItem(preferenceKey))); }
  catch { return normalizeDeskPrefs(); }
}

export function examToolbar() {
  const sizes = Object.entries(fonts).map(([key, text], i) =>
    `<button type="button" data-exam-font="${key}" data-re-font="${i - 1}" aria-label="机考字号 · ${["小", "标准", "大"][i]}">${text}</button>`).join("");
  return `<div class="exam-toolbar" role="group" aria-label="考场设置">
    <div class="exam-font-controls" role="group" aria-label="机考字号">${sizes}</div>
    <button type="button" data-exam-focus aria-pressed="false"><svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M7 3H3v4m10-4h4v4M3 13v4h4m10-4v4h-4"/></svg><span>专注考场</span></button>
  </div>`;
}

export const examSeparator = () =>
  '<div class="exam-separator" role="separator" aria-label="调整原文与试题宽度" aria-orientation="vertical" aria-valuemin="36" aria-valuemax="66" aria-valuenow="50" tabindex="0" title="拖动或用左右方向键调整，双击均分"></div>';

export const examClearHighlights = () =>
  '<button class="exam-clear" type="button" data-exam-clear hidden>清空高亮</button>';

export function examOption(key, value, control, { disabled = false } = {}) {
  return `<div class="exam-option" data-exam-option="${esc(key)}" data-exam-value="${esc(value)}">${control}${disabled ? "" :
    `<button type="button" class="exam-strike" data-exam-strike aria-pressed="false" aria-label="排除 ${esc(value)}" title="排除"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M14.3 5.3C13.2 3.9 8.5 3.2 7 5.8c-.6 1.2-.4 2.4.8 3.2M13 11.8c2 4.2-4.4 5.8-7.2 2.7M3 10h14"/></svg></button>`}</div>`;
}

export function optionEliminations() {
  const eliminated = new Set();
  const id = (key, value) => JSON.stringify([String(key), String(value)]);
  return {
    has: (key, value) => eliminated.has(id(key, value)),
    toggle(key, value, selected = false) {
      const option = id(key, value);
      if (selected || eliminated.has(option)) eliminated.delete(option);
      else eliminated.add(option);
      return eliminated.has(option);
    },
    select: (key, value) => eliminated.delete(id(key, value)),
    clear: () => eliminated.clear(),
  };
}

function mountHighlights(root, getHighlights, setHighlights, events) {
  let palette, selectionRange, activeMark, entry, paragraph;
  let clips = [];
  function watchParagraph(node) {
    if (node === paragraph) return;
    paragraph = node;
    clips = [];
    for (let el = node.parentElement; el && el !== document.body; el = el.parentElement) {
      const style = getComputedStyle(el);
      const x = style.overflowX !== "visible", y = style.overflowY !== "visible";
      if (x || y) clips.push({ el, x, y });
    }
  }
  function close() {
    palette?.remove();
    palette = selectionRange = activeMark = entry = paragraph = null;
    clips = [];
  }
  function position(afterScroll = false) {
    if (!palette) return;
    if (activeMark && !activeMark.isConnected || selectionRange && !root.contains(selectionRange.commonAncestorContainer)) {
      close(); return;
    }
    const rect = (activeMark || selectionRange).getBoundingClientRect();
    const view = window.visualViewport;
    const left = view?.offsetLeft || 0, top = view?.offsetTop || 0;
    const right = left + (view?.width || innerWidth), bottom = top + (view?.height || innerHeight);
    const visible = { left: Math.max(left, rect.left), right: Math.min(right, rect.right),
      top: Math.max(top, rect.top), bottom: Math.min(bottom, rect.bottom) };
    for (const { el, x, y } of clips) {
      const bounds = el.getBoundingClientRect();
      if (x) { visible.left = Math.max(visible.left, bounds.left); visible.right = Math.min(visible.right, bounds.right); }
      if (y) { visible.top = Math.max(visible.top, bounds.top); visible.bottom = Math.min(visible.bottom, bounds.bottom); }
    }
    const inView = visible.left < visible.right && visible.top < visible.bottom;
    // A keyboard or scripted range can initially be outside the viewport.
    // Subsequent scrolling hides its controls until the text comes back.
    palette.hidden = afterScroll && !inView;
    if (palette.hidden) return;
    const box = palette.getBoundingClientRect(), anchor = inView ? visible : rect;
    const x = (anchor.left + anchor.right - box.width) / 2;
    const y = anchor.top - 8 - box.height >= top + 8 ? anchor.top - 8 - box.height : anchor.bottom + 8;
    palette.style.left = Math.max(left + 8, Math.min(right - box.width - 8, x)) + "px";
    palette.style.top = Math.max(top + 8, Math.min(bottom - box.height - 8, y)) + "px";
  }
  function apply(event) {
    const button = event.target.closest("button");
    if (!button) return;
    const notes = getHighlights(), color = button.dataset.examColor;
    let next;
    if (activeMark) {
      const index = Number(activeMark.dataset.examNote);
      next = color ? normalizeHighlights(notes).map((note, i) => i === index ? { ...note, color } : note)
        : removeHighlight(notes, index);
    } else if (entry && color) next = putHighlight(notes, { ...entry, color });
    close();
    window.getSelection()?.removeAllRanges();
    if (next) { setHighlights(next); updateClear(); }
  }
  function show(isMark) {
    if (!palette || Boolean(palette.querySelector("[data-exam-remove]")) !== isMark) {
      palette?.remove();
      palette = document.createElement("div");
      palette.className = "exam-palette";
      palette.setAttribute("role", "group");
      palette.setAttribute("aria-label", "原文高亮");
      palette.innerHTML = Object.entries(colors).map(([color, label]) =>
        `<button type="button" data-exam-color="${color}"${color === "yellow" ? " data-act=highlight data-re-mark" : ""} aria-label="${label}高亮" title="${label}"><span class="exam-swatch" aria-hidden="true"></span><span>${label}</span></button>`).join("") +
        (isMark ? '<button type="button" data-exam-remove aria-label="清除该处高亮">清除</button>' : "");
      palette.addEventListener("mousedown", e => e.preventDefault());
      palette.addEventListener("click", apply);
      document.body.append(palette);
    }
    position();
  }
  function inspectSelection() {
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) {
      if (!activeMark && !palette?.contains(document.activeElement)) close();
      return;
    }
    const range = selection.getRangeAt(0);
    const paragraphOf = node => (node.nodeType === 1 ? node : node.parentElement)?.closest("[data-exam-par]");
    const p = paragraphOf(range.startContainer);
    if (!p || !root.contains(p) || paragraphOf(range.endContainer) !== p || !range.toString().trim()) {
      close(); return;
    }
    const prefix = range.cloneRange();
    prefix.selectNodeContents(p);
    prefix.setEnd(range.startContainer, range.startOffset);
    entry = { scope: p.dataset.examPar, start: Number(p.dataset.examOffset || 0) + prefix.toString().length, text: range.toString() };
    watchParagraph(p);
    activeMark = null;
    selectionRange = range.cloneRange();
    show(false);
  }
  function markMenu(mark) {
    watchParagraph(mark.closest("[data-exam-par]"));
    selectionRange = entry = null;
    activeMark = mark;
    show(true);
  }
  function updateClear() {
    const button = root.querySelector("[data-exam-clear]");
    if (button) button.hidden = !getHighlights().length;
  }
  // Browsers start a click on focusable inline words and marks. Extend the
  // native text selection only once the learner actually drags from one.
  let wordDrag;
  function caretAt(e) {
    const point = document.caretPositionFromPoint?.(e.clientX, e.clientY);
    if (point) return [point.offsetNode, point.offset];
    const range = document.caretRangeFromPoint?.(e.clientX, e.clientY);
    return range && [range.startContainer, range.startOffset];
  }
  root.addEventListener("pointerdown", e => {
    wordDrag = null;
    if (e.pointerType !== "mouse" || e.button !== 0 || e.shiftKey) return;
    const p = e.target.closest("[data-lens-word], [data-exam-note]")?.closest("[data-exam-par]");
    if (!p) return;
    const anchor = caretAt(e);
    if (anchor && p.contains(anchor[0])) wordDrag = { p, anchor, x: e.clientX, y: e.clientY };
  }, events);
  root.addEventListener("pointermove", e => {
    if (!wordDrag || e.pointerType !== "mouse" || !(e.buttons & 1)) return;
    if (Math.hypot(e.clientX - wordDrag.x, e.clientY - wordDrag.y) < 3) return;
    const end = caretAt(e);
    if (end && wordDrag.p.contains(end[0])) window.getSelection()?.setBaseAndExtent(...wordDrag.anchor, ...end);
  }, events);
  root.addEventListener("dragstart", e => {
    if (wordDrag) e.preventDefault();
  }, events);
  const endWordDrag = () => { wordDrag = null; };
  window.addEventListener("pointerup", endWordDrag, events);
  window.addEventListener("pointercancel", endWordDrag, events);
  document.addEventListener("selectionchange", inspectSelection, events);
  document.addEventListener("pointerdown", e => {
    if (!palette?.contains(e.target)) close();
  }, events);
  root.addEventListener("click", e => {
    if (e.target.closest("[data-exam-clear]")) {
      close(); setHighlights([]); updateClear(); return;
    }
    const mark = e.target.closest("[data-exam-note]");
    if (mark && !e.target.closest("[data-lens-word]") && !window.getSelection()?.toString()) {
      markMenu(mark);
      if (e.detail === 0) palette.firstElementChild.focus({ preventScroll: true });
    }
  }, events);
  root.addEventListener("keydown", e => {
    if (e.target.matches("[data-exam-note]") && ["Enter", " "].includes(e.key)) {
      e.preventDefault(); markMenu(e.target); palette.firstElementChild.focus();
    }
  }, events);
  document.addEventListener("keydown", e => {
    if (palette && !palette.hidden && selectionRange && e.key === "Tab" && !e.shiftKey &&
        !palette.contains(document.activeElement)) {
      e.preventDefault(); palette.firstElementChild.focus({ preventScroll: true });
    }
    if (palette && e.key === "Escape") {
      if (palette.contains(document.activeElement)) activeMark?.focus({ preventScroll: true });
      close();
    }
  }, events);
  const reposition = () => position(true);
  window.addEventListener("scroll", reposition, { ...events, capture: true, passive: true });
  window.addEventListener("resize", reposition, events);
  window.visualViewport?.addEventListener("resize", reposition, events);
  window.visualViewport?.addEventListener("scroll", reposition, events);
  return { close, refresh() { close(); updateClear(); } };
}

export function mountExamTools(root, { getHighlights, setHighlights } = {}) {
  if (!document.querySelector("link[data-exam-tools-style]")) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/exam-tools.css";
    link.dataset.examToolsStyle = "";
    document.head.append(link);
  }
  const abort = new AbortController(), events = { signal: abort.signal };
  const notes = getHighlights && setHighlights ? mountHighlights(root, getHighlights, setHighlights, events) : null;
  const eliminated = optionEliminations();
  let prefs = readPrefs(), focused = false, drag;
  function savePrefs() {
    try { localStorage.setItem(preferenceKey, JSON.stringify(prefs)); } catch {}
  }
  function syncSplit() {
    const grid = root.querySelector("[data-exam-split]");
    grid?.style.setProperty("--exam-split", prefs.split + "%");
    const bar = grid?.querySelector(".exam-separator");
    bar?.setAttribute("aria-valuenow", String(prefs.split));
    bar?.setAttribute("aria-valuetext", "原文宽度 " + prefs.split + "%");
  }
  function syncToolbar() {
    const grid = root.querySelector("[data-exam-split]");
    if (grid) grid.dataset.examScale = prefs.fontScale;
    root.querySelectorAll("[data-exam-font]").forEach(button =>
      button.setAttribute("aria-pressed", String(button.dataset.examFont === prefs.fontScale)));
    const button = root.querySelector("[data-exam-focus]");
    if (button) {
      button.setAttribute("aria-pressed", String(focused));
      button.querySelector("span").textContent = focused ? "退出专注" : "专注考场";
    }
  }
  function focus(on) {
    focused = on;
    document.documentElement.classList.toggle("exam-focus", on);
    syncToolbar();
  }
  function syncOption(row) {
    const { examOption: key, examValue: value } = row.dataset;
    const control = row.firstElementChild, button = row.querySelector("[data-exam-strike]");
    const selected = control.matches('[aria-pressed="true"]') || !!control.querySelector("input:checked");
    if (selected) eliminated.select(key, value);
    const struck = eliminated.has(key, value) && Boolean(button);
    row.classList.toggle("is-eliminated", struck);
    control.classList.toggle("is-eliminated", struck);
    if (button) {
      button.setAttribute("aria-pressed", String(struck));
      button.setAttribute("aria-disabled", String(selected));
      button.setAttribute("aria-label", (struck ? "恢复" : "排除") + " " + value);
      button.title = struck ? "恢复选项" : "排除";
    }
  }
  function strike(row) {
    if (!row.querySelector("[data-exam-strike]")) return;
    eliminated.toggle(row.dataset.examOption, row.dataset.examValue);
    syncOption(row);
  }
  function refresh() {
    if (focused && !root.querySelector("[data-exam-focus]")) focus(false);
    syncToolbar();
    syncSplit();
    root.querySelectorAll("[data-exam-option]").forEach(syncOption);
    notes?.refresh();
  }
  root.addEventListener("contextmenu", e => {
    const row = e.target.closest("[data-exam-option]");
    if (!row?.querySelector("[data-exam-strike]")) return;
    e.preventDefault(); strike(row);
  }, events);
  root.addEventListener("click", e => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-exam-strike")) strike(button.closest("[data-exam-option]"));
    if (button.hasAttribute("data-exam-focus")) focus(!focused);
    if (button.hasAttribute("data-exam-font")) {
      prefs.fontScale = button.dataset.examFont; syncToolbar(); savePrefs();
    }
  }, events);
  root.addEventListener("input", e => {
    const row = e.target.closest("[data-exam-option]");
    if (!row || !e.target.matches("input:checked")) return;
    row.parentElement.querySelectorAll("[data-exam-option]").forEach(syncOption);
  }, events);
  root.addEventListener("pointerdown", e => {
    const bar = e.target.closest(".exam-separator");
    if (!bar || e.button !== 0 || drag || !matchMedia("(min-width:1024px)").matches) return;
    e.preventDefault();
    bar.focus({ preventScroll: true });
    drag = { bar, rect: bar.parentElement.getBoundingClientRect(), id: e.pointerId };
    bar.setPointerCapture(e.pointerId);
    bar.classList.add("is-dragging");
  }, events);
  root.addEventListener("pointermove", e => {
    if (!drag || drag.id !== e.pointerId) return;
    prefs.split = clampSplit(100 * (e.clientX - drag.rect.left) / drag.rect.width);
    syncSplit();
  }, events);
  function endDrag(e) {
    if (!drag || drag.id !== e.pointerId) return;
    drag.bar.classList.remove("is-dragging");
    drag = null; savePrefs();
  }
  root.addEventListener("pointerup", endDrag, events);
  root.addEventListener("lostpointercapture", endDrag, events);
  root.addEventListener("dblclick", e => {
    if (e.target.closest(".exam-separator")) { prefs.split = 50; syncSplit(); savePrefs(); }
  }, events);
  root.addEventListener("keydown", e => {
    if (e.target.matches(".exam-separator") && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault(); prefs.split = stepSplit(prefs.split, e.key); syncSplit(); savePrefs();
    }
  }, events);
  document.addEventListener("keydown", e => { if (focused && e.key === "Escape") focus(false); }, events);
  return {
    refresh,
    selectOption(key, value) {
      eliminated.select(key, value);
      for (const row of root.querySelectorAll("[data-exam-option]")) {
        if (row.dataset.examOption === String(key)) syncOption(row);
      }
    },
    reset() { eliminated.clear(); refresh(); },
    destroy() { abort.abort(); notes?.close(); if (focused) focus(false); },
  };
}
