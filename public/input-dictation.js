import { getDay, weekTitles } from "./curriculum.js";
import { lexisModules } from "./input-lexis.js";
import { getState, saveAttempt, saveReview } from "./sync.js";
import { esc, icon } from "./icons.js";

// Weeks 1–26 and the academic range beginning at 27 are existing routes.
const academicStart = 27;
const corpusStart = 39;
function corpusGroup(title, focus, rows) {
  return {
    title,
    focus,
    words: rows.trim().split("\n").map((line) => {
      const [term, gloss, note, example] = line.split("|");
      return { term, gloss, note, example };
    }),
  };
}
export const corpusGroups = [
  corpusGroup(
    "易错复数与单复数",
    "留意名词末尾的 /s/、/z/、/ɪz/，以及不规则复数和不可数名词。",
    `
criteria|标准（复数）|一个标准是 a criterion，多个标准写 criteria。|The panel used three criteria to shortlist candidates.
phenomena|现象（复数）|单数 phenomenon 的结尾是 -on，复数 phenomena 的结尾是 -a。|The team observed two unusual weather phenomena.
analyses|分析（复数）|单数 analysis 与复数 analyses 的词尾读音不同，复数末尾读 /siːz/。|The two analyses produced similar estimates.
categories|类别（复数）|category 的 y 前是辅音，复数要去 y 加 -ies。|The guide divides samples into five categories.
facilities|设施（复数）|听清末尾的 /z/，facility 变为 facilities。|Visitors can use the sports facilities until dusk.
addresses|地址（复数）|保留 address 中的双 d 和双 s，再加 -es。|Please supply the addresses of both workshops.
shelves|架子（复数）|shelf 变复数时 f 变为 v，结尾写 -ves。|The taller shelves are used for spare containers.
branches|分部（复数）|branch 的复数加 -es，末尾多出一个音节。|Four branches now offer evening appointments.
surveys|调查（复数）|survey 的 y 前有元音，复数直接加 -s。|Both surveys asked passengers about evening journeys.
receipts|收据（复数）|receipt 中 p 不发音，复数末尾的 /ts/ 仍要写出来。|Keep your receipts until the deposit is returned.
equipment|设备|equipment 通常为不可数名词；数件设备可写 pieces of equipment。|The club supplies equipment for all beginners.
luggage|行李|luggage 为不可数名词；两件行李可写 two pieces of luggage。|Leave your luggage in the staffed storage area.
`,
  ),
  corpusGroup(
    "高频学术拼写",
    "听清重读音节，订正双写辅音、弱读元音和常见名词词尾。",
    `
accommodation|住宿|连续两个 c、两个 m，结尾是 -ation。|The field course includes accommodation near the harbour.
questionnaire|问卷|question 后接 -naire，拼合后出现两个 n。|The team sent a short questionnaire to former participants.
maintenance|维护|maintain 变为名词时写 maintenance，留意中间的 -ten-。|The grant will cover routine maintenance of the sensors.
environment|环境|音节较快时容易漏写中间的 n，可按 environ 加 -ment 检查。|The enclosure provides a quiet environment for observation.
temperature|温度|弱读音节不明显，temperature 中保留第二个 e。|Students recorded the soil temperature every morning.
laboratory|实验室|按 lab-or-a-tory 核对拼写，弱读部分仍要写全。|Each water sample was sent to an independent laboratory.
assessment|评估|assess 中有两对 s，接 -ment 后都要保留。|The tutor explained the assessment before the first visit.
certificate|证书|末尾是 -cate，名词结尾元音通常弱读。|Every volunteer received a certificate after the placement.
guarantee|保证|开头拼作 gua-，末尾双写 e。|The supplier offered a written guarantee for the equipment.
occurrence|发生的事件|从 occur 派生名词时双写 r，两个 c 也要保留，结尾写 -ence。|The sensor recorded the occurrence of a brief power failure.
separate|分开的|中间写 -par-，不要受弱读影响写成 seper-。|Use a separate folder for each group of photographs.
committee|委员会|逐项核对双写的 m、t 和最后的 e。|The committee agreed to extend the library's opening hours.
`,
  ),
  corpusGroup(
    "时间、地点与设施",
    "练习报日期、找地点和登记公共设施时容易漏听的音节与词尾。",
    `
fortnight|两周|一个 fortnight 是两周，拼成一个词。|The temporary exhibition will run for a fortnight.
Wednesday|星期三|按 Wed-nes-day 检查拼写；正常语速下中间字母不清晰。|The first induction takes place on Wednesday.
February|二月|开头拼作 Febr-，尽管第一个 r 在口语中有时很轻。|The course closes for bookings in February.
midday|正午|midday 是一个词，交界处保留两个 d。|Please return the keys by midday.
alternate weekends|每隔一个周末|alternate 在这里表示隔一个，weekends 要保留复数。|The maintenance team works on alternate weekends.
information kiosk|问讯亭|kiosk 中的元音字母顺序是 io，末尾保留 /sk/。|Collect your visitor pass at the information kiosk.
departure lounge|候车或候机休息室|departure 表示出发；lounge 的元音字母顺序为 ou。|Meet the group in the departure lounge after check-in.
lecture theatre|阶梯讲堂|theatre 末尾为 -re，美式拼写 theater 同样接受。|The morning talk will take place in the lecture theatre.
pedestrian crossing|人行横道|pedestrian 中间写 -estr-；注意 crossing 的双 s。|Use the pedestrian crossing outside the museum.
bicycle racks|自行车停放架|听清 racks 末尾的 /ks/；rack 指放置车的架子。|The new bicycle racks stand beside the courtyard gate.
changing rooms|更衣室|changing 末尾是 -ing，rooms 要保留复数词尾。|Fresh towels are available near the changing rooms.
luggage lockers|行李储物柜|luggage 作定语，表示多个柜子的是后面的 lockers。|The station's luggage lockers accept coins and cards.
`,
  ),
  corpusGroup(
    "易混同音与连读词",
    "借助搭配区分同音词，并从连读中辨认代词、介词和小品词。",
    `
train fare|火车票价|fare 与 fair 同音；表示乘车费用时写 fare。|The train fare includes travel on the city shuttle.
brake pedal|刹车踏板|brake 与 break 同音，踏板是 pedal，留意搭配的两部分。|The instructor asked me to press the brake pedal gently.
aisle seat|靠过道的座位|aisle 与 isle 同音；订座语境用 aisle，s 不发音。|Mina requested an aisle seat for the long journey.
steel frame|钢架|steel 和 steal 同音；说明框架材料时用 steel。|The new shelter has a steel frame.
weather forecast|天气预报|weather 和 whether 同音；与 forecast 搭配的是 weather。|Check the weather forecast before leaving the harbour.
site visit|实地考察|site、sight 和 cite 同音；实地考察中的 site 指现场。|Each trainee must complete a site visit before the interview.
a piece of paper|一张纸|piece 与 peace 同音；of 弱读时仍是独立的词。|Write your reference number on a piece of paper.
waste paper|废纸|waste 与 waist 同音；此处的 waste 表示废弃的。|Please put the waste paper in the blue bin.
hand it in|把它交上去|hand、it 和 in 三词连读，it 位于动词和小品词之间。|Finish the form and hand it in before noon.
pick them up|去接他们|them 在口语中常弱读，位于 pick 与 up 中间。|The visitors arrive at six, so please pick them up then.
fill it out|把它填好|fill it out 连读时要保留代词 it，表格语境中 out 可表示填完整。|Take the survey home and fill it out tonight.
turn it off|把它关掉|留意 it 末尾的辅音与 off 开头的元音相连。|When the pump starts to rattle, turn it off.
`,
  ),
];

