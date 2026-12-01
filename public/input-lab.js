import { listeningSets, ieltsListeningCount, tedListeningCount } from "./input-listening.js";
import { lexisModules } from "./input-lexis.js";
import {
  getState,
  saveAttempt,
  saveReview,
  saveDraft,
  getDraft,
} from "./sync.js";
import { esc } from "./icons.js";
import { mountDictation } from "./input-dictation.js";
import { canonicalInputUnit, setIndex } from "./input-routes.js";
import { mountTedListeningPlayer } from "./ted-listening-player.js";
import { mountExamVocabDrawer } from "./exam-vocab-drawer.js";
import { renderStudyLinks } from "./study-links.js";

const isAudio = (mode) => mode === "listening";
const button = (id, text, primary = false) =>
  '<button type="button" class="il-btn ' +
  (primary ? "il-primary" : "") +
  '" data-do="' +
  id +
  '">' +
  esc(text) +
  "</button>";
const norm = (x) =>
  String(x ?? "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/[.,;:!?]+$/, "")
    .replace(/\s+/g, " ");
const stamp = () => new Date().toISOString();
const duration = (s) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
export function gradeInput(q, submitted) {
  const answer = norm(submitted);
  if (!answer) return false;
  if (q.limit && answer.split(" ").length > q.limit) return false;
  return [q.answer, ...(q.alternatives || [])].some((v) => norm(v) === answer);
}
export function lexicalQuestions(module, offset = 0) {
  return module.terms.map((t, i) => {
    switch ((i + offset) % 3) {
      case 0: {
        const a = module.terms[(i + 3) % 10],
          b = module.terms[(i + 7) % 10],
          opts = [a.term, b.term];
        opts.splice((i + 1) % 3, 0, t.term);
        return {
          kind: "choice",
          name: "释义改写",
          prompt: t.definition,
          options: opts,
          answer: t.term,
          word: t,
        };
      }
      case 1:
        return {
          kind: "gap",
          name: "词形与搭配",
          prompt: t.gap,
          clue: "词根提示 · " + t.stem,
          answer: t.answer,
          word: t,
        };
      default:
        return {
          kind: "gap",
          name: "闭卷提取",
          prompt: "写出本单元中表达「" + t.gloss + "」的英文词或搭配。",
          clue: "语境 · " + t.gap,
          answer: t.answer,
          word: t,
        };
    }
  });
}
function ensureCSS() {
  if (!document.querySelector("link[data-input-lab]")) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/input-lab.css";
    link.dataset.inputLab = "1";
    document.head.append(link);
  }
}
function dueDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}
const radio = (q, i, value, readonly) =>
  '<div class="il-options' + (q.plan ? " il-map-options" : "") + '">' +
  q.options
    .map(
      (opt, j) =>
        '<label><input type="radio" name="input-' +
        i +
        '" data-answer="' +
        i +
        '" value="' +
        esc(opt) +
        '" ' +
        (value === opt ? "checked " : "") +
        (readonly ? "disabled" : "") +
        "><span>" +
        (q.plan ? "" : "<b>" + String.fromCharCode(65 + j) + "</b> ") +
        esc(opt) +
        "</span></label>",
    )
    .join("") +
  "</div>";
