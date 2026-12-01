import { renderStudyLinks } from "./study-links.js";
import { openStudioCoach } from "./studio-tools.js";
import { esc, icon } from "./icons.js";
import {
  getState,
  saveAttempt,
  saveDraft,
  getDraft,
  saveReview,
  subscribe,
} from "./sync.js";
import { cet4GrammarUnits } from "./cet4-grammar.js";
import { cleanAnswer } from "./mock-format.js";
import { grammarDrills, drillLevels, drillScore, isDrillAnswerCorrect } from "./grammar-drills.js";
// Title, English label, context, gap, accepted forms, error, revision, explanation, transfer task.
export const grammarUnits = [
  [
    "限定结论",
    "Hedging a claim",
    "A pilot involved only 36 volunteers, all of whom chose their own shift. The night group slept less.",
    "The difference ___ be associated with working at night. Supply a modal that expresses possibility.",
    ["may", "might", "could"],
    "The study proves that night work always reduces sleep.",
    "The findings suggest that night work may be associated with shorter sleep among these volunteers.",
    "自选样本和非随机分组限制了因果推断。用 may be associated with 降低断言强度，再指明样本。",
    "Write a cautious two-sentence conclusion about a survey in which cyclists reported better health than drivers.",
  ],
  [
    "比较基数",
    "Comparing proportions",
    "In 2010, 25% of 800 commuters cycled. In 2020, 35% of 500 commuters cycled.",
    "The share of cyclists rose ___ ten percentage points.",
    ["by"],
    "Both the proportion and the number of cyclists increased.",
    "Although the proportion increased by ten percentage points, the number of cyclists fell from 200 to 175.",
    "占比上升不代表人数上升。by 表变化量，to 表终点；注意 percentage points。",
    "Write an overview of a group where participation went from 30% of 1,000 residents to 40% of 600.",
  ],
  [
    "让步与主句",
    "Concession",
    "A city extended library hours. Usage rose, yet most new visitors already used a different branch.",
    "___ the longer hours attracted visitors, the scheme did little to widen access. Use a conjunction.",
    ["although", "though", "while", "whilst"],
    "Despite the opening hours were extended, few new users joined.",
    "Although the opening hours were extended, few new users joined.",
    "although 后接完整句；despite 后接名词或动名词。保留让步与主要发现的先后关系。",
    "Argue for or against a four-day working week while conceding one genuine drawback.",
  ],
  [
    "反事实条件",
    "Counterfactuals",
    "An evaluator collected final scores but forgot to collect baseline scores. The project has ended.",
    "If the team ___ baseline scores, it could have estimated individual improvement.",
    ["had collected", "had recorded", "had measured"],
    "If they would have collected the first scores, the estimate would have been stronger.",
    "If they had collected baseline scores, the estimate would have been stronger.",
    "讨论未发生的过去条件，用 if + had + 过去分词；结果用 would/could have。",
    "Explain how the interpretation of a finished pilot would have changed if a control group had been included.",
  ],
  [
    "定语从句与指代",
    "Reference",
    "Two grant schemes operate in the same district. Only the larger scheme requires independent evaluation.",
    "The larger scheme, ___ requires an external review, costs more to administer.",
    ["which"],
    "The smaller scheme was cheaper than the larger one, which had no evaluation. The writer means the smaller scheme did not require evaluation.",
    "The smaller scheme, which did not require an evaluation, was cheaper to administer.",
    "非限定从句靠近被修饰的成分。改写后消除了 which 的错误指向。",
    "Compare two forms of workplace training and make the referent of each relative clause unambiguous.",
  ],
  [
    "同口径比较",
    "Comparable groups",
    "The salary of a nurse in town A is higher than the salary of a nurse in town B.",
    "The average salary in town A exceeded ___ in town B. Use a pronoun.",
    ["that"],
    "The salaries of senior teachers are higher than junior teachers.",
    "The salaries of senior teachers are higher than those of junior teachers.",
    "比较对象必须同类。that 和 those 可分别代替前述单数/复数名词，避免人与工资相比。",
    "Write a valid comparison of rent levels in two cities and another comparison of their residents.",
  ],
  [
    "主谓一致与中心词",
    "Agreement",
    "A council compares a set of responses from tenants and a series of interviews with landlords.",
    "The proportion of tenants who prefer longer leases ___ increased since 2018.",
    ["has"],
    "A series of interviews with local residents have raised an unexpected concern.",
    "A series of interviews with local residents has raised an unexpected concern.",
    "谓语与中心词 proportion 或 series 一致，不受介词短语中 tenants 或 interviews 影响。",
    "Summarise one changing percentage and one changing number of households using the appropriate verb forms.",
  ],
  [
    "不可数名词与数量",
    "Countability",
    "A researcher needs evidence and advice before she can recommend changes.",
    "We need two ___ of evidence before drawing a conclusion.",
    ["pieces", "items", "lines"],
    "The consultant gave us several useful advices about collecting informations.",
    "The consultant gave us useful advice about collecting information.",
    "advice、information、evidence 通常不可数。需要计数时用 suggestions、pieces of advice 或 sources of information。",
    "Write a short request asking a manager for two suggestions and for information about a new policy.",
  ],
  [
    "分词的逻辑主语",
    "Participial clauses",
    "Analysts corrected for age before comparing the results across regions.",
    "After ___ for age, the analysts repeated the comparison.",
    ["adjusting", "controlling", "correcting"],
    "Having adjusted for age, the results showed a smaller regional gap.",
    "Having adjusted for age, the analysts found a smaller regional gap.",
    "分词短语的执行者应是主句主语。results 自己不能调整年龄因素。",
    "Describe a team cleaning a dataset before reaching a new conclusion. Make the agent explicit.",
  ],
  [
    "范围与否定",
    "Scope of claims",
    "Eight schools installed solar panels, but only three shared output measurements.",
    "___ all participating schools disclosed their measurements. Supply one word.",
    ["not"],
    "None of the schools disclosed data. The intended meaning is that only some failed to do so.",
    "Not all of the schools disclosed data.",
    "not all 表部分否定；none 表全部否定。二者对 True/False/Not Given 有直接影响。",
    "Write two sentences that distinguish an absence of evidence from evidence that an event never occurred.",
  ],
  [
    "过去时与完成时",
    "Time and evidence",
    "A bus trial ended in 2019. A later survey runs from 2023 to the present.",
    "Since 2023, the council ___ feedback from passengers every month.",
    ["has collected", "has gathered", "has recorded", "has been collecting"],
    "In 2019 the pilot has ended, but since 2023 the city surveyed passengers regularly.",
    "The pilot ended in 2019, but the city has surveyed passengers regularly since 2023.",
    "已结束的具体时间用过去时；延续到现在的时间段可用现在完成时。",
    "Report one finished measurement and one trend that continues today using explicit dates.",
  ],
  [
    "平行结构",
    "Parallel structures",
    "The programme is intended to cut costs, improve access and simplify the booking system.",
    "The trial aims to reduce waiting times and ___ access. Supply one verb.",
    ["improve", "increase", "expand", "widen", "facilitate"],
    "The scheme involves training staff, replacing old equipment and to review complaints.",
    "The scheme involves training staff, replacing old equipment and reviewing complaints.",
    "并列项需要同一语法功能。involves 支配三个动名词短语。",
    "Describe three practical measures to improve local public transport in a single parallel sentence.",
  ],
  [
    "因果与条件",
    "Causal language",
    "Electricity use fell after a price increase, during a winter that was also unusually mild.",
    "A mild winter may ___ contributed to the decline.",
    ["have"],
    "The rise in prices caused the entire reduction, since the two events happened at the same time.",
    "Higher prices may have contributed to the reduction, although the mild winter offers another explanation.",
    "在竞争解释存在时区分观察顺序与因果；may have + 过去分词表达对过去的推断。",
    "Explain two possible reasons for a fall in office attendance without asserting either is proven.",
  ],
  [
    "让数据支撑概览",
    "Overview language",
    "Rail use increased steadily from 12% to 32%, while bus and car use each fell slightly.",
    "Rail was the only mode ___ share increased throughout the period.",
    ["whose"],
    "Every transport mode underwent dramatic changes, and rail was very good.",
    "Rail was the only mode whose share rose throughout the period, while the other two modes declined slightly.",
    "概览应说明主要方向与例外，使用 throughout、slightly 等与数据吻合的表达。",
    "Write a two-sentence overview of one rising category and two stable categories without explaining causes.",
  ],
  [
    "限定与非限定信息",
    "Defining groups",
    "Only contractors who operate heavy machinery need an additional licence. Other contractors can start work immediately.",
    "Contractors ___ operate heavy machinery must obtain an additional licence.",
    ["who", "that"],
    "Contractors, who operate heavy machinery, must obtain an additional licence.",
    "Contractors who operate heavy machinery must obtain an additional licence.",
    "去掉逗号后，定语从句只限定操作重型设备的那部分承包商，避免扩大规则范围。",
    "Write one rule for all students and a second rule that applies only to students on placement.",
  ],
  [
    "名词化与可读性",
    "Clear agency",
    "A committee postponed publication because two measurements needed independent checking.",
    "Publication was postponed pending independent ___ of two measurements.",
    ["verification", "confirmation", "validation", "checking"],
    "The implementation of the decision of the postponement of publication was made by members.",
    "The committee postponed publication until two measurements could be independently verified.",
    "名词化有时便于概括，但一串抽象名词会隐藏动作和主体。让主要动作成为谓语。",
    "Turn a vague statement about the implementation of monitoring into a clear sentence naming who does what and why.",
  ],
  [
    "主干识别与后置定语",
    "Core Clause & Modifiers",
    "Passengers can find the departure time of the last shuttle on a timetable pinned beside the station lifts. Several old notices hang on the same wall.",
    "The timetable beside the notices ___ the last departure of the day. Use show in the present simple.",
    ["shows"],
    "The timetable pinned beside the lifts and lists the last shuttle of the day.",
    "The timetable pinned beside the lifts lists the last shuttle of the day.",
    "先抽出主干 The timetable lists the last shuttle。pinned beside the lifts 相当于 which is pinned beside the lifts，说明是哪张时刻表。恢复这个修饰语时，主语和谓语之间无需加 and。",
    "Describe a sign near a public building. Write its subject and main verb first, then add a phrase after the subject to identify the sign.",
  ],
  [
    "被动语态与流程描述",
    "Academic Passive",
    "At a paper mill, a screen catches wet fibres. They form a continuous sheet, which passes between two rollers. A worker cuts the sheet only after it has dried.",
    "The wet sheet ___ between two rollers before drying. Use press in the present simple passive.",
    ["is pressed"],
    "After drying, the sheet cuts into strips of equal width.",
    "After drying, the sheet is cut into strips of equal width.",
    "流程图可以沿着材料的变化描述工序。纸张承受挤压和切割，两处都用 be 加过去分词。主语 sheet 是单数，因此用 is pressed 和 is cut。",
    "Describe how printed forms become bound booklets in two stages. Keep the material as the subject and show which operation happens first.",
  ],
  [
    "情态动词与委婉建议",
    "Policy Modals",
    "A venue requires groups to reserve a room. Its coordinator recommends checking the shared calendar first, although groups are free to phone her instead.",
    "Groups ___ check the calendar before making a booking. Use the two-word modal expression equivalent to should.",
    ["ought to"],
    "Groups must reserve a room and should to check the calendar first.",
    "Groups must reserve a room and should check the calendar first.",
    "预订房间是硬性要求，用 must。先查日历属于建议，可用 should check 或 ought to check。should 后直接接动词原形，ought 则与 to 搭配。",
    "Write a visitor notice for a museum. State one rule visitors must follow and offer one way they could make their visit easier.",
  ],
  [
    "名词性从句与形式主语",
    "Nominal Clauses",
    "A theatre is considering a later closing time. The bus operator has yet to confirm whether the last service can wait for the evening performance to end.",
    "___ remains unclear whether the last bus can wait for the audience. Supply the introductory pronoun.",
    ["It"],
    "It remains unclear can the last bus wait until the performance ends.",
    "It remains unclear whether the last bus can wait until the performance ends.",
    "It 占据主语位置，真正有待确认的是后面的是否问题。把 Can the last bus wait? 嵌入句子后，用 whether 引出从句，并恢复 the last bus can wait 的陈述语序。",
    "Use introductory it to explain one fact a school still needs to establish before extending its library hours.",
  ],
  [
    "介词前置定语从句",
    "Preposition + Relative",
    "Design students attend a workshop in a former tram depot. Each group is assigned a mentor to whom it can send a revised drawing.",
    "The depot in ___ the students meet has a large drawing table. Supply the relative pronoun.",
    ["which"],
    "The mentor to who the group sent its drawing replied that afternoon.",
    "The mentor to whom the group sent its drawing replied that afternoon.",
    "先还原搭配 meet in the depot 和 send a drawing to the mentor。介词前置后，指物用 in which，指人用 to whom。介词已在从句开头，句末无需重复。",
    "Describe a place where apprentices train and a supervisor they report to. Use a preposition before the relative pronoun in each description.",
  ],
  [
    "分词作结果与伴随状语",
    "Result Participles",
    "Two archivists moved a row of cabinets downstairs. This freed space for a map table. As they went, they carried the loose maps in canvas bags.",
    "The archivists moved the cabinets downstairs, thereby ___ space for a map table. Use free in the appropriate form.",
    ["freeing"],
    "The archivists walked downstairs, carry the loose maps in canvas bags.",
    "The archivists walked downstairs, carrying the loose maps in canvas bags.",
    "thereby freeing 交代搬柜子造成的结果，carrying 则说明两位档案员下楼时同时做的事。分别试着用 and this freed 和 while they were carrying 展开，就能核对逻辑关系。",
    "Describe a change to a classroom using thereby and a result. Add a sentence in which a teacher performs two actions at the same time.",
  ],
  [
    "条件、目的与结果状语",
    "Adverbial Logic",
    "A pottery club can offer a second session only if a volunteer supervises it. The aim is to give beginners more practice. Last term its single session filled so quickly that six people joined a waiting list.",
    "The club cannot offer a second session ___ a volunteer agrees to stay. Use a one-word conjunction meaning except if.",
    ["unless"],
    "If a volunteer stays, the club can offer a second session so that more beginners to practise.",
    "If a volunteer stays, the club can offer a second session so that more beginners can practise.",
    "if 交代开班条件，so that 引出目的，后面需要主语和谓语。原情境中 so quickly that six people joined a waiting list 说的是已发生的结果。将目标写成结果，会改变消息的确定程度。",
    "Give a condition for opening a second swimming class and explain its purpose. In a new sentence, use so … that to describe an actual result of the first class.",
  ],
  [
    "否定倒装与句首强调",
    "Negative Inversion",
    "A transport board raised the harbour fare in March. Commuters began sharing taxis only after the increase. The number of letters the board then received exceeded every previous total.",
    "Not until the fare rose ___ commuters begin to share taxis. Supply the past simple auxiliary.",
    ["did"],
    "Never before the board had received so many letters about a fare increase.",
    "Never before had the board received so many letters about a fare increase.",
    "把 never before 提到句首后，已有的助动词 had 移到主语 the board 之前。Not until 后的时间从句保持陈述语序，主句用 did 提前，实义动词还原为 begin。",
    "A council released its figures on Friday. Only then could residents compare costs. Combine these facts in one sentence starting with Not until.",
  ],
  [
    "强调句与信息焦点",
    "Cleft Emphasis",
    "The accounts team held up a refund because one signature was missing. The amount claimed was correct, although the applicant first suspected a calculation error.",
    "___ was the missing signature that delayed the refund. Supply the opening pronoun of the cleft sentence.",
    ["It"],
    "It was the missing signature delayed the refund.",
    "It was the missing signature that delayed the refund.",
    "先还原 The missing signature delayed the refund，再把需要纠正的焦点 the missing signature 放进 It was … that 框架。保留 that，读者才能把后面的 delayed 与这个焦点连起来。",
    "A delivery was delayed by an incomplete address. A colleague blames the weather. Use a cleft sentence to identify the recorded cause.",
  ],
  [
    "逗号拼接与连写句排错",
    "Comma Splice Repair",
    "A ticket office added an evening shift. Queues stayed long because the last train remained the most popular departure.",
    "The ticket office added an evening shift, ___ queues remained long. Supply a one-word coordinating conjunction expressing contrast.",
    ["but", "yet"],
    "An evening shift started in May, however, queues remained long.",
    "An evening shift started in May. However, queues remained long.",
    "started 和 remained 各有自己的主语。用句号划出两条完整分句的边界，再用 however 提示转折。若保留逗号，可以用并列连词 but 或 yet 连接两句。",
    "Report two contrasting facts about a new ticket machine. Link them once with a coordinating conjunction, then rewrite them as two sentences with however.",
  ],
  [
    "同位语与学术信息压缩",
    "Appositives",
    "The council describes Lantern Line as a telephone helpline. It has appointed Fen Moss as the new coordinator. Moss trains operators who work the evening shift.",
    "Lantern Line, ___, answers calls after the council office closes. Copy the three-word noun phrase that identifies the type of service.",
    ["a telephone helpline"],
    "Fen Moss, is the new coordinator, trains the evening operators.",
    "Fen Moss, the new coordinator, trains the evening operators.",
    "the new coordinator 与 Fen Moss 指同一个人，可以作为名词短语放在一对逗号之间。暂时拿掉这段身份说明，主干 Fen Moss trains the evening operators 仍然完整。",
    "Introduce a local project by name, add a short noun phrase identifying it, and state what it achieved. Check the sentence again with the noun phrase removed.",
  ],
  [
    "长难句拆解与重组",
    "Long-Sentence Analysis",
    "Engineers tested two drain covers on streets with similar slopes. Both covers stayed clear on streets swept daily. On streets swept weekly, only the wider cover stayed clear throughout the trial.",
    "Although both covers stayed clear on streets ___ were swept daily, only the wider cover stayed clear with weekly sweeping. Supply a relative pronoun.",
    ["that", "which"],
    "The wider cover, which the team tested on a street swept once a week and which remained clear throughout the trial.",
    "The wider cover, which the team tested on a street swept once a week, remained clear throughout the trial.",
    "填空句中 were swept 属于修饰 streets 的定语从句，although 引出让步，逗号后才是主要发现。病句中的两个 which 把两个谓语都收进了从句。取出插入的测试条件后，主句应能单独读作 The wider cover remained clear throughout the trial。",
    "Both buses kept to schedule at weekends. On weekdays only the express bus, which skips three stops, kept to schedule. Combine the findings in one sentence, then write its main clause on a separate line.",
  ],
];

