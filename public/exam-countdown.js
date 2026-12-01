import { dateLabel, ordinal } from "./calendar-date.js";

export function examCountdown(examDate, today) {
  const exam = ordinal(examDate);
  const current = ordinal(today instanceof Date ? dateLabel(today) : today);
  if (exam === null || current === null) return null;
  const daysLeft = exam - current;
  let phase, focus;
  if (daysLeft > 45) {
    phase = "基础筑基期";
    focus = "积累高频词，拆解长难句，补齐基础语法。";
  } else if (daysLeft > 14) {
    phase = "强化提分期";
    focus = "限时做题，交替练习精听与盲听，把写作二稿改扎实。";
  } else if (daysLeft > 0) {
    phase = "考前冲刺期";
    focus = "按正式考试的时间模考，把反复失分的题留给复盘。";
  } else if (daysLeft === 0) {
    phase = "考试当日";
    focus = "今天考试，稳住节奏";
  } else {
    phase = "考后复盘";
    focus = "已过原定考期，可更新下一次考试日期";
  }
  const label = daysLeft > 0 ? `距考试 ${daysLeft} 天 · ${phase}` :
    daysLeft === 0 ? "0 天 · " + focus : focus;
  return { daysLeft, phase, focus, label, isSprint: daysLeft >= 1 && daysLeft <= 14 };
}
