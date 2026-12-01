import { writingWords } from "./writing-words.js";

const upgrades = [
  ["very", ["particularly", "markedly", "substantially"], "先看程度能否量化。描述变化可用 markedly，强调某项特征可用 particularly。"],
  ["really", ["particularly", "genuinely", "substantially"], "强调程度与表达真实性需要不同的副词。若原句已清楚，也可以删去。"],
  ["a lot of", ["numerous", "a considerable amount of"], "numerous 接可数名词复数，a considerable amount of 接不可数名词。"],
  ["lots of", ["a wide range of", "a substantial number of"], "强调种类时用 a wide range of，强调数量时用 a substantial number of 加复数名词。"],
  ["good", ["beneficial", "advantageous", "effective"], "有益于谁、对谁有利、能否达到目标？按句子要解释的关系选词。"],
  ["bad", ["detrimental", "adverse", "ineffective"], "detrimental to 指伤害对象，adverse 常修饰 effects，ineffective 指未达到目的。"],
  ["big", ["substantial", "considerable", "large-scale"], "规模、数量和影响可以具体说明。large-scale 常放在名词前。"],
  ["small", ["modest", "slight", "limited"], "增幅可写 a modest increase，轻微差别可写 a slight difference。"],
  ["important", ["crucial", "pivotal", "indispensable"], "pivotal 常修饰 role。只有缺少它就无法实现目标时，才用 indispensable。"],
  ["many", ["numerous", "a substantial number of"], "两者都接可数名词复数。图表给出数量时，优先写出数据。"],
  ["more and more", ["an increasing number of", "increasingly"], "名词复数前用 an increasing number of，形容词前用 increasingly。"],
  ["nowadays", ["in recent decades", "in contemporary society"], "根据证据限定时间段。若观点与时间无关，可直接提出主张。"],
  ["think", ["argue", "consider", "maintain"], "argue that 后要给理由，consider 后可直接接名词或动名词。"],
  ["people", ["residents", "participants", "households"], "先确定实际群体。住户、参与者和居民的含义各有区别。"],
  ["make", ["produce", "generate", "enable"], "按宾语搭配，如 generate revenue。表达使某人能够做某事，用 enable someone to do。"],
  ["get", ["obtain", "receive", "gain"], "获得许可可用 obtain，收到反馈可用 receive，积累经验可用 gain。"],
  ["show", ["indicate", "illustrate", "demonstrate"], "数据提示趋势用 indicate，图示关系用 illustrate，证明结论需要相应证据。"],
  ["change", ["shift", "fluctuate", "transformation"], "注意词性。fluctuate 表示反复波动，transformation 指显著转变。"],
  ["problem", ["obstacle", "shortcoming", "challenge"], "阻碍进展、方案缺陷和有待处理的挑战可以分别说明。"],
  ["help", ["facilitate", "support", "enable"], "facilitate 接过程，support 接对象，enable 后可接人再加 to do。"],
  ["use", ["adopt", "apply", "draw on"], "采用制度可用 adopt，应用方法可用 apply，借鉴经验可用 draw on。"],
  ["things", ["factors", "measures", "outcomes"], "按实际含义指明是原因、措施还是结果。"],
  ["so", ["therefore", "consequently", "as a result"], "若引出结果，可另起一句使用这些衔接词。so that 表目的时应保留。"],
].map(([term, alternatives, tip]) => ({ term, upgrades: alternatives, tip }));

const cohesionGroups = [
  ["contrast", "转折与对比", ["however", "whereas", "nevertheless", "although", "by contrast", "despite"]],
  ["cause", "因果与推论", ["therefore", "consequently", "as a result", "thus", "hence"]],
  ["addition", "递进与补充", ["furthermore", "moreover", "in addition", "additionally"]],
  ["example", "举例与阐释", ["for instance", "for example", "such as", "specifically"]],
].map(([id, label, examples]) => ({ id, label, examples }));

function phrasePattern(phrases) {
  const alternatives = [...phrases].sort((a, b) => b.length - a.length)
    .map(phrase => phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll(" ", "[^\\S\\r\\n]+"));
  return new RegExp(`(?<![\\p{L}\\p{M}\\p{N}_])(?:${alternatives.join("|")})(?![\\p{L}\\p{M}\\p{N}_])`, "giu");
}
const weakPattern = phrasePattern(upgrades.map(entry => entry.term));
const connectorTerms = cohesionGroups.flatMap(group => group.examples);
const cohesionPattern = phrasePattern(connectorTerms);
const canonical = phrase => phrase.toLowerCase().replace(/\s+/g, " ");

function isDiscourseUse(term, text, end) {
  if (term === "however") return !/^\s+(many|much|hard|long|often)\b/i.test(text.slice(end));
  if (term === "specifically") return !/^\s+for\b/i.test(text.slice(end));
  return true;
}

