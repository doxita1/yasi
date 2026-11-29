import { bank, wordStatus } from "./core-word-bank.js";
import { getDay } from "./curriculum.js";
import { objectiveScore } from "./exam-desk.js";

export const sentenceExamples = [
  {
    label: "让步与比较",
    text: "Although the library closes early on Fridays, students who live nearby still borrow more books than those who commute.",
    core: "Students still borrow more books.",
    clause:
      "Although 引出开放时间这个让步条件。第一个 who 限定 students，第二个 who 限定比较对象 those。",
    word: "commute · 通勤；those 代替 students，避免重复名词。",
    rewrite:
      "Despite the library's early closing time on Fridays, students living nearby still borrow more books than commuters do.",
  },
  {
    label: "非限定性从句",
    text: "The survey, which followed the same families for a decade, revealed a gradual shift in how people travel to work.",
    core: "The survey revealed a gradual shift.",
    clause:
      "两处逗号之间的 which 从句补充 survey 的研究方法。how 从句指出变化的具体方面。",
    word: "a gradual shift · 逐步的转变；follow 此处指持续追踪。",
    rewrite:
      "After tracking the same families for ten years, the survey found that commuting habits had gradually changed.",
  },
  {
    label: "条件与倒装",
    text: "Only when the second trial produced similar results did the researchers feel confident enough to publish their findings.",
    core: "The researchers felt confident enough to publish their findings.",
    clause:
      "Only when 把条件前置，主句发生部分倒装。恢复陈述语序时把 did feel 还原为 felt。",
    word: "publish findings · 发表研究结果；trial 在本句指试验。",
    rewrite:
      "The researchers felt ready to publish their findings only after the second trial yielded similar results.",
  },
  {
    label: "主语从句",
    text: "What makes the new timetable difficult to implement is the shortage of drivers during the morning rush.",
    core: "What makes the new timetable difficult to implement is the shortage of drivers.",
    clause:
      "What 引出的整段作主语，主句系动词是 is。during 短语限定司机紧缺的时间。",
    word: "implement a timetable · 实行时刻表；a shortage of 指供应不足。",
    rewrite:
      "A shortage of drivers during the morning rush makes it difficult to introduce the new timetable.",
  },
  {
    label: "因果与目的",
    text: "Because the first draft relied on outdated figures, the team revised its estimates before presenting the proposal to the board.",
    core: "The team revised its estimates.",
    clause:
      "Because 说明修正的原因。before presenting 说明动作顺序，presenting 的逻辑主语也是 the team。",
    word: "revise an estimate · 修正估算；the board 指董事会。",
    rewrite:
      "The team updated its estimates before taking the proposal to the board because the original figures were out of date.",
  },
  {
    label: "对照与范围",
    text: "While some residents welcomed the new cycle lane, others argued that its benefits would be limited unless the route extended beyond the station.",
    core: "Others argued that its benefits would be limited.",
    clause:
      "While 在这里对照两方意见。that 引出 argued 的内容，unless 给出使效益受限的条件。",
    word: "extend beyond · 延伸到……之外；benefits 表示某项措施的益处。",
    rewrite:
      "Some residents welcomed the cycle lane, but others saw little benefit in it unless it continued past the station.",
  },
];

const markRules = [
  [
    /\b(?:although|though|even though|whereas|while)\b/gi,
    "让步或对照，while 也可表示同时发生",
  ],
  [/\b(?:because|since|as)\b/gi, "检查原因、时间或方式与主句的关系"],
  [
    /\b(?:unless|if|provided that|as long as)\b/gi,
    "条件限定，确定结论在什么情况下成立",
  ],
  [
    /\b(?:which|who|whom|whose|that)\b/gi,
    "检查是否指回前面的名词，或引出动词的内容",
  ],
  [
    /\b(?:when|before|after|until|once|where)\b/gi,
    "核对发生的时间、先后或地点",
  ],
];
const tokens = (text) =>
  String(text).match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || [];
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const end = (text) => text.replace(/[,;:\s.!?]+$/, "") + ".";
const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
const sentences = (text) =>
  text
    .split(/\r?\n/)
    .flatMap((line) =>
      [...segmenter.segment(line)].map((s) => s.segment.trim()),
    )
    .filter((s) => tokens(s).length);
