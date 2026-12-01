import { GUIDE_CHAPTER_DIRECTORY, GUIDE_QUESTIONS } from "./guide-directory.js";

// Thresholds use the British Council's published reference ranges where available.
// IELTS does not publish a universal cut score for every raw mark on every paper.
function bandRanges(thresholds) {
  return thresholds.map(([min, band], i) => ({
    min, max: i + 1 < thresholds.length ? thresholds[i + 1][0] - 1 : 40, band,
  }));
}

export const RAW_SCORE_TABLES = {
  listening: bandRanges([
    [0, 0], [1, 1], [2, 2], [3, 2.5], [5, 3], [7, 3.5], [11, 4], [13, 4.5],
    [16, 5], [18, 5.5], [23, 6], [26, 6.5], [30, 7], [32, 7.5], [35, 8], [37, 8.5], [39, 9],
  ]),
  reading_a: bandRanges([
    [0, 0], [1, 1], [2, 2], [3, 2.5], [5, 3], [7, 3.5], [10, 4], [13, 4.5],
    [15, 5], [19, 5.5], [23, 6], [27, 6.5], [30, 7], [33, 7.5], [35, 8], [37, 8.5], [39, 9],
  ]),
  reading_g: bandRanges([
    [0, 0], [1, 1], [2, 1.5], [3, 2], [6, 2.5], [9, 3], [12, 3.5], [15, 4], [19, 4.5],
    [23, 5], [27, 5.5], [30, 6], [32, 6.5], [34, 7], [36, 7.5], [37, 8], [39, 8.5], [40, 9],
  ]),
};

export function rawScoreToBand(mode, correct) {
  if (!Object.hasOwn(RAW_SCORE_TABLES, mode)) throw new RangeError("未知的听读估分类型");
  if (!Number.isInteger(correct) || correct < 0 || correct > 40) throw new RangeError("正确题数应为 0 至 40 的整数");
  return RAW_SCORE_TABLES[mode].find(range => correct <= range.max).band;
}

export function calculateOverallBand(l, r, w, s) {
  const scores = [l, r, w, s];
  if (!scores.every(score => typeof score === "number" && score >= 0 && score <= 9 && Number.isInteger(score * 2))) {
    throw new RangeError("单科分数应为 0 至 9 的整数或半分");
  }
  const average = (l + r + w + s) / 4;
  const overall = Math.round(average * 2) / 2;
  const nextBand = overall === 9 ? null : overall + 0.5;
  // A half-band gain in one skill adds 1/8 to the mean. Ties round upward.
  const neededHalfPoints = nextBand === null ? 0 : (nextBand - 0.25 - average) * 8;
  const fraction = average % 0.5;
  const ruleText = fraction === 0 ? "平均分恰好落在整分或半分上，可直接作为总分。"
    : fraction === 0.25 ? "平均分正好位于相邻两档的中点，按雅思规则向上取半档。"
    : "将平均分取到最近的整分或半分，得到 " + overall.toFixed(1) + "。";
  return { average, overall, nextBand, neededHalfPoints, ruleText };
}

const item = (title, detail) => ({ title, detail });
const link = (label, route) => ({ label, route });
const source = (label, url) => ({ label, url });
const official = {
  types: source("IELTS · 考试类型", "https://ielts.org/take-a-test/test-types"),
  recognition: source("IELTS · 全球认可机构", "https://ielts.org/organisations/ielts-for-organisations"),
  ukvi: source("IELTS · 英国签证认可的考试", "https://ielts.org/take-a-test/test-types/ielts-tests-for-uk-visas-and-immigration"),
  paper: source("BC · 中国大陆纸笔考试退市安排", "https://www.chinaielts.org/press-office/IELTS-Chinese-Mainland-Exam-Registration-2026-7-9"),
  release: source("BC · 机考出分与电子成绩单", "https://www.chinaielts.org/press-office/ielts-eTRF"),
  delivery: source("BC · 2026 年 10 月成绩单发放变更", "https://www.chinaielts.org/press-office/paper-trf"),
  retake: source("BC · 单科重考资格与流程", "https://www.chinaielts.org/book-ielts/one-skill-retake"),
  rules: source("BC · 入场与考试当日流程", "https://www.chinaielts.org/book-ielts/test-day/process-ielts"),
  booking: source("教育部教育考试院 · 雅思报名", "https://ielts.neea.cn/"),
  fees: source("教育部教育考试院 · 2026 年收费调整", "https://news.neea.edu.cn/IELTS/zh_CN/4411D51FC3C4BAEFE0630746C80A3901.html"),
  services: source("BC · 考试与考后服务费用表", "https://www.chinaielts.org/about-ielts/ielts"),
  eor: source("教育部教育考试院 · 成绩复议", "https://ielts.neea.cn/performancereview_cn.html"),
  format: source("IELTS · 四科考试结构与样题", "https://ielts.org/take-a-test/test-types/ielts-academic-test"),
  scoring: source("IELTS · 分数计算与评分标准", "https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail"),
  raw: source("British Council · 听读答对题数参考", "https://takeielts.britishcouncil.org/results/how-is-ielts-assessed"),
};

