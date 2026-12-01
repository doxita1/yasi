import { bank } from "./core-word-bank.js";
import { esc } from "./icons.js";
import { wordForms } from "./vocab-matcher.js";

// Each rule proposes a whole headword to look up. A shared prefix on its own
// is never a family. Irregular spellings and missing base forms are listed below.
const endings = [
  [/ment$/, ""], [/ment$/, "e"], [/ness$/, ""], [/ship$/, ""], [/hood$/, ""],
  [/ous$/, ""], [/able$/, ""], [/able$/, "e"], [/ible$/, ""], [/ity$/, ""],
  [/ability$/, "able"], [/ibility$/, "ible"], [/ivity$/, "ive"], [/icity$/, "ic"],
  [/ation$/, "ate"], [/ation$/, ""], [/tion$/, "t"], [/ation$/, "e"],
  [/isation$/, "ise"], [/ization$/, "ize"], [/ative$/, "ate"], [/ive$/, ""],
  [/ical$/, "ic"], [/ically$/, "ic"], [/al$/, ""], [/ial$/, ""],
  [/ance$/, "ant"], [/ence$/, "ent"], [/ancy$/, "ant"], [/ency$/, "ent"],
  [/ance$/, ""], [/er$/, ""], [/er$/, "e"], [/ed$/, "e"], [/ry$/, ""],
  [/ation$/, "ator"], [/ion$/, "ive"], [/ity$/, "ive"], [/ous$/, "e"],
  [/ally$/, "al"], [/ically$/, "ical"], [/ful$/, ""], [/less$/, ""],
  [/ism$/, "ist"], [/ologist$/, "ology"], [/ological$/, "ology"], [/graphical$/, "graphy"],
];
const irregularFamilies = `
administer administration administrative
advantage disadvantage disadvantaged
agree disagree
agriculture agricultural
analyse analysis analytical
ancestor ancestral
apply application
architecture architect
archive archivist
argue argument arguably
arrive arrival
artisan artist artistic
assume assumption
automate automation automatic
balance imbalance
benefit beneficial
cause causal
change exchange interchange interchangeable
classify classification
climate climatic
compare comparison comparable
competition competitor competitive
comply compliance
conclude conclusion conclusive inconclusive
conquer conquest
conscious subconscious
conserve conservation conservationist
construction reconstruct reconstruction
consumer consumption
contradictory contradiction
crime criminal
cultural multicultural
cycle recycle
define definition definitive
dense density
depend dependent independence
diagnose diagnosis
diverge divergent
diversify diversity
dominate dominance
economy economic economical
electrical electrician electricity
employee employer employment unemployed unemployment
encourage discourage
engine engineer engineering
equality inequality
equity equitable
erode erosion
estimate underestimate
evaluate evaluator
evolve evolution evolutionary
explain explanation
expose exposure
fertile fertiliser fertility
finance financial
friend friendly
glacier glacial
grammar grammatical
grow growth
health healthy
hierarchy hierarchical
historian historic historical prehistoric
identify identity
immigration migrate migration migratory
imply implication
indicate indicator
industry industrial industrious industrialisation
influence influential
intervene intervention
justify justification
library librarian
linguist linguistic
literate literacy literary literature
mathematics mathematical
medical medicine medication
memory memorise
mobile mobility
muscle muscular
neural neuron
nutrient nutrition
organic organ organism
perceive perception perceptual
personal interpersonal
pollinate pollen pollination
pollutant pollution
practice practise practicable practitioner
precise precision
priority prioritize
production productivity reproduce reproduction
profession professional professor
provide provision
quantitative quantify
rational irrational
receive receipt reception receptionist
recognise recognition
recover recovery recoverable
referral reference referee
reinforce enforce
reliable reliability unreliable
represent representation unrepresentative
respond response responsibility
retain retention
retrieve retrieval
scarce scarcity
scientific scientist
sensible sensitive sensation sensor sensory
settlement settler
signify significance significant
specialise specialist
statistics statistical
stream upstream
subsidise subsidy
suburb suburban urban
survive survival
symbol symbolic
theory theoretical
tide tidal
transcribe transcription
transmit transmission
vary variable variability variation
vegetation vegetarian vegetable
vertebrate invertebrate
`;

// The bank teaches the courtroom, shipping, finance and river senses of
// these headwords. Their apparent affixes would give misleading study links.
const differentSenses = new Set(["court courtship", "port portable", "import importance", "currency current"]);

// Prioritise familiar learner contrasts when several neighbours have the same
// edit distance. Both headwords must still exist and pass the distance check.
const preferredPairs = `adapt adopt
affect effect
principal principle
complement compliment
stationary stationery
personal personnel
precede proceed
lose loose
desert dessert
moral morale
eminent imminent
altitude latitude
attitude altitude
lighting lightning
eligible legible
receipt recipe
access excess
assure ensure
coarse course
conscience conscious
afford effort
adviser advise
permanent prominent
perspective prospective
intensive extensive
price prize
weather whether`;
const pairKey = (a, b) => a < b ? a + " " + b : b + " " + a;
const preferred = new Set(preferredPairs.split("\n").map(line => pairKey(...line.split(" "))));