const wordIndex = new Map(bank.map((w) => [w.term.toLowerCase(), w]));
function wordInBank(w) {
  const word = w.toLowerCase();
  const base = word.replace(/(?:ing|ed|es|s)$/, "");
  return [
    word,
    word.replace(/ies$/, "y"),
    word.replace(/s$/, ""),
    base,
    base + "e",
  ]
    .map((key) => wordIndex.get(key))
    .find(Boolean);
}

function mainClause(text) {
  // Preserve source offsets. A comma or conjunction inside a relative clause
  // must not split the surrounding main clause or disappear from the rewrite.
  const relative = /,\s*(?:which|who|whom|whose)\b[^,]+,/gi;
  const masked = text.replace(relative, (span) => "_".repeat(span.length));
  const opening =
    /^(although|though|even though|because|since|while|if|when|unless|after|before)\b[^,]+,\s*/i.exec(
      masked,
    );
  const start = opening?.[0].length || 0;
  const ending = /\s+(because|although|unless|even though)\s+/i.exec(
    masked.slice(start),
  );
  const stop = ending ? start + ending.index : text.length;
  const core = text.slice(start, stop).replace(relative, "").trim();
  const lead = opening && {
    marker: opening[1],
    clause: text.slice(opening[1].length, start).replace(/,\s*$/, "").trim(),
    independent: text.slice(start),
  };
  const tail = ending && {
    marker: ending[1],
    clause: text.slice(stop + ending[0].length).replace(/[.!?]+$/, ""),
    independent: text.slice(0, stop),
  };
  return { core: end(capital(core.trim())), lead, tail };
}

function readSentence(sentence) {
  const words = tokens(sentence);
  const notes = markRules
    .flatMap(([re, meaning]) =>
      [...sentence.matchAll(re)].map((m) => ({
        at: m.index,
        marker: m[0],
        meaning,
      })),
    )
    .sort((a, b) => a.at - b.at);
  const example = sentenceExamples.find(
    (s) => s.text.toLowerCase() === sentence.toLowerCase(),
  );
  const split = mainClause(sentence);
  const vocab = [
    ...new Set(
      words
        .filter((s) => s.length > 3)
        .map(wordInBank)
        .filter(Boolean),
    ),
  ]
    .sort((a, b) => b.term.length - a.term.length)
    .slice(0, 3);
  const keyWords = vocab
    .map((w) => w.term + " · " + (w.gloss || w.nuance || w.definition))
    .join("\n");
  const candidates = [...new Set(words.filter((w) => w.length > 4))]
    .sort((a, b) => b.length - a.length)
    .slice(0, 3);
  let rewrite, why;
  if (example) {
    rewrite = example.rewrite;
    why = "对照原句，标出两种说法共同保留的条件与结论。";
  } else if (split.lead) {
    const { marker, clause, independent } = split.lead;
    rewrite = end(
      capital(independent.replace(/[.!?]+$/, "")) +
        ", " +
        marker.toLowerCase() +
        " " +
        clause,
    );
    why = "将开头的从句后移，先读结论，再补上原句中的条件或背景。";
  } else if (split.tail) {
    const { marker, clause } = split.tail;
    const independent = split.tail.independent.replace(
      /^(?:The|An?|This|That|They|We|She|He|It|These|Those)\b/,
      (word) => word.toLowerCase(),
    );
    rewrite = end(
      capital(marker.toLowerCase()) + " " + clause + ", " + independent,
    );
    why = "把从句前置，用逗号隔开主句，再核对两部分的逻辑关系。";
  } else {
    const tightened = simplify(sentence);
    rewrite =
      tightened.text !== sentence
        ? tightened.text
        : "Original: The project was delayed due to the fact that costs rose.\nRevision: The project was delayed because costs rose.";
    why =
      tightened.text !== sentence
        ? tightened.reasons.join(" ")
        : "精简原因状语的对照示例。用同一方法检查原句能否删去冗词，并保留限定范围。";
  }
  return {
    count: words.length,
    sections: [
      {
        title: "句子主干",
        quote: example?.core || split.core,
        text:
          words.length +
          " 个英文词。" +
          (example
            ? "先把这部分独立读一遍，再放回修饰语。"
            : "这是按标点和连接词筛出的主句候选。先圈出主语和限定动词，再检查保留下来的从句。"),
      },
      {
        title: "修饰与从句",
        text:
          example?.clause ||
          (notes.length
            ? notes.map((n) => n.marker + " · " + n.meaning).join("\n")
            : "未找到常用从句标志。留意介词短语、分词和可能省略了关系词的定语从句。"),
      },
      {
        title: "核心词汇",
        text:
          example?.word ||
          keyWords ||
          (candidates.length
            ? "圈词候选：" +
              candidates.join(" / ") +
              "。在上下文里给每个词换一个熟悉的表达，再检查语义。"
            : "先确定动作词，再找参与动作的人或事物。"),
      },
      {
        title:
          example ||
          split.lead ||
          split.tail ||
          simplify(sentence).text !== sentence
            ? "地道改写"
            : "改写示范",
        quote: rewrite,
        text: why,
      },
    ],
  };
}