const overview = {
  intro: "先打开目标院校或签证项目的语言要求，找出考试全名、总分和最低单项分。带着这三条信息选场次，第一步就能报对。",
  sections: [
    {
      title: "一张成绩单能说明什么？",
      body: [
        "雅思（IELTS，全称 International English Language Testing System）用听、读、写、说四项任务评估英语沟通能力。考试由英国文化教育协会（BC）、IDP IELTS 和剑桥大学英语考评部门共同拥有。",
        "雅思覆盖 140 多个国家和地区，获得 12,000 多家院校、用人单位和专业机构认可。接收方自行规定用途和门槛。同一所大学的教育、法律专业与其他院系也可能要求不同。",
        "全科成绩通常从成绩单所列考试日（笔试日）起算两年。提交前同时核对学校的申请、入学或签证时间要求，并为官方送分留出时间。",
      ],
    },
    {
      title: "按用途选考试",
      table: {
        headers: ["考试类型", "常见用途", "报名前确认"],
        rows: [
          ["普通雅思 A 类（Academic）", "本科、硕博留学，或某些职业注册。", "在项目页面找到 IELTS Academic，抄下 overall 和 each component 两项要求。"],
          ["普通雅思 G 类（General Training）", "部分移民项目、工作培训及非学位课程。", "向接收机构核对类别。A 类阅读练习不能代替 G 类阅读的目标题量。"],
          ["IELTS for UKVI 学术类／培训类", "英国签证指定的安全英语考试（SELT）。", "语言班、预科尤其要查签证与录取信。如果要求 IELTS for UKVI Academic，就必须报认可考点的该场次。普通雅思成绩无法转为 UKVI。"],
          ["UKVI Life Skills（生活技能类）", "指定英国家庭、定居等签证路径考查听说。", "按签证要求选相应 CEFR 级别。结果为通过或未通过，不出四科九分制成绩。"],
        ],
      },
    },
    {
      title: "A 类与 G 类，练习材料怎么分？",
      items: [
        item("听力和口语相同", "两类使用相同的听力、口语考试结构与评分标准，可以一起练听写、对话和两分钟陈述。"),
        item("阅读看语境，也看题数", "A 类通常有三篇较长的学术性文章，G 类分三部分，从生活通知、工作文件读到一般话题长文。两类均为 40 题，同一目标 Band，G 类通常需要多答对几题。"),
        item("写作先分清 Task 1", "A 类用自己的话概述图表、地图或流程，选取主要特征做比较。G 类按对象和目的写信，覆盖给出的三个要点。Task 2 都要围绕题目表达并论证观点。"),
      ],
    },
    {
      title: "机考与纸笔的实际差别",
      body: ["中国大陆普通雅思自 2026 年 9 月 1 日、UKVI 自 7 月 1 日停止纸笔考试。以下对照可用于辨别旧版备考资料。在其他地区报考时请先查看当地可选场次。"],
      table: {
        headers: ["环节", "机考", "纸笔（传统方式）"],
        rows: [
          ["场次与出分", "一周多天、一天可有多场。早期常说 3–5 天，大陆自 2026 年 9 月起通常 1–5 天。", "过去多为固定日期，常见为笔试后第 13 天出分。"],
          ["听力收尾", "边听边输入，录音结束后只有 2 分钟检查。留意拼写、复数和空题。", "边听边在试卷作答，结束后另有 10 分钟誊写答题卡，逐题核对题号。"],
          ["阅读定位", "文章与题目分屏，可高亮关键词、做笔记和回看标记。", "在试卷上圈画和翻页，在答题卡上作答。两种方式的 60 分钟都含填答案时间。"],
          ["写作与口语", "键盘编辑、屏幕显示字数。大陆口语在考点通过视频与真人考官一对一交谈。", "手写、自己估算字数，修改时保证字迹清晰。纸笔场的口语也可能使用现场视频通话。"],
        ],
      },
    },
    {
      title: "第一次报考，先试一套再定日期",
      body: [
        "用同一副有线耳机和英文键盘做 10 道听力题，再计时写一篇 150 词短文。若常在切换题号或输入数字时丢分，接下来一周每天练十分钟机考操作，然后再测一次。",
        "单科重考（One Skill Retake，OSR）适合三科已达标、一科差一点的考生。符合资格的全科机考出分后，每次全科只有一次机会，须在原考试日起 60 天内完成一次单科考试，并使用同一身份证件。先取得院校或签证机构对 OSR 的明确答复，再付费。新成绩单会标注重考科目，也可选用原成绩单。",
      ],
      links: [link("对照听读估分", "#/guide/scoring"), link("查看报名步骤", "#/guide/registration")],
    },
  ],
  sources: [official.types, official.recognition, official.ukvi, official.paper, official.release, official.retake],
};

