export const normalizeInputAnswer = (value) => String(value ?? "")
  .normalize("NFKC").trim().toLowerCase().replace(/[’‘]/g, "'").replace(/[–—]/g, "-")
  .replace(/[.,;:!?]+$/, "").replace(/\s+/g, " ");

export function gradeInput(question, value) {
  const answer = normalizeInputAnswer(value);
  if (!answer || (question.limit && answer.split(" ").length > question.limit)) return false;
  return [question.answer, ...(question.alternatives || [])].some(option => normalizeInputAnswer(option) === answer);
}

export const gap = (prompt, answer, limit, turn, explanation, alternatives = []) => ({
  kind: "gap", prompt, answer, limit, turn, explanation, alternatives,
});

export const numberGap = (prompt, answer, turn, explanation, alternatives) => ({
  ...gap(prompt, answer, 1, turn, explanation, alternatives), wordOrNumber: true,
});

export const mc = (prompt, options, index, turn, explanation) => ({
  kind: "choice", prompt, options, answer: options[index], turn, explanation,
});
