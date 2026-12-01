import { esc, icon } from "./icons.js";
import { bank, byId, findTopic } from "./core-word-bank.js";
import { listeningSets } from "./input-listening.js";
import { canonicalInputUnit } from "./input-routes.js";
import { readingSets } from "./reading-lab.js";
import { writingBank } from "./output-content.js";
import { sentencePatterns } from "./sentence-data.js";
import { translations } from "./translation-data.js";
import { debates } from "./real-english-data.js";
import { buildMatcher } from "./vocab-matcher.js";
import { drawerAudioUrl, savedPaperWord, savePaperWord } from "./exam-vocab-drawer.js";
import { loadExamWordIndex, wordPartOfSpeech } from "./exam-vocab-lookup.js";

// Topic destinations use the stable IDs of the published exercises. The cue
// score also works for Cambridge passages whose only topic metadata is prose.
const themes = [
  [/museum|archive|history|historic|ancient|artifact|pottery|heritage|bell|sail|street name|博物馆|档案|文化|历史/gi,
    "history", "ac-03-what-a-pot-remembers", "set-8", "e-cultural-grants", "tr-34", "15", "relative"],
  [/commut|transport|urban|bus\b|traffic|city|cities|rent|housing|street|市场|租房|骑行|自行车|通勤|城市|市集/gi,
    "policy", "ac-05-queue-that-disappeared", "set-15", "e-commute-pricing", "tr-25", "13", "parallel"],
  [/ecolog|reef|climate|estuary|environment|conservation|wildlife|energy|recycl|河口|保护区|生态|环境|气候|资源/gi,
    "environment", "ac-10-underwater-soundscapes", "1", "e-food-waste", "tr-21", "04", "adverbial"],
  [/health|clinic|sleep|stress|patient|medical|brain|心理|睡眠|健康|压力|医疗/gi,
    "health", "ac-09-sleep-and-consolidation", "set-12", "e-preventive-health", "tr-29", "06", "nominal"],
  [/school|learn|educat|student|teach|memory|creativ|grit|学校|教育|学习|坚毅|创造力/gi,
    "society", "ted-r3-brain-plasticity", "set-13", "e-school-choices", "tr-18", "07", "adverbial"],
  [/computer|digital|artificial|software|automation|algorithm|\bai\b|技术|人工智能|数字/gi,
    "workplace", "ted-r5-computer-vision", "set-16", "e-ai-drafting", "tr-51", "01", "nonfinite"],
  [/employ|office|workplace|colleague|staff|communicat|speak|team|career|职场|沟通|办公|说话/gi,
    "workplace", "gt-04-remote-equipment-policy", "set-10", "e-short-week", "tr-24", "02", "split"],
];
const listeningTitles = new Map(listeningSets.map((set, i) => [canonicalInputUnit("listening", i), set.title]));
const writingTitles = new Map(writingBank("all").map(item => [item.id, item.title]));
const evidence = ["evidence", "ac-01-beyond-the-counter", "2", "e-efficiency", "tr-37", "11", "synthesis"];
function themeFor(text) {
  let chosen = evidence, highest = 0;
  for (const [cues, ...theme] of themes) {
    const count = String(text || "").match(cues)?.length || 0;
    if (count > highest) { highest = count; chosen = theme; }
  }
  return chosen;
}
const grammarPatterns = ("negation parallel adverbial subjunctive relative parallel split nominal nonfinite negation synthesis parallel adverbial synthesis relative nominal split nonfinite subjunctive nominal relative absolute adverbial inversion cleft parallel split synthesis").split(" ");
const foundationPatterns = "synthesis split split nominal adverbial synthesis subjunctive negation relative parallel relative nonfinite".split(" ");
const grammarFor = { relative: 21, nominal: 20, adverbial: 23, nonfinite: 9, absolute: 22, inversion: 24,
  cleft: 25, subjunctive: 4, parallel: 12, split: 27, negation: 10, synthesis: 28 };