const subjects = {
  intro: "第一次做题可以先不限时，弄懂每科如何交答案。第二次开始，用正式考试的时长、题数和播放次数练习。",
  sections: [
    {
      kind: "subject", title: "听力 · 约 30 分钟，40 题",
      body: ["四个 Part 各 10 题，依次为日常对话、生活场景独白、教育或培训讨论、学术独白。每段录音只播放一次，可能听到英、澳、新西兰、北美等不同口音。"],
      items: [
        item("先读限制，再听信息", "NO MORE THAN TWO WORDS AND/OR A NUMBER 表示最多两个词，可另加一个数字，例如 2 red bags。第三个多余的词，即使意思正确，也会使答案超限。连字符组成的词通常算一个词。"),
        item("同时听意思和词尾", "先看空格前后的词，判断要填地点、日期还是可数名词。听见先前信息被更正时，跟到说话人最终确认的答案。写完检查 tickets 的 s 和 Thursday 的拼写。"),
        item("留足最后的检查时间", "机考边听边填，最后仅 2 分钟检查。传统纸笔在最后有 10 分钟誊写答题卡。听读填空可以统一写清楚的大写字母，仍须符合拼写、单复数和词数要求。"),
      ],
      links: [link("听力精练", "#/listening"), link("按套练剑雅真题", "#/pastpapers")],
    },
    {
      kind: "subject", title: "阅读 · 60 分钟，40 题",
      body: ["学术类读三篇文章，培训类读三部分材料，60 分钟内答完所有题目，没有额外誊写时间。可以用 15 / 20 / 25 分钟试做三部分，把最后几分钟留给漏题和拼写，也可根据实际难度调整。"],
      items: [
        item("常见任务 ①–③", "① 选择题要能指出排除项错在哪里。② 信息判断 TRUE / FALSE / NOT GIVEN 对照文中事实。③ 观点评断 YES / NO / NOT GIVEN 对照作者的主张。明确相反选 FALSE 或 NO，文中不能判定选 NOT GIVEN。"),
        item("常见任务 ④–⑦", "④ 标题匹配找段落主旨。⑤ 信息、人物或句尾匹配找具体对应。⑥ 句子、摘要、表格、流程或图示填空要读词数限制。⑦ 简答题提取题目要求的信息。做匹配前先确认选项能否重复使用。"),
        item("把同义改写记成一对", "例如题干说 declined，原文写 fell steadily，定位依据是同一变化方向。看到相同名词，还要核对主语、时间、范围和因果关系，尤其注意 all、only、some。"),
      ],
      links: [link("限时阅读", "#/reading"), link("拆解 TFNG 陷阱", "#/materials/reading-tfng-traps")],
    },
    {
      kind: "subject", title: "写作 · 60 分钟，两项任务",
      body: ["Task 1 至少 150 词，建议 20 分钟，占写作约 1/3。Task 2 至少 250 词，建议 40 分钟，占约 2/3。两项都必须写。可以试试先写 Task 2，第 40 分钟切回 Task 1，在两次模考中验证自己能否准时收笔。"],
      items: [
        item("Task 1 先判任务", "A 类先概述最重要的趋势或差别，再挑数字支持比较，不猜测数据背后的原因。G 类先认清收信人，再逐一回应题目要点，正式或非正式语气保持一致。"),
        item("Task 2 让论点站得住", "圈出题目要求讨论的对象和范围。每个主体段只推进一个理由，再写解释或具体例子。若题目要求讨论双边并给出观点，要为三部分都留位置。"),
        item("四项标准逐项自查", "TA（任务完成度，Task 1）或 TR（任务回应，Task 2）看是否答全。CC 看段落与句子的连贯衔接。LR 看词汇的范围和准确性。GRA 看语法结构的多样性与准确性。每篇的四项标准等权。"),
      ],
      links: [link("独立写作", "#/writing"), link("带作文去教练室", "#/coach")],
    },
    {
      kind: "subject", title: "口语 · 11–14 分钟，一对一",
      body: ["中国大陆考生在考点的视频口试室与真人考官交流。考官会录音并控制节奏。设备声音不清时立刻说明，让工作人员协助。"],
      items: [
        item("Part 1 · 4–5 分钟", "围绕居住地、学习、工作和日常兴趣作答。先回答问题，再补一句具体原因或经历。"),
        item("Part 2 · 3–4 分钟", "看题卡准备 1 分钟，写下人物、地点、转折和感受等提示词，随后独立说 1–2 分钟。考官到时会叫停，也可能再问一两个简短问题。"),
        item("Part 3 · 4–5 分钟", "从个人经历转向与上题有关的社会话题。练习给出判断、解释原因，再讨论一个例外，例如用城市与乡村来比较公共服务。"),
        item("四项标准与换题季", "FC 看流利度与连贯性，LR 看词汇，GRA 看语法范围与准确性，P 看发音是否易懂，四项等权。考生常把 1、5、9 月称作口语换题季，这是备考圈的观察，官方未承诺固定公开题库。用旧经历回答新的追问，比背整篇稿更能练出临场表达。"),
      ],
      links: [link("口语话题", "#/speaking"), link("练真实英语对话", "#/realenglish")],
    },
  ],
  sources: [official.format, official.rules, official.scoring],
};

