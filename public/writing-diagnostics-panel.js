import { esc, icon } from "./icons.js";
import { analyzeWriting, compareDrafts } from "./writing-diagnostics.js";

const metricLabels = [
  ["paragraphs", "段落数", "按手动换行统计非空段落"],
  ["sentences", "句子数", "按句末标点统计，段尾未写完的句子也计入"],
  ["averageLength", "平均句长", "总词数除以句子数"],
  ["diversity", "实词不重复率", "词汇多样性按不同实词词形数除以实词总数计算"],
];
const visibleUpgrades = 2;

function phraseButton(phrase) {
  const safe = esc(phrase);
  return `<button type="button" class="wd-chip" data-wd-insert="${safe}" aria-label="插入到光标处 · ${safe}" title="插入到光标处"><span lang="en">${safe}</span></button>`;
}

function upgradeRow({ term, count, upgrades, tip }) {
  return `<div class="wd-upgrade-row" data-wd-weak="${esc(term)}">
    <div class="wd-upgrade-line"><strong lang="en">${esc(term)}</strong><span class="wd-frequency">×${count}</span>
      ${icon("arrow", 14)}<div class="wd-chips">${upgrades.map(phraseButton).join("")}</div></div>
    <p class="wd-note">${esc(tip)}</p></div>`;
}

function connectorButton({ id, label, count, examples, matched }) {
  const covered = count > 0;
  const phrase = matched[0] || examples[0];
  const state = covered ? `已使用 ${count} 次` : "可补充";
  const description = covered ? `本稿含 ${matched.join("、")}` : "根据句意选用";
  return `<button type="button" class="wd-connector" data-wd-cohesion="${esc(id)}" data-covered="${covered}"
      data-wd-insert="${esc(phrase)}" aria-label="${esc(label)}，${state}，插入 ${esc(phrase)}" title="${esc(description)} · 插入到光标处">
    <span class="wd-connector-name"><span class="wd-connector-icon" aria-hidden="true">${covered ? "✓" : "+"}</span>${esc(label)}</span>
    <span class="wd-connector-example" lang="en">${esc(phrase)}</span></button>`;
}

function deltaStrip(delta) {
  if (!delta) return "";
  const signed = n => n > 0 ? "+" + n : String(n).replace("-", "−");
  const changes = [
    ["words", delta.words, "字数变化", "词"],
    ["diversity", delta.diversity, "实词不重复率", "百分点"],
    ["weakReduction", delta.weakReduction, "基础弱词减少", "处"],
  ];
  return `<div class="wd-revision"><h4>${icon("review", 15)} 初稿 <span aria-hidden="true">→</span> 修改稿</h4>
    <dl>${changes.map(([key, value, label, unit]) => `<div><dt>${label}</dt><dd>
      <strong data-wd-delta="${key}" data-value="${value}">${signed(value)}</strong><span>${unit}</span></dd></div>`).join("")}</dl></div>`;
}