let index;
function buildIndex() {
  const singles = bank.filter(word => /^[a-z]+$/.test(word.term));
  const words = new Map(singles.map(word => [word.term, word]));
  const groups = new Map(), lengths = new Map();
  function join(a, b) {
    if (a === b || !words.has(a) || !words.has(b) || differentSenses.has(pairKey(a, b))) return;
    const left = groups.get(a) || new Set([a]), right = groups.get(b);
    if (left === right) return;
    for (const term of right || [b]) {
      left.add(term);
      groups.set(term, left);
    }
    groups.set(a, left);
  }
  for (const word of singles) {
    const term = word.term;
    for (const form of wordForms(word)) join(term, form);
    for (const [ending, replacement] of endings) {
      if (!ending.test(term)) continue;
      const base = term.replace(ending, replacement);
      if (base.length >= 4) join(term, base);
    }
    if (term.length >= 4) {
      if (!lengths.has(term.length)) lengths.set(term.length, []);
      lengths.get(term.length).push(term);
    }
  }
  for (const line of irregularFamilies.trim().split("\n")) {
    const terms = line.split(" ").filter(term => words.has(term));
    for (const term of terms.slice(1)) join(terms[0], term);
  }
  return { words, groups, lengths, cache: new Map() };
}

// Only the diagonal band within the edit budget can reach the answer.
function nearDistance(a, b, limit, row, next) {
  const n = b.length, outside = limit + 1;
  for (let j = 0; j <= n; j++) row[j] = j;
  for (let i = 1; i <= a.length; i++) {
    const start = Math.max(1, i - limit), end = Math.min(n, i + limit);
    next[start - 1] = start === 1 ? i : outside;
    let best = outside;
    for (let j = start; j <= end; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + cost);
      best = Math.min(best, next[j]);
    }
    if (best > limit) return outside;
    next[end + 1] = outside;
    [row, next] = [next, row];
  }
  return row[n];
}

const alphabetic = (a, b) => a < b ? -1 : a > b ? 1 : 0;
export function wordRelations(word) {
  const term = word?.term?.toLowerCase();
  if (!term || !/^[a-z]+$/.test(term)) return { family: [], confusables: [] };
  index ??= buildIndex();
  const { words, groups, lengths, cache } = index;
  if (cache.has(term)) return cache.get(term);
  if (!words.has(term)) return { family: [], confusables: [] };
  const relatives = groups.get(term);
  const family = [...(relatives || [])].filter(t => t !== term).sort(alphabetic).slice(0, 4);
  const candidates = [];
  if (term.length >= 4) {
    const row = new Uint16Array(term.length + 4), next = row.slice();
    for (let length = Math.max(4, term.length - 2); length <= term.length + 2; length++) {
      for (const other of lengths.get(length) || []) {
        if (other === term || relatives?.has(other)) continue;
        const priority = preferred.has(pairKey(term, other));
        // Two edits in a four-letter word give too many incidental matches.
        const limit = priority || Math.min(length, term.length) >= 6 ? 2 : 1;
        if (Math.abs(length - term.length) > limit) continue;
        const distance = nearDistance(term, other, limit, row, next);
        if (distance > limit) continue;
        candidates.push({ other, priority, distance, lengthDiff: Math.abs(length - term.length) });
      }
    }
  }
  candidates.sort((a, b) => b.priority - a.priority || a.distance - b.distance ||
    a.lengthDiff - b.lengthDiff || alphabetic(a.other, b.other));
  const result = { family: family.map(t => words.get(t)),
    confusables: candidates.slice(0, 3).map(({ other }) => words.get(other)) };
  cache.set(term, result);
  return result;
}

export function renderWordRelations(word) {
  const { family, confusables } = wordRelations(word);
  if (!family.length && !confusables.length) return "";
  function group(words, type, label) {
    if (!words.length) return "";
    const links = words.map(({ id, term, gloss }) => {
      const preview = gloss.split(/[；;。]/)[0];
      return `<a class="word-relation-chip" data-relation="${type}" href="#/words/card/${esc(id)}" title="${esc(gloss)}"><span lang="en">${esc(term)}</span><small>${esc(preview)}</small></a>`;
    });
    return `<div class="word-relation-group"><strong>${label}</strong><div class="word-relation-links">${links.join("")}</div></div>`;
  }
  return `<section class="word-relations" aria-label="关联词">${group(family, "family", "同词族")}${group(confusables, "confusable", "易混词对比")}</section>`;
}