const scoring = {
  intro: "录取条件里，overall 是四科总分，each component 是每科最低分。先用计算器试一组成绩，再看离目标总分和小分各差多少。",
  sections: [
    {
      title: "从四个小分算到总分",
      body: [
        "雅思用 0–9 Band 报告能力。9 代表熟练、准确地使用英语，7 代表能有效交流并处理较复杂的语言，6 代表虽有误用仍能应对交流，5 代表在熟悉情境中能把握大意。0 对应缺考或没有可评分的信息。全科成绩单给出四个单科分和一个总分。",
        "听、读、写、说对总分的权重相同。相加后除以 4，结果取最接近的整分或半分。恰好落在中点时向上取，所以 .25 进到 .5，.75 进到下一整数。单项提高 0.5，四科平均只提高 0.125。",
      ],
      table: {
        headers: ["听／读／写／说", "平均", "总分与原因"],
        rows: [
          ["6.5 / 6 / 6 / 6", "6.125", "6.0，距离 6.0 更近。"],
          ["6.5 / 6.5 / 6 / 6", "6.25", "6.5，位于 6.0 与 6.5 中点，向上取。"],
          ["7 / 6.5 / 6.5 / 6.5", "6.625", "6.5，距离 6.5 更近。"],
          ["7 / 7 / 6.5 / 6.5", "6.75", "7.0，位于 6.5 与 7.0 中点，向上取。"],
        ],
      },
    },
    {
      title: "听读每科 40 题，先看录取所需的正确题数",
      body: [
        "每题答对得 1 分，错题和空题得 0 分。听力与 A 类阅读答对 30 题通常约 7.0，G 类阅读 30 题约 6.0。将同类试卷记录在一起，连续三套的表现比单次峰值更有参考价值。",
        "估分器覆盖 0–40 题，以官方公布的典型分数为参考。实际试卷按难度换算，临界处上下浮动约一题（±1）就可能跨档。官方未公布所有低分段的统一逐题分界，表中低于 4 分的区间用于练习估算，0 题记为练习值 0。",
      ],
    },
    {
      title: "总分达标后，再读一遍单项条件",
      items: [
        item("6.5，四科均不低于 6.0", "例如听 7、读 7、写 5.5、说 6.5，均分 6.5，写作仍差 0.5。下周应先为写作安排反馈和重写。"),
        item("7.0，四科均不低于 6.5", "听 7、读 7、写 6.5、说 6.5 可以满足这一示例门槛。有的专业另设写作或口语门槛，应逐科对照。"),
        item("7.5 或更高", "部分竞争激烈的专业会列出 7.5 或更高的要求。查当年项目页的入学批次、总分、单项和成绩有效期，把原文记进计划。"),
      ],
    },
    {
      title: "用四六级经历选起点，再用四科诊断校正",
      body: ["下表是选择练习难度的粗略起点。四六级笔试没有雅思式真人一对一口试，其短文写作与雅思两项任务及 TR / TA 量表也不同。相同 CET 分数的两位考生，口语和写作可能相差很多。"],
      table: {
        headers: ["目前经历", "第一次诊断可以这样安排"],
        rows: [
          ["四级基础尚弱", "先从 5.5 以下的基础练习查漏，做一段听力、读一篇短文，再录一段 1 分钟回答。"],
          ["四级通过", "可从 5.0–5.5 练习难度起步，限时做 A 或 G 类的一套听读，再补写相应 Task 1。"],
          ["六级基础较稳", "可先试约 6.0 的起点，完成一套四科诊断，尤其检查能否独立论证和连续说两分钟。"],
        ],
      },
      links: [link("选择备考路线", "#/guide/roadmap")],
    },
  ],
  sources: [official.scoring, official.raw, source("IDP · 听读分段参考", "https://ielts.idp.com/thailand/results/how-ielts-is-marked")],
};

const registration = {
  intro: "以下流程以中国大陆教育部教育考试院（NEEA）的全科考试为例。把报名、口试、笔试和送分四个日期分别写进日历，付款前再与个人主页核对一次。",
  sections: [
    {
      kind: "timeline", title: "从注册到拿成绩的七步",
      items: [
        item("注册 NEEA 账号，核对证件", "进入 ielts.neea.cn，用本人常用邮箱和手机注册并保存 NEEA ID。按证件原件逐字核对姓名、拼音或护照英文拼写、证件号及有效期。发现信息有误，先联系官方更正，再占考位。"),
        item("预存考试费，保留交易记录", "按所选考试预付费用，在个人主页确认余额到账。2026 年大陆普通雅思与 UKVI 全科均为 ¥1,990。选位后还要提交报名表并确认扣款，看到“已注册考试”记录才算报名成功。"),
        item("确定城市、日期和考试类别", "建议提前 1–3 个月查看考位，这是规划余量。先查录取与签证所需 A / G / UKVI，再选校区、场次，确认日程能容纳口试。把送分截止日往前推，留出重考与成绩送达的时间。"),
        item("按场次预订口语时段", "大陆机考报名后，在“雅思考试官方服务平台”微信小程序查看本场预约窗口与截止时间。现在口试通常与笔试同日，未选由系统分配，最终以准考证为准。传统纸笔通常在报名截止前最后两天开放预订，口试可能在笔试前后一周内。大陆已停止安排纸笔场次。"),
        item("打印准考证，分开检查口、笔试地址", "按个人主页的准考证开放日打印 Admission Ticket。大陆机考一般在笔试前 2 天、旧纸笔一般在前 8 天开放。圈出两个考试的日期、时段、校区、校门、楼号和教室，保存路线与备用交通。"),
        item("要转考或退考，就在报名截止前办理", "在原场次截止前，通过个人主页申请并确认完成。转考先看新场是否有位，按系统缴费。退考退款会扣手续费。过了报名截止一般不能常规转退。突发情况请立即联系考试中心，按要求提交材料等候审核。"),
        item("查成绩、送分，必要时申请复议", "登录 NEEA 查成绩和下载 TRF（成绩单）。2026 年 10 月 1 日起，大陆全科只发电子成绩单，全科成绩发布后次日 10 点起下载，生活技能类仍发纸质成绩单。按接收方要求申请官方送分。EOR（Enquiry on Results）可申请重评一项或多项，复议后分数维持或提高，任一项提高即退还全部复议费。国际通行申请窗口是考试日起 6 周，大陆报考请出分时立即查看 NEEA 显示的具体截止日并尽早申请。"),
      ],
    },
    {
      title: "报名预算 · 中国大陆参考",
      table: {
        headers: ["项目", "2026 年参考费用", "付款前看这里"],
        rows: [
          ["普通雅思 A / G", "¥1,990", "旧攻略中的约 ¥2,170 是此前标准。"],
          ["UKVI A / G", "¥1,990", "旧标准约 ¥2,220。生活技能类为 ¥1,250。"],
          ["OSR 单科重考", "¥1,400", "确认成绩单日期、资格和接收方认可政策。"],
          ["转考／退考手续费", "¥380", "从 2026 年 1 月起调整，旧标准为 ¥420。"],
          ["全科考试成绩复议 EOR", "¥1,400", "可同时选一项或多项。生活技能类复议费用另计。"],
        ],
      },
      body: ["这些金额用于估算预算，实际缴费前请复核最新 NEEA 公告和个人主页显示金额。机考考后通常 1–5 天可查分，电子成绩单开放下载时间与出分时间不同。"],
    },
  ],
  sources: [official.booking, official.fees, official.services,
    source("BC · 口语安排与机考服务", "https://www.chinaielts.org/why-choose-ielts/humanized-services"),
    official.rules, official.delivery, official.eor,
    source("IELTS · 复议与转退考", "https://ielts.org/take-a-test/booking-your-test/cancellations-refunds-remarks-transfers")],
};