export function analyzeSentence(input) {
  const lines = sentences(input.trim());
  if (lines.length <= 1) return readSentence(lines[0] || "");
  const reports = lines.map(readSentence);
  return {
    count: reports.reduce((total, report) => total + report.count, 0),
    sections: reports.flatMap((report, i) =>
      report.sections.map((section) => ({
        ...section,
        title: "第 " + (i + 1) + " 句 · " + section.title,
      })),
    ),
  };
}

const edits = [
  [
    /\bin my personal opinion\b/gi,
    "in my view",
    "删去重复表达个人立场的修饰词。",
  ],
  [/\bdue to the fact that\b/gi, "because", "用 because 直接引出原因。"],
  [/\bin order to\b/gi, "to", "不定式已能清楚地表达目的。"],
  [/\ba large number of\b/gi, "many", "数量无需精确对比时可以直接用 many。"],
  [
    /\bdiscuss(ed|ing|es)? about\b/gi,
    "discuss$1",
    "discuss 是及物动词，后面直接接讨论的对象。",
  ],
  [/\bmore better\b/gi, "better", "better 本身是比较级。"],
  [
    /\b(?:many informations|a lot of informations)\b/gi,
    "a lot of information",
    "information 是不可数名词。",
  ],
  [/\binformations\b/gi, "information", "information 表示信息时通常不可数。"],
  [
    /\badvices\b/gi,
    "advice",
    "advice 是不可数名词；单条建议用 a piece of advice。",
  ],
  [/\bI am agree\b/gi, "I agree", "agree 本身作谓语，无需 be。"],
  [/\bpeople is\b/gi, "people are", "people 指人们时搭配复数谓语。"],
  [
    /\blook forward to hear\b/gi,
    "look forward to hearing",
    "look forward to 后接名词或动名词。",
  ],
  [/\bcan able to\b/gi, "can", "can 后直接使用动词原形。"],
];
function simplify(original) {
  let text = original;
  const reasons = [];
  for (const [re, replacement, why] of edits) {
    const changed = text.replace(re, replacement);
    if (changed !== text) {
      text = changed;
      reasons.push(why);
    }
  }
  if (/^[A-Z]/.test(original)) text = capital(text);
  return { text, reasons };
}