// Unit indices are persistent attempt identifiers, including when the catalogue is filtered.
export const grammarCategories = {
  "基础与语态": [6, 7, 10, 16, 17, 18],
  "从句与非谓语": [2, 3, 4, 8, 14, 19, 20, 21, 22],
  "高分句式与排错": [11, 15, 23, 24, 25, 26, 27],
  "论证与数据精度": [0, 1, 5, 9, 12, 13],
};

export function isGrammarAnswerCorrect(unit, value) {
  const answer = cleanAnswer(value);
  return Boolean(answer) && unit[4].some((form) => cleanAnswer(form) === answer);
}

function mountGrammarCatalogue(container) {
  const foundation = "四级基础入门";
  const categories = ["全部", foundation, ...Object.keys(grammarCategories)];
  const status = { completed: "已完成", active: "进行中", new: "未开始" };
  container.innerHTML =
    '<header class="pageHead" style="flex-wrap:wrap"><div><span class="eyebrow">CET-4 → IELTS</span><h1>语法与论证精度</h1><p>从四级第 1 课「五大基本句型」开始，再用雅思图表和议论文练习改稿。</p></div>' +
    '<button type="button" class="btn green" data-grammar-cheatsheet-toggle aria-expanded="false" aria-controls="grammar-cheatsheet" aria-label="雅思写作/阅读 12 大高分句型速查卡">' +
    icon("book", 17) + '12 大高分句型速查卡' + icon("down", 14) + '</button></header>' +
    '<section id="grammar-cheatsheet" aria-label="雅思写作/阅读 12 大高分句型速查卡" hidden></section>' +
    '<div class="filters" role="group" aria-label="按语法分类筛选">' +
    categories
      .map((category) =>
        `<button type="button" class="pill" data-grammar-category="${esc(category)}">${esc(category)}</button>`
      )
      .join("") +
    '</div><div class="grammarCatalogue" data-grammar-cards></div>';
  const buttons = container.querySelectorAll("[data-grammar-category]");
  const cards = container.querySelector("[data-grammar-cards]");
  const referenceButton = container.querySelector("[data-grammar-cheatsheet-toggle]");
  const reference = container.querySelector("#grammar-cheatsheet");
  let referenceReady;

  async function toggleReference() {
    const open = referenceButton.getAttribute("aria-expanded") !== "true";
    referenceButton.setAttribute("aria-expanded", String(open));
    if (!open) {
      reference.hidden = true;
      return;
    }
    try {
      referenceReady ??= import("./grammar-cheatsheet.js")
        .then(module => module.mountGrammarCheatsheet(reference, referenceButton));
      await referenceReady;
    } catch {
      referenceReady = undefined;
      reference.textContent = "速查卡暂未载入，请收起后再试一次。";
    }
    if (referenceButton.getAttribute("aria-expanded") === "true") reference.hidden = false;
  }

  function show(category) {
    for (const button of buttons) {
      const selected = button.dataset.grammarCategory === category;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    const { attempts } = getState();
    const sections = [];
    function card(segment, title, label, context, attempt, count, contextLang) {
      const state = attempt?.completed ? "completed" : attempt ? "active" : "new";
      return `<a class="panel paperCard" href="#/accuracy/${segment}">
        <div class="sectionRow"><span class="roundNum">${esc(label)}</span>
          <span class="practiceStatus" data-state="${state}">${status[state]}</span></div>
        <h3>${esc(title)}</h3><p lang="${contextLang}">${esc(context)}</p>
        <span class="grammarCardCount">共 9 项 · 强化 ${drillScore(attempt?.drills, count)}/${count}</span></a>`;
    }
    function section(title, items) {
      return `<section><h2>${esc(title)}<small>（${items.length} 单元）</small></h2>
        <div class="weeksGrid">${items.join("")}</div></section>`;
    }
    if (category === "全部" || category === foundation) {
      const items = cet4GrammarUnits.map((lesson, i) => card(lesson.id, lesson.title, "第 " + (i + 1) + " 课",
        lesson.rule, attempts["accuracy:" + lesson.id], lesson.questions.length, "zh-CN"));
      sections.push(section(foundation, items));
    }
    if (category !== foundation) {
      const indices = category === "全部" ? grammarUnits.keys() : grammarCategories[category];
      const items = Array.from(indices, ix => {
        const [title, label, context] = grammarUnits[ix];
        return card(ix + 1, title, label, context, attempts["accuracy:" + ix], grammarDrills[ix].questions.length, "en");
      });
      sections.push(section(category === "全部" ? "雅思进阶与论证精度" : category, items));
    }
    cards.innerHTML = sections.join("");
  }

  function filter(event) {
    const button = event.target.closest("[data-grammar-category]");
    if (button) show(button.dataset.grammarCategory);
  }
  show("全部");
  referenceButton.addEventListener("click", toggleReference);
  container.addEventListener("click", filter);
  return () => {
    referenceButton.removeEventListener("click", toggleReference);
    container.removeEventListener("click", filter);
  };
}

function microLessonHtml(lesson) {
  const pairs = lesson.contrasts.map(([wrong, right, note]) => `
    <div class="grammarContrast">
      <p><span class="grammarMistake">错句 ❌</span><span lang="en">${esc(wrong)}</span></p>
      <p><span class="grammarCorrection">改正 ✅</span><span lang="en">${esc(right)}</span></p>
      <small>${esc(note)}</small>
    </div>`).join("");
  return `<details class="panel panelBody grammarLesson" open>
    <summary>规则速览与易错对照</summary>
    <p class="grammarRule">${esc(lesson.rule)}</p><div class="grammarContrasts">${pairs}</div>
  </details>`;
}

function drillQuestionHtml(question, i, record) {
  const id = "q" + (i + 1);
  const controls = question.type === "choice"
    ? `<div class="grammarOptions">${question.options.map((option, j) => `<label class="answerRadio">
        <input type="radio" name="grammar-${id}" data-drill-input="${id}" value="${esc(option)}"${record?.value === option ? " checked" : ""}>
        <span><b>${String.fromCharCode(65 + j)}.</b> <span lang="en">${esc(option)}</span></span></label>`).join("")}</div>`
    : `<label class="field">填写缺失的英语表达<input data-drill-input="${id}" lang="en" maxlength="200" autocomplete="off" value="${esc(record?.value || "")}"></label>`;
  return `<fieldset class="grammarQuestion" data-drill-question="${id}">
    <legend><span>Q${i + 1}</span> ${esc(question.prompt)}</legend>${controls}
    <button class="btn" type="button" data-drill-check="${id}">核对本题</button>
    <div data-drill-feedback="${id}" aria-live="polite"></div>
  </fieldset>`;
}

function drillPanelHtml(lesson, drills, levels) {
  const count = lesson.questions.length;
  const perLevel = count / levels.length;
  const score = drillScore(drills, count);
  return `<section class="panel panelBody grammarDrills" aria-labelledby="grammar-drill-heading">
    <h2 id="grammar-drill-heading" tabindex="-1">阶梯强化题组</h2>
    <div class="grammarMeter"><strong data-drill-score>阶梯强化 ${score} / ${count}</strong>
      <progress max="${count}" value="${score}" aria-label="阶梯强化答对题数"></progress></div>
    ${levels.map((level, tier) => `<section class="grammarTier" data-drill-tier="${tier}">
      <h3>${esc(level)}</h3>
      ${lesson.questions.slice(tier * perLevel, (tier + 1) * perLevel).map((q, j) => {
        const i = tier * perLevel + j;
        return drillQuestionHtml(q, i, drills?.["q" + (i + 1)]);
      }).join("")}
    </section>`).join("")}
    <div class="inlineBtns"><button class="btn green" type="button" data-drill-all>全部批改</button>
      <button class="btn" type="button" data-drill-retry>重做错题</button>
      <button class="btn" type="button" data-drill-show-all hidden>查看全部 ${count} 题</button></div>
    <output class="formStatus" data-drill-status aria-live="polite"></output>
  </section>`;
}

export function mountGrammarRoom(container, { unit, question } = {}) {
  const foundation = cet4GrammarUnits.find(lesson => lesson.id === unit);
  const ix = Number(unit) - 1;
  if (!foundation && (!Number.isInteger(ix) || ix < 0 || ix >= grammarUnits.length))
    return mountGrammarCatalogue(container);
  const u = grammarUnits[ix];
  const lesson = foundation || grammarDrills[ix];
  const attemptId = foundation?.id ?? ix;
  const route = "accuracy/" + (foundation?.id ?? (ix + 1));
  const key = "accuracy:" + attemptId, draft = key + ":edit", transfer = key + ":transfer";
  const levels = foundation ? ["基础辨析 · 四选一", "语境填空 · 写出表达"] : drillLevels;
  const completionMessage = foundation ? "已完成 · 新句子可继续修改。" : "已完成 · 改稿和新句子可继续修改。";
  const ids = lesson.questions.map((_, i) => "q" + (i + 1));
  let retryIds;
  let a = getState().attempts[key] || {};
  const save = (patch) => {
    a = saveAttempt(key, {
      labArea: "grammar",
      labTitle: lesson.title,
      labRoute: route,
      startedAt: getState().attempts[key]?.startedAt || new Date().toISOString(),
      ...patch,
    });
  };
  function render() {
    container.innerHTML =
      '<a class="miniAction" href="#/accuracy">← 全部语法练习</a><header class="pageHead"><div><span class="eyebrow">' +
      esc(foundation ? "四级基础入门 · " + lesson.label : u[1]) +
      "</span><h1>" + esc(lesson.title) +
      `</h1><div class="grammarJump"><span>共 9 项</span><button class="miniAction" type="button" data-grammar-ladder>阶梯强化 ${ids.length} 题 ↓</button>
        <button class="miniAction" type="button" data-grammar-core>${foundation ? "基础造句" : "原题三练"} ↓</button></div></div></header>` +
      microLessonHtml(lesson) + drillPanelHtml(lesson, a.drills, levels) +
      (foundation ? foundationTransferHtml() : originalExercisesHtml()) +
      renderStudyLinks({ page: "accuracy", unit, text: lesson.title });
  }

  function foundationTransferHtml() {
    return `<section class="panel panelBody rowSet" data-grammar-original tabindex="-1">
      <h2>基础造句迁移</h2><p>${esc(lesson.transfer.prompt)}</p>
      <label class="field">你的新句子（自动保存）<textarea data-transfer lang="en" rows="3">${esc(getDraft(transfer) || "")}</textarea></label>
      <details><summary>对照参考例句</summary><p lang="en">${esc(lesson.transfer.example)}</p></details>
      <div class="inlineBtns"><button type="button" class="btn green" data-finish>保存本次练习</button><a href="#/accuracy" class="miniAction">全部练习 →</a></div>
      <output data-status class="formStatus">${a.completed ? completionMessage : ""}</output></section>`;
  }

  function originalExercisesHtml() {
    return (
      '<section class="panel panelBody rowSet" data-grammar-original tabindex="-1"><h2>原题三练</h2><p class="scenarioText" lang="en">' +
      esc(u[2]) +
      '</p><div><span class="roundNum">01　语境填空</span><h3 lang="en">' +
      esc(u[3]) +
      '</h3><label class="field">填写缺失的英语表达<input data-gap value="' +
      esc(a.gap || "") +
      '"></label><button class="btn" data-check>核对表达</button><p class="formStatus" data-result>' +
      esc(
        a.checked
          ? (a.correct ? "答对。" : "请重新检查。") +
              " 可接受表达：" +
              u[4].join(" / ")
          : "",
      ) +
      '</p></div><div><span class="roundNum">02　编辑病句</span><blockquote lang="en">' +
      esc(u[5]) +
      '</blockquote><label class="field">用英文重写，保留原意<textarea data-edit rows="3">' +
      esc(getDraft(draft) || "") +
      "</textarea></label><details " +
      (a.shown ? "open" : "") +
      '><summary>对照一种改法与理由</summary><p lang="en">' +
      esc(u[6]) +
      "</p><p>" +
      esc(u[7]) +
      '</p></details></div><div><span class="roundNum">03　换题运用</span><p lang="en">' +
      esc(u[8]) +
      '</p><label class="field">你的新句子<textarea data-transfer rows="3">' +
      esc(getDraft(transfer) || "") +
      '</textarea></label></div><div class="inlineBtns"><button class="btn green" data-finish>保存本次练习</button><a href="#/accuracy" class="miniAction">全部练习 →</a></div><output data-status class="formStatus">' +
      (a.completed ? completionMessage : "") +
      "</output></section>");
  }

  const drillRecord = (id) => getState().attempts[key]?.drills?.[id];
  const drillItem = (id) => lesson.questions[ids.indexOf(id)];
  const targetFor = (id) => container.querySelector(`[data-drill-question="${id}"]`);

  function saveDrills(records) {
    save({ drills: { ...getState().attempts[key]?.drills, ...records } });
  }
  function updateScore() {
    const score = drillScore(getState().attempts[key]?.drills, ids.length);
    container.querySelector("[data-drill-score]").textContent = `阶梯强化 ${score} / ${ids.length}`;
    container.querySelector(".grammarMeter progress").value = score;
    container.querySelector("[data-drill-retry]").disabled =
      !ids.some(id => drillRecord(id)?.checked && !drillRecord(id).correct);
  }
  function updateFeedback(id, missing = false) {
    const feedback = container.querySelector(`[data-drill-feedback="${id}"]`);
    const record = drillRecord(id);
    if (!record?.checked) {
      feedback.className = missing ? "formStatus" : "";
      feedback.textContent = missing ? "请先作答，再核对本题。" : "";
      return;
    }
    const item = drillItem(id);
    feedback.className = "readFeedback" + (record.correct ? " correct" : "");
    feedback.innerHTML = `<strong>${record.correct ? "✓ 答对" : "✕ 待订正"}</strong>
      <p>参考答案　<span lang="en">${item.answers.map(esc).join(" / ")}</span></p>
      <p>${esc(item.explanation)}</p>`;
  }
  function restoreDrill(id) {
    const value = drillRecord(id)?.value || "";
    for (const control of targetFor(id).querySelectorAll("input")) {
      if (control.type === "radio") control.checked = control.value === value;
      else if (control.value !== value) control.value = value;
    }
    updateFeedback(id);
  }
  function grade(selected) {
    const records = {};
    const updatedAt = new Date().toISOString();
    for (const id of selected) {
      const record = drillRecord(id);
      if (!record?.value?.trim() || record.checked) continue;
      const item = drillItem(id);
      const correct = isDrillAnswerCorrect(item, record.value);
      records[id] = { value: record.value, checked: true, correct, updatedAt };
      const reviewKey = `accuracy-${attemptId}-${id}`;
      if (!correct && !getState().review[reviewKey])
        saveReview(reviewKey, {
          word: lesson.title + " · " + id.toUpperCase(),
          meaning: item.explanation,
          example: item.prompt + " → " + item.answers.join(" / "),
          category: "语法阶梯强化",
          blockId: "grammar",
          problem: {
            prompt: item.prompt,
            correctAnswer: item.answers.join(" / "),
            explanation: item.explanation,
            userAnswer: record.value,
            ...(item.type === "choice" ? { options: item.options, answer: item.options.indexOf(item.answers[0]) } : {}),
          },
          labRoute: route,
          drillId: id,
          due: new Date(Date.now() + 86400000).toISOString(),
        });
    }
    if (Object.keys(records).length) saveDrills(records);
    for (const id of selected) updateFeedback(id, !drillRecord(id)?.value?.trim());
    updateScore();
    const graded = selected.filter(id => drillRecord(id)?.checked);
    const correct = graded.filter(id => drillRecord(id).correct);
    container.querySelector("[data-drill-status]").textContent =
      `已批改 ${graded.length} 题，答对 ${correct.length} 题` +
      (graded.length === selected.length ? "。" : `，还有 ${selected.length - graded.length} 题未作答。`);
  }
  function showQuestions(selected) {
    for (const id of ids) targetFor(id).hidden = !selected.includes(id);
    for (const section of container.querySelectorAll("[data-drill-tier]"))
      section.hidden = !section.querySelector("fieldset:not([hidden])");
    container.querySelector("[data-drill-show-all]").hidden = !retryIds;
    container.querySelector("[data-drill-all]").textContent = retryIds ? "批改本轮错题" : "全部批改";
  }
  function redoWrong() {
    const wrong = ids.filter(id => drillRecord(id)?.checked && !drillRecord(id).correct);
    if (!wrong.length) return;
    retryIds = wrong;
    const updatedAt = new Date().toISOString();
    saveDrills(Object.fromEntries(wrong.map(id => [id, { value: "", checked: false, correct: false, updatedAt }])));
    wrong.forEach(restoreDrill);
    showQuestions(wrong);
    updateScore();
    container.querySelector("[data-drill-status]").textContent = `本轮重做 ${wrong.length} 道错题。`;
    targetFor(wrong[0]).querySelector("input").focus();
  }
  function input(e) {
    if (e.target.matches("[data-drill-input]")) {
      const id = e.target.dataset.drillInput;
      saveDrills({ [id]: { value: e.target.value, checked: false, correct: false, updatedAt: new Date().toISOString() } });
      updateFeedback(id);
      updateScore();
      container.querySelector("[data-drill-status]").textContent = "";
    } else if (e.target.matches("[data-edit]")) saveDraft(draft, e.target.value);
    else if (e.target.matches("[data-transfer]"))
      saveDraft(transfer, e.target.value);
    else if (e.target.matches("[data-gap]")) {
      save({ gap: e.target.value, checked: false, correct: false, gapUpdatedAt: new Date().toISOString() });
      container.querySelector("[data-result]").textContent = "";
    }
  }
  function click(e) {
    if (e.target.closest('.study-links a[href="#/coach"]') && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.preventDefault();
      openStudioCoach("polish", getDraft(transfer) || getDraft(draft) || u?.[5] || foundation.transfer.example,
        "请结合「" + lesson.title + "」检查句法，解释改法并保留原意。", undefined, "grammar");
      return;
    }
    const check = e.target.closest("[data-drill-check]");
    if (check) return grade([check.dataset.drillCheck]);
    if (e.target.closest("[data-drill-all]")) return grade(retryIds || ids);
    if (e.target.closest("[data-drill-retry]")) return redoWrong();
    if (e.target.closest("[data-drill-show-all]")) {
      retryIds = undefined;
      showQuestions(ids);
      container.querySelector("[data-drill-status]").textContent = "";
      return;
    }
    if (e.target.closest("[data-grammar-core]")) {
      container.querySelector("[data-grammar-original]").focus();
      return;
    }
    if (e.target.closest("[data-grammar-ladder]")) {
      container.querySelector("#grammar-drill-heading").focus();
      return;
    }
    if (e.target.closest("[data-check]")) {
      const val = container.querySelector("[data-gap]").value;
      const ok = isGrammarAnswerCorrect(u, val);
      save({ gap: val, checked: true, correct: ok, gapUpdatedAt: new Date().toISOString() });
      if (!ok)
        saveReview("accuracy-" + ix, {
          word: u[0],
          meaning: u[7],
          example: u[6],
          labRoute: route,
          due: new Date(Date.now() + 86400000).toISOString(),
        });
      container.querySelector("[data-result]").textContent =
        (ok ? "答对。" : "请重新检查。") + " 可接受表达：" + u[4].join(" / ");
    }
    if (e.target.closest("[data-finish]")) {
      const objectiveDone = foundation ? ids.every(id => drillRecord(id)?.checked) : a.checked && getDraft(draft)?.trim();
      if (!objectiveDone || !getDraft(transfer)?.trim()) {
        container.querySelector("[data-status]").textContent = foundation
          ? "请先批改 8 道强化题，再写下你的新句子。"
          : "先核对填空，再完成改稿和迁移题。";
        return;
      }
      save({
        completed: true,
        completedAt: a.completedAt || new Date().toISOString(),
      });
      container.querySelector("[data-status]").textContent = completionMessage;
    }
  }
  container.addEventListener("input", input);
  container.addEventListener("click", click);
  if (!a.startedAt) save({});
  render();
  ids.forEach(id => updateFeedback(id));
  updateScore();
  if (ids.includes(question)) targetFor(question).scrollIntoView({ block: "start" });
  const unsubscribe = subscribe(state => {
    const remote = state.attempts[key];
    if (state.syncStatus !== "synced") return;
    const transferField = container.querySelector("[data-transfer]");
    const savedText = getDraft(transfer) || "";
    if (transferField.value !== savedText) transferField.value = savedText;
    if (!remote || remote === a) return;
    const previous = a;
    a = remote;
    if (a.completed !== previous.completed)
      container.querySelector("[data-status]").textContent = a.completed ? completionMessage : "";
    for (const id of ids) {
      if (a.drills?.[id]?.updatedAt !== previous.drills?.[id]?.updatedAt) restoreDrill(id);
    }
    if (!foundation && (a.gap !== previous.gap || a.checked !== previous.checked || a.correct !== previous.correct)) {
      container.querySelector("[data-gap]").value = a.gap || "";
      container.querySelector("[data-result]").textContent = a.checked
        ? (a.correct ? "答对。" : "请重新检查。") + " 可接受表达：" + u[4].join(" / ")
        : "";
    }
    updateScore();
  });
  return () => {
    unsubscribe();
    container.removeEventListener("input", input);
    container.removeEventListener("click", click);
  };
}