const examday = {
  intro: "把准考证上的报到时间和最后入场时间分别标出来。按“报到”安排出门。到校门、找到楼、存包和核验都需要时间。",
  sections: [
    {
      title: "出门前把随身物品分开装",
      table: {
        headers: ["物品", "带什么或如何处理"],
        rows: [
          ["必带 · 有效证件原件", "携带与报名完全一致的身份证或护照等获准证件原件。过期证件、复印件、电子截图无效。勿仅持临时或电子身份证前往。若遗失，立即向报名机构和考点核实补救条件。"],
          ["必带 · 纸质准考证", "打印完整的 Admission Ticket，放在容易拿到的夹层。报到时出示，进答题区时按监考要求收存。"],
          ["考场配发 · 草稿和文具", "大陆传统纸笔考场提供铅笔和橡皮。机考按说明使用发放的草稿材料。不得自带草稿纸、笔记或字典入场，考后把配发材料留在座位。"],
          ["禁带入场 · 电子与计时设备", "存包前先取消所有闹钟，再彻底关掉手机。手表（含普通表）、手环、耳机、耳塞式电子设备均放到指定区域。考场耳机由工作人员提供。"],
        ],
      },
    },
    {
      kind: "timeline", title: "笔试日上午场 · 从到场到离开",
      body: ["以下以计划 09:00 开始的大陆上午场为例，开考及收卷时间为示意。必须按本人准考证、考点通知和现场口令行动。下午场、晚场的签到时间不同。"],
      items: [
        item("07:30–08:00 · 到达与候场", "提前吃好熟悉的早餐，预留交通时间，按考点入口标识找到候考区。上午机考请在 08:00 到场。存包前先去洗手间。"),
        item("08:00–08:30 · 存包和身份核验", "手机关机，按现场安排完成证件核验、拍照或指纹采集、安检和签到。上午场 08:30 截止入场！走到校园或还在排队找楼，都不等于已经完成报到。"),
        item("08:30–09:00 · 找座位、试音", "核对姓名、考号和考试类别，按指示登录并戴上耳机。试音时确认左右声道和音量，有杂音立刻举手。在监考发出开始指令前请等候。"),
        item("09:00–11:45 · 听 → 读 → 写连续作答", "三科之间没有固定休息。听力期间不能去洗手间。阅读、写作可在说明结束后至该科最后 10 分钟之前举手申请，获准后离开，计时继续。机考依指示隐藏屏幕，回来须重新核验。设备故障立即举手。"),
        item("11:45–12:00 · 停笔与离场", "以现场结束口令为准，一听到停笔就放下笔、停止操作，哪怕还差一个字母。等候收材料与离场指令，带走证件和存放的物品。对设备或考试过程有疑问，当场向监考反映。"),
      ],
    },
    {
      kind: "timeline", title: "口试日 · 预留半小时",
      items: [
        item("提前 30 分钟 · 报到候考", "口试可能在另一栋楼，按口试地址抵达，出示与报名一致的证件，完成存包、核验和安检。口试开始前 15 分钟即截止入场。例如 14:00 面试，应在 13:30 到场，13:45 已截止。"),
        item("进入独立视频口试室 · 先测试通话", "工作人员布置摄像头、耳机并协助测试。保证脸部在画面中，听不清或看不见题卡请马上说明，等工作人员指引。"),
        item("11–14 分钟 · 和真人考官交谈", "核验身份后完成三个部分。Part 2 使用考场提供的纸笔做一分钟笔记。结束后等工作人员带领离场，带走自己的证件。"),
      ],
    },
  ],
  sources: [official.rules, official.booking, source("苏州大学雅思考点 · 证件与入场须知", "https://jxjy.suda.edu.cn/ysksxz/list.htm")],
};

