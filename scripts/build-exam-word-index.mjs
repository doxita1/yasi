import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { bank } from "../public/core-word-bank.js";
import { skills, paperRoute } from "../public/real-exams-index.js";
import { readingSets } from "../public/reading-lab.js";
import { listeningSets } from "../public/input-listening.js";
import { canonicalInputUnit } from "../public/input-routes.js";
import { sentences } from "../public/sentence-data.js";
import { translations } from "../public/translation-data.js";
import { units } from "../public/material-lessons.js";
import { grammarUnits } from "../public/advanced-grammar.js";
import { grammarDrills } from "../public/grammar-drills.js";
import { cet4GrammarUnits } from "../public/cet4-grammar.js";

const directory = new URL("../public/real-exams/", import.meta.url);
const json = async name => JSON.parse(await readFile(new URL(name, directory), "utf8"));
const texts = (...values) => values.flat(Infinity).filter(v => typeof v === "string" && /[a-z]/i.test(v));
const dedup = values => [...new Set(values)];

// Mirrored form controls replace printed question numbers with blanks and flatten line breaks.
const comparisonText = text => " " + (text.toLowerCase().match(/[a-z]+/g) || []).join(" ") + " ";
function questionCopies(paper, archivePages) {
  return paper.groups.map(group => {
    const controls = paper.questions.filter(q => q.part === group.part && q.group === group.id);
    const instruction = comparisonText(group.instruction);
    const prompts = texts(controls.map(q => q.prompt)).filter(p => !instruction.includes(comparisonText(p)));
    const options = dedup(texts(controls.map(q => q.options))).filter(p => !instruction.includes(comparisonText(p)));
    return [
      texts(group.text),
      texts(group.instruction, prompts, options),
      texts(group.figures.map(figure => archivePages[figure])),
    ].filter(copy => copy.length);
  });
}