function normalize(text) {
  return String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[‐‑–—]/g, "-")
    .replace(/[.,!?;:]+$/, "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(
      /\b(organisation|organise|prioritise|analyse|recognise|behaviour|neighbourhood|centre|colour|theatre)\b/g,
      (t) =>
        ({
          organisation: "organization",
          organise: "organize",
          prioritise: "prioritize",
          analyse: "analyze",
          recognise: "recognize",
          behaviour: "behavior",
          neighbourhood: "neighborhood",
          centre: "center",
          colour: "color",
          theatre: "theater",
        })[t],
    );
}
const irregular = {
  people: "person",
  children: "child",
  criteria: "criterion",
  indices: "index",
  analyses: "analysis",
  phenomena: "phenomenon",
  feet: "foot",
  men: "man",
  women: "woman",
  studies: "study",
  shelves: "shelf",
};
function singular(w) {
  if (irregular[w]) return irregular[w];
  if (/ies$/.test(w)) return w.slice(0, -3) + "y";
  if (/(?:sh|ch|s|x|z)es$/.test(w)) return w.slice(0, -2);
  if (/s$/.test(w) && !/(?:ss|us|is|ics|ness)$/.test(w)) return w.slice(0, -1);
  return null;
}
export function dictationVerdict(expected, input, plays) {
  const response = normalize(input),
    term = normalize(expected),
    a = response.split(" "),
    b = term.split(" ");
  if (!response) return { right: false, type: "未听出", replayed: plays > 1 };
  if (response === term || (term === "waste paper" && response === "wastepaper"))
    return {
      right: true,
      type: plays > 1 ? "重听后正确" : "一次听准",
      replayed: plays > 1,
    };
  const diff = b.map((w, i) => [w, a[i]]).filter(([w, v]) => w !== v);
  let type = a.length === b.length ? "拼写或词形" : "漏词或多词";
  if (a.length === b.length && diff.length === 1) {
    const [target, typed] = diff[0];
    if (singular(target) === typed) type = "漏写复数";
    else if (singular(typed) === target) type = "多写复数";
  }
  return {
    right: false,
    type,
    replayed: plays > 1,
  };
}
export function dictationCards(week, day = 1) {
  week = Number(week);
  if (!Number.isInteger(week)) return [];
  const academic = lexisModules[week - academicStart];
  if (week < corpusStart && academic)
    return academic.terms.map((t, i) => ({
      term: t.term,
      gloss: t.gloss,
      example: t.example,
      reviewKey: "input-lexis:" + t.term,
      url: "/input-audio/word-" + (week - academicStart) + "-" + i + ".mp3",
    }));
  const corpus = corpusGroups[week - corpusStart];
  if (corpus)
    return corpus.words.map((word, i) => ({
      ...word,
      reviewKey: "input-corpus:" + word.term,
      url: "/input-audio/corpus-" + (week - corpusStart) + "-" + i + ".mp3",
    }));
  if (week < 1 || week > 26 || !Number.isInteger(day) || day < 1 || day > 6)
    return [];
  return getDay((week - 1) * 6 + day, "undecided")
    .blocks.find((b) => b.id === "vocab")
    .items.map((q) => ({
      term: q.word || q.term,
      gloss: q.meaning,
      example: q.example,
      reviewKey: q.reviewKey,
    }));
}
const btn = (id, label, primary = false) =>
  '<button type="button" data-dict="' +
  id +
  '" class="il-btn ' +
  (primary ? "il-primary" : "") +
  '">' +
  esc(label) +
  "</button>";
