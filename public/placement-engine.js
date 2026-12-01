import { placementQuestions, placementSections } from "./placement-data.js";

const practice = {
  vocabulary: {
    route: "#/lexis/1", title: "研究与证据 · 学术词汇",
    activity: "选出三个研究类词组，为每个词组写一个例句，再核对它能搭配哪些名词。",
  },
  grammar: {
    route: "#/accuracy/cet4-11", title: "三类从句 · 核心语法",
    activity: "先圈出主句的主语和谓语，再找从句的引导词。用这个方法订正两道错题。",
  },
  reading: {
    route: "#/materials/reading-synonym", title: "同义定位 · 阅读训练",
    activity: "从题干圈出一个限定词，在原文找到对应表达，逐题抄下能支持答案的完整句子。",
  },
  listening: {
    route: "#/listening/1", title: "河口保护区 · 听力精练",
    activity: "先盲听并记下一个关键信息，再对照原文重听，标出说话者修正信息的位置。",
  },
};

function recommend(sections, band, correct) {
  const measured = placementSections.filter(({ id }) => sections[id].answered > 0);
  const weakest = measured.reduce((lowest, section) =>
    !lowest || sections[section.id].accuracy < sections[lowest.id].accuracy ? section : lowest, null);
  const lowestAccuracy = weakest ? sections[weakest.id].accuracy : 0;
  const stage = band < 5.5 || lowestAccuracy < 50 ? "基础巩固" :
    band < 6.5 || lowestAccuracy < 75 ? "专项突破" : "限时精练";
  const dailyMinutes = band < 5.5 ? 20 : band < 6.5 ? 30 : 45;
  const targetBand = Math.min(7.5, Math.max(6, band + 1));
  if (correct === placementQuestions.length) {
    return {
      skill: "reading", stage, dailyMinutes, targetBand,
      route: "#/reading/ac-01-beyond-the-counter", title: "Beyond the Visitor Counter · 学术精读",
      reason: "四项均已答对，可以用一篇完整阅读检验长文中的定位速度。",
      activity: "限时完成一篇学术阅读，记录定位最慢的一题，并对照原文复述理由。",
    };
  }
  const skill = weakest?.id || placementSections[0].id;
  const tied = measured.filter(({ id }) => sections[id].accuracy === sections[skill].accuracy);
  const reason = !weakest ? "本次尚无作答，可先从学术词汇开始，再完成一次定级测试。"
    : tied.length > 1 ? `${tied.map(({ label }) => label).join("、")}的已答正确率并列，建议先练${weakest.label}。`
    : `在本次已作答的项目中，${weakest.label}正确率为 ${sections[skill].accuracy}%，建议从这里开始。`;
  return { skill, stage, dailyMinutes, targetBand, reason, ...practice[skill] };
}

// The difficulty adjustment distinguishes equal raw totals while keeping
// every higher number of correct answers ahead of every lower one.
export const placementWeights = { 5: 100, 6: 104, 6.5: 106, 7.5: 110 };

// Unanswered items earn zero points overall but do not create skill evidence.
// Half-band rounding happens only at the end, preserving the continuous score.
export function scorePlacement(answers = {}) {
  const sections = Object.fromEntries(placementSections.map(({ id }) =>
    [id, { correct: 0, total: 0, answered: 0, accuracy: 0 }]));
  let correct = 0, answered = 0, earnedWeight = 0, totalWeight = 0;
  for (const question of placementQuestions) {
    const section = sections[question.section], choice = answers?.[question.id];
    section.total++;
    const weight = placementWeights[question.band];
    totalWeight += weight;
    if (!Number.isInteger(choice) || choice < 0 || choice >= question.options.length) continue;
    section.answered++;
    answered++;
    if (choice === question.answer) {
      section.correct++;
      correct++;
      earnedWeight += weight;
    }
  }
  for (const section of Object.values(sections)) {
    if (section.answered) section.accuracy = Math.round(100 * section.correct / section.answered);
  }
  const weightedAccuracy = earnedWeight / totalWeight;
  const estimatedBand = 4.5 + Math.round(6 * weightedAccuracy) / 2;
  return {
    estimatedBand, weightedAccuracy, earnedWeight, totalWeight, correct, total: placementQuestions.length,
    answered, sections, recommendation: recommend(sections, estimatedBand, correct),
  };
}