function countsByPhrase(text, pattern) {
  const counts = new Map();
  for (const match of text.matchAll(pattern)) {
    const term = canonical(match[0]);
    if (!isDiscourseUse(term, text, match.index + match[0].length)) continue;
    counts.set(term, (counts.get(term) || 0) + 1);
  }
  return counts;
}

const fullForms = new Map(Object.entries({
  "don't": "do not", "doesn't": "does not", "didn't": "did not",
  "can't": "cannot", "couldn't": "could not", "won't": "will not", "wouldn't": "would not",
  "shouldn't": "should not", "mustn't": "must not", "needn't": "need not",
  "isn't": "is not", "aren't": "are not", "wasn't": "was not", "weren't": "were not",
  "hasn't": "has not", "haven't": "have not", "hadn't": "had not",
  "i'm": "I am", "it's": "it is / it has", "that's": "that is / that has",
  "there's": "there is / there has", "he's": "he is / he has", "she's": "she is / she has",
  "let's": "let us",
}));
for (const pronoun of ["I", "you", "we", "they", "he", "she", "it"]) {
  const base = pronoun.toLowerCase();
  fullForms.set(base + "'ll", pronoun + " will");
  fullForms.set(base + "'d", pronoun + " would / " + pronoun + " had");
  if (["i", "you", "we", "they"].includes(base)) fullForms.set(base + "'ve", pronoun + " have");
  if (["you", "we", "they"].includes(base)) fullForms.set(base + "'re", pronoun + " are");
}

// Content-word type/token ratio uses case-folded word forms, without stemming.
const functionWords = new Set(`a an the of to in on at by with as for from into onto upon over under after before
  through within without about between across among than against during until since per toward towards
  and or but nor so if yet because although though whereas while whether when whenever where wherever
  i me my mine myself you your yours yourself yourselves he him his himself she her hers herself
  it its itself we us our ours ourselves they them their theirs themselves who whom whose which what that
  these those this there here how why each every both either neither some any all most much many more
  few fewer less such another other no not only very too also rather be am is are was were been being
  have has had having do does did doing will would shall should may might can cannot could must ought
  someone anyone everyone something anything everything nothing one`.split(/\s+/));
