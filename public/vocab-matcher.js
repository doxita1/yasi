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
  return function match(text, visit, list = tokens(text)) {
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
          visit(id, i, j);
        }
        node = node.get(list[j++]);
      }
    }
  };
}
