import { esc } from "./icons.js";
import { getState, saveReview } from "./sync.js";
import { tedSentences } from "./ted-segments.js";
import { bindTedStudyAudio } from "./ted-study-audio.js";

const clock = (time) => Math.floor(time / 60) + ":" + String(Math.floor(time % 60)).padStart(2, "0");
const views = { bi: "双语对照", en: "仅看英文", blind: "盲听遮挡" };
export function mountTedListeningPlayer(host, set, labRoute = location.hash.slice(2).split("/").slice(0, 2).join("/")) {
  if (!document.querySelector("link[data-ted-listen-style]")) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/ted-listening-player.css";
    link.dataset.tedListenStyle = "";
    document.head.append(link);
  }
  const sentences = set.turns.map(([, en]) => tedSentences(en));
  const reviewKey = (i) => `ted-listening-expression:${set.id}:${i}`;
  host.innerHTML = `<section class="tedListenStudy" data-ted-mode="bi" aria-label="精听文案模式">
    <div class="tedListenControls panel">
      <h2>精听文案</h2>
      <audio hidden preload="auto" aria-label="训练版英语录音"></audio>
      <div class="tedListenTransport">
        <button class="il-btn il-primary" type="button" data-do="ted-play" disabled>▶ 播放</button>
        <span data-ted-clock>0:00</span>
        <div class="tedListenGroup" role="group" aria-label="精听速度">
          ${[0.75, 1, 1.25].map(rate => `<button class="pill" type="button" data-ted-rate="${rate}" value="${rate}" aria-pressed="${rate === 1}">${rate === 1 ? "1.0" : rate}×</button>`).join("")}
        </div>
      </div>
      <div class="tedListenToolbar">
        <div class="tedListenGroup" role="group" aria-label="逐字稿显示">
          ${Object.entries(views).map(([key, label]) => `<button class="pill" type="button" data-ted-view="${key}" aria-pressed="${key === "bi"}">${label}</button>`).join("")}
        </div>
        <button class="pill" type="button" data-do="loop" aria-pressed="false" disabled>单句循环</button>
      </div>
      <p data-ted-status role="status"></p>
    </div>
    <div class="tedListenColumns">
      <article class="panel tedListenTranscript" aria-label="可点播的精听文稿">
        <h3>训练版逐字稿</h3><p class="tedListenHint">点选任一句即可从该句播放。</p>
        ${sentences.map((lines, turn) => `<section data-ted-turn="${turn}" class="tedListenTurn">
          <h4>第 ${turn + 1} 段</h4>
          <p class="tedListenSentences">${lines.map((line, i) => `<button type="button" data-ted-sentence="${i}" title="播放第 ${turn + 1} 段第 ${i + 1} 句" disabled><span lang="en" data-ted-en>${esc(line)}</span><span data-ted-mask>第 ${i + 1} 句</span></button>`).join(" ")}</p>
          <p lang="zh-CN" data-ted-zh>${esc(set.zhTurns[turn])}</p>
        </section>`).join("")}
      </article>
      <aside class="panel tedListenNotes">
        <h3>演讲要点</h3><ul>${set.ted.takeaways.map(text => `<li>${esc(text)}</li>`).join("")}</ul>
        <h3>核心表达</h3>
        ${set.ted.vocab.map(({ term, gloss }, i) => {
          const saved = Boolean(getState().review[reviewKey(i)]);
          return `<div class="tedListenExpression"><strong lang="en">${esc(term)}</strong><p>${esc(gloss)}</p>
            <button class="il-inline" type="button" data-ted-save="${i}" ${saved ? "disabled" : ""}>${saved ? "已加入复习本" : "加入复习本"}</button></div>`;
        }).join("")}
      </aside>
    </div>
  </section>`;
  const panel = host.querySelector(".tedListenStudy");
  const abort = new AbortController(), { signal } = abort;
  const buttons = [...panel.querySelectorAll("[data-ted-sentence]")];
  const audio = panel.querySelector("audio");
  const playButton = panel.querySelector("[data-do=ted-play]");
  const time = panel.querySelector("[data-ted-clock]");
  const player = bindTedStudyAudio({
    audio, set, segments: buttons, rates: panel.querySelectorAll("[data-ted-rate]"),
    loopButton: panel.querySelector("[data-do=loop]"), status: panel.querySelector("[data-ted-status]"), signal,
    highlight(i, previous) {
      const old = buttons[previous], current = buttons[i];
      old?.removeAttribute("aria-current");
      old?.closest("[data-ted-turn]").removeAttribute("data-current");
      current.setAttribute("aria-current", "true");
      current.closest("[data-ted-turn]").setAttribute("data-current", "");
    },
  });
  function updateTransport() {
    playButton.disabled = !audio.readyState;
    playButton.textContent = audio.paused ? "▶ 播放" : "Ⅱ 暂停";
    time.textContent = clock(audio.currentTime) + " / " + clock(Number.isFinite(audio.duration) ? audio.duration : 0);
  }
  for (const event of ["loadedmetadata", "timeupdate", "playing", "pause", "ended"])
    audio.addEventListener(event, updateTransport, { signal });
  playButton.addEventListener("click", () => {
    if (audio.paused) player.play();
    else audio.pause();
  }, { signal });
  panel.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-ted-view")) {
      const view = button.dataset.tedView;
      panel.dataset.tedMode = view;
      for (const option of panel.querySelectorAll("[data-ted-view]"))
        option.setAttribute("aria-pressed", String(option.dataset.tedView === view));
    } else if (button.hasAttribute("data-ted-save")) {
      const i = Number(button.dataset.tedSave), { term, gloss } = set.ted.vocab[i];
      if (!getState().review[reviewKey(i)]) saveReview(reviewKey(i), {
        word: term, meaning: gloss,
        example: sentences.flat().find(line => line.toLowerCase().includes(term.toLowerCase())) || term,
        category: "listening", savedExpression: true, labRoute,
        blockId: "vocab", due: new Date().toISOString(),
      });
      button.disabled = true;
      button.textContent = "已加入复习本";
    }
  }, { signal });
  const dispose = () => abort.abort();
  dispose.pause = () => audio.pause();
  dispose.playTurn = (turn) => {
    if (!sentences[turn]) return;
    const first = buttons.indexOf(panel.querySelector(`[data-ted-turn="${turn}"] [data-ted-sentence]`));
    player.playRange(first, first + sentences[turn].length);
  };
  return dispose;
}