export function studyLinks({ page, paperKey, unit, text, part = 1, pattern }) {
  const [book, reading, listening, writing, translation, debate, structure] = themeFor(text);
  const link = (path, title, detail, symbol) => ({ href: "#/" + path, title, detail, symbol });
  const words = paperKey ? link("words/paper/" + encodeURIComponent(paperKey), "本卷专项词练", "用三种题型复习原文用词", "words")
    : link("words/" + book + "/train", findTopic(book).title, "在主题词书里练搭配与拼写", "words");
  const translate = link("translation/" + translation, "阶梯汉译英", translations.find(t => t.id === translation).topic + " · 词伙造句", "pen");
  const write = link("writing/0/" + writing, "同主题写作", writingTitles.get(writing), "pen");
  const syntax = id => link("sentences/pattern/" + id, "长难句精读", sentencePatterns.find(p => p.id === id).name, "layers");
  if (page === "reading") return [words, link("transcript/listening/" + listening, "同主题听力原文", listeningTitles.get(listening), "headphones"), syntax(structure), write];
  if (page === "listening" || page === "transcript") {
    const exercise = unit && paperKey.startsWith("listening/") ? "listening/" + unit : paperKey;
    const transcript = paperKey.startsWith("pastpapers/") ? "transcript/" + paperKey.replace(/\/listening$/, "/part/" + part) : "transcript/" + exercise;
    return [page === "listening" ? link(transcript, "听力原文复盘", "逐段核对听到的线索", "headphones")
      : link(exercise, "返回听力做题页", "再听一次，验证刚找到的证据", "headphones"), words,
      link("dictation", "听力词汇听写", "遮住原词，听音练拼写", "words"),
      link("reading/" + reading, "同主题阅读", readingSets.find(s => s.id === reading).title, "book")];
  }
  if (page === "accuracy") {
    const id = String(unit);
    const target = id.startsWith("cet4-") ? foundationPatterns[Number(id.slice(5)) - 1] : grammarPatterns[Number(id) - 1];
    return [syntax(target || structure), translate, link("coach", "AI 私教改句", "带上自己的句子检查表达", "spark")];
  }
  if (page === "sentences") return [link("accuracy/" + grammarFor[pattern || structure], "对应语法微课", "回到这类结构的规则与例句", "grammar"), translate, write];
  if (page === "translation") return [words, syntax(structure), write];
  return [words, translate, link("realenglish/debates/debate-" + debate, "真实英语思辨议题", debates.find(d => d.id === "debate-" + debate).title, "chat")];
}
export function renderStudyLinks(context) {
  return `<section class="study-links" aria-label="关联延伸训练"><h2>关联延伸训练</h2><div class="study-link-grid">${studyLinks(context).map(l =>
    `<a href="${esc(l.href)}"><span class="sl-icon">${icon(l.symbol,18)}</span><span><strong>${esc(l.title)}</strong><small>${esc(l.detail)}</small></span>${icon("right",14)}</a>`).join("")}</div></section>`;
}

let matchBank;
export function vocabRanges(text) {
  matchBank ??= buildMatcher(bank);
  const tokens = [...text.matchAll(/[\p{L}\p{M}\p{N}_]+|[^\s]/gu)];
  const normalized = tokens.map(([t]) => t.normalize("NFKC").toLowerCase().replace(/[‘’]/g, "'").replace(/[‐‑]/g, "-"));
  const ranges = [];
  matchBank(text, (id, first, after) => {
    const start = tokens[first].index, last = tokens[after - 1], end = last.index + last[0].length;
    ranges.push({ id, start, end });
  }, normalized);
  // Prefer the longest phrase and then the exact dictionary spelling.
  let cursor = 0;
  return ranges.sort((a,b) => a.start - b.start || b.end - a.end ||
    Number(byId.get(b.id).term === text.slice(b.start,b.end).toLowerCase()) -
    Number(byId.get(a.id).term === text.slice(a.start,a.end).toLowerCase())).filter(r => {
    if (r.start < cursor) return false;
    cursor = r.end;
    return true;
  });
}
export const vocabLensToggle = (label = "点词查词") =>
  `<button type="button" class="pill lens-toggle" data-vocab-lens aria-pressed="false">${esc(label)}</button>`;