export const genres = {
  essay: "Task 2 议论文",
  report: "Task 1 图表 / 流程",
  letter: "Task 1 书信",
  email: "职场邮件",
};
const phraseSets = {
  essay: [
    [
      "take into account",
      "将某个因素纳入考虑",
      "Policymakers should take into account the cost to smaller firms.",
    ],
    [
      "strike a balance",
      "在两方面之间取得平衡",
      "Schools must strike a balance between flexibility and consistency.",
    ],
  ],
  report: [
    [
      "a gradual decline",
      "逐步下降的趋势",
      "Ticket sales showed a gradual decline over the next decade.",
    ],
    [
      "account for",
      "占总量中的某个比例",
      "Bus journeys account for a third of all trips.",
    ],
  ],
  letter: [
    [
      "make arrangements",
      "作出具体安排",
      "I would be happy to make arrangements for a replacement.",
    ],
    [
      "at your convenience",
      "在您方便时",
      "Please contact me at your convenience.",
    ],
  ],
  email: [
    [
      "confirm the deadline",
      "确认截止日期",
      "Could you confirm the deadline for the revised estimate?",
    ],
    [
      "keep you updated",
      "及时向对方同步进展",
      "I will keep you updated as the review progresses.",
    ],
  ],
};
const academic =
  /\b(?:analys\w*|evidence|sustainab\w*|implement\w*|significant\w*|indicat\w*|estimate\w*|research\w*|polic(?:y|ies)|impact\w*|assessment\w*|consequenc\w*|factor\w*|proportion\w*|compar\w*)\b/gi;
const connectors =
  /\b(?:however|although|because|therefore|whereas|while|furthermore|consequently|for example|for instance|in contrast|as a result|on the other hand|firstly|finally)\b/gi;
