import { bindTedStudyAudio } from "./ted-study-audio.js";
import { esc } from "./icons.js";
import { getState, saveReview } from "./sync.js";

export function tedReadingInfo({ ted }) {
  const publisher = new URL(ted.watchUrl).hostname === "www.ted.com" ? "TED.com" : "TEDx Talks";
  return `<section class="panel tedReadInfo" aria-label="原版 TED 演讲">
    <div class="tedReadByline"><span class="tedReadBadge">TED 深度精读</span>
      <span>${esc(ted.level)}</span><span>${esc(ted.topic)}</span></div>
    <h2 lang="en">${esc(ted.talkTitle)}</h2>
    <p>${esc(ted.zhTitle)} · <span lang="en">${esc(ted.speaker)}</span></p>
    <p class="tedReadCredit">基于真实 TED 演讲核心观点与结构编创的精读训练版，配有本地合成朗读。</p>
    <a class="miniAction" href="${esc(ted.watchUrl)}" target="_blank" rel="noopener noreferrer">去 ${publisher} 看原版演讲 ↗</a>
    ${ted.sourceUrl ? `<a class="miniAction" href="${esc(ted.sourceUrl)}" target="_blank" rel="noopener noreferrer">TED 官方收录 ↗</a>` : ""}
  </section>`;
}

export function mountTedReadingStudy(container, set) {
  const { ted, paragraphs } = set;
  const reviewKey = (i) => `ted-reading-expression:${set.id}:${i}`;
  container.innerHTML = `${tedReadingInfo(set)}
    <section class="panel tedReadPlayer" aria-label="训练版听读">
      <h2>精读双语与听读</h2>
      <audio controls preload="metadata" data-reading-audio aria-label="训练版英文朗读"></audio>
      <div class="tedReadControls">
        <div role="group" aria-label="朗读速度">倍速
          ${[0.75, 1, 1.25].map((rate) => `<button class="pill" data-read-rate="${rate}" value="${rate}" aria-pressed="${rate === 1}">${rate === 1 ? "1.0" : rate}×</button>`).join("")}
        </div>
        <button class="pill" data-read-zh aria-pressed="true">中英对照</button>
        <button class="pill" data-read-loop aria-pressed="false" disabled>循环当前段</button>
      </div>
      <p class="tedReadStatus" role="status" data-read-status></p>
    </section>
    <div class="tedReadLayout">
      <article class="panel tedReadArticle" aria-label="训练版双语原文">
        <h2>训练版双语原文</h2>
        ${paragraphs.map(({ label, text }, i) => `<section class="tedReadParagraph" data-read-par="${i}">
          <button class="pill" data-read-seek="${i}" aria-label="从 ${esc(label)} 段播放" disabled>▶ ${esc(label)} 段</button>
          <p lang="en">${esc(text)}</p><p lang="zh-CN" data-read-translation>${esc(ted.zhParagraphs[i])}</p>
        </section>`).join("")}
      </article>
      <aside class="panel tedReadExpressions"><h2>核心表达</h2>
        <ul>${ted.keyExpressions.map(({ en, zh }, i) => {
          const saved = Boolean(getState().review[reviewKey(i)]);
          return `<li><strong lang="en">${esc(en)}</strong><p>${esc(zh)}</p>
            <button class="miniAction" data-read-save="${i}" ${saved ? "disabled" : ""}>${saved ? "已加入复习本" : "加入复习本"}</button></li>`;
        }).join("")}</ul>
      </aside>
    </div>`;
  const audio = container.querySelector("audio");
  const status = container.querySelector("[data-read-status]");
  const rows = [...container.querySelectorAll("[data-read-par]")];
  const abort = new AbortController();
  bindTedStudyAudio({
    audio, set, status, signal: abort.signal,
    segments: container.querySelectorAll("[data-read-seek]"),
    rates: container.querySelectorAll("[data-read-rate]"),
    loopButton: container.querySelector("[data-read-loop]"),
    highlight(current, previous) {
      rows[previous]?.removeAttribute("aria-current");
      rows[current].setAttribute("aria-current", "true");
    },
  });
  function click(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-read-zh")) {
      const visible = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(visible));
      for (const line of container.querySelectorAll("[data-read-translation]")) line.hidden = !visible;
    } else if (button.hasAttribute("data-read-save")) {
      const i = Number(button.dataset.readSave), expression = ted.keyExpressions[i];
      const sample = paragraphs.flatMap(p => p.text.split(/(?<=[.!?])\s+/))
        .find(line => line.toLowerCase().includes(expression.en.toLowerCase()));
      if (!getState().review[reviewKey(i)]) saveReview(reviewKey(i), {
        word: expression.en, meaning: expression.zh, category: "reading",
        example: sample || expression.en,
        labRoute: "reading/" + set.id + "/study", blockId: "vocab",
        savedExpression: true, due: new Date().toISOString(),
      });
      button.disabled = true;
      button.textContent = "已加入复习本";
    }
  }
  container.addEventListener("click", click, { signal: abort.signal });
  return () => abort.abort();
}
