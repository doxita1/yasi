import { materialCategories, units } from "./material-lessons.js";
import { esc } from "./icons.js";
import {
  getState,
  saveAttempt,
  saveDraft,
  getDraft,
  saveReview,
} from "./sync.js";
import { cleanAnswer } from "./mock-format.js";

const refs = [
  {
    title: "雅思语法",
    files: "「01.雅思语法（推荐）」内有 12 讲视频和《雅思基础语法配套课程讲义》。「07.书籍+资料」收录 Grammar in Use 系列和 Collins Grammar for IELTS。",
    practice: "先跟第 2 讲在简单句里找主语和谓语，再用第 11 讲拆长难句。到站内改写同一意思，遇到反复出错的结构再回 Grammar in Use 找相应单元。",
    links: [["accuracy", "练语法与改写"]],
  },
  {
    title: "雅思词汇",
    files: "「02.雅思词汇」有 11 个视频单元。「雅思词汇课程配套电子讲义」内有《雅思核心词表list》自测与答案、《雅思精准词汇讲义》和单元词汇 list。「07.书籍+资料」另有《570 个英语学术核心词汇（AWL）》。",
    practice: "先遮住答案做自测，把读得懂却拼不出的词圈出来。按单元查讲义、听写并核对词尾，再从 AWL 选一个同词族词写句子。",
    links: [["words", "查练核心词表"], ["dictation", "做词汇听写"]],
  },
  {
    title: "听力精听与语料库",
    files: "「07.书籍+资料」中的「4.王陆语料库pdf＋自动改错excel」含《剑18雅思王听力真题语料库》、听写模板和音频。「2.精选单词书」收录《179同替=〈剑桥雅思听力考点词真经〉》，「黑眼睛系列」有听力教程及录音。",
    practice: "先听王陆音频，用 Excel 核对拼写与复数。再从 179 同替摘一组“题干用词—录音用词”，用黑眼睛或站内整段练习听出改口后的最终答案。",
    links: [["dictation", "复练拼写"], ["listening", "做分段听力"]],
  },
  {
    title: "阅读真经与技巧",
    files: "「07.书籍+资料」的「1.刘洪波雅思真经必修八本书籍高清（重点）」含《雅思阅读真经总纲》《雅思阅读考点词真经》。「2.精选单词书」有《阅读考点词真经538》，教主阅读公开课第 1 次课配有 List of headings 策略课件和录音。",
    practice: "先看教主第 1 课，给每段写一句主旨，再按总纲做标题配对。对错题标出支持标题的句子，用 538 回查题干和原文的同义对应。",
    links: [["reading", "做限时阅读"]],
  },
  {
    title: "写作 · Simon 与顾家北",
    files: "「07.书籍+资料」的「Simon 写作视频+资料」含 Task 1、Task 2 和 Ideas_for_IELTS_topics_（simon）.pdf。「顾家北系列」内有《顾家北手把手教你雅思词伙 2.0版》和《顾家北手把手教你雅思写作剑11》。",
    practice: "先用 Simon 的 Task 2 题目写出自己的立场，再用 Ideas 核查分论点是否切题。展开一个具体例子，最后按顾家北词伙逐项检查动词和宾语，保存二稿。",
    links: [["writing", "进入写作训练"]],
  },
  {
    title: "口语场景与习语",
    files: "「07.书籍+资料」有《口语场景图文学习教科书》、「雅思口语备考」中的 Golden-Idioms-for-Speaking.pdf，以及「Collins 系列」中的 Speaking for IELTS。",
    practice: "先看一张场景图，限时描述一段亲历。挑一个适合这段经历的短语重说一次，再借 Collins 的题型练 Part 3，用理由和例子解释一个社会现象。",
    links: [["speaking", "练口语与追问"]],
  },
  {
    title: "剑雅真题 1–20、9 分达人与官方评分标准",
    files: "「05.剑雅真题（含视频讲解）」收录剑雅 1–20，A 类、G 类另有分目录，剑 19 有 A+G，剑 20 抢先版含四套题。另有真题精讲 PDF、新东方 4–18 视频解析和「9分达人系列」听说读写资料。「07.书籍+资料」下的「雅思官方文档」与「雅思考试答题卡」供评阅和誊写使用。",
    practice: "先按自己的考试类别选一套未做过的真题，配答题卡计时作答。交卷后看对应卷次的精讲或视频，用 9 分达人专项复练错题，再按 WritingT1、WritingT2 或 Speaking band descriptors 核查自己的输出。下一轮用站内模考记录变化。",
    links: [["mocks", "进入模拟考试"]],
  },
];
const keyFor = (u) => "material:" + u.id;

