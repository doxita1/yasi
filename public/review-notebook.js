export const fromStudio = row =>
  /^(?:sentences|realenglish|translation|pastpapers)\/[a-z0-9/-]+$/.test(row.labRoute || "") ||
  (/^q[1-6]$/.test(row.drillId) && /^accuracy\/\d+$/.test(row.labRoute)) ||
  (/^q[1-8]$/.test(row.drillId) && /^accuracy\/cet4-(?:[1-9]|1[0-2])$/.test(row.labRoute));

export const inNotebook = row => !row.labRoute || row.homeWarmup === true ||
  row.savedExpression === true || Boolean(row.savedPaperWord) || fromStudio(row) ||
  (row.corePractice && row.labRoute.startsWith("words/card/"));