const score = (v) => Math.max(0, Math.min(100, Math.round(v)));
export function analyzeWriting(input, genre = "essay") {
  if (!Object.hasOwn(genres, genre)) genre = "essay";
  const correspondence = genre === "email" || genre === "letter";
  const body = correspondence
    ? input.trim().replace(/^(?:dear|hello|hi)\b[^\n.!?]{0,65}[,:!]?[ \t]*\r?\n+/i, "")
        .replace(/\r?\n[ \t]*(?:best(?: wishes| regards)?|kind regards|regards|sincerely|yours (?:sincerely|faithfully)|thank you|thanks)[,!]?[ \t]*\r?\n[^\n]*\s*$/i, "").trim()
    : input;
  const words = tokens(body),
    lines = sentences(body);
  const count = words.length,
    minimum = { essay: 250, report: 150, letter: 150, email: 45 }[genre];
  const paragraphs = body
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean).length;
  const links = [...input.matchAll(connectors)].map((m) => m[0].toLowerCase());
  const academicCount = [...input.matchAll(academic)].length;
  const density = count ? Math.round((academicCount / count) * 100) : 0;
  const changes = lines
    .map((before) => ({ before, ...simplify(before) }))
    .filter((r) => r.reasons.length);
  const rewrites = changes
    .slice(0, 3)
    .map((r) => ({
      before: r.before,
      after: r.text,
      reason: r.reasons.join(" "),
    }));
  const cues = {
    essay:
      /\b(?:should|argue|believe|in my view|I think|because|for example)\b/i,
    report:
      /\b(?:overall|compared|whereas|increased|decreased|stage|process|from|to)\b/i,
    letter: /\b(?:dear|would|request|regarding|thank|sorry|invite)\b/i,
    email:
      /\b(?:(?:can|could|shall|would) (?:we|you)|please|confirm|next step|I will|I am writing to)\b/i,
  };
  const cue = cues[genre].test(body);
  const emailTiming = /\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|today|tomorrow|by \d|before|deadline|next week)\b/i.test(body);
  const unique = new Set(words.map((w) => w.toLowerCase())).size;
  const long = lines.filter((s) => tokens(s).length > 35).length;
  if (!rewrites.length && lines.length) {
    const line = lines.find((s) =>
      /^(Although|Because|If|While)\b[^,]+, .+/i.test(s),
    );
    if (line) {
      const r = analyzeSentence(line).sections.at(-1);
      rewrites.push({ before: line, after: r.quote, reason: r.text });
    } else {
      // Present a labelled editing exercise without inventing facts about the learner.
      const original = lines.find((s) => tokens(s).length >= 4) || lines[0];
      const expansion = {
        essay:
          "For example, [give one concrete example that supports this point].",
        report:
          "Specifically, [add the figure or stage that supports this observation].",
        letter:
          "I would appreciate it if you could [state the action you need].",
        email: "Could you confirm [the next step] by [the agreed date]?",
      }[genre];
      rewrites.push({
        before: original,
        after: end(original) + " " + expansion,
        reason: "扩写练习。把方括号替换为你掌握的真实细节，再检查上下句衔接。",
      });
    }
  }
  return {
    count,
    academicCount,
    density,
    links,
    sections: [
      {
        title: "写作手记",
        text:
          genres[genre] +
          (correspondence ? " · 正文 " : " · ") +
          count +
          " 词 · " +
          lines.length +
          " 句 · " +
          paragraphs +
          " 段。下方用可观察的文字特征做练习自检，完整任务回应还需结合题干判断。",
      },
    ],
    scores: [
      {
        label: "任务完成",
        value: genre === "email"
          ? score(35 * Math.min(1, count / 12) + (cue ? 45 : 0) + (emailTiming ? 20 : 0))
          : score(65 * Math.min(1, count / minimum) + (cue ? 35 : 0)),
        reason:
          (genre === "email"
            ? "按简短邮件检查行动请求，"
            : "对照约 " + minimum + " 词的训练目标，") +
          (cue
            ? "已出现该文体常见表达。"
            : "请补充写作目的或要传递的主要信息。"),
      },
      {
        label: "连贯衔接",
        value: score(
          20 * Math.min(2, paragraphs) +
            15 * Math.min(2, lines.length) +
            15 * Math.min(2, new Set(links).size),
        ),
        reason: links.length
          ? "找到 " +
            [...new Set(links)].slice(0, 5).join("、") +
            "。检查每个词表达的关系是否准确。"
          : "试着给相邻两句标出原因、例证或对照关系。",
      },
      {
        label: "词汇表达",
        value: score(
          (50 * unique) / Math.max(1, count) +
            30 * Math.min(1, unique / 35) +
            20 *
              (genre === "email" || genre === "letter"
                ? Number(cue)
                : Math.min(1, academicCount / 3)),
        ),
        reason:
          "使用 " +
          unique +
          " 种词形；小型学术词表命中 " +
          academicCount +
          " 次，占 " +
          density +
          "%。优先选择贴合上下文的搭配。",
      },
      {
        label: "语法准确",
        value: score(
          (count ? 75 : 0) +
            Math.min(25, count / 6) -
            18 * changes.length -
            6 * long,
        ),
        reason: changes.length
          ? changes.length + " 句有可精简表达或常见搭配问题，见逐句建议。"
          : "常见错误规则未命中。可再核对每句话的时态、冠词和主谓一致。",
      },
    ],
    rewrites,
    phrases: phraseSets[genre].map(([term, meaning, example]) => ({
      term,
      meaning,
      example,
    })),
  };
}