export function insertPhrase(editor, phrase) {
  const { value, selectionStart: start, selectionEnd: end } = editor;
  const before = value.slice(0, start);
  const selected = value.slice(start, end);
  const sentenceStart = !before.trim() || /(?:[.!?]["'’”)\]]*|\n)\s*["'‘“(\[]*$/u.test(before);
  // Preserve "I" and internal capitals while matching the surrounding sentence.
  const capitalized = sentenceStart || /^[A-Z][a-z]/.test(selected);
  const insertion = capitalized ? phrase.replace(/^[a-z]/, ch => ch.toUpperCase()) : phrase;
  // Keep adjacent words separate, including when the selection includes a space.
  const left = /[\p{L}\p{N}.,;:!?)]$/u.test(before) ? " " : "";
  // A selected word may leave the same comma or full stop in the draft.
  const reusePunctuation = /[.,!?]$/.test(insertion) && insertion.at(-1) === value[end];
  const replaceEnd = end + Number(reusePunctuation);
  const right = /^[\p{L}\p{N}]/u.test(value.slice(replaceEnd)) ? " " : "";
  editor.focus({ preventScroll: true });
  if (reusePunctuation) editor.setSelectionRange(start, replaceEnd);
  const replacement = left + insertion + right;
  // Native text insertion joins the editor's undo stack and emits its own input event.
  if (editor.ownerDocument.execCommand?.("insertText", false, replacement)) return;
  editor.setRangeText(replacement, start, replaceEnd, "end");
  editor.dispatchEvent(new Event("input", { bubbles: true }));
}

export function mountWritingDiagnostics(host, editor, options = {}) {
  let context = { ...options };
  let other = analyzeWriting(context.otherDraft || "", context);
  host.innerHTML = `<section class="wd-panel" aria-label="写作诊断">
    <header class="wd-header"><div class="wd-title"><span class="wd-title-icon">${icon("chart", 20)}</span><h2>写作诊断</h2></div><span class="wd-draft" data-wd-draft></span></header>
    <div class="wd-overview">
      <div class="wd-count-line"><div class="wd-count"><strong data-wd-words></strong><span> / <b data-wd-target></b> 词</span></div><span class="wd-status" data-wd-status></span></div>
      <progress data-wd-progress aria-label="最低字数完成进度" max="100" value="0"></progress>
      <dl class="wd-metrics">${metricLabels.map(([key, label, description]) => `<div><dt title="${description}">${label}</dt><dd data-wd-metric="${key}"></dd></div>`).join("")}</dl>
      <div data-wd-warnings></div>
    </div>
    <div data-wd-revision></div>
    <section class="wd-section"><div class="wd-section-head"><h3>逻辑衔接</h3><span data-wd-coverage></span></div>
      <div class="wd-connectors" data-wd-connectors></div></section>
    <section class="wd-section"><div class="wd-section-head"><h3><span lang="en">Band 7+</span> 词汇升级</h3><span data-wd-weak-count></span></div>
      <p class="wd-note" data-wd-instruction></p><div data-wd-upgrades></div>
      <details class="wd-more" data-wd-more hidden><summary></summary><div data-wd-overflow></div></details>
      <div data-wd-contractions></div>
    </section>
    <span class="wd-sr-only" role="status" data-wd-action-status></span>
  </section>`;
  const at = attr => host.querySelector(`[data-wd-${attr}]`);
  const cache = new Map();
  function content(attr, html) {
    if (cache.get(attr) === html) return;
    at(attr).innerHTML = html;
    cache.set(attr, html);
  }
  function refresh(updated) {
    if (updated) {
      context = { ...context, ...updated };
      other = analyzeWriting(context.otherDraft || "", context);
    }
    const a = analyzeWriting(editor.value, context);
    const draftName = { first: "限时初稿", second: "修改稿" }[context.draft];
    at("draft").textContent = draftName || (a.target === 250 ? "Task 2" : "Task 1");
    at("words").textContent = a.words;
    at("target").textContent = a.target;
    at("status").textContent = a.status;
    at("progress").value = a.progress;
    for (const [key] of metricLabels) {
      host.querySelector(`[data-wd-metric="${key}"]`).textContent = a[key] + (key === "diversity" ? "%" : "");
    }
    const warnings = [];
    if (a.wallOfText) warnings.push("全文只有一段，可在论点或描述对象变化时分段。");
    if (a.lengthFlag === "short") warnings.push("平均句长偏短，可合并意思紧密的短句。");
    if (a.lengthFlag === "long") warnings.push("平均句长偏长，可拆开含有多层信息的句子。");
    content("warnings", warnings.length ? `<p class="wd-warning">${icon("flag", 14)}<span>${warnings.join(" ")}</span></p>` : "");

    const delta = context.draft === "second" ? compareDrafts(other, a) : context.draft === "first" ? compareDrafts(a, other) : null;
    content("revision", deltaStrip(delta));
    const covered = a.cohesion.filter(c => c.count).length;
    at("coverage").textContent = `已用 ${covered} / ${a.cohesion.length} 类`;
    content("connectors", a.cohesion.map(connectorButton).join(""));
    at("weak-count").textContent = `${a.weakCount} 处基础表达`;
    at("instruction").textContent = a.weakCount || a.contractions.length ? "点击词组插入到光标处，先选中原词可直接替换。" :
      a.words ? "暂未发现常见基础表达。" : "写下草稿后，这里会显示可推敲的用词。";
    content("upgrades", a.weak.slice(0, visibleUpgrades).map(upgradeRow).join(""));
    const overflow = a.weak.slice(visibleUpgrades);
    const more = at("more");
    more.hidden = overflow.length === 0;
    if (overflow.length) more.querySelector("summary").textContent = `更多基础表达（${overflow.length} 项）`;
    content("overflow", overflow.map(upgradeRow).join(""));
    content("contractions", a.contractions.length ? `<div class="wd-contractions"><h4>正式语体 · 缩写检查</h4>
      ${a.contractions.map(({ term, count, expansion }) => `<div class="wd-upgrade-line" data-wd-contraction="${esc(term)}"><strong lang="en">${esc(term)}</strong><span class="wd-frequency">×${count}</span>${icon("arrow", 14)}${expansion.split(" / ").map(phraseButton).join("")}</div>`).join("")}</div>` : "");
  }
  host.addEventListener("click", event => {
    const button = event.target.closest("button[data-wd-insert]");
    if (!button || !host.contains(button)) return;
    const phrase = button.dataset.wdInsert;
    insertPhrase(editor, phrase);
    at("action-status").textContent = `已插入 ${phrase}`;
  });
  editor.addEventListener("input", () => refresh());
  refresh();
  return { refresh };
}