export const GUIDE_CHECKLIST = [
  { id: "requirements", group: "起步准备", title: "抄下目标项目的语言要求", detail: "记录申请批次、总分、四科最低分、是否要求 UKVI，以及最后收分日。", route: "#/guide/overview" },
  { id: "test-type", group: "起步准备", title: "确认考试全名与考点", detail: "对照接收方原文，在报名页面核对普通／UKVI 与 A／G 类型，记下城市和校区。", route: "#/guide/registration" },
  { id: "baseline", group: "起步准备", title: "完成一次四科诊断", detail: "计时做听读，写两篇作文，再录一次口述。保存首次成绩和最吃力的一个环节。", route: "#/pastpapers" },
  { id: "target-band", group: "起步准备", title: "算出每科离目标还差多少", detail: "输入四个单项估分，在计划中写下最先要提高的一个小分。", route: "#/guide/scoring" },
  { id: "weekly-plan", group: "起步准备", title: "确定每周可练习的时段", detail: "选适合起点的路线，把听读练习、口写输出和周末复盘分别排入日程。", route: "#/plan" },
  { id: "booking", group: "起步准备", title: "保存报名成功记录", detail: "确认证件信息、考试日期和扣款状态，单独标出口试预约及转退截止时间。" },
  { id: "ticket", group: "考前一周与当天", title: "打印完整准考证", detail: "在 NEEA 个人主页确认口试和笔试的日期、地址、报到及最后入场时间。" },
  { id: "journey", group: "考前一周与当天", title: "走一遍从家到考场的路线", detail: "查清指定入口、教学楼和早班交通，给换乘与进校园各留余量。" },
  { id: "id-pack", group: "考前一周与当天", title: "把有效证件原件和准考证装袋", detail: "按报名资料逐个核对证件号及有效期，把纸质准考证放在同一袋内。" },
  { id: "rehearsal", group: "考前一周与当天", title: "按正式时段完成最后一次演练", detail: "一次播完听力，不暂停，阅读和写作不加时。检查耳机音量、键盘输入和切题操作。", route: "#/mocks" },
  { id: "storage", group: "考前一周与当天", title: "关掉闹钟，收好电子设备", detail: "在存包处彻底关闭手机，摘下手表和耳机，随身口袋清空，不带草稿纸。" },
  { id: "arrival", group: "考前一周与当天", title: "按报到时间抵达候考区", detail: "吃早餐、去洗手间，提早到候考区等核验。口试至少早到 30 分钟，并核对自己的场次。" },
];

const roadmap = {
  intro: "按最近一次四科限时表现选起点。每天能留给英语的时间不同，可以拉长阶段。完成本阶段的验收任务后，再进入下一阶段。",
  sections: [{
    title: "怎样判断该进到下一阶段？",
    body: ["每周用同类型、未做过的一组题复测，记录用时、正确率，以及一项写作或口语反馈。若只是记住旧题答案，就换新材料验证。连续两次稳定完成当前任务，再把练习时间拨给下一阶段。以下目标是练习方向，实际进度取决于训练时间与反馈质量。"],
  }],
  sources: [official.format, official.scoring],
};

export const GUIDE_ROADMAPS = [
  {
    id: "zero", label: "零基础／四级未过", target: "目标 5.5–6.0", duration: "4–6 个月",
    daily: [
      item("25 分钟 · 词汇与句子", "学习 8–12 个在练习里见过的词，读音、搭配、造句各做一遍。"),
      item("30 分钟 · 听读输入", "听一段短对话并听写日期、姓名或数字，再读一段生活或学术短文找主旨。"),
      item("25 分钟 · 口写输出", "隔天交替做短文仿写和一分钟口述，结束时修改三处能具体说清的问题。"),
      item("10 分钟 · 不看答案回忆", "合上笔记复述当天的材料，重做昨天最容易错的两题。"),
    ],
    phases: [
      item("第 1–6 周 · 把句子读清楚", "练高频词、基本时态和主谓宾。验收时读懂一段 150 词短文，并用五句英语说明大意。"),
      item("第 7–12 周 · 建立四科题感", "每周接触四个科目。从单个 Part 和短段落练起，做到能独立完成听力 Part 1、写出有首尾的主体段。"),
      item("剩余 1–3 个月 · 接近正式时长", "从半套逐渐加到整套，补上 Task 1、Task 2 与口述。连续两套记录听读分数，每周找一次口写反馈。"),
    ],
    links: [link("从四级语法起步", "#/accuracy/cet4-1"), link("建立个人词库", "#/words"), link("练习生活听力", "#/listening")],
    rhythm: "建议每天 90 分钟，可拆成早晚两次。每周学习五天，一天复测，一天补漏或休息。即使当天时间紧，也保留十分钟回忆。",
  },
  {
    id: "cet4", label: "四级通过／5.0–5.5 起步", target: "目标 6.5", duration: "2–3 个月",
    daily: [
      item("35 分钟 · 听力与重听", "先做一组题，再对照原文找三处没有听出的连读或改口。"),
      item("35 分钟 · 阅读与证据", "限时读一篇文章，为每处错误写下原文证据及题干中的同义表达。"),
      item("35 分钟 · 交替练口写", "写作日做一项完整任务并检查。口语日录 Part 2，补两个 Part 3 追问。"),
      item("15 分钟 · 把错题再做一次", "复查词数限制、单复数及拼写，盖住旧答案重做。"),
    ],
    phases: [
      item("第 1–2 周 · 查明失分来源", "计时做一次四科基线。把错题分为看不懂、定位错和来不及三类，为最高频的一类设周目标。"),
      item("第 3–6 周 · 专攻两类薄弱题", "例如听力地图与阅读判断。每周做两次同类练习、写两篇短文、录三次回答，用新题追踪改正率。"),
      item("最后 2–6 周 · 检验 6.5 与小分", "每周安排整套听读和一次完整写作。用算分器检查 6.5 / 6.0 门槛，最弱一科每周至少重做一次。"),
    ],
    links: [link("阅读定位练习", "#/reading"), link("判断题专题", "#/materials/reading-tfng-traps"), link("组织写作答案", "#/writing")],
    rhythm: "建议每天 2 小时。平日每次只改一种错误，周末用未做过的题看它是否还会出现。",
  },
  {
    id: "cet6", label: "六级水平／6.0 起步", target: "目标 7.0+", duration: "1.5–2 个月",
    daily: [
      item("45 分钟 · 限时听读", "隔天切换科目，重点查难段和干扰项。每次找出一道靠猜答对的题。"),
      item("45 分钟 · 写作与重写", "限时写 Task 2 或两轮 Task 1，按四项标准标出论证、概述或语言中的薄弱点。"),
      item("20 分钟 · 讨论抽象话题", "挑一个社会议题，录下观点、理由、反例，再听是否清晰连贯。"),
      item("10 分钟 · 修正表达", "选当天用错的两个搭配，各造一个与自己经历有关的句子。"),
    ],
    phases: [
      item("第 1 周 · 从真实分项出发", "做完整模拟，尤其对照写作和口语评分描述，确定限制 7.0 的是总分还是小分。"),
      item("第 2–4 周 · 从做对到讲清", "听读错题必须能指出证据。写作每周重写两个主体段，口语练从个人体验延伸到群体影响。"),
      item("最后 2–4 周 · 压缩波动", "在正式时段进行两次以上新卷模拟，把近三套四科成绩并列，对不稳定的一科进行重复反馈。"),
    ],
    links: [link("剑雅真题库", "#/pastpapers"), link("讨论真实议题", "#/realenglish"), link("获得写作反馈", "#/coach")],
    rhythm: "建议每天 2 小时。把每周一次批改后的重写或重录放在做新题之前，同一问题连续两次得到改善再换重点。",
  },
  {
    id: "sprint", label: "已有基础／考前 30 天冲刺", target: "争取提分 0.5–1.0", duration: "30 天",
    daily: [
      item("50 分钟 · 最高优先单科", "围绕一个失分点练习，如 Task 2 未回应双边，或听力第三部分总跟错说话人。"),
      item("40 分钟 · 限时输入", "按真实时段轮换听读，次日复测上一套中没有稳定解决的题型。"),
      item("25 分钟 · 保持输出", "用陌生题卡做完整口述，或限时写 Task 1，一次检查一个评分维度。"),
      item("15 分钟 · 对照与回测", "把当天错误写成下次能执行的动作，顺手核对准考证时间与考前事项。"),
    ],
    phases: [
      item("第 1–5 天 · 确定最划算的改进", "计时做一套新题，算出差几次单项半分提升。挑出最影响门槛的两个错误，其余科维持手感。"),
      item("第 6–21 天 · 单点练习加模拟", "每三天做一次专项回测，每周做一次完整模拟，比较新卷同类错误是否减少。"),
      item("第 22–30 天 · 稳定节奏并演练报到", "提前完成最后一套模拟和复盘。最后两天轻量复习，按准考证确认路线、证件和闹钟。"),
    ],
    links: [link("模拟考试", "#/mocks"), link("重新估算总分", "#/guide/scoring"), link("核对考前清单", "#/guide/examday")],
    rhythm: "示例每天 130 分钟，整套模拟日按正式时长替换。目标涨幅是规划参考，临近考试以稳定小分和作息为先。",
  },
];