export const scenes = [
  {
    label: "雅思 Part 2 / 3",
    role: "IELTS examiner",
    opener:
      "Describe a place where you like to study. What makes it work for you?",
    prompts: [
      "Could you describe a particular day that illustrates your point?",
      "How might someone with a different routine feel about that place?",
      "Should cities invest more in public study spaces? Why?",
    ],
    expression: "What I appreciate most about it is …",
    detail: /quiet|noise/i,
    follow:
      "You mentioned noise levels. How does that affect your concentration?",
  },
  {
    label: "英文技术面试",
    role: "Engineering interviewer",
    opener:
      "Tell me about a technical problem you solved. What was your own contribution?",
    prompts: [
      "What trade-off did you have to make?",
      "How did you verify that your change worked?",
      "What would you do differently on a larger project?",
    ],
    expression: "I was responsible for …, and I measured the result by …",
    detail: /slow|performance|latency/i,
    follow: "Which measurement helped you identify the performance bottleneck?",
  },
  {
    label: "会议礼貌反驳",
    role: "Project lead",
    opener:
      "I think we should launch on Friday even if testing is incomplete. How do you see it?",
    prompts: [
      "Which risk would you prioritise, and why?",
      "What compromise would you suggest?",
      "How would you explain your proposal to the rest of the team?",
    ],
    expression: "I see your point. My concern is that …",
    detail: /test|quality|bug/i,
    follow: "What test result would give you enough confidence to proceed?",
  },
  {
    label: "海外租房沟通",
    role: "Letting agent",
    opener:
      "Thanks for coming to the viewing. What would you like to know about the flat?",
    prompts: [
      "What move-in date would work for you?",
      "Would you prefer a shorter lease or a lower monthly rent?",
      "What would you like me to confirm in writing?",
    ],
    expression: "Could you clarify whether … is included in the rent?",
    detail: /deposit|fee|bill/i,
    follow:
      "Would you like me to itemise the deposit, utilities and any one-off fees?",
  },
  {
    label: "客户进度汇报",
    role: "Client partner",
    opener:
      "Could you give me a brief update on the project and the next milestone?",
    prompts: [
      "What is the main risk to that milestone?",
      "What action would you like from our team?",
      "When should we expect your next update?",
    ],
    expression: "We are on track to …, provided that …",
    detail: /delay|late|behind/i,
    follow:
      "How much could the delay affect delivery, and what can we do about it?",
  },
  {
    label: "咖啡闲聊",
    role: "New colleague",
    opener:
      "It's lovely to meet you. Do you have a favourite place to get coffee around here?",
    prompts: [
      "What do you enjoy most about it?",
      "How did you first discover it?",
      "Would you recommend it for a small team catch-up?",
    ],
    expression: "I tend to go for …, especially when …",
    detail: /tea|decaf/i,
    follow:
      "Is that your usual order, or do you like trying something different?",
  },
];

export function conversationTurn(sceneIndex, input, history = []) {
  const scene = scenes[sceneIndex] || scenes[0];
  const correction = simplify(input);
  const previous = new Set(history.map((r) => r.reply));
  const follow =
    scene.detail.test(input) && !previous.has(scene.follow)
      ? scene.follow
      : scene.prompts.find((q) => !previous.has(q));
  const salient = tokens(input).filter(
    (w) =>
      w.length > 3 &&
      !/^(?:that|this|could|would|there|think|have|really|about|want|with|some|like|what|because|which)$/i.test(
        w,
      ),
  );
  const quote = salient.at(-1);
  return {
    reply:
      follow ||
      (quote
        ? "You mentioned “" +
          quote +
          "”. Could you say a little more about that?"
        : "Could you explain that with one specific example?"),
    hint:
      correction.text !== input
        ? correction.text + "\n" + correction.reasons.join(" ")
        : scene.expression,
  };
}