function lexicalDiversity(tokens) {
  let total = 0;
  const unique = new Set();
  for (const token of tokens) {
    if (fullForms.has(token)) continue;
    const word = token.replace(/'s$/, "");
    if (!/\p{Script=Latin}/u.test(word) || functionWords.has(word)) continue;
    total++;
    unique.add(word);
  }
  return total ? Math.round(unique.size * 100 / total) : 0;
}

function requiresFullForms(kind, task) {
  if (kind !== "letter") return true;
  if (task.register) return !/^informal$/i.test(task.register);
  if (!task.prompt) return false;
  // Cambridge Task 1 identifies the recipient in the instruction itself.
  return !/\bwrite\s+(?:(?:a letter|an email)\s+)?to\s+(?:your|this|a)\s+(?:[\w-]+\s+){0,2}(?:friend|brother|sister|cousin|parents?)\b(?!['’]s)/i.test(task.prompt);
}

// Retain offsets into the original text so highlights never alter its punctuation.
function sentenceRanges(text) {
  const ranges = [];
  let start = 0;
  function add(end) {
    const raw = text.slice(start, end);
    if (/[\p{L}\p{N}]/u.test(raw)) {
      ranges.push({ start: start + raw.length - raw.trimStart().length, end: start + raw.trimEnd().length });
    }
    start = end;
  }
  for (const stop of text.matchAll(/[.!?]+["'’”)\]]*(?=\s|$)|\r\n|[\r\n]/g)) {
    if (stop[0] === "." && /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|vs|e\.g|i\.e)|\b[A-Z](?:\.[A-Z])+)$/.test(text.slice(Math.max(start, stop.index - 6), stop.index))) continue;
    add(stop.index + stop[0].length);
  }
  add(text.length);
  return ranges;
}

export function minimumWritingWords(kind) {
  return ["chart", "map", "process", "letter", "report"].includes(kind) ? 150 : 250;
}

export function analyzeWriting(value, context = "essay") {
  const text = String(value ?? "");
  const task = typeof context === "string" ? { kind: context } : (context || {});
  const kind = task.kind || (Number(task.number) === 1 ? (task.category === "G" ? "letter" : "chart") : "essay");
  const target = minimumWritingWords(kind);
  const tokens = writingWords(text).map(token => token.toLowerCase().replaceAll("’", "'"));
  const words = tokens.length, remaining = Math.max(0, target - words);
  const paragraphs = text.split(/[\r\n]+/).filter(line => /[\p{L}\p{N}]/u.test(line)).length;
  const sentences = sentenceRanges(text).length;
  const mean = sentences ? words / sentences : 0;
  const counts = countsByPhrase(text, weakPattern);
  const weak = upgrades.filter(entry => counts.has(entry.term)).map(entry =>
    ({ ...entry, upgrades: [...entry.upgrades], count: counts.get(entry.term) })).sort((a, b) => b.count - a.count);
  const informal = new Map();
  if (requiresFullForms(kind, task)) {
    for (const token of tokens) {
      if (fullForms.has(token)) informal.set(token, (informal.get(token) || 0) + 1);
    }
  }
  const connectors = countsByPhrase(text, cohesionPattern);
  const cohesion = cohesionGroups.map(({ id, label, examples }) => {
    const matched = examples.filter(term => connectors.has(term));
    return { id, label, examples: [...examples], matched, count: matched.reduce((n, term) => n + connectors.get(term), 0) };
  });
  return {
    words, target, remaining, progress: Math.min(100, Math.floor(words * 100 / target)),
    status: remaining ? `还差 ${remaining} 词达到最低字数` : words >= target * 1.2 ? "字数充裕" : "已达标 · 建议保持精炼",
    paragraphs, sentences, averageLength: Math.round(mean * 10) / 10, diversity: lexicalDiversity(tokens),
    wallOfText: words >= 100 && paragraphs === 1, lengthFlag: !words ? null : mean < 10 ? "short" : mean > 32 ? "long" : null,
    weak, weakCount: weak.reduce((n, entry) => n + entry.count, 0),
    contractions: [...informal].map(([term, count]) => ({ term, count, expansion: fullForms.get(term) })), cohesion,
  };
}

export function compareDrafts(first, revised) {
  if (!first?.words || !revised?.words) return null;
  return {
    words: revised.words - first.words,
    diversity: revised.diversity - first.diversity,
    weakReduction: first.weakCount - revised.weakCount,
  };
}

// Phrases taken from the model texts. Whole-phrase matches keep unrelated words plain.
const lexicalTerms = [
  "the share of commuters", "narrowed considerably", "accounted for", "percentage points", "varied within a narrow range",
  "retained their central position", "were converted to new uses", "immediately to its east", "is proposed for",
  "receive individual feedback", "supervised field session", "a partial refund",
  "emergency accommodation", "administrative stages", "give priority to", "the cost of delay",
  "operates as a cycle", "sorted by colour", "subsequently combined", "the resulting bottles",
  "granting permission", "an unsupported claim", "conflicting accounts", "weigh evidence",
  "especially acute", "existing routes", "affordability conditions", "essential services",
  "a current observation", "can be traced", "strong confirmation", "on the strength of",
];
const anatomyConnectors = new Set([...connectorTerms, "overall", "taken together", "in my view", "at this point", "indeed"]);
const anatomyPattern = phrasePattern([...anatomyConnectors, ...lexicalTerms]);
const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeText = text => text.replace(/[&<>"']/g, char => entities[char]);
const tagged = (type, html) => `<span class="wd-${type}" data-anatomy="${type}">${html}</span>`;
function markPhrases(sentence, pattern) {
  let output = "", cursor = 0;
  for (const match of sentence.matchAll(pattern)) {
    const phrase = canonical(match[0]);
    if (!isDiscourseUse(phrase, sentence, match.index + match[0].length)) continue;
    output += escapeText(sentence.slice(cursor, match.index)) +
      tagged(anatomyConnectors.has(phrase) ? "cohesion" : "lexical", escapeText(match[0]));
    cursor = match.index + match[0].length;
  }
  return output + escapeText(sentence.slice(cursor));
}

export function annotateModelParagraph(example, index) {
  const text = String(example.paras[index]?.[0] ?? "");
  const ranges = sentenceRanges(text);
  const pattern = example.lexical ? phrasePattern([...anatomyConnectors, ...example.lexical]) : anatomyPattern;
  const report = ["chart", "map", "process"].includes(example.kind);
  const overview = report ? ranges.find(range => /^overall\b/i.test(text.slice(range.start, range.end))) : null;
  const opening = ranges.find(range => !/^dear\b/i.test(text.slice(range.start, range.end)));
  let cursor = 0, html = "";
  for (const range of ranges) {
    const sentence = text.slice(range.start, range.end);
    let type = "";
    if (report && range === overview) type = "thesis";
    else if (example.kind === "essay" && index === 0 && range === ranges.at(-1)) type = "thesis";
    else if (example.kind === "letter" && index === 0 && range === opening) type = "thesis";
    else if (index > 0 && !overview && range === ranges[0] && !/^(?:in conclusion|to sum up)\b/i.test(sentence)) type = "topic";
    const content = markPhrases(sentence, pattern);
    html += escapeText(text.slice(cursor, range.start)) + (type ? tagged(type, content) : content);
    cursor = range.end;
  }
  return html + escapeText(text.slice(cursor));
}