export const GUIDE_PITFALLS = [
  { id: "wrong-test", wrong: "看到“雅思”就订场，拿成绩时才看语言班要求。", right: "在录取信里圈出 IELTS for UKVI 或 SELT，确认考试全名和认可考点，再付款。", label: "核对考试类型", route: "#/guide/overview" },
  { id: "overall-only", wrong: "总分算到 6.5，就当作已经满足录取条件。", right: "把听读写说四项最低要求各填一行。总分达标后，仍要逐一核对每科。", label: "试算总分与小分", route: "#/guide/scoring" },
  { id: "transfer", wrong: "用纸笔资料练机考，打算最后十分钟才录入听力答案。", right: "边听边填，最后两分钟只查空白、拼写和复数。练习时按同一方式计时。", label: "做一次听力精练", route: "#/listening" },
  { id: "tfng", wrong: "阅读题没找到证据就选 FALSE。", right: "先写下能反驳命题的原句。只有矛盾才选 FALSE。缺了决定性信息，应选 NOT GIVEN。", label: "练判断题证据定位", route: "#/materials/reading-tfng-traps" },
  { id: "essay", wrong: "背好开头和结尾，作文长度够了就交。", right: "把题目分成几个必须回应的要求，逐段检查自己的理由、例证和结论是否对应。", label: "限时写一篇作文", route: "#/writing" },
  { id: "speaking", wrong: "把换题季的话题背成逐字稿，听到关键词就背。", right: "同一段经历准备两个讲述角度，每次先听清具体问题，再增加一个相关细节。", label: "换题卡重新口述", route: "#/speaking" },
  { id: "new-tests", wrong: "对过答案立刻做下一套，旧题只记住选项字母。", right: "重听一句或找回一行证据，把错因写成一个动作。隔两天用陌生同类题验证。", label: "回到剑雅真题", route: "#/pastpapers" },
  { id: "late", wrong: "按开考时间导航到学校，临场再找楼和存包。", right: "用报到时间倒推交通，提前核对口笔试两个地址。口试在开始前 15 分钟就停止入场。", label: "检查我的考前清单", route: "#/guide/examday" },
];

const faq = {
  intro: "输入“复盘”“字数”或“UKVI”等关键词，点开问题查看做法。遇到报名和考点安排，请用个人主页上的场次信息核对。",
  sections: [],
  sources: [official.booking, official.rules, official.scoring, official.ukvi,
    source("IELTS · 考官如何进行口语面试", "https://ielts.org/news-and-insights/dont-overdo-it-how-to-ace-your-ielts-speaking-test")],
};