const areaLabels = {
  reading: "阅读",
  listening: "听力",
  writing: "写作",
  speaking: "口语",
  lexis: "学术搭配",
  dictation: "听写",
  accuracy: "语法",
  materials: "资料精练",
  sentences: "精读与词根",
  realenglish: "思辨与表达",
  translation: "汉译英",
  mocks: "阶段模拟",
  words: "词汇",
  quickreview: "每日复习",
  courses: "课程",
  panel: "课程",
};
const skillRoutes = {
  grammar: "accuracy",
  vocabulary: "words",
  conversation: "speaking",
  work: "speaking",
  vocab: "words",
};
const areaAdvice = {
  sentences: "遮住译文找出主句的谓语，再用同一句型写一句自己的话。",
  realenglish: "选一个现实议题，分别说出支持和反对的理由。",
  translation: "重译上次的中文句，核对漏用的词伙，再比较参考译文。",
  reading: "圈出题干的限定词，回到文章标出支持答案的一句话。",
  listening: "先按题干预测答案词性，再重听更正或转折的位置。",
  writing: "挑一段已写草稿，给主张补上具体例证，再逐句检查衔接。",
  speaking: "用同一话题录两遍，第二遍补上一个真实场景。",
  words: "闭卷写出词义和一个搭配，再造一句与自己有关的句子。",
  lexis: "把错过的搭配放回完整例句，再换一个主语复述。",
  accuracy: "先圈出主语和谓语，再对照示例修改一处错误并造句。",
  dictation: "盲听一遍，核对拼写，再关掉文本重听。",
  quickreview: "先回忆卡片的答案，再打开例句验证。",
  materials: "重读材料，保留一条证据，完成一项迁移练习。",
  mocks: "挑出一题首次失分题，说明错因，再用同类题复核。",
  courses: "打开当天课程，先独立作答，再核对解释。",
};
function areaFrom(route, fallback) {
  const key =
    String(route || "")
      .replace(/^#?\//, "")
      .split("/")[0] || fallback;
  const area = skillRoutes[key] || key;
  return Object.hasOwn(areaLabels, area) ? area : "courses";
}

function isOpenMistake(key, card, attempts = {}) {
  if (Array.isArray(card.corePractice?.open))
    return card.corePractice.open.length > 0;
  if (/^accuracy-\d+$/.test(key) && card.labRoute?.startsWith("accuracy/")) {
    const attempt = attempts?.[key.replace("accuracy-", "accuracy:")];
    return !(attempt?.checked && attempt.correct);
  }
  if (card.lastQuickGrade === "again") return true;
  if (card.lastQuickGrade === "hit" || card.lastQuickGrade === "self")
    return false;
  if (card.lastDictation)
    return !["一次听准", "重听后正确"].includes(card.lastDictation);
  if (card.problem) return card.tiers?.掌握 !== "practised";
  if (card.blockId === "vocab")
    return (
      card.streak === 0 && Object.values(card.tiers || {}).includes("learning")
    );
  return (
    ["reading", "materials"].includes(card.category) &&
    Number.isInteger(card.labQuestion)
  );
}

export function diagnoseLearning(state = {}, now = Date.now()) {
  const groups = new Map();
  const group = (area) => {
    if (!groups.has(area))
      groups.set(area, {
        area,
        correct: 0,
        graded: 0,
        mistakes: 0,
        completed: 0,
      });
    return groups.get(area);
  };
  let done = 0,
    seconds = 0,
    due = 0,
    mistakeTotal = 0;
  for (const a of Object.values(state.attempts || {})) {
    if (!a || typeof a !== "object") continue;
    const isCourse =
      !a.labRoute &&
      a.blockId &&
      Number.isInteger(a.day) &&
      a.day >= 1 &&
      a.day <= 156;
    const skill = isCourse
      ? getDay(a.day, a.track).blocks?.find((b) => b.id === a.blockId)?.skill
      : a.labArea;
    const area = areaFrom(a.labRoute, a.mock ? "mocks" : skill || a.blockId);
    const g = group(area);
    if (a.completed) {
      done++;
      g.completed++;
    }
    if (Number.isFinite(a.elapsedSeconds))
      seconds += Math.max(0, a.elapsedSeconds);
    const counts = objectiveScore(a);
    if (counts.graded > 0) {
      g.correct += counts.correct;
      g.graded += counts.graded;
    } else {
      for (const ans of Object.values(a.answers || {})) {
        const result = a.coreWordRun
          ? ans?.right
          : ans?.submitted
            ? (ans.firstCorrect ?? ans.correct)
            : undefined;
        if (typeof result === "boolean") {
          g.correct += Number(result);
          g.graded++;
        }
      }
    }
  }
  const review = state.review || {};
  const vocabularyKeys = new Map();
  for (const word of bank) {
    for (const key of word.reviewKeys)
      if (Object.hasOwn(review, key)) vocabularyKeys.set(key, word);
  }
  const countedWords = new Set();
  for (const [key, r] of Object.entries(review)) {
    if (!r || typeof r !== "object") continue;
    if (!r.due || Date.parse(r.due) <= now) due++;
    const word = vocabularyKeys.get(key);
    if (word) {
      if (countedWords.has(word.id) || !wordStatus(word, review).open.length)
        continue;
      countedWords.add(word.id);
    } else if (!isOpenMistake(key, r, state.attempts)) continue;
    group(areaFrom(r.labRoute, r.blockId)).mistakes++;
    mistakeTotal++;
  }
  const areas = [...groups.values()].filter(
    (g) => g.graded || g.mistakes || g.completed,
  );
  const graded = areas.reduce((n, g) => n + g.graded, 0),
    correct = areas.reduce((n, g) => n + g.correct, 0);
  const ranked = areas.sort(
    (a, b) =>
      b.mistakes - a.mistakes ||
      b.graded - b.correct - (a.graded - a.correct) ||
      b.graded - a.graded,
  );
  const weakest = ranked[0];
  const routes = [];
  const sections = [
    {
      title: "学习足迹",
      text:
        "累计完成 " +
        done +
        " 项训练，记录有效学习 " +
        Math.floor(seconds / 60) +
        " 分钟。" +
        (graded
          ? "可核对的客观答题记录 " + graded + " 题，答对 " + correct + " 题。"
          : "目前尚无可核对的客观答题样本。"),
    },
  ];
  if (weakest) {
    const breakdown = ranked
      .filter((g) => g.mistakes)
      .map((g) => areaLabels[g.area] + " " + g.mistakes + " 项")
      .join("、");
    sections.push({
      title: "错题分布",
      text:
        breakdown || "当前复习本没有记录专项错题。下次作答后可在这里看到分布。",
    });
    const topic = weakest.area;
    routes.push({ href: "#/" + topic, label: "练习" + areaLabels[topic] });
    sections.push({
      title: "今日练习",
      text:
        "从" +
        areaLabels[topic] +
        "开始。" +
        (areaAdvice[topic] || areaAdvice.courses),
    });
  } else {
    sections.push({
      title: "建立起点",
      text: "先用一篇限时阅读留下首份作答，提交后回到这里，便能按实际错因安排下一次训练。",
    });
    routes.push({ href: "#/reading", label: "开始一篇阅读" });
  }
  if (due) {
    sections.push({
      title: "到期复习",
      text:
        "有 " +
        due +
        " 项已到复习时间。先遮住答案回忆，再用一个新句检验是否掌握。",
    });
    if (!routes.some((r) => r.href === "#/quickreview")) {
      const reviewRoute = { href: "#/quickreview", label: "打开每日复习" };
      if (mistakeTotal) routes.push(reviewRoute);
      else routes.unshift(reviewRoute);
    }
  }
  if (mistakeTotal) routes.push({ href: "#/mistakes", label: "查看错题本" });
  const summary = {
    completed: done,
    minutes: Math.floor(seconds / 60),
    correct,
    graded,
    due,
    mistakeTotal,
    areas,
    dailyMinutes: state.profile?.dailyMinutes || 30,
    targetBand: state.profile?.targetBand || 7,
  };
  return { sections, routes, summary };
}
