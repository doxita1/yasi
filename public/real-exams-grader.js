export function normalizeAnswer(value) {
  return String(value ?? "").normalize("NFKC").replaceAll("⁄", "/").toLowerCase().trim()
    .replace(/[‘’]/g, "'").replace(/[‐‑‒–—]/g, "-").replace(/\s+/g, " ");
}

// A slash can occur inside optional parentheses, e.g. "(a/the) museum".
// Only split at the current nesting depth. Parenthesised suffixes such as
// "garden(s)" keep their attachment to the word on their left.
export function answerVariants(answer) {
  const expand = (source) => {
    let depth = 0, first = -1, close = -1, start = 0;
    const alternatives = [];
    for (let i = 0; i < source.length; i++) {
      if (source[i] === "(") {
        if (first < 0) first = i;
        depth++;
      } else if (source[i] === ")") {
        depth--;
        if (depth === 0 && close < 0) close = i;
      } else if (source[i] === "/" && depth === 0) {
        alternatives.push(source.slice(start, i)); start = i + 1;
      }
    }
    if (alternatives.length) return alternatives.concat(source.slice(start)).flatMap(expand);
    if (first >= 0 && close > first) {
      const head = source.slice(0, first), tail = source.slice(close + 1);
      return ["", ...expand(source.slice(first + 1, close))].flatMap(option => expand(head + option + tail));
    }
    return [source];
  };
  return [...new Set(expand(answer).map(normalizeAnswer).filter(Boolean))];
}

export function gradeExam(questions, responses = {}) {
  const results = questions.map(q => ({
    number: q.number, answer: q.answer, response: String(responses[q.number] ?? ""), correct: false,
  }));
  const variants = questions.map(q => new Set(answerVariants(q.answer)));
  const groups = new Map();
  questions.forEach((q, i) => {
    if (q.unorderedGroup) {
      if (!groups.has(q.unorderedGroup)) groups.set(q.unorderedGroup, []);
      groups.get(q.unorderedGroup).push(i);
    } else {
      let response = normalizeAnswer(results[i].response);
      if (q.selectionCount) response = response.split(/[\s,;/&]+/).filter(Boolean).join(" ");
      results[i].correct = variants[i].has(response);
    }
  });
  for (const members of groups.values()) {
    const owners = new Map();
    function assign(i, visited) {
      for (const key of members) {
        if (visited.has(key) || !variants[key].has(normalizeAnswer(results[i].response))) continue;
        visited.add(key);
        if (!owners.has(key) || assign(owners.get(key), visited)) {
          owners.set(key, i);
          return true;
        }
      }
      return false;
    }
    for (const i of members) results[i].correct = assign(i, new Set());
  }
  return {score: results.filter(r => r.correct).length, total: questions.length, results};
}