const speech = script => script?.replace(/^[\t ]*[\p{L}][\p{L}\p{M}.' -]{0,32}:[\t ]*/gmu, "");
function examPassages(paper, skill) {
  return skill === "listening"
    ? texts(paper.parts.map(p => speech(p.audioscript)))
    : texts(paper.parts.map(p => [p.title, p.text]));
}

function localSources() {
  const sources = [];
  function add(route, label, kind, fields, reverse = false, exerciseAnswers = []) {
    sources.push({ route, label, kind, texts: texts(fields), answers: [], exerciseAnswers, exam: false, reverse });
  }
  for (const [i, set] of readingSets.entries()) {
    const questions = set.groups.map(g => [
      g.instruction, g.choices,
      g.questions.map(q => [q.prompt, q.choices || q.answer, q.alternatives, q.paraphrase]),
    ]);
    add("reading/" + set.id, "阅读训练 #" + (i + 1), "exercise",
      [set.title, set.paragraphs.map(p => p.text), questions, set.ted?.keyExpressions.map(e => e.en)], true,
      texts(set.groups.filter(g => g.type === "text").flatMap(g => g.questions.map(q => [q.answer, q.alternatives]))));
  }
  for (const [i, set] of listeningSets.entries()) {
    const questions = set.questions.map(q => [q.prompt, q.options || q.answer, q.alternatives]);
    add("listening/" + canonicalInputUnit("listening", i),
      (set.collection === "ted" ? "TED 精听 #" : "听力训练 #") + (i + 1), "exercise",
      [set.turns.map(([, speech]) => speech), questions, set.ted?.vocab.map(item => item.term)], true,
      texts(set.questions.filter(q => q.kind === "gap").map(q => [q.answer, q.alternatives])));
  }
  for (const s of sentences) {
    add("sentences/read/" + s.id, "长难句 " + s.id, "sentence",
      [s.text, s.quiz.map(q => [q.prompt, q.options])]);
  }
  for (const t of translations) {
    add("translation/" + t.id, "汉译英 " + t.id.slice(3), "translation",
      [t.reference, t.review.upgrade, t.collocations.map(c => [c.en, c.alternatives])]);
  }
  for (const u of units) {
    add("materials/" + u.id, "资料工坊 · " + u.name, "material",
      [u.text, u.words, u.model, u.transfer, u.tasks.map(([prompt, answer, , choices]) => [prompt, choices || answer])]);
  }
  for (const [i, lesson] of [...grammarDrills, ...cet4GrammarUnits].entries()) {
    const primary = grammarUnits[i];
    add("accuracy/" + (lesson.id || (i + 1)), "语法 · " + lesson.title, "grammar",
      [primary?.slice(1, 7), primary?.[8], lesson.contrasts.map(pair => pair[1]),
        lesson.questions.map(q => [q.prompt, q.options || q.answers]), lesson.transfer?.example]);
  }
  return sources;
}

export async function loadSources() {
  const { books, essays } = await json("index.json");
  const archivePages = JSON.parse(gunzipSync(await readFile(new URL("./exam-word-archive-pages.json.gz", import.meta.url))));
  const sources = [];
  for (const book of books) {
    const shard = await json(book.shard);
    for (const test of shard.tests) {
      for (const skill of ["reading", "listening", "writing", "speaking"]) {
        const paper = test[skill];
        const reverse = skill === "reading" || skill === "listening";
        const archive = test.readOnly?.[skill];
        if (!paper && !archive) continue;
        const fields = paper && reverse ? examPassages(paper, skill)
          : archive ? texts(archive.pages.map(page => {
            const text = archivePages[page.figure];
            if (!text) throw Error("Missing indexed original page: " + page.figure);
            return text;
          }), skill === "listening" && Object.values(test.audioscripts || {}).map(speech))
          : texts((paper.tasks || paper.parts).map(p => /[a-z]/i.test(p.prompt) ? p.prompt : archivePages[p.figure]));
        const groups = paper && reverse ? questionCopies(paper, archivePages) : [];
        // Some matching questions use real words. Exclude answer codes
        // (single letters, uppercase initials, Roman numerals and verdicts).
        const answers = (paper?.questions || []).filter(q => q.type === "fill" ||
          (q.type === "matching" && /[a-z]{2}/.test(q.answer) && !/^[ivxlcdm /]+$/.test(q.answer))).map(q => q.answer);
        sources.push({ route: paperRoute(book, test.number, skill),
          label: `剑 ${book.number}${book.category} T${test.number} ${skills[skill]}`,
          kind: "real-exam", exam: true, reverse, body: fields, groups, texts: [...fields, ...groups.flat(2)], answers });
      }
    }
  }
  for (const essay of (await json(essays.shard)).essays) {
    sources.push({ route: "pastpapers/essays/" + essay.id, label: "大作文 " + essay.date,
      kind: "essay", exam: false, reverse: false, texts: texts(essay.prompt), answers: [] });
  }
  return [...sources, ...localSources()];
}

// Supply only inflections, never unrestricted stemming (e.g. "application" is
// not an occurrence of "apply"). Doubled British consonants matter in IELTS.
const lookup = entries => new Map(entries.split(";").map(entry => {
  const [term, ...forms] = entry.trim().split(/\s+/);
  return [term, forms];
}));
const irregularPast = lookup(
  "arise arose arisen;awake awoke awoken;be was were been;bear bore borne;become became;" +
  "begin began begun;bend bent;bind bound;bite bit bitten;bleed bled;blow blew blown;" +
  "break broke broken;breed bred;bring brought;broadcast broadcast;build built;burn burnt burned;" +
  "burst burst;buy bought;cast cast;catch caught;choose chose chosen;cling clung;come came;" +
  "cost cost;creep crept;cut cut;deal dealt;dig dug;do did done;draw drew drawn;dream dreamt dreamed;" +
  "drink drank drunk;drive drove driven;eat ate eaten;fall fell fallen;feed fed;feel felt;fight fought;" +
  "find found;fit fit fitted;flee fled;fly flew flown;forbid forbade forbidden;forecast forecast;" +
  "forget forgot forgotten;forgive forgave forgiven;freeze froze frozen;gain gained;get got gotten;" +
  "give gave given;go went gone;grind ground;grow grew grown;hang hung hanged;have had;hear heard;" +
  "hide hid hidden;hit hit;hold held;hurt hurt;keep kept;know knew known;lay laid;lead led;" +
  "lean leant leaned;learn learnt learned;leave left;lend lent;let let;lie lay lain lied;light lit lighted;" +
  "lose lost;make made;mean meant;meet met;misread misread;mistake mistook mistaken;offset offset;overcome overcame;" +
  "overtake overtook overtaken;pay paid;prove proved proven;put put;quit quit;read read;rebuild rebuilt;" +
  "rebind rebound;repay repaid;reset reset;ride rode ridden;ring rang rung;rise rose risen;run ran;say said;see saw seen;" +
  "seek sought;sell sold;send sent;set set;shake shook shaken;shed shed;shine shone shined;shoot shot;" +
  "show showed shown;shrink shrank shrunk;shut shut;sing sang sung;sink sank sunk;sit sat;sleep slept;" +
  "slide slid;smell smelt smelled;sow sowed sown;speak spoke spoken;speed sped speeded;spell spelt spelled;" +
  "spend spent;spill spilt spilled;spin spun;split split;spoil spoilt spoiled;spread spread;spring sprang sprung;" +
  "stand stood;steal stole stolen;stick stuck;sting stung;strike struck stricken;strive strove striven;" +
  "swear swore sworn;sweep swept;swim swam swum;swing swung;take took taken;teach taught;tear tore torn;" +
  "tell told;think thought;throw threw thrown;undergo underwent undergone;underlie underlay underlain;" +
  "understand understood;undertake undertook undertaken;upset upset;wake woke woken;wear wore worn;" +
  "weave wove woven;weep wept;win won;wind wound;withdraw withdrew withdrawn;withhold withheld;withstand withstood;write wrote written"
);
const irregularPlurals = lookup(
  "analysis analyses;axis axes;basis bases;child children;cortex cortices cortexes;criterion criteria;crisis crises;" +
  "curriculum curricula curriculums;datum data;" +
  "deer deer;diagnosis diagnoses;die dice dies;fish fish fishes;focus focuses foci;foot feet;fungus fungi;" +
  "genus genera;goose geese;half halves;hypothesis hypotheses;index indices indexes;knife knives;" +
  "larva larvae;leaf leaves;life lives;loaf loaves;man men;matrix matrices;medium media mediums;" +
  "metamorphosis metamorphoses;mouse mice;nucleus nuclei;offspring offspring;ox oxen;papyrus papyri papyruses;phenomenon phenomena;potato potatoes;" +
  "radius radii;self selves;series series;sheep sheep;shelf shelves;species species;stimulus stimuli;" +
  "stadium stadia stadiums;syllabus syllabuses syllabi;synthesis syntheses;thesis theses;thief thieves;tomato tomatoes;tooth teeth;" +
  "wife wives;wildlife wildlife;wolf wolves;woman women"
);
const doubled = new Set(("admit allot ban bar beg begin benefit bet bid bin blur cancel channel chat chop " +
  "clip commit compel control crop cut defer dig dim dip drag drip drop drum dub dwell embed emit equip " +
  "excel expel fit flap flip forget format forbid fulfil grab grin grip hop hug incur infer jam " +
  "jog knit label lap log man map model mop nod occur omit pad pat permit pin plan plot plug pop prefer " +
  "program propel quiz rebel recap refer regret repel rub run scan scrub set shed ship shop " +
  "shred shrug shut sit skim skip slam slap slip slot snap sob span spin split spot star stem step stir stop " +
  "strip submit sum sun swap swim tag tap tip top transfer transmit trap travel trek trim trip tug tunnel " +
  "underpin upset vet wag whip win wrap").split(" "));
const comparative = new Set(("big broad cheap clean clear close cold cool dark deep dense dull fair fast " +
  "fat few fine firm flat fresh full grand great green hard harsh high hot keen kind large late light long " +
  "loose loud low mild narrow near neat new nice old pale plain poor proud pure quick quiet rare raw " +
  "rich ripe rough round safe scarce shallow sharp short shy simple slim slow small smart smooth soft " +
  "sour sparse steep stiff strange strict strong sweet tall tame thick thin tight tiny tough true vast " +
  "warm weak wet wide wild wise young").split(" "));
const plural = t => /[^aeiou]y$/.test(t) ? t.slice(0, -1) + "ies"
  : /(?:s|sh|ch|x|z)$/.test(t) ? t + "es" : t + "s";
const pastStem = t => /[^aeiou]y$/.test(t) ? t.slice(0, -1) + "i"
  : doubled.has(t) ? t + t.at(-1) : t.endsWith("ic") ? t + "k" : t;
function forms(t, pos) {
  const result = new Set([t]);
  const add = variants => variants.forEach(variant => result.add(variant));
  if (pos === "n.") add(irregularPlurals.get(t) || [plural(t)]);
  if (pos === "v.") {
    add(t === "be" ? ["am", "is", "are"] : [({ do: "does", go: "goes", have: "has" })[t] || plural(t)]);
    add(irregularPast.get(t) || [t.endsWith("e") ? t + "d" : pastStem(t) + "ed"]);
    const stem = t.endsWith("ie") ? t.slice(0, -2) + "y"
      : /[^eoy]e$/.test(t) && t !== "dye" && t !== "be" ? t.slice(0, -1)
      : doubled.has(t) ? t + t.at(-1) : t.endsWith("ic") ? t + "k" : t;
    add([stem + "ing"]);
    if (["cancel", "label", "model", "travel", "benefit", "channel", "tunnel"].includes(t)) {
      add([t + "ed", t + "ing"]);
    }
    if (t === "focus") add(["focussed", "focussing"]);
  }
  if (pos === "adj.") {
    if (t === "good") add(["better", "best"]);
    else if (t === "bad") add(["worse", "worst"]);
    else if (t === "far") add(["farther", "further", "farthest", "furthest"]);
    else if (comparative.has(t) || /[^aeiou]y$/.test(t)) {
      const stem = /(?:big|fat|flat|hot|slim|thin|wet)$/.test(t) ? t + t.at(-1)
        : t.endsWith("e") ? t.slice(0, -1) : /[^aeiou]y$/.test(t) && t.length > 3 ? t.slice(0, -1) + "i" : t;
      add([stem + "er", stem + "est"]);
    }
    const special = { full: "fully", true: "truly", due: "duly", whole: "wholly", public: "publicly" };
    add([special[t] || (t.endsWith("ic") ? t + "ally" : /[^aeiou]y$/.test(t) && t.length > 3 ? t.slice(0, -1) + "ily"
      : /[^aeiou]le$/.test(t) ? t.slice(0, -1) + "y" : /ll$/.test(t) ? t + "y" : t + "ly")]);
  }
  return result;
}

const verbHeads = new Set(("account act add adopt agree allocate allow apologise apply arrange arrive ask assess " +
  "assign assume attach attend await avoid balance be bear book borrow break bring build call cancel carry " +
  "challenge change check choose cite claim clarify collect compare complete comply compound concede conduct " +
  "confirm consider contact contribute control correct counter cover cross date decline defend delay describe " +
  "develop discuss distinguish double draft draw ease eliminate end enter evaluate exceed exclude explain " +
  "extend face fall fill find finish follow gain gather get give go guide handle hand have head help highlight " +
  "hold identify illustrate improve include increase indicate infer influence inspect interpret interrupt " +
  "introduce investigate invite issue join justify keep lead learn leave lend level lift limit link list listen " +
  "locate log lower maintain make manage mark measure meet mention miss mitigate monitor move name narrow " +
  "need negotiate note obtain offer offset open order organise outline outweigh overtake pass pause pay pick " +
  "place plan point pose practise prefer prepare present prioritise process propose protect provide publish " +
  "purchase push put qualify question raise reach read receive recommend reconcile reconsider record recover " +
  "recycle reduce refer refuse refund reinforce reject remain remove renew rent reorder repair repay repeat " +
  "replace replicate reply report request reserve reset reschedule resolve respond rest restore restrict retain " +
  "retrieve return reveal review revise rise rule run save scan schedule search secure seek select send serve " +
  "set settle shadow share shift show sign solve speak specify spend split spot stand start state stay stem " +
  "submit suggest sum supply support sustain swap switch take target test think trace track transfer travel " +
  "treat try turn uncover underline undertake unload update use value verify view visit wait warn warrant weigh " +
  "withdraw work write").split(" "));
const fixedTail = new Set("about across ago all along apart around at away back by down early for forward from in into later off on out over through to together up with yourself".split(" "));

export function wordForms({ term, pos }) {
  const normalized = term.toLowerCase().replaceAll("’", "'");
  const parts = normalized.split(" ");
  if (parts.length === 1) {
    const inferred = verbHeads.has(normalized) || ["corroborate", "cross-check"].includes(normalized) ? "v." : "n.";
    return forms(normalized, pos || inferred);
  }
  const phrases = new Set([normalized]);
  // The legacy phrase bank has no POS tags. Inflect the initial verb and the
  // final noun independently ("replicated findings", "waiting areas").
  if (verbHeads.has(parts[0])) {
    for (const verb of forms(parts[0], "v.")) phrases.add([verb, ...parts.slice(1)].join(" "));
  }
  const tail = parts.at(-1);
  if (!fixedTail.has(tail) && !tail.endsWith("s")) {
    for (const phrase of [...phrases]) {
      for (const noun of forms(tail, "n.")) phrases.add(phrase.slice(0, -tail.length) + noun);
    }
  }
  return phrases;
}

// Keep punctuation tokens so multi-word entries cannot jump across sentences,
// missing-word markers or hyphens. ASCII word runs stop substring matches
// inside codes such as A29 or underscore-delimited field names.
function tokens(text) {
  return text.normalize("NFKC").toLowerCase().replace(/[‘’]/g, "'").replace(/[‐‑]/g, "-")
    .match(/[a-z0-9_]+|[^\s]/g) || [];
}
export function buildMatcher(vocabulary) {
  const root = new Map();
  const end = Symbol("matched word IDs");
  for (const word of vocabulary) {
    for (const form of wordForms(word)) {
      let node = root;
      for (const token of tokens(form)) {
        if (!node.has(token)) node.set(token, new Map());
        node = node.get(token);
      }
      if (!node.has(end)) node.set(end, new Map());
      const pastOnly = word.pos === "v." && word.term !== form && irregularPast.get(word.term)?.includes(form);
      node.get(end).set(word.id, pastOnly);
    }
  }
  return function match(text, visit) {
    const list = tokens(text);
    for (let i = 0; i < list.length; i++) {
      let node = root.get(list[i]), j = i + 1;
      while (node) {
        if (node.has(end)) for (const [id, pastOnly] of node.get(end)) {
          // A modal takes the base form. E.g. "was rebound" can be rebind,
          // whereas "will ever rebound" uses the separate verb for recovery.
          if (pastOnly) {
            const adverb = /^(?:also|ever|never|not|soon|still)$/.test(list[i - 1]);
            if (/^(?:will|would|may|might|can|could|should|must)$/.test(list[i - (adverb ? 2 : 1)])) continue;
          }
          visit(id);
        }
        node = node.get(list[j++]);
      }
    }
  };
}

function sourcePriority(word, source) {
  if (/^exam-(listen|audio)/.test(word.topic)) return Number(source.route.endsWith("/listening"));
  if (/^exam-read/.test(word.topic)) return Number(source.route.endsWith("/reading"));
  if (/^exam-(writ|essay)/.test(word.topic)) return source.kind === "essay" ? 3 :
    source.route.endsWith("/writing") ? 2 : Number(source.route.endsWith("/speaking"));
  if (/^exam-exercise/.test(word.topic)) {
    const unit = word.topic.slice(-2);
    const moduleMatch = unit === "01" ? source.route.startsWith("reading/")
      : unit === "02" ? source.route.startsWith("listening/")
      : unit === "03" ? source.kind === "sentence"
      : ["material", "grammar", "translation"].includes(source.kind);
    return moduleMatch ? 2 : Number(!source.exam && source.kind !== "essay");
  }
  if (/^exam-advanced/.test(word.topic)) return Number(source.exam && source.reverse);
  if (/^exam-trap/.test(word.topic)) return Number(source.exam);
  return 0;
}
function paperRank(word, isAnswer) {
  if (isAnswer) return 5;
  if (word.tier === "advanced" || word.tier === "trap") return 4;
  if (word.tier === "high-freq" || word.tier === "answer-key") return 3;
  if (word.pos && !word.topic.startsWith("cet4-")) return 2;
  return word.pos ? 1 : 0;
}

export function buildIndex(vocabulary, sources) {
  const words = {}, paperWords = {}, paperAnswers = {};
  const vocabularyById = new Map(vocabulary.map(w => [w.id, w]));
  const match = buildMatcher(vocabulary);
  for (const {id} of vocabulary) words[id] = { total: 0, examCount: 0, answerCount: 0, refs: [] };
  for (const source of sources) {
    const counts = new Map();
    function record(id, answer, n = 1) {
      let count = counts.get(id);
      if (!count) counts.set(id, count = { total: 0, answers: 0 });
      count.total += n;
      if (answer) count.answers += n;
    }
    for (const text of source.body || source.texts) match(text, id => record(id, false));
    // A printed group, its input controls and the recovered question image
    // are parallel renditions. Reconcile per word so a spelling omitted by
    // OCR is still found in the control, without counting the same stem twice.
    for (const copies of source.groups || []) {
      const best = new Map();
      for (const copy of copies) {
        const local = new Map();
        for (const text of copy) match(text, id => local.set(id, (local.get(id) || 0) + 1));
        for (const [id, n] of local) best.set(id, Math.max(n, best.get(id) || 0));
      }
      for (const [id, n] of best) record(id, false, n);
    }
    for (const text of source.answers) match(text, id => record(id, true));
    for (const [id, count] of counts) {
      const entry = words[id];
      entry.total += count.total;
      entry.examCount += Number(source.exam) * count.total;
      entry.answerCount += count.answers;
      entry.refs.push({ source, count, priority: sourcePriority(vocabularyById.get(id), source) });
    }
    if (source.reverse) {
      // Local fill-in answers are already in the exercise text. They identify a
      // review badge without increasing occurrence totals or official exam-key counts.
      const answerIds = new Set([...counts].filter(([, count]) => count.answers).map(([id]) => id));
      for (const text of source.exerciseAnswers || []) match(text, id => answerIds.add(id));
      const ranked = [...counts].sort(([a, ca], [b, cb]) =>
        paperRank(vocabularyById.get(b), answerIds.has(b)) - paperRank(vocabularyById.get(a), answerIds.has(a)) ||
        cb.answers - ca.answers || cb.total - ca.total || vocabularyById.get(a).index - vocabularyById.get(b).index)
        .map(([id]) => id);
      // Keep both study filters useful on papers with many official fill-in keys.
      const reserved = new Set();
      for (const tiers of [["high-freq", "answer-key"], ["advanced", "trap"]]) {
        for (const id of ranked.filter(id => tiers.includes(vocabularyById.get(id).tier)).slice(0, 3)) reserved.add(id);
      }
      for (const id of ranked) {
        if (reserved.size >= 24) break;
        reserved.add(id);
      }
      const selected = ranked.filter(id => reserved.has(id));
      paperWords[source.route] = selected;
      paperAnswers[source.route] = selected.filter(id => answerIds.has(id));
    }
  }
  for (const entry of Object.values(words)) {
    entry.refs = entry.refs.sort((a, b) => b.priority - a.priority || Number(!!b.count.answers) - Number(!!a.count.answers) ||
      b.count.answers - a.count.answers || b.count.total - a.count.total)
      .slice(0, 5).map(({source, count}) => [source.route, source.label + (count.answers ? " · 答案" : ""), source.kind]);
  }
  return { words, paperWords, paperAnswers };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const index = buildIndex(bank, await loadSources());
  const missing = bank.filter(w => w.tier && !index.words[w.id].total);
  if (missing.length) throw Error("缺少真实语料出处：" + missing.map(w => w.term).join(", "));
  const content = JSON.stringify(index) + "\n";
  await writeFile(new URL("../public/exam-word-index.json", import.meta.url), content);
  console.log(`已索引 ${bank.length} 词、${Object.keys(index.paperWords).length} 卷，${Buffer.byteLength(content)} 字节。`);
}
