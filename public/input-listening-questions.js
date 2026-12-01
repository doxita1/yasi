export const gap = (prompt, answer, limit, turn, explanation, alternatives = []) => ({
  kind: "gap", prompt, answer, limit, turn, explanation, alternatives,
});

export const numberGap = (prompt, answer, turn, explanation, alternatives) => ({
  ...gap(prompt, answer, 1, turn, explanation, alternatives), wordOrNumber: true,
});

export const mc = (prompt, options, index, turn, explanation) => ({
  kind: "choice", prompt, options, answer: options[index], turn, explanation,
});