function planDiagram(plan, expanded) {
  const grid = plan.rows.map((row) => {
    const cells = row.map((cell) => "<td>" + esc(cell) + "</td>").join("");
    return "<tr>" + cells + "</tr>";
  }).join("");
  return (
    '<details class="il-plan"' + (expanded ? " open" : "") + ">" +
    '<summary>场馆平面图</summary><table lang="en"><caption>' +
    esc(plan.title) + " · North ↑</caption><tbody>" + grid +
    "</tbody></table></details>"
  );
}
function describe(q, i, value, results, mode, showPlan) {
  const grade = gradeInput(q, value);
  const type =
    q.name ||
    {
      gap: "笔记填空",
      choice: "单项选择",
      match: "匹配陈述",
      map: "平面图标注 · 选出地点对应的字母",
    }[q.kind];
  return (
    '<section class="il-q" data-q="' +
    i +
    '"><div class="il-index">' +
    String(i + 1).padStart(2, "0") +
    '</div><div class="il-question"><small>' +
    esc(type) +
    (q.numberOnly ? " · WRITE A NUMBER" : q.wordOrNumber ? " · ONE WORD OR A NUMBER" : q.limit
              ? " · NO MORE THAN " + ["", "ONE WORD", "TWO WORDS", "THREE WORDS"][q.limit]
      : "") +
    "</small><h3>" +
    esc(q.prompt) +
    "</h3>" +
    (q.clue ? '<p class="il-clue">' + esc(q.clue) + "</p>" : "") +
    (q.plan ? planDiagram(q.plan, showPlan) : "") +
    (q.options
      ? radio(q, i, value, results)
      : '<input class="il-answer" lang="en" data-answer="' +
        i +
        '" aria-label="第 ' +
        (i + 1) +
        ' 题答案" placeholder="Type your answer" autocomplete="off" spellcheck="false" maxlength="240" value="' +
        esc(value || "") +
        '" ' +
        (results ? "readonly" : "") +
        ">") +
    (results
      ? '<div class="il-feedback ' +
        (grade ? "il-correct" : "il-missed") +
        '"><b>' +
        (grade ? "✓ 答对" : "需要复习") +
        "</b> · " +
        esc(q.answer) +
        "<p>" +
        esc(q.explanation || q.word?.nuance || "") +
        "</p>" +
        (isAudio(mode)
          ? '<button type="button" class="il-inline" data-evidence="' +
            i +
            '">▶ 重听原句，查看依据</button><div data-excerpt="' +
            i +
            '"></div>'
          : '<p lang="en">' + esc(q.word.example) + "</p>") +
        "</div>"
      : "") +
    "</div></section>"
  );
}
function essayPrompt(module) {
  return (
    '<div class="il-writing"><h3>迁移到自己的表达</h3><p>' +
    esc(module.transfer) +
    " 至少用两个本单元表达，写 2–3 句英文。</p></div>"
  );
}
function activeRecords(mode, idx) {
  return Object.entries(getState().attempts || {})
    .filter(([, a]) => a.labMode === mode && a.labIndex === idx)
    .sort((a, b) =>
      String(b[1].updatedAt).localeCompare(String(a[1].updatedAt)),
    );
}
let marksPromise;
function marks() {
  return (marksPromise ||= fetch("/input-audio/marks.json")
    .then((r) => {
      if (!r.ok) throw Error("timing unavailable");
      return r.json();
    })
    .catch((e) => {
      marksPromise = null;
      throw e;
    }));
}
export function mountInputLab(
  container,
  { mode = "listening", week, set, question, attemptKey, onNavigate, study = false } = {},
) {
  ensureCSS();
  if (mode === "dictation")
    return mountDictation(container, {
      week: week ?? set,
      question,
      attemptKey,
      onNavigate,
    });
  const audioMode = isAudio(mode),
    library = audioMode ? listeningSets : lexisModules;
  const routeUnit = week ?? set,
    routeWeek = Number(routeUnit) || undefined,
    labRoute = mode + "/" + (routeWeek ?? routeUnit),
    idx = setIndex(mode, set ?? week, library.length);
  let key = null,
    run = null,
    questions = [],
    audio = null,
    releaseAt = 0,
    segmentTimer = null,
    playing = false,
    stopped = false,
    playingPending = false;
  let partFilter = audioMode && routeUnit === "ted" ? "ted" : 0;
  let studying = false, tedPlayer = null, stopVocab;
  let clipPromise = null,
    clipURL = null;
  const query = (s) => container.querySelector(s);
  const path = (cut) =>
    onNavigate ? onNavigate(cut) : (location.hash = "#" + cut);
  const packageAt = () => library[idx];
  function transcriptLink(unit) {
    const route = "#/transcript/listening/" + esc(unit);
    return `<div class="il-transcript-links"><a class="il-inline il-open-transcript" data-open-transcript href="${route}">打开听力原文复盘页 →</a>
      <a class="il-inline" data-open-blind href="${route}/blind">去精听盲听 →</a></div>`;
  }
  function stopMedia() {
    releaseAt++;
    clearTimeout(segmentTimer);
    if (audio) {
      audio.pause();
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      audio.ontimeupdate = null;
      audio = null;
    }
    playing = false;
    playingPending = false;
  }
  function persist(patch) {
    if (!run || !key) return;
    run = saveAttempt(key, { ...run, ...patch });
  }
  function getQuestions() {
    questions = audioMode
      ? packageAt().questions
      : lexicalQuestions(packageAt(), run?.offset || 0);
  }
  function fresh() {
    studying = false;
    stopMedia();
    const id = crypto.randomUUID(),
      prior = activeRecords(mode, idx);
    key = "input:" + mode + ":" + idx + ":" + id;
    run = {
      labArea: mode,
      labMode: mode,
      labIndex: idx,
      ...(routeWeek ? { labWeek: routeWeek } : {}),
      labRoute,
      labTitle: packageAt().title,
      startedAt: stamp(),
      labAnswers: {},
      completed: false,
      elapsedSeconds: 0,
      position: 0,
      heard: false,
      offset: prior.filter(([, r]) => r.completed).length % 3,
    };
    getQuestions();
    persist({});
    draw();
  }
  function open() {
    stopMedia();
    const runs = activeRecords(mode, idx).filter(([, r]) => r.labRoute === labRoute);
    const latest = runs.find(([k]) => k === attemptKey) || runs[0];
    if (latest) {
      [key, run] = latest;
      getQuestions();
    } else {
      key = null;
      run = null;
      getQuestions();
    }
    // An ongoing blind test still needs an explicit choice before revealing its transcript.
    studying = Boolean(study && packageAt().ted && (!run || run.completed || run.consultedTranscript));
    draw();
    if (
      Number.isInteger(question) &&
      question >= 0 &&
      question < questions.length &&
      run?.completed
    ) {
      const item = query('[data-q="' + question + '"]');
      if (item) {
        item.tabIndex = -1;
        item.focus({ preventScroll: true });
        item.scrollIntoView({ block: "center" });
      }
    }
  }
  function head(title, kicker, subtitle) {
    return (
      '<header class="il-header"><span class="il-kicker">' +
      esc(kicker) +
      "</span><h1>" +
      esc(title) +
      "</h1>" +
      (subtitle ? "<p>" + esc(subtitle) + "</p>" : "") +
      "</header>"
    );
  }
  function sources() {
    return audioMode
      ? '<footer class="il-notes">本站原创仿题，使用英语合成录音练习 IELTS Listening 的题型与答词限制。<a href="https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test" target="_blank" rel="noreferrer">对照官方样题 ↗</a> · <a href="/input-audio/CREDITS.md" target="_blank" rel="noreferrer">录音来源 ↗</a></footer>'
      : '<footer class="il-notes">本区面向 Band 7 备考者，练习搭配精度、改写和主动运用。词汇测验不折算雅思分数。<a href="https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail" target="_blank" rel="noreferrer">官方评分说明 ↗</a></footer>';
  }
  function partFilters() {
    return '<div class="il-daybar" role="group" aria-label="按听力栏目筛选">' +
      [0, 1, 2, 3, 4, "ted"].map((part) => {
        const selected = part === partFilter;
        return '<button type="button" class="il-btn' + (selected ? ' il-primary' : '') +
          '" data-part="' + part + '" aria-pressed="' + selected + '">' +
          (part === "ted" ? "TED 演讲精听" : part ? "Part " + part : "全部") + "</button>";
      }).join("") + "</div>";
  }
  function list() {
    return (
      head(
        audioMode ? "雅思听力精练" : "学术词汇精练",
        audioMode ? "LISTENING PRACTICE" : "ACADEMIC LEXIS",
        audioMode
          ? `${ieltsListeningCount} 套 IELTS 练习与 ${tedListeningCount} 场 TED 精听，共 ${library.length} 段录音。第一遍只听一次，交卷后可逐题重听。`
          : "从英文改写认词，到无选项补全和写作运用。每次重练会轮换提取方式。",
      ) +
      (audioMode ? partFilters() : "") +
      '<div class="il-grid">' +
      library
        .map((s, n) => {
          if (partFilter && s.part !== partFilter) return "";
          const r = activeRecords(mode, n)[0]?.[1];
          return (
            (audioMode ? '<article class="il-listening-card">' : '') + '<button class="il-tile" type="button" data-set="' +
            n +
            '"><span class="il-kicker">' +
            (s.ted ? 'TED 演讲精听 <span class="il-ted-level">' + esc(s.ted.level) + '</span>' : audioMode ? "PART " + s.part : "主题 " + (n + 1)) +
            "</span><h2>" +
            esc(s.title) +
            "</h2>" + (s.ted ? '<small class="il-ted-title" lang="en">' + esc(s.ted.talkTitle) + "</small>" : "") + "<p>" +
            esc(s.subtitle || s.focus) +
            "</p><span>" +
            (audioMode ? s.minutes + " 分钟 · " + s.questions.length + " 题 · " : "") +
            (r?.completed
              ? "查看上次练习"
              : r
                ? "继续未完成练习"
                : audioMode
                  ? "开始精听"
                  : "10 个核心表达") +
            " →</span></button>" +
            (audioMode ? transcriptLink(r?.labRoute?.split("/")[1] || canonicalInputUnit(mode, n)) + "</article>" : "")
          );
        })
        .join("") +
      "</div>" +
      sources()
    );
  }
  function termDeck(s) {
    return (
      '<details class="il-deck"><summary>学习本组表达 · 词义、搭配和原创例句</summary>' +
      s.terms
        .map(
          (t) =>
            "<article><b>" +
            esc(t.term) +
            "</b> · " +
            esc(t.gloss) +
            "<p>" +
            esc(t.nuance) +
            '</p><p lang="en">' +
            esc(t.example) +
            "</p></article>",
        )
        .join("") +
      '</details><a class="il-inline" href="#/dictation/' + (27 + idx) + '">听写本组搭配 →</a>'
    );
  }
  function textTranscript(s) {
    return (
      '<details class="il-deck"><summary>完整录音文本</summary>' +
      s.turns
        .map(
          ([speaker, text]) =>
            "<article><b>" +
            esc(speaker) +
            '</b><p lang="en">' +
            esc(text) +
            "</p></article>",
        )
        .join("") +
      "</details>"
    );
  }
  function tedInfo(ted) {
    return '<aside class="il-ted-info"><span class="il-ted-level">' + esc(ted.level) +
      '</span><div><strong lang="en">' + esc(ted.talkTitle) + '</strong><p>' + esc(ted.speaker) +
      ' · ' + esc(ted.topic) + '</p><p>根据 TED 演讲的核心观点编写，配有双语精读文稿与逐段同步朗读音频。</p>' +
      '<a href="' + esc(ted.watchUrl) + '" target="_blank" rel="noopener noreferrer">去 TED.com 看原版视频 ↗</a></div></aside>';
  }
  function mountPlayer(s) {
    tedPlayer = mountTedListeningPlayer(query("[data-ted-player-host]"), s, labRoute);
  }
  function draw() {
    if (stopped) return;
    stopVocab?.();
    drawPage();
    if (audioMode && idx !== null) {
      const unit = canonicalInputUnit(mode, idx);
      query(".il-main").insertAdjacentHTML("beforeend", renderStudyLinks({
        page: "listening", paperKey: "listening/" + unit, unit: routeUnit, text: packageAt().title + " " + (packageAt().ted?.topic || packageAt().subtitle || ""),
      }));
      stopVocab = mountExamVocabDrawer(query("[data-vocab-host]"), {
        paperKey: "listening/" + canonicalInputUnit(mode, idx),
        title: packageAt().title, isSubmitted: run?.completed, beforePlay: suspend,
      });
    }
  }
  function drawPage() {
    tedPlayer?.();
    tedPlayer = null;
    if (idx === null) {
      container.innerHTML = '<main class="il-main">' + list() + "</main>";
      return;
    }
    const s = packageAt();
    const home =
      '<button type="button" class="il-inline" data-do="catalog">← ' +
      (audioMode ? "全部听力练习" : "全部词汇主题") +
      "</button>";
    const heading = head(
      s.title,
      audioMode
        ? s.ted ? "TED LISTENING / 演讲精听" : "IELTS LISTENING / PART " + s.part
        : "ACADEMIC LEXIS / " + String(idx + 1).padStart(2, "0"),
      s.ted ? "" : s.subtitle || s.focus,
    ) + (audioMode ? transcriptLink(routeUnit) + '<div data-vocab-host></div>' : "");
    const info = s.ted ? tedInfo(s.ted) : "";
    if (s.ted && studying) {
      container.innerHTML = '<main class="il-main">' + home + heading + info +
        '<div class="il-daybar">' + button("leave-study", run ? "返回本轮自测" : "返回练习准备页") +
        '</div><div data-ted-player-host></div></main>';
      mountPlayer(s);
      return;
    }
    if (!run) {
      container.innerHTML =
        '<main class="il-main">' +
        home +
        heading +
        info +
        '<div class="il-intro"><b>' +
        (audioMode ? s.questions.length + " 道听力题 · 约 " + s.minutes + " 分钟" : "10 项闭卷提取 + 英文输出") +
        "</b><p>" +
        (audioMode
          ? "先阅读问题，再开始录音。考试模式可暂停，不能回拖或重听。提交后可反复听原句。"
          : "可先浏览词义和例句。开始后收起资料，完成选择、词形补全和主动回忆。") +
        "</p>" +
        button("start", "开始练习", true) +
        (s.ted ? button("study", "直接精听研读") : "") +
        "</div>" +
        (!audioMode ? termDeck(s) : "") +
        sources() +
        "</main>";
      return;
    }
    const finished = !!run.completed;
    const nDone = Object.values(run.labAnswers || {}).filter((v) =>
      String(v || "").trim(),
    ).length;
    const score = questions.filter((q, i) =>
      gradeInput(q, run.labAnswers[i]),
    ).length;
    const examBar = audioMode
      ? '<div class="il-audio"><div><b>' +
        esc(finished ? "听力复盘" : run.consultedTranscript ? "研读后自测 · 1×" : "考试模式 · 1×") +
        "</b><p data-clock>" +
        duration(run.position || 0) +
        (run.heard ? " · 本轮听完" : "") +
        "</p></div>" +
        (finished
          ? button("listen", "▶ 重听整段")
          : run.heard
            ? "<span>已播放一次</span>"
            : button(
                "listen",
                (run.position || 0) > 0 ? "▶ 继续播放" : "▶ 开始播放",
                true,
              )) +
        "</div>"
      : "";
    const writing = audioMode
      ? ""
      : essayPrompt(s) +
        '<textarea class="il-answer" data-writing rows="4" maxlength="4500" placeholder="Write your own response…" ' +
        (finished ? "readonly" : "") +
        ">" +
        esc(getDraft(key + ":output") ?? run.writing ?? "") +
        "</textarea>" +
        (finished
          ? '<small class="il-clue">已保存书面样本。可对照参考句检查搭配和语气。</small><details class="il-deck"><summary>一份原创示范 · 检查两个搭配怎样服务于论证</summary><p lang="en">' +
            esc(s.productionExample) +
            "</p></details>"
          : "");
    container.innerHTML =
      '<main class="il-main">' +
      home +
      heading +
      info +
      (finished
        ? '<section class="il-result"><div><b>' +
          score +
          " / 10</b><p>" + (run.consultedTranscript ? "查看精听稿后的自测成绩" : "本次客观题首次作答") + "</p></div>" +
          (s.ted ? button("review-answers", "查看逐题解析 ↓") : "") +
          button("again", "新开一轮练习") +
          "</section>"
        : "") +
      (finished && s.ted ? '<div data-ted-player-host></div>' : examBar) +
      (!finished && s.ted ? button("study", run.consultedTranscript ? "打开精听文案" : "转为精听研读自测（保留答案）") : "") +
      '<p class="il-count" data-count>' +
      nDone +
      " / " +
      questions.length +
      " 已填写</p>" +
      questions
        .map((q, i) => describe(q, i, run.labAnswers[i], finished, mode, q.plan !== questions[i - 1]?.plan))
        .join("") +
      writing +
      '<p class="il-message" data-status role="status"></p>' +
      (!finished
        ? button("submit", "提交并查看解析", true)
        : audioMode
          ? s.ted ? "" : textTranscript(s)
          : termDeck(s)) +
      sources() +
      "</main>";
    if (finished && s.ted) mountPlayer(s);
  }
  function status(note) {
    const el = query("[data-status]");
    if (el) el.textContent = note;
  }
  function audioButtons() {
    const ctrl = query('[data-do="listen"]');
    if (ctrl)
      ctrl.textContent = playing
        ? "Ⅱ 暂停"
        : run?.completed
          ? "▶ 重听整段"
          : "▶ 继续播放";
  }
  async function startAudio(offset = 0, end = null) {
    stopMedia();
    const token = releaseAt;
    playingPending = true;
    // A local blob remains seekable when an HTTP host does not implement byte ranges.
    if (!clipPromise)
      clipPromise = fetch(packageAt().audioUrl || "/input-audio/" + packageAt().id + ".mp3")
        .then(async (r) => {
          if (!r.ok) throw Error("missing audio");
          const blob = await r.blob();
          if (stopped) throw Error("disposed");
          clipURL = URL.createObjectURL(blob);
          return clipURL;
        })
        .catch((error) => {
          clipPromise = null;
          throw error;
        });
    let src;
    try {
      src = await clipPromise;
    } catch {
      playingPending = false;
      status("录音未能载入。请检查网络后重试。");
      return;
    }
    if (token !== releaseAt || stopped) return;
    const el = new Audio(src);
    audio = el;
    playingPending = true;
    el.preload = "auto";
    el.playbackRate = 1;
    const fail = () => {
      if (token !== releaseAt || stopped) return;
      playingPending = false;
      playing = false;
      status("音频未能播放。请检查网络后点击重试；本次作答已保留。");
      audioButtons();
    };
    el.onerror = fail;
    el.addEventListener(
      "loadedmetadata",
      () => {
        if (token === releaseAt)
          el.currentTime = Math.max(
            0,
            Math.min(
              offset,
              Number.isFinite(el.duration) ? el.duration - 0.1 : offset,
            ),
          );
      },
      { once: true },
    );
    // A timeupdate can arrive a quarter-second into the next turn. Schedule the
    // evidence cutoff from the media clock and recheck it in case playback stalls.
    function stopAtBoundary() {
      if (token !== releaseAt || end == null || el.ended) return;
      clearTimeout(segmentTimer);
      const remaining = Math.min(el.duration, end) - el.currentTime;
      if (remaining > 0.01) {
        segmentTimer = setTimeout(stopAtBoundary, Math.max(10, remaining * 1000));
      } else {
        stopMedia();
        audioButtons();
      }
    }
    if (end != null) el.onplaying = stopAtBoundary;
    let lastSave = offset;
    el.ontimeupdate = () => {
      if (stopped || token !== releaseAt) return;
      const t = el.currentTime;
      const clock = query("[data-clock]");
      if (clock)
        clock.textContent =
          duration(t) +
          " / " +
          (Number.isFinite(el.duration) ? duration(el.duration) : "…");
      if (!run.completed && t - lastSave >= 2) {
        lastSave = t;
        persist({ position: t });
      }
      if (end != null && t >= end) stopAtBoundary();
    };
    el.onended = () => {
      if (token !== releaseAt || stopped) return;
      clearTimeout(segmentTimer);
      playing = false;
      playingPending = false;
      if (!run.completed) {
        persist({ position: el.duration, heard: true });
        draw();
      } else audioButtons();
    };
    el.play()
      .then(() => {
        if (token === releaseAt) {
          playing = true;
          playingPending = false;
          audioButtons();
          status("");
        }
      })
      .catch(fail);
  }
  async function evidence(i) {
    if (!run?.completed || !audioMode) return;
    stopMedia();
    audioButtons();
    const s = packageAt(),
      q = questions[i],
      pair = s.turns[q.turn],
      target = query('[data-excerpt="' + i + '"]');
    if (target)
      target.innerHTML =
        "<blockquote><b>" +
        esc(pair[0]) +
        '</b><p lang="en">' +
        esc(pair[1]) +
        "</p></blockquote>";
    if (s.ted && tedPlayer) {
      await tedPlayer.playTurn(q.turn);
      return;
    }
    const token = releaseAt;
    try {
      const data = (await marks())[s.id];
      if (!stopped && token === releaseAt)
        startAudio(data.marks[q.turn], data.marks[q.turn + 1] ?? data.duration);
    } catch {
      status("原句文本已显示。音频定位暂时不可用，可重听整段。");
    }
  }
  function finish() {
    const missing = questions.findIndex(
      (_, i) => !String(run.labAnswers[i] || "").trim(),
    );
    if (missing >= 0) {
      status("第 " + (missing + 1) + " 题还没有作答。");
      query('[data-answer="' + missing + '"]')?.focus();
      return;
    }
    if (audioMode && !run.heard) {
      status("请先完成本轮录音，再提交答案。");
      query('[data-do="listen"]')?.focus();
      return;
    }
    const written = audioMode ? "" : (getDraft(key + ":output") || "").trim();
    if (!audioMode && !/[a-z]/i.test(written)) {
      status("请写下自己的英文表达，再提交本组练习。");
      query("[data-writing]")?.focus();
      return;
    }
    stopMedia();
    const score = questions.filter((q, i) =>
      gradeInput(q, run.labAnswers[i]),
    ).length;
    persist({
      completed: true,
      completedAt: stamp(),
      correct: score,
      graded: 10,
      total: 10,
      writing: written,
    });
    if (audioMode)
      questions.forEach((q, i) => {
        const value = run.labAnswers[i];
        if (gradeInput(q, value)) return;
        const category =
          q.limit && norm(value).split(" ").length > q.limit
            ? "答词超限"
            : q.kind === "gap"
              ? "听力笔记填空"
              : { match: "听力信息匹配", map: "听力地图定位" }[q.kind] || "听力选择与干扰项";
        saveReview("input-listen:" + packageAt().id + ":" + i, {
          labRoute: run.labRoute,
          labQuestion: i,
          labAttempt: key,
          labTitle: run.labTitle,
          category,
          word: packageAt().title + " · 第 " + (i + 1) + " 题",
          meaning:
            "你的答案：" +
            value +
            "。正确答案：" +
            q.answer +
            "。" +
            q.explanation,
          example: packageAt().turns[q.turn][1],
          blockId: "exam",
          tiers: { 掌握: "learning" },
          due: dueDate(1),
          problem: {
            kind: "choice",
            prompt: q.plan
              ? q.prompt + " (North ↑) · " + q.plan.rows.map((row) => row.join(" | ")).join(" / ")
              : q.prompt,
            explanation: q.explanation,
            options: q.options || [q.answer, value],
            answer: q.options ? q.options.indexOf(q.answer) : 0,
          },
        });
      });
    if (!audioMode)
      questions.forEach((q, i) => {
        const t = q.word,
          correct = gradeInput(q, run.labAnswers[i]),
          id = "input-lexis:" + t.term;
        const prev = getState().review[id] || {},
          streak = correct ? Math.min(5, (prev.streak || 0) + 1) : 0;
        saveReview(id, {
          word: t.term,
          meaning: t.gloss,
          example: t.example,
          blockId: "vocab",
          streak,
          tiers: {
            ...prev.tiers,
            看得懂: correct ? "practised" : "learning",
            用得出: prev.tiers?.["用得出"] || "learning",
          },
          due: dueDate(correct ? [1, 2, 4, 8, 15, 30][streak] : 1),
          labTitle: packageAt().title,
          ...(!correct
            ? {
                category: q.name,
                labRoute: run.labRoute,
                labQuestion: i,
                labAttempt: key,
              }
            : {}),
        });
      });
    draw();
    container.scrollIntoView({ block: "start" });
  }
  function answer(e) {
    if (!run || run.completed) return;
    const el = e.target;
    if (el.matches("[data-writing]")) {
      saveDraft(key + ":output", el.value);
      return;
    }
    if (!el.matches("[data-answer]")) return;
    const i = Number(el.dataset.answer);
    persist({ labAnswers: { ...run.labAnswers, [i]: el.value } });
    const n = Object.values(run.labAnswers).filter((v) =>
        String(v || "").trim(),
      ).length,
      c = query("[data-count]");
    if (c) c.textContent = n + " / " + questions.length + " 已填写";
  }
  function click(e) {
    const transcript = e.target.closest('a[href^="#/transcript/listening/"]');
    if (transcript) {
      const unit = transcript.hash.split("/")[3];
      const entry = idx === null
        ? activeRecords(mode, setIndex(mode, unit, library.length))[0]
        : [key, run];
      const attempt = entry?.[1];
      if (attempt && !attempt.completed && !attempt.consultedTranscript) {
        if (!window.confirm("本轮盲听还未交卷。查看原文后将记为研读后自测，继续查看吗？")) {
          e.preventDefault();
          return;
        }
        if (idx === null) saveAttempt(entry[0], { consultedTranscript: true });
        else persist({ consultedTranscript: true });
      }
      return;
    }
    const b = e.target.closest("button");
    if (!b || !container.contains(b)) return;
    if (b.dataset.part !== undefined) {
      partFilter = b.dataset.part === "ted" ? "ted" : Number(b.dataset.part);
      draw();
      query('[data-part="' + partFilter + '"]')?.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.set !== undefined) {
      const index = Number(b.dataset.set),
        recent = activeRecords(mode, index)[0]?.[1],
        unit = canonicalInputUnit(mode, index);
      path("/" + (recent?.labRoute || mode + "/" + unit));
      return;
    }
    if (b.dataset.evidence !== undefined) {
      void evidence(Number(b.dataset.evidence));
      return;
    }
    switch (b.dataset.do) {
      case "review-answers": {
        const first = query("[data-q]");
        if (first) {
          first.tabIndex = -1;
          first.focus();
        }
        break;
      }
      case "study":
        if (!packageAt()?.ted) return;
        suspend();
        if (run && !run.completed) persist({ consultedTranscript: true });
        studying = true;
        draw();
        break;
      case "leave-study":
        studying = false;
        draw();
        break;
      case "catalog":
        path("/" + mode);
        break;
      case "start":
      case "again":
        fresh();
        break;
      case "submit":
        finish();
        break;
      case "listen":
        if (playingPending) return;
        if (playing) {
          if (!run.completed)
            persist({ position: audio?.currentTime || run.position });
          stopMedia();
          audioButtons();
          break;
        }
        if (!run.completed && run.heard) return;
        startAudio(run.completed ? 0 : run.position || 0);
        break;
    }
  }
  function suspend() {
    tedPlayer?.pause();
    if (audio && run && !run.completed)
      persist({ position: audio.currentTime || run.position });
    stopMedia();
    audioButtons();
  }
  container.addEventListener("input", answer);
  container.addEventListener("click", click);
  window.addEventListener("pagehide", suspend);
  if (idx === null) draw();
  else open();
  return () => {
    suspend();
    tedPlayer?.();
    stopped = true;
    stopVocab?.();
    if (clipURL) URL.revokeObjectURL(clipURL);
    container.removeEventListener("input", answer);
    container.removeEventListener("click", click);
    window.removeEventListener("pagehide", suspend);
  };
}
