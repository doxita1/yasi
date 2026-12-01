// Preserve the printed words for feedback, and keep spelling equivalences separate.
const printedWord = /[\p{L}\p{N}]+(?:['’‘ʼ‐‑-][\p{L}\p{N}]+)*/gu;
const stopwords = new Set(("a an the of to in is it as at be by or on am so if i we he me my us up " +
  "and are was were been being but for from had has have her his him its not our she that them then " +
  "there these they this those you your with into will would").split(" "));

function dialect(word) {
  return word
    .replace(/(arm|behavi|clam|col|endeav|fav|flav|harb|hon|hum|lab|neighb|od|rum|sav|val|vap|vig)our/g, "$1or")
    .replace(/^(cent|fib|lit|met|kilomet|millimet|centimet|somb|spect|theat)re(s?)$/, "$1er$2")
    .replace(/^(anal|catal|paral)ys(?=e|ing)/, "$1yz")
    .replace(/(apolog|author|categor|civil|critic|emphas|final|familiar|general|harmon|industrial|maxim|minim|modern|normal|organ|priorit|privat|real|recogn|special|standard|summar|symbol|util|visual)is(?=e|ing|ation)/, "$1iz")
    .replace(/^(cancel|label|marvel|model|signal|travel)l(ed|er|ers|ing)$/, "$1$2")
    .replace(/^(dial|catal|anal|monol|prol)ogue(s?)$/, "$1og$2")
    .replace(/^(defen|offen|licen|preten)ce(s?)$/, "$1se$2")
    .replace(/^practis(e|es|ed|ing)$/, "practic$1")
    .replace(/^programme(s?)$/, "program$1")
    .replace(/^cheque(s?)$/, "check$1")
    .replace(/^tyre(s?)$/, "tire$1")
    .replace(/^jewellery$/, "jewelry")
    .replace(/^aluminium$/, "aluminum")
    .replace(/^grey/, "gray")
    .replace(/^aeroplane/, "airplane");
}

const expansions = new Map();
const homographs = new Set(["well", "were", "wed", "ill", "id", "hell", "shell", "shed", "its", "lets"]);
function contraction(form, ...phrases) {
  const words = phrases.map(phrase => phrase.split(" "));
  expansions.set(form, words);
  const plain = form.replaceAll("'", "");
  if (!homographs.has(plain)) expansions.set(plain, words);
}
for (const verb of ["are", "could", "did", "does", "do", "had", "has", "have", "is", "must", "need", "should", "was", "were", "would"]) {
  contraction(verb + "n't", verb + " not");
}
contraction("can't", "can not");
contraction("cannot", "can not");
contraction("won't", "will not");
contraction("shan't", "shall not");
contraction("let's", "let us");
contraction("i'm", "i am");
for (const subject of ["i", "you", "we", "they", "he", "she", "it", "who", "there", "that"]) {
  contraction(subject + "'ll", subject + " will");
  contraction(subject + "'d", subject + " would", subject + " had");
}
for (const subject of ["he", "she", "it", "who", "what", "that", "there", "here", "where", "how", "when"]) {
  contraction(subject + "'s", subject + " is", subject + " has");
}
for (const subject of ["you", "we", "they"]) contraction(subject + "'re", subject + " are");
for (const word of ["i", "we", "you", "they", "who", "could", "might", "must", "should", "would"]) {
  contraction(word + "'ve", word + " have");
}

function words(text) {
  const surface = String(text ?? "").normalize("NFC").match(printedWord) || [];
  return surface.map(display => {
    const spelling = display.normalize("NFKC").toLowerCase().replace(/[’‘ʼ]/g, "'").replace(/[‐‑]/g, "-");
    const parts = spelling.split("-").map(dialect);
    const phrases = expansions.get(spelling) || (parts.length > 1 ? [parts] : []);
    // Possessive apostrophes and compound hyphens do not change the spoken word.
    const key = expansions.has(spelling) ? spelling : parts.join("").replaceAll("'", "");
    return { display, key, phrases };
  });
}

export function firstLetterHint(reference) {
  return words(reference).map(({ display }) => {
    const letters = Array.from(display).filter(letter => /[\p{L}\p{N}]/u.test(letter));
    return letters[0] + "_".repeat(letters.length - 1);
  }).join(" ");
}

// Returns 3 as soon as a spelling cannot fit within two edits.
function nearDistance(left, right) {
  if (left.length < 4 || Math.abs(left.length - right.length) > 2) return 3;
  let previous = Array.from({ length: right.length + 1 }, (_, i) => i);
  let next = Array(right.length + 1);
  for (let i = 1; i <= left.length; i++) {
    next[0] = i;
    let minimum = i;
    for (let j = 1; j <= right.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, previous[j] + 1, previous[j - 1] + Number(left[i - 1] !== right[j - 1]));
      minimum = Math.min(minimum, next[j]);
    }
    if (minimum > 2) return 3;
    [previous, next] = [next, previous];
  }
  return previous[right.length];
}

function sameWord(left, right) {
  if (left.key === right.key) return true;
  // "cannot", "can't" and its punctuation-free spelling share a spoken form.
  return left.phrases.some(a => right.phrases.some(b => a.length === b.length && a.every((w, i) => w === b[i])));
}

function expandedLength(word, sequence, at) {
  for (const phrase of word.phrases) {
    if (phrase.every((w, i) => sequence[at + i]?.key === w)) return phrase.length;
  }
  return 0;
}

export function diffSentence(reference, typed) {
  const ref = words(reference), input = words(typed);
  const n = ref.length, m = input.length;
  // A weighted LCS: one more exact reference word beats every possible near
  // match. Among equal LCS paths, prefer more near matches, then closer spellings.
  const nearWeight = n + 1, matchWeight = nearWeight * nearWeight;
  const scores = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const path = Array.from({ length: n }, () => Array(m));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const missing = scores[i + 1][j], extra = scores[i][j + 1];
      let score = Math.max(missing, extra);
      let step = missing >= extra ? "missing" : "extra";
      function consider(action, refCount, typedCount, reward) {
        const candidate = reward + scores[i + refCount][j + typedCount];
        if (candidate >= score) {
          score = candidate;
          step = action;
        }
      }
      if (sameWord(ref[i], input[j])) {
        consider("match", 1, 1, matchWeight);
      } else {
        const distance = nearDistance(ref[i].key, input[j].key);
        if (distance <= 2) consider("near", 1, 1, nearWeight + (2 - distance));
      }
      const typedSpan = expandedLength(ref[i], input, j);
      if (typedSpan) consider("expandedInput", 1, typedSpan, matchWeight);
      const refSpan = expandedLength(input[j], ref, i);
      if (refSpan) consider("expandedRef", refSpan, 1, refSpan * matchWeight);
      scores[i][j] = score;
      path[i][j] = step;
    }
  }
  const tokens = [], reviewWords = [], seen = new Set();
  let matched = 0, i = 0, j = 0;
  function emit(type, referenceWord, learnerWord) {
    tokens.push({ type, reference: referenceWord?.display || "", typed: learnerWord });
    if (type === "match") matched++;
    if ((type === "missing" || type === "near") && (referenceWord.key.match(/\p{L}/gu)?.length || 0) >= 3 &&
        !stopwords.has(referenceWord.key) && !referenceWord.phrases.some(p => p.every(w => stopwords.has(w))) &&
        !seen.has(referenceWord.key)) {
      seen.add(referenceWord.key);
      reviewWords.push(referenceWord.display);
    }
  }
  while (i < n || j < m) {
    const step = i === n ? "extra" : j === m ? "missing" : path[i][j];
    if (step === "extra") emit(step, null, input[j++].display);
    else if (step === "missing") emit(step, ref[i++], "");
    else if (step === "expandedInput") {
      const count = expandedLength(ref[i], input, j);
      emit("match", ref[i++], input.slice(j, j + count).map(w => w.display).join(" "));
      j += count;
    } else if (step === "expandedRef") {
      const count = expandedLength(input[j], ref, i);
      const learner = input[j++].display;
      for (let k = 0; k < count; k++) emit("match", ref[i++], k === 0 ? learner : "");
    } else emit(step, ref[i++], input[j++].display);
  }
  return { tokens, matched, totalRefWords: n, accuracy: n ? Math.round(100 * matched / n) : 0, reviewWords };
}