function mountCatalogue(el, attempts) {
  const buttons = ["全部", ...materialCategories].map(category =>
    `<button type="button" class="pill" data-material-category="${esc(category)}" aria-controls="material-grid">${esc(category)}</button>`
  );
  const guides = refs.map(({ title, files, practice, links }) => {
    const actions = links.map(([route, label]) =>
      `<a class="miniAction" href="#/${esc(route)}">${esc(label)} →</a>`
    );
    return `<details class="sourceItem"><summary>${esc(title)}</summary>
      <p>${esc(files)}</p><p>${esc(practice)}</p><div class="paperOptions">${actions.join("")}</div></details>`;
  });
  el.innerHTML = `<header class="pageHead"><div><span class="eyebrow">RESOURCE WORKSHOP</span><h1>资料精练</h1>
    <p>每组用一段原创情境练一个考点。核对客观题后，提交自己的改写，再与范文比较。</p></div></header>
    <div class="filters" role="group" aria-label="按科目筛选工作坊">${buttons.join("")}
      <span class="practiceStatus" role="status" data-material-count></span></div>
    <div id="material-grid" class="weeksGrid"></div>
    <section class="panel panelBody taskCard materialGuide"><h2 class="cardTitle">E:\\yasi 本地资料库联动指南</h2>
      <div class="sourceGrid">${guides.join("")}</div>
    </section>`;
  const filters = el.querySelector(".filters");
  function select(category) {
    const matches = category === "全部" ? units : units.filter(u => u.category === category);
    for (const button of filters.querySelectorAll("button")) {
      const active = button.dataset.materialCategory === category;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
    el.querySelector("#material-grid").innerHTML = matches.map(u => {
      const rec = attempts[keyFor(u)];
      const action = rec?.completed ? "查看订正" : rec ? "继续训练" : `${u.tasks.length} 道题 + 1 次改写`;
      return `<a class="panel paperCard" href="#/materials/${esc(u.id)}"><span class="roundNum">${esc(u.category)}</span>
        <h2>${esc(u.name)}</h2><p lang="en">${esc(u.words)}</p><b>${action} →</b></a>`;
    }).join("");
    el.querySelector("[data-material-count]").textContent = `${matches.length} 组工作坊`;
  }
  function filter(event) {
    const button = event.target.closest("[data-material-category]");
    if (button) select(button.dataset.materialCategory);
  }
  select("全部");
  filters.addEventListener("click", filter);
  return () => filters.removeEventListener("click", filter);
}

export function mountMaterials(el, { unit, question } = {}) {
  const u = units.find((x) => x.id === unit),
    state = getState();
  if (!u) return mountCatalogue(el, state.attempts);
  const key = keyFor(u),
    draft = key + ":rewrite",
    taskCount = u.tasks.length;
  let rec = state.attempts[key] || {},
    i = Math.max(0, Math.min(taskCount - 1, rec.itemIndex || 0)),
    message = "";
  if (/^q\d+$/.test(question || ""))
    i = Math.min(taskCount - 1, Math.max(0, Number(question.slice(1)) - 1));
  const save = (patch = {}) =>
    (rec = saveAttempt(key, {
      labArea: "materials",
      labTitle: u.name,
      labRoute: "materials/" + u.id,
      startedAt: rec.startedAt || new Date().toISOString(),
      ...patch,
    }));
  const words = (s) => String(s || "").match(/[a-z]+(?:['’\-][a-z]+)*/gi) || [];
  function render() {
    const [prompt, accept, why, opts] = u.tasks[i],
      record = rec.answers?.[i],
      checked = !!record?.submitted;
    const body = opts
      ? opts
          .split("|")
          .map(
            (o) =>
              '<label class="answerRadio"><input type="radio" name="mat" value="' +
              esc(o) +
              '" ' +
              (record?.text === o ? "checked " : "") +
              (checked ? "disabled" : "") +
              ">" +
              esc(o) +
              "</label>",
          )
          .join("")
      : '<label class="field">填写答案<input data-material-answer value="' +
        esc(record?.text || "") +
        '" ' +
        (checked ? "readonly" : "") +
        ' spellcheck="false" autocomplete="off"></label>';
    el.innerHTML =
      '<header class="pageHead"><div><a href="#/materials" class="miniAction">← 全部资料精练</a><h1>' +
      esc(u.name) +
      "</h1><p>" +
      esc(u.source) +
      '</p></div></header><div class="readSplit"><section class="panel panelBody"><span class="eyebrow">练习情境</span><p lang="en" class="materialPassage">' +
      esc(u.text) +
      '</p><p class="pageNote">考点词　' +
      esc(u.words) +
      '</p></section><section class="panel panelBody"><span class="roundNum">QUESTION ' +
      (i + 1) +
      ` / ${taskCount}</span><h2 class="cardTitle materialPrompt">` +
      esc(prompt) +
      "</h2>" +
      body +
      (checked
        ? '<div class="readFeedback ' +
          (record.correct ? "correct" : "") +
          '"><b>' +
          (record.correct ? "答对" : "需要订正") +
          "</b><p>参考答案　" +
          esc(accept.split("|").join(" / ")) +
          "</p><p>" +
          esc(why) +
          "</p></div>"
        : '<button data-act="check" class="btn green">核对答案</button>') +
      '<div class="numberGrid">' +
      u.tasks
        .map(
          (_, n) =>
            '<button data-jump="' +
            n +
            '" class="' +
            (i === n ? "current " : "") +
            (rec.answers?.[n]?.submitted ? "answered" : "") +
            '">' +
            (n + 1) +
            "</button>",
        )
        .join("") +
      '</div></section></div><section class="panel panelBody taskCard"><h2 class="cardTitle">迁移到自己的表达</h2><p><label for="material-rewrite">' +
      esc(u.transfer) +
      '</label></p><textarea id="material-rewrite" data-material-draft class="planInputs" rows="4" placeholder="写下你的英文表达">' +
      esc(getDraft(draft) || "") +
      '</textarea><p><button class="btn green" data-act="finish">' +
      (rec.completed ? "保存修订" : "提交改写并看参考") +
      '</button></p><p role="status" data-msg>' +
      esc(message) +
      "</p>" +
      (rec.completed
        ? '<div class="readFeedback correct"><b>客观题首次作答　' +
          esc(rec.correct) +
          ` / ${taskCount}</b><p lang="en">` +
          esc(u.model) +
          "</p><p>对照参考表达检查范围、时态和用词。你的改写已按账号保存。</p></div>"
        : "") +
      "</section>";
  }
  function change(e) {
    if (e.target.matches("[data-material-draft]"))
      saveDraft(draft, e.target.value);
    else if (
      e.target.matches("[data-material-answer],input[name=mat]") &&
      !rec.answers?.[i]?.submitted
    )
      save({ answers: { ...rec.answers, [i]: { text: e.target.value } } });
  }
  function click(e) {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.jump !== undefined) {
      i = Number(b.dataset.jump);
      save({ itemIndex: i });
      message = "";
      render();
      return;
    }
    if (b.dataset.act === "check") {
      const text = rec.answers?.[i]?.text?.trim();
      if (!text) {
        b.textContent = "请先作答，再核对";
        return;
      }
      const [prompt, answers, why] = u.tasks[i],
        correct = answers
          .split("|")
          .some((a) => cleanAnswer(a) === cleanAnswer(text));
      save({
        itemIndex: i,
        answers: {
          ...rec.answers,
          [i]: {
            text,
            submitted: true,
            correct,
            submittedAt: new Date().toISOString(),
          },
        },
      });
      if (!correct)
        saveReview(key + ":" + i, {
          word: prompt,
          meaning: why,
          example: u.text,
          labRoute: "materials/" + u.id,
          labQuestion: i,
          category: "materials",
          due: new Date(Date.now() + 86400000).toISOString(),
        });
      render();
    }
    if (b.dataset.act === "finish") {
      const solved = u.tasks.every((_, j) => rec.answers?.[j]?.submitted);
      if (!solved || words(getDraft(draft)).length < 6) {
        message = !solved
          ? `请先核对上面的 ${taskCount} 道题。`
          : "请写出一句完整的英文表达（至少 6 个词）。";
        el.querySelector("[data-msg]").textContent = message;
        return;
      }
      save({
        completed: true,
        completedAt: rec.completedAt || new Date().toISOString(),
        correct: u.tasks.filter((_, j) => rec.answers[j].correct).length,
        graded: taskCount,
      });
      message = "改写已保存。";
      render();
    }
  }
  el.addEventListener("click", click);
  el.addEventListener("input", change);
  if (!rec.startedAt) save();
  render();
  return () => {
    el.removeEventListener("click", click);
    el.removeEventListener("input", change);
  };
}