const date = () => new Date().toISOString();
let vocabAudio;
async function pathFor(card) {
  if (card.url) return card.url;
  vocabAudio ||= fetch("/audio/manifest.json")
    .then((r) => {
      if (!r.ok) throw Error("missing");
      return r.json();
    })
    .catch((e) => {
      vocabAudio = null;
      throw e;
    });
  const file = (await vocabAudio)[card.term];
  if (!file) throw Error("missing");
  return "/audio/" + file;
}
export function mountDictation(
  container,
  { week, question, attemptKey, onNavigate } = {},
) {
  const w = Number(week),
    scoped = Number.isInteger(w) && w >= 1 && w < corpusStart + corpusGroups.length,
    advanced = w >= academicStart,
    corpus = corpusGroups[w - corpusStart];
  let day = 1,
    run = null,
    key = null,
    cards = [],
    player = null,
    pending = false,
    ended = false,
    token = 0,
    inspect = Number.isInteger(question) ? question : null;
  const q = (s) => container.querySelector(s);
  const goto = (path) =>
    onNavigate ? onNavigate(path) : (location.hash = "#" + path);
  const title = !scoped
    ? "盲听拼写"
    : advanced
      ? (corpus || lexisModules[w - academicStart]).title
      : weekTitles[w - 1];
  const slots = () =>
    Object.entries(getState().attempts || {})
      .filter(([, a]) => a.labArea === "dictation" && a.labWeek === w)
      .sort((a, b) =>
        String(b[1].updatedAt).localeCompare(String(a[1].updatedAt)),
      );
  function stop() {
    token++;
    pending = false;
    if (player) {
      player.pause();
      player = null;
    }
  }
  function save(p) {
    if (run && key) run = saveAttempt(key, { ...run, ...p });
  }
  function msg(text) {
    const el = q("[data-note]");
    if (el) el.textContent = text;
  }
  function start(retry = "all") {
    stop();
    inspect = null;
    const all = dictationCards(w, day);
    const selection =
      retry === "all"
        ? all.map((_, i) => i)
        : run.sequence.filter(
            (i) => !run.words[i].right || (retry === "weak" && run.words[i].replayed),
          );
    if (!selection.length) return;
    key = "dictation:" + w + ":" + day + ":" + crypto.randomUUID();
    cards = all;
    run = {
      labArea: "dictation",
      labWeek: w,
      labDay: day,
      labRoute: "dictation/" + w,
      labTitle: title + " · 听拼" + (advanced ? "" : " D" + day),
      completed: false,
      startedAt: date(),
      sequence: selection,
      words: {},
      listenCounts: {},
      pos: 0,
      currentInput: "",
      elapsedSeconds: 0,
    };
    save({});
    draw();
  }
  function loadDay(n, requested = null) {
    stop();
    day = n;
    cards = dictationCards(w, day);
    const choices = slots().filter(([, r]) => r.labDay === n),
      current = choices.find(([k]) => k === requested) || choices[0];
    [key, run] = current || [null, null];
    draw();
  }
  function catalog() {
    const options = (titles, start) => titles.map((title, i) =>
      '<option value="' + (start + i) + '">' + esc(title) + '</option>',
    ).join("");
    const weeks = weekTitles.map((title, i) => "第 " + (i + 1) + " 周 · " + title);
    return (
      '<header class="il-header"><span class="il-kicker">LISTEN & SPELL</span><h1>盲听拼写</h1><p>先听、再打字。单独记录是否一次听准、是否漏写复数，以及哪些词需要再听。</p></header>' +
      '<a class="il-part1-entry" href="#/dictation/part1"><span class="il-part1-icon">' + icon("headphones", 26) +
      '</span><span><strong>Part 1 速记专项（数字·日期·邮编·拼写）</strong><small>48 段英式录音，按题型精练或混合速测 10 题。</small></span>' +
      icon("arrow", 21) + '</a>' +
      '<div class="il-grid"><section class="il-intro"><h2>跟课听拼</h2><p>26 周，每周 6 组、每组 6 项。音频取自本站 936 个原创课程词汇和表达。</p><label>选择课程周 <select data-week>' +
      options(weeks, 1) +
      "</select></label> " +
      btn("open-week", "练这一周", true) +
      "</section>" +
      '<section class="il-intro"><h2>学术搭配听拼</h2><p>12 个主题，各 10 个搭配，涵盖同义替换、学术论证与图表表达。</p><label>选择主题 <select data-advanced>' +
      options(lexisModules.map(m => m.title), academicStart) +
      "</select></label> " +
      btn("open-advanced", "练进阶词", true) +
      '</section><section class="il-intro"><h2>高频听写陷阱专项</h2><p>参考王陆语料库的常见失分点，分 4 组练习，每组 12 项。</p><label>选择专项 <select data-corpus>' +
      options(corpusGroups.map(g => g.title), corpusStart) +
      "</select></label> " +
      btn("open-corpus", "练听写陷阱", true) +
      "</section></div>"
    );
  }
  function summary() {
    const rows = run.sequence.map((i) => [i, run.words[i]]);
    const first = rows.filter(([, r]) => r?.right && !r.replayed).length,
      repeat = rows.filter(([, r]) => r?.right && r.replayed).length,
      wrong = rows.length - first - repeat,
      replays = rows.reduce((sum, [, r]) => sum + Math.max(0, (r.plays || 1) - 1), 0);
    return (
      '<section class="il-result"><div><b>' +
      first +
      " / " +
      rows.length +
      "</b><p>一次听准 · 重听后正确 " +
      repeat +
      " 项 · 错词 " +
      wrong +
      " 项 · 作答前共重听 " +
      replays +
      " 次</p></div>" +
      btn("fresh", "重练本组") +
      "</section>" +
      '<div class="il-deck">' +
      rows
        .map(
          ([i, r]) =>
            "<article><b>" +
            esc(cards[i].term) +
            "</b> · " +
            esc(r.type) +
            " · 播放 " +
            r.plays +
            " 次" +
            (!r.right
              ? "<p>你的拼写：" +
                esc(r.input || "未作答") +
                "；正确：" +
                esc(cards[i].term) +
                "</p>"
              : "") +
            "</article>",
        )
        .join("") +
      "</div>" +
      '<div class="il-daybar">' +
      (wrong ? btn("wrong", "只练错词（" + wrong + "）", true) : "") +
      (repeat ? btn("weak", wrong ? "只练错词和重听词" : "只练重听词", !wrong) : "") +
      '</div>'
    );
  }
  function draw() {
    if (ended) return;
    if (!scoped) {
      container.innerHTML = '<main class="il-main">' + catalog() + "</main>";
      return;
    }
    const tabs = advanced
      ? ""
      : '<nav class="il-daybar" aria-label="本周的听拼组">' +
        Array.from(
          { length: 6 },
          (_, i) =>
            '<button class="il-btn ' +
            (day === i + 1 ? "il-primary" : "") +
            '" data-day="' +
            (i + 1) +
            '">第 ' +
            (i + 1) +
            " 组</button>",
        ).join("") +
        "</nav>";
    const heading =
      '<button class="il-inline" data-dict="catalog">← 全部听拼</button><header class="il-header"><span class="il-kicker">' +
      (corpus ? "SPELLING PRACTICE" : advanced ? "ACADEMIC DICTATION" : "WEEK " + w + " / DICTATION") +
      "</span><h1>" +
      esc(title) +
      "</h1><p>" + esc(corpus?.focus || "不看词表听写。首次答案保留，可重听、订正并单独复习错词。") + "</p></header>" +
      tabs;
    let body = "";
    if (!run)
      body =
        '<section class="il-intro"><b>本组 ' +
        cards.length +
        " 项</b><p>听到音频后完整输入英文。常见英美拼写可接受，留意复数及短语中的小词。</p>" +
        btn("start", "开始盲听", true) +
        "</section>";
    else if (run.completed) body = summary();
    else {
      const i = run.sequence[run.pos],
        card = cards[i],
        r = run.words[i],
        count = run.listenCounts[i] || 0;
      body =
        '<p class="il-count">第 ' +
        (run.pos + 1) +
        " / " +
        run.sequence.length +
        ' 项</p><section class="il-intro"><h2>听音写词</h2><div class="il-audio"><span data-plays>已播放 ' +
        count +
        " 次</span>" +
        btn("play", count ? "▶ 再听一次" : "▶ 播放词音") +
        "</div>" +
        (r
          ? '<div class="il-feedback ' +
            (r.right ? "il-correct" : "il-missed") +
            '"><b>' +
            esc(r.type) +
            "</b> · " +
            esc(card.term) +
            "<p>" +
            esc(card.gloss) +
            "</p>" +
            (!r.right
              ? "<p>首次拼写：" + esc(r.input || "未听出") + "</p>"
              : "") +
            (card.example ? '<p lang="en">' + esc(card.example) + "</p>" : "") +
            (card.note ? "<p>" + esc(card.note) + "</p>" : "") +
            "</div>" +
            (!r.right
              ? '<label>订正拼写<input class="il-answer" data-correction autocomplete="off" spellcheck="false" placeholder="重新完整输入正确表达" value="' +
                esc(r.correction || "") +
                '"></label>' +
                btn("correct", "核对订正")
              : "") +
            btn(
              "next",
              run.pos === run.sequence.length - 1
                ? "完成并查看记录"
                : "下一项 →",
              true,
            )
          : '<label>你的拼写<input class="il-answer" lang="en" data-spelling maxlength="200" placeholder="Type what you hear" autocomplete="off" autocapitalize="off" spellcheck="false" value="' +
            esc(run.currentInput || "") +
            '"></label><div class="il-daybar">' +
            btn("grade", "核对拼写", true) +
            btn("pass", "没听出来") +
            "</div>") +
        '<p role="status" data-note class="il-message"></p></section>';
    }
    const seen = inspect !== null && run?.words?.[inspect],
      word = seen && cards[inspect];
    const source = word
      ? '<section class="il-intro" data-origin="' +
        inspect +
        '"><span class="il-kicker">错词原题 · 第 ' +
        (inspect + 1) +
        " 项</span><h2>" +
        esc(word.term) +
        "</h2><p>首次拼写：" +
        esc(seen.input || "未听出") +
        " · " +
        esc(seen.type) +
        " · 播放 " +
        seen.plays +
        " 次</p><p>" +
        esc(word.gloss) +
        "</p>" +
        (word.example ? '<p lang="en">' + esc(word.example) + "</p>" : "") +
        (word.note ? "<p>" + esc(word.note) + "</p>" : "") +
        btn("source-voice", "▶ 重听原词") +
        btn("close-source", "收起原题") +
        "</section>"
      : "";
    container.innerHTML =
      '<main class="il-main">' + heading + source + body + "</main>";
  }
  async function play(source = null) {
    if (pending || !run || (run.completed && source === null)) return;
    stop();
    const id = token;
    pending = true;
    const i = source ?? run.sequence[run.pos];
    try {
      const src = await pathFor(cards[i]);
      if (token !== id || ended) return;
      player = new Audio(src);
      await player.play();
      if (token !== id || ended) return;
      if (source !== null) return;
      const counts = {
        ...run.listenCounts,
        [i]: (run.listenCounts[i] || 0) + 1,
      };
      save({ listenCounts: counts });
      const p = q("[data-plays]");
      if (p) p.textContent = "已播放 " + counts[i] + " 次";
      const b = q("[data-dict=play]");
      if (b) b.textContent = "▶ 再听一次";
      msg("");
    } catch {
      if (!ended) msg("音频未能播放。请检查网络后重试。");
    } finally {
      if (token === id) pending = false;
    }
  }
  function grade(pass) {
    const i = run.sequence[run.pos],
      card = cards[i],
      input = pass ? "" : run.currentInput || "",
      plays = run.listenCounts[i] || 0;
    if (plays === 0) {
      msg("请先播放本项音频。");
      return;
    }
    if (!pass && !input.trim()) {
      msg("请输入听到的词；不确定时可选择「没听出来」。");
      return;
    }
    const result = {
      ...dictationVerdict(card.term, input, plays),
      input,
      plays,
      at: date(),
    };
    save({ words: { ...run.words, [i]: result } });
    const prev = getState().review[card.reviewKey] || {},
      days = result.right && !result.replayed ? 3 : 1;
    const due = new Date();
    due.setDate(due.getDate() + days);
    due.setHours(0, 0, 0, 0);
    saveReview(card.reviewKey, {
      word: card.term,
      meaning: card.gloss,
      example: card.example || prev.example || "",
      blockId: "vocab",
      tiers: {
        ...prev.tiers,
        听得出: result.right && !result.replayed ? "practised" : "learning",
      },
      lastDictation: result.type,
      lastSpelling: input,
      due: due.toISOString(),
      ...(!result.right || result.replayed
        ? {
            category: result.type,
            labRoute: run.labRoute,
            labQuestion: i,
            labAttempt: key,
            labTitle: run.labTitle,
          }
        : {}),
      ...(!result.right && !card.example
        ? { example: "首次填写 " + (input || "（未听出）") + " → " + card.term }
        : {}),
    });
    draw();
  }
  function click(e) {
    const b = e.target.closest("button");
    if (!b || !container.contains(b)) return;
    if (b.dataset.day) {
      inspect = null;
      loadDay(Number(b.dataset.day));
      return;
    }
    switch (b.dataset.dict) {
      case "catalog":
        goto("/dictation");
        break;
      case "open-week":
        goto("/dictation/" + q("[data-week]").value);
        break;
      case "open-advanced":
        goto("/dictation/" + q("[data-advanced]").value);
        break;
      case "open-corpus":
        goto("/dictation/" + q("[data-corpus]").value);
        break;
      case "start":
      case "fresh":
        start();
        break;
      case "wrong":
      case "weak":
        start(b.dataset.dict);
        break;
      case "source-voice":
        void play(inspect);
        break;
      case "close-source":
        inspect = null;
        draw();
        break;
      case "play":
        void play();
        break;
      case "grade":
        grade(false);
        break;
      case "pass":
        grade(true);
        break;
      case "correct": {
        const i = run.sequence[run.pos],
          v = q("[data-correction]").value;
        if (dictationVerdict(cards[i].term, v, 1).right) {
          save({
            words: {
              ...run.words,
              [i]: { ...run.words[i], correction: v, correctedAt: date() },
            },
          });
          msg("订正正确。首次拼写仍保留在复习记录中。");
        } else msg("和上方正确表达核对一下字母、空格与词尾。");
        break;
      }
      case "next":
        stop();
        if (run.pos === run.sequence.length - 1) {
          const correct = Object.values(run.words).filter(
            (r) => r.right,
          ).length;
          save({
            completed: true,
            completedAt: date(),
            correct,
            total: run.sequence.length,
            graded: run.sequence.length,
            currentInput: "",
          });
        } else save({ pos: run.pos + 1, currentInput: "" });
        draw();
        break;
    }
  }
  function input(e) {
    if (e.target.matches("[data-spelling]"))
      save({ currentInput: e.target.value });
  }
  function enter(e) {
    if (
      e.key === "Enter" &&
      !e.isComposing &&
      e.target.matches("[data-spelling]")
    ) {
      e.preventDefault();
      grade(false);
    }
  }
  container.addEventListener("click", click);
  container.addEventListener("input", input);
  container.addEventListener("keydown", enter);
  if (scoped) {
    const match = slots().find(([k]) => k === attemptKey);
    loadDay(
      advanced
        ? 1
        : match?.[1].labDay ||
            slots().find(([, a]) => !a.completed)?.[1].labDay ||
            1,
      attemptKey,
    );
    const focus = q("[data-origin]");
    if (focus) {
      focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
    }
  } else draw();
  return () => {
    stop();
    ended = true;
    container.removeEventListener("click", click);
    container.removeEventListener("input", input);
    container.removeEventListener("keydown", enter);
  };
}
