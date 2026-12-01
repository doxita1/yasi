export const coachPresets = {
  "task2-plan": {
    mode: "polish",
    icon: "layers",
    title: "Task 2 审题立意破题",
    brief: "从双边论点、反驳到段落框架",
    fields: [["英文原题", "粘贴完整题目，保留最后的任务指令"], ["我的立场（选填）", "写下你倾向哪一方，以及最直接的理由"]],
    request: "请按题型拆解任务，对照两方最有力的论点，给出反驳角度，并为 Band 7.5 写作目标列出回应原题的段落框架。",
    steps: [
      ["识别任务词", "圈出最后一句的指令。若题目要求讨论双方并表态，在提纲上给这三项各留一个位置。"],
      ["让两方回答同一个问题", "各写一条理由，注明谁会受益、如何受益。交换立场，找出对方最可能质疑的前提。"],
      ["试写两个主题句", "分别读两个主题句，再读自己的立场。如果删掉其中一段会让论证少一环，就写下这一环所需的例子。"],
    ],
  },
  "task1-trends": {
    mode: "polish",
    icon: "chart",
    title: "Task 1 图表关键趋势提炼",
    brief: "写 Overview，筛选三组数据对比",
    fields: [["图表信息", "写下图表类型、对象、时间范围和单位"], ["关键数据", "按类别列出数值，保留年份和单位"]],
    request: "请先写英文 Overview，再根据给定数据选出三组最值得比较的特征。每组说明比较对象、数值依据和选取理由。数据不足时指出缺项。",
    steps: [
      ["先看全图", "用一句话概括最明显的总体变化或类别差异。静态图可以比较规模，动态图可以比较方向。"],
      ["挑三组有意义的对比", "从最大差距、相近数值、方向相反的变化中挑选图中确实存在的特征，每组写下两个比较对象。"],
      ["核对口径", "逐组对照时间和单位。两条线的数值之差与同一条线前后的变化回答的是不同问题。"],
    ],
  },
  "reading-syntax": {
    mode: "sentence",
    icon: "book",
    title: "阅读长难句主干拆解",
    brief: "找主谓宾，理清从句与同义替换",
    fields: [["英文原句", "粘贴一个完整句子，保留标点"], ["对应题干（选填）", "粘贴需要和原句比对的题干"]],
    request: "请标出主句的主语、谓语和宾语或补语，解释从句修饰范围与逻辑关系，再标出题干中的同义替换。没有题干时给出可能的同义表达。",
    steps: [
      ["缩到主句", "暂时括起插入成分，找出主句谓语，再问是谁做了这件事、动作指向什么。"],
      ["放回限定条件", "逐个放回从句，说明每处限定的是人、事物还是整个判断。核对题干是否保留了这些条件。"],
    ],
  },
  "speaking-story": {
    mode: "conversation",
    icon: "mic",
    title: "口语 Part 2 2 分钟故事扩充",
    brief: "用一个具体瞬间串起零散关键词",
    fields: [["话题卡", "粘贴 Part 2 话题或写下要描述的人、事、地点"], ["我的关键词", "列出人物、时间、一个现场细节和当时的感受"]],
    request: "请用我的关键词串成一段适合约两分钟讲述的自然英文口语示例，加上时间衔接、具体细节和收尾感受。需要我补充的个人细节用问题标出，再给三个脱稿提示词。",
    steps: [
      ["交代场景", "用一两句话带听众进入一个具体时刻。可以从 I remember one afternoon when… 开始。"],
      ["展开一个瞬间", "挑一个关键词，说说当时看见或听见了什么，以及你接着做了什么。试着用 What stood out was… 接住这个细节。"],
      ["回到今天", "用 Looking back, … 说清这件事为什么值得记住。只看三个关键词，计时复述一次。"],
    ],
  },
  "writing-upgrade": {
    mode: "polish",
    icon: "pen",
    title: "写作段落 Band 6 → 7.5 升格",
    brief: "保留原意，逐句打磨用词与衔接",
    fields: [["英文原段", "粘贴希望修改的完整英文段落"], ["写作题目（选填）", "粘贴原题，方便核对段落是否扣题"]],
    request: "请以 Band 7.5 为练习目标，保留事实、立场和限定条件，逐句对照原句与改写。说明弱词如何换得更准确、句型与衔接如何服务论证，最后给出整段修订稿。",
    steps: [
      ["标记模糊词", "圈出 good、bad、things 等宽泛用词。先说清具体含义，再选能表达该含义的搭配。"],
      ["检查句间关系", "依次标出原因、结果、例子或转折。试着调整指代或语序，让读者跟得上论证。"],
    ],
  },
  "mistake-review": {
    mode: "diagnose",
    icon: "target",
    title: "真题错题深度归因",
    brief: "对照原文证据，找出误选的那一步",
    fields: [["题干与选项", "粘贴题干和相关选项"], ["我的作答与参考答案", "分别写下两个答案，补一句当时的判断理由"], ["原文证据", "贴出相关段落或听力原话，保留上下文"]],
    request: "请对照我的作答与参考答案，逐字引用给定原文的证据，解释干扰项如何造成误选，并把防止再错的检查方法压缩成一句口诀。材料不足时指出还缺哪一句。",
    steps: [
      ["找出分歧", "把自己的答案与参考答案并排写下，圈出二者在对象、范围或肯否上的差异。"],
      ["回原文取证", "只引用能决定答案的最短原句，找出与题干对应的词。如果材料缺了必要事实，在旁边写下缺的是什么。"],
      ["记录下一次的检查动作", "写完这句再重做一次：看见类似干扰项时，我要先核对____，再选____。"],
    ],
  },
};

export function presetTemplate(preset) {
  const fields = preset.fields.map(([label, hint]) => label + "\n【" + hint + "】");
  return [...fields, preset.request].join("\n\n");
}

// Keep field labels with the learner's material for the model. Local analysis
// receives only the learner's text; empty slots and the stock request are UI.
export function presetMaterial(preset, draft) {
  const labels = new Set(preset.fields.map(([label]) => label));
  let source = draft.replace(preset.request, "");
  for (const [, hint] of preset.fields) source = source.replaceAll("【" + hint + "】", "");
  const fields = new Map();
  let label = "";
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (labels.has(line)) label = line;
    else if (line) {
      if (!fields.has(label)) fields.set(label, []);
      fields.get(label).push(line);
    }
  }
  return Array.from(fields, ([label, lines]) => ({ label, text: lines.join("\n") }));
}
