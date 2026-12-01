import { readFileSync } from "node:fs";
import spell from "nspell";
import gb from "dictionary-en-gb";
import us from "dictionary-en";
import wordList from "word-list";

const dictionaries = [spell(gb), spell(us)];
const vocabulary = new Set(readFileSync(wordList, "utf8").split(/\r?\n/));
const known = new Map();
const tokenPattern = /(?:\[\p{L}\](?=\p{Ll}))?[\p{L}\d]+(?:[’'][\p{L}\d]+)*/gu;

export function* displayFields(book) {
  for (const t of book.tests) {
    const base = `${book.id} T${t.number}`;
    for (const [number, script] of Object.entries(t.audioscripts || {})) {
      yield [`${base} listening part ${number} audioscript`, script];
    }
    for (const [kind, original] of Object.entries(t.readOnly || {})) {
      for (const p of original.pages) yield [`${base} ${kind} reference ${p.figure}`, p.text];
    }
    for (const kind of ["reading", "listening"]) {
      const paper = t[kind];
      if (!paper) continue;
      for (const p of paper.parts) {
        for (const key of ["title", "text", "audioscript"]) {
          if (p[key]) yield [`${base} ${kind} part ${p.number} ${key}`, p[key]];
        }
      }
      for (const g of paper.groups) {
        for (const key of ["instruction","text"]) yield [`${base} ${kind} group ${g.id} ${key}`, g[key]];
      }
      for (const q of paper.questions) yield [`${base} ${kind} Q${q.number}`, q.prompt];
    }
    for (const kind of ["writing", "speaking"]) {
      for (const p of t[kind]?.tasks || t[kind]?.parts || []) {
        for (const key of ["prompt", "sample", "comment"]) {
          if (p[key]) yield [`${base} ${kind} ${p.number} ${key}`, p[key]];
        }
      }
    }
  }
}

export function* supplementFields(papers) {
  for (const paper of papers) {
    for (const skill of ["reading","writing"]) {
      for (const p of paper[skill]) yield [`${paper.id} ${p.figure}`, p.text];
    }
  }
}

function isDictionaryWord(token) {
  if (known.has(token)) return known.get(token);
  const base = token.replace(/[’']/g, "'").replace(/'s$/i, "");
  const lower = base.toLowerCase();
  const plain = lower.normalize("NFKD").replace(/\p{M}/gu, "");
  const conventionalCase = !/[a-z][A-Z]|[A-Z]{2}[a-z]/.test(base);
  const value = conventionalCase && (dictionaries.some(dict => dict.correct(base)) || vocabulary.has(lower) || vocabulary.has(plain));
  known.set(token, value);
  return value;
}

export function* unknownWords(value) {
  // URLs and email addresses are validated by their separators. Preserve the
  // offsets so diagnostics still refer to the original transcription.
  const prose = value.replace(/(?:\b(?:https?:\/\/|www\.)\S+|\b[\w.+-]+@[\w.-]+\.[a-z]{2,})/gi, m => " ".repeat(m.length));
  for (const match of prose.matchAll(tokenPattern)) {
    // Printed quotations can mark a change of case, e.g. "[P]roviding".
    const token = match[0].replace(/^\[(\p{L})\]/u, "$1");
    if (!/\p{L}/u.test(token) || token.length === 1 || /^(?:\d+(?:st|nd|rd|th|s|am|pm|p|m|km|kg|kgs|g|cm|mm|ml|hrs|bn|cc|GB|GSM)|[Qq](?:[1-9]|[1-3]\d|40))$/i.test(token) || isDictionaryWord(token)) continue;
    yield [token, match.index];
  }
}

const illegal = /[\u0000-\u0008\u000b-\u001f\u007f\ufffd\u00ad{}\\¢»©ω⁹~\p{Co}\p{Script=Han}]/u;
const regression = /\b(?:orFiciat|ofFiciat|caroLine|coLin|traveUers|befOre|cMferent|fadicreaniiiann\w*|wyanGitaevinte\w*|probabh|sug3ests|l50m|passsage|uisA|atOllantaytambo|ofWestern|ofEnglish|ofEuropean|ofAdelaide|butIwonder|butIdon|bookletIgave|Scotlandby|uturePlus|ouTube|portWatch|orkSafe|waZulu|acArthur|buBakr)\b|why confers remain green|outer cogs\s*\?\s*so ensuring|River deltas are difficult places\s+The usual way/;
const placeholder = /\[(?:TODO|missing (?:text|passage|prompt)|insert (?:question|text)|unreadable)\]|\b(?:Lorem ipsum dolor|placeholder text)\b/i;
const crossedPressColumns = /The robots can\s+the press|The LGVs\s+The company has chosen/i;
// Dotted vertical page borders can be recognized as colons at line ends or as
// isolated letters before a new speaker. Genuine quotations and list
// introductions (e.g. "You are required to: …") have different boundaries.
const borderInk = /(?:^|\n)[ \t]*[;:][ \t]+[A-Za-z]|\b(?:the|an|these|could|of|silted|deepest)[ \t]*:[ \t]+[A-Za-z]|\b(?:in|to)[ \t]+:[ \t]+[a-z]|[.,][ \t]*:[ \t]+[A-Za-z]|:[ \t]*,[ \t]*[A-Za-z]|;\.(?:\n|$)/i;
const speakerInk = /[.!?][ \t]+[ir][ \t]*\n[A-Z][A-Z '-]{0,23}:|(?:^|\n)CO\.IN:/;

// The OCR layer sometimes substitutes valid words or letters for printed glyphs.
// Keep horizontal whitespace distinct from paragraph and list boundaries.
const bulletInk = /(?:^|[ \t])e(?:[ \t]+(?=\S)|[ \t]*[-=][ \t]*(?=[A-Z]))|^[ \t]*s[ \t]*$/m;
const misreadWord = /\bmodem\b/i;
const misreadPronoun = /\b[1l][ \t]+(?:don['’]t|think|expect|found|were|have|know|saw|say|presume)\b/;
const damagedProse = /\b(?:don t|you re|If s)\b|[ \t][jl][ \t]|\bAt\.5 p\.m\.|\bclothes wore before was six\b|\bbrothers 1 made\b/;
const runningHeader = /(?:^|\n)[ \t]*\n[ \t]*(?:Reading|Listening|T[ \t]*e[ \t]*s[ \t]*t[ \t]*[1-4])[ \t]*\n[ \t]*\n/i;
const pageInk = /\bstarts\s+24\s+THE SCIENTIFIC METHOD\b|\bfrom their tasks\.\s+69\b|\bthey have 65\s+focused\b|\bas great 92\s+an increase\b/;
const embeddedStop = /\b(?:the|from|and|our|in)\. [a-z]+\b/;
// Decimal fractions and dotted answer blanks occur throughout the papers.
const damagedPunctuation = /,,|,•|,\.(?!\.)|(?<![\d.])\.1\b/;
const abbreviation = /(?:\bet al|\betc|\b(?:[a-z]\.[ \t]*)+[a-z]|\.\.)$/i;

function splitSentence(value) {
  const paragraphs = value.split(/\n[ \t]*\n+/).map(p => p.trim());
  for (let i = 1; i < paragraphs.length; i++) {
    const previous = paragraphs[i - 1], next = paragraphs[i];
    if (previous.length <= 60 || /[.?!:"'”’…\)\]]$/u.test(previous) ||
        /^(?:[•*–-]\s|\d+[.)]\s)/.test(previous)) continue;
    if (/^(?:[a-z]|- [a-z])/.test(next)) return previous.slice(-40) + "\n\n" + next.slice(0,40);
  }
}

export function textIssues(label, value, exceptions = {}) {
  const issues = [];
  if (typeof value !== "string" || !value.trim()) return [label + " — empty display text"];
  for (const rule of [illegal, regression, crossedPressColumns, placeholder, bulletInk, misreadWord, misreadPronoun, damagedProse, damagedPunctuation]) {
    const m = value.match(rule);
    if (m) issues.push(label + " — damaged text " + JSON.stringify(m[0]));
  }
  if (/ (?:reading part \d+ text|audioscript)$/.test(label)) {
    const match = value.match(borderInk) || value.match(runningHeader) || value.match(pageInk) || value.match(embeddedStop) ||
      (label.endsWith("audioscript") && value.match(speakerInk));
    if (match) issues.push(label + " — stray page-border mark " + JSON.stringify(match[0]));
    for (const mark of value.matchAll(/[.?],/g)) {
      const prefix = value.slice(0, mark.index);
      if (mark[0] === ".," && (abbreviation.test(prefix) || prefix.endsWith("not the Lab"))) continue;
      if (mark[0] === "?," && prefix.endsWith("What have Plants Ever Done for Us")) continue;
      issues.push(label + " — damaged punctuation " + JSON.stringify(value.slice(Math.max(0, mark.index - 20), mark.index + 14)));
    }
  }
  if (/ reading part \d+ text$/.test(label)) {
    if (/\n\n(?:[isIja]|Sf)\s*$/.test(value)) issues.push(label + " — stray final letter");
    const split = splitSentence(value);
    if (split) issues.push(label + " — split sentence " + JSON.stringify(split));
  }
  if (value.includes("|")) {
    const rows = value.split("\n").filter(line => line.includes("|"));
    // A printed table may use Markdown edges or plain inter-column separators.
    if (!/ group \d+ text$/.test(label) || rows.length < 2 ||
        rows.some(row => !/^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/.test(row) &&
          row.replace(/^\s*\||\|\s*$/g,"").split(/\s+\|\s+/).length < 2)) {
      issues.push(label + " — stray vertical bar");
    }
  }
  const allowed = new Set(exceptions[label] || []);
  const unseen = new Set();
  const used = new Set();
  for (const [word, index] of unknownWords(value)) {
    if (allowed.has(word)) {
      used.add(word);
      continue;
    }
    if (unseen.has(word)) continue;
    unseen.add(word);
    issues.push(label + " — unverified spelling " + JSON.stringify(word) + " …" + value.slice(Math.max(0,index-18),index+word.length+18).replace(/\s+/g," ") + "…");
  }
  for (const word of allowed) {
    if (!used.has(word)) issues.push(label + " — obsolete source spelling exception " + JSON.stringify(word));
  }
  return issues;
}