const chapterContent = { overview, subjects, scoring, registration, examday, roadmap, faq };
export const GUIDE_CHAPTERS = GUIDE_CHAPTER_DIRECTORY.map(chapter => ({ ...chapter, ...chapterContent[chapter.id] }));

const faqAnswers = {
  validity: "找到成绩单上的 Test Date，全科考试通常从这个笔试日期起算两年。举例说，笔试是 2026 年 3 月 7 日，即使 3 月 10 日才查到成绩，申请时也要围绕 2028 年 3 月 7 日这个两周年节点倒排。单科重考沿用原全科考试日期。临近两周年时，给接收机构发邮件，确认它要求在哪一天仍有效，是递交申请、收到成绩，还是正式入学当天，并给送分留出时间。",
  capitals: "可以。听力和阅读的填空答案可全用大写，例如题目限一个词，录音说活动地点是 the garden，就填 GARDEN。全大写能减少判断首字母大小写的时间，但如果原句要求复数 GARDENS，漏掉 S 仍会出错。如果题目要求填选项字母，只写指定字母。选一种自己写得快、读得清的格式，平时也照此练习。",
  interruption: "被打断这件事本身不会扣分。考官需要在 11–14 分钟内完成三个部分，也可能已经听到了足够的信息，准备追问。特别是 Part 2，时间到了即便你讲到半句也会被叫停。停下来听清下一问，直接回答即可。练习时可以把两分钟计时器设成响铃，用一句话先讲清人物或事件，再补细节，这样即使时间用完也已说出了重点。",
  repeat: "可以。如果漏听了一句，直接问 “Could you repeat the question, please?”。Part 1 的问题比较固定，准备好再听一次原问。Part 3 是讨论，如果只是不明白一个指代或观点，可以问 “When you say ‘local services’, do you mean things like libraries?”。得到确认后就展开自己的回答。如果问题来自视频音量过小或断音，要当场说明，让考官和工作人员知道设备出了问题。",
  "word-count": "Task 1 至少 150 词，Task 2 至少 250 词。写得过短往往意味着少交代了关键比较、漏答了题目的一部分，或没有充分解释观点。没有通用的“少十个词就扣半分”公式。超过最低词数本身不会扣分，也不会换来额外分数。机考看屏幕词数，手写练习时先估出自己每行的词数。若只差一两句，回到题目补一项有用的比较或例子，最后留两三分钟检查动词和拼写。",
  spelling: "标准英式和美式拼写都被接受，例如 colour / color、centre / center。写作文时挑熟悉的一套，在同一篇文章里保持一致，能让最后检查更容易。听力中若有人逐个字母拼出姓名或地名，就按听到的字母填。阅读中要求从原文摘词时，直接抄文本的拼写，同时核对单复数和字数限制。",
  cambridge: "先选和自己报名相同的 Academic 或 General Training。可以从拾阶英语「剑雅真题库」里的剑 17 Test 1 开始，两类都有配套听力、阅读和写作任务。第一天只做一部分听力和一篇阅读，记录用时以及能在原文中找到证据的题数。熟悉题型后再限时做完整套题。留一套从没听过、没看过答案的题给考前模考，才能看清第一次作答的真实速度。",
  review: "① 遮住答案限时作答，给每道不确定的题做标记，保留第一次的选项。② 对答案后回到原文，阅读抄出证据句，听力找到对应的录音位置。③ 在错题旁写出触发错误的词，比如题干用 cost，原文用 fee，或者转折后的数字才是最终报价。④ 隔两天不看笔记重做，再找一道同题型的新题。能指出证据、说清另一选项为什么错，才算这道题复盘完成。",
  "missed-blank": "音频只播一遍。比如第 13 题电话号码漏了一位，先记下自己确定的部分或做个标记，马上看第 14 题的提示词。听到说话人转向下一个地点、价格或日期，就跟着新信息继续填。最后再回来按题意补一个合理答案，答错没有倒扣。机考结尾只有约两分钟检查，优先确认题号、拼写和复数，别把十几道答案留到这时才输入。",
  "two-tests": "可以在已有一场全科考试报名的情况下，再预订另一场可选考试。大陆考生在 NEEA 的已注册考试里先记下第一场日期，再进入考位列表，核对第二场开放的日期、场次间隔和两次报名的转退截止日。系统显示不可选时，换到更晚的考期，再确认两场口试安排。两次报名要分别付费。第一场达到目标后，第二场仍须在其截止日前自行办理退考，才有机会按规定退回相应费用。",
  ukvi: "普通 IELTS 不能直接改成 IELTS for UKVI，已经取得的普通成绩单也无法补发成带 UKVI 编号的版本。报英国预科或语言班，先把录取信中的语言条件发给学校，问清是否需要受认可的安全英语考试（SELT）、要 Academic 还是其他类别，以及单项最低分。若确认必须考 UKVI，核对原场次的退考期限和手续费，再从对应入口选择获批考点重新报名。",
  "weekly-loop": "可以先给自己一周每天 30 分钟。周一在「智能计划」定下一个具体目标，如“阅读判断题能指出原文证据”。周二用「限时阅读」做一组题，周三到「剑雅真题库」回听一段听力、核对原文。周四留一段「口语考场」录音并回听，周五用「写作批改」改写一个论证段。周六挑两道错题遮住答案重做。周日打开「学习报告」看记录，再从「雅思错题本」挑一个仍会重复的错误，排进下周计划。",
};

export const GUIDE_FAQS = GUIDE_QUESTIONS.map(question => ({
  ...question,
  answer: faqAnswers[question.id],
}));