// Decorate text nodes only. Existing annotation elements, selection offsets,
// evidence anchors and the exact original characters survive both transitions.
export function mountVocabLens(root, { selector, paperKey, title, beforePlay }) {
  const abort = new AbortController(), events = { signal: abort.signal };
  let enabled = false, popup, anchor, audio, playTicket = 0;
  function silence() {
    ++playTicket;
    audio?.pause();
    audio = null;
  }
  function close(restoreFocus = false) {
    silence();
    popup?.remove();
    popup = null;
    if (restoreFocus && anchor?.isConnected) anchor.focus({ preventScroll: true });
    anchor = null;
  }
  function refresh() {
    close();
    root.querySelectorAll("[data-vocab-lens]").forEach(b => b.setAttribute("aria-pressed", String(enabled)));
    for (const pane of root.querySelectorAll(selector)) {
      if (!enabled) {
        const parents = new Set();
        for (const word of pane.querySelectorAll("[data-lens-word]")) {
          parents.add(word.parentNode);
          word.replaceWith(document.createTextNode(word.textContent));
        }
        parents.forEach(p => p.normalize());
        continue;
      }
      const walker = document.createTreeWalker(pane, NodeFilter.SHOW_TEXT), nodes = [];
      while (walker.nextNode()) {
        if (!walker.currentNode.parentElement.closest("a,button,[data-lens-word]")) nodes.push(walker.currentNode);
      }
      for (const node of nodes) {
        const source = node.data, hits = vocabRanges(source);
        if (!hits.length) continue;
        const fragment = document.createDocumentFragment();
        let at = 0;
        for (const { start, end, id } of hits) {
          fragment.append(source.slice(at, start));
          const word = document.createElement("button");
          word.type = "button";
          word.dataset.lensWord = id;
          word.textContent = source.slice(start,end);
          fragment.append(word);
          at = end;
        }
        fragment.append(source.slice(at));
        node.replaceWith(fragment);
      }
    }
  }
  function position() {
    if (!popup || !anchor?.isConnected) return;
    const r = anchor.getBoundingClientRect(), box = popup.getBoundingClientRect();
    popup.style.left = Math.max(8, Math.min(innerWidth - box.width - 8, r.left)) + "px";
    popup.style.top = Math.max(8, Math.min(innerHeight - box.height - 8,
      r.bottom + 8 + box.height <= innerHeight ? r.bottom + 8 : r.top - box.height - 8)) + "px";
  }
  function open(button) {
    close();
    const w = byId.get(button.dataset.lensWord);
    anchor = button;
    const card = document.createElement("aside");
    popup = card;
    card.className = "lens-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", w.term + " 词卡");
    const saved = savedPaperWord(w);
    const highlight = button.closest("mark[data-exam-note]");
    card.innerHTML = `<div class="lens-head"><span>随文词卡</span><button aria-label="关闭词卡" data-lens-close>${icon("close",16)}</button></div>
      <h3 lang="en">${esc(w.term)}</h3><p><i>${esc(wordPartOfSpeech(w))}</i> ${esc(w.gloss)}</p>
      <blockquote lang="en">${esc(w.collocation || w.example)}</blockquote><small data-lens-count>正在读取真题频次…</small>
      <div class="lens-actions"><button type="button" class="pill" data-lens-play>${icon("headphones",15)} 朗读</button>
      <button type="button" class="pill" data-lens-save ${saved ? "disabled" : ""}>${saved ? "已收复习本" : "加入复习本"}</button>
      ${highlight ? '<button type="button" class="pill" data-lens-highlight>编辑高亮</button>' : ""}</div>
      <a class="miniAction" href="#/words/card/${esc(w.id)}">去单词模块精练 →</a><small role="status"></small>`;
    document.body.append(card);
    position();
    card.querySelector("[data-lens-close]").focus({preventScroll:true});
    void loadExamWordIndex().then(idx => {
      if (popup !== card) return;
      card.querySelector("[data-lens-count]").textContent = idx ? "真题出现 " + (idx.words[w.id]?.examCount || 0) + " 次" : "真题频次暂时无法读取";
      position();
    });
    card.onclick = async e => {
      if (e.target.closest("[data-lens-close]")) close(true);
      if (e.target.closest("[data-lens-highlight]")) {
        close();
        highlight.click();
        return;
      }
      if (e.target.closest("[data-lens-save]")) {
        savePaperWord(w,paperKey,title);
        const save = card.querySelector("[data-lens-save]");
        save.textContent = "已收复习本";
        save.disabled = true;
      }
      if (e.target.closest("[data-lens-play]")) {
        silence();
        const ticket = playTicket;
        try {
          beforePlay?.();
          const url = await drawerAudioUrl(w);
          if (playTicket !== ticket) return;
          audio = new Audio(url);
          await audio.play();
        } catch {
          if (playTicket === ticket) card.querySelector("[role=status]").textContent = "发音暂时无法播放";
        }
      }
    };
  }
  root.addEventListener("click", e => {
    if (e.target.closest("[data-vocab-lens]")) { enabled = !enabled; refresh(); return; }
    const button = e.target.closest("[data-lens-word]");
    if (button && !window.getSelection()?.toString()) { e.stopPropagation(); open(button); }
  }, { ...events, capture:true });
  document.addEventListener("pointerdown", e => {
    if (popup && !popup.contains(e.target) && !e.target.closest("[data-lens-word]")) close();
  }, events);
  document.addEventListener("keydown", e => { if (popup && e.key === "Escape") close(true); }, events);
  window.addEventListener("scroll", position, { ...events, capture:true, passive:true });
  window.addEventListener("resize", position, events);
  const dispose = () => { close(); abort.abort(); };
  dispose.refresh = refresh;
  return dispose;
}
