import { bank, byId, findWordByTerm } from "./core-word-bank.js";
import { readingPassageEnds } from "./cambridge-reading-ranges.js";
import { listeningSets } from "./input-listening.js";
import { setIndex } from "./input-routes.js";
import { readingIdForAttempt, readingSets } from "./reading-lab.js";
import { dateLabel, ordinal } from "./smart-planner.js";

const wordByReviewKey = new Map();
for (const word of bank) for (const key of word.reviewKeys) wordByReviewKey.set(key, word);
const readingIds = new Set(readingSets.map(set => set.id));
const nonblank = value => typeof value === "string" && value.trim() !== "";
const ratings = new Set(["again", "hard", "good", "easy"]);
function completedPaperTexts(attempt, ends, eligible) {
  const answered = new Set();
  const submissions = [attempt.responses, ...(attempt.retryHistory || []).filter(round => eligible(round.at)).map(round => round.responses)];
  for (const responses of submissions) {
    for (const [n, value] of Object.entries(responses || {})) if (nonblank(value)) answered.add(+n);
  }
  let count = 0, start = 1;
  for (const end of ends) {
    let index = start;
    while (index <= end && answered.has(index)) index++;
    if (index > end) count++;
    start = end + 1;
  }
  return count;
}

function longestStreak(days) {
  let best = 0, run = 0, previous;
  for (const day of [...days].sort((a, b) => a - b)) {
    run = day === previous + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

// Units reflect the path the learner has actually progressed along for alternative goals.
function badge(id, title, studio, symbol, hint, count, target, unit) {
  return { id, title, href: "#/" + studio, symbol, hint, current: Math.min(count, target), target, unit,
    unlocked: count >= target };
}

export function evaluateMilestones(store = {}, now = Infinity) {
  return summarizeMilestones(store, now).milestones;
}

export function summarizeMilestones(store = {}, now = Infinity) {
  const cutoff = now === Infinity ? Infinity : +new Date(now);
  const lastDay = now === Infinity ? "9999-12-31" : dateLabel(now);
  const eligible = at => !at || (dateLabel(at) === at ? at <= lastDay : +new Date(at) <= cutoff);
  const days = new Set(), core = new Set(), reviewed = new Set(), readings = new Set(), listening = new Set();
  let placement = false, flashRound = false, writing = false, mock = false, blindCount = 0, paperTexts = 0;
  function mark(at) {
    const day = ordinal(dateLabel(at));
    if (day !== null && eligible(at)) days.add(day);
  }
  function reviewedWord(key, term) {
    const word = wordByReviewKey.get(key) || (nonblank(term) && findWordByTerm(term));
    if (word) core.add(word.id);
    return word?.id || (nonblank(term) && term.trim().toLowerCase());
  }

  for (const [key, row] of Object.entries(store.review || {})) {
    if (!row) continue;
    const vocabulary = wordByReviewKey.has(key) || (!row.problem && (row.blockId === "vocab" || row.blindDictation));
    const flash = ratings.has(row.flashcard?.rating) && eligible(row.flashcard.at);
    const quick = ["again", "hit"].includes(row.lastQuickGrade) && row.lastQuickMode !== "reflection" &&
      (vocabulary || row.lastQuickMode === "word") && eligible(row.lastReviewedAt);
    // The standard review room records remember/again here; an "again" answer can be blank.
    const recalled = vocabulary && row.lastReviewedAt && eligible(row.lastReviewedAt) && typeof row.lastAnswer === "string";
    const practice = row.corePractice?.total > 0 && eligible(row.corePractice.at);
    const legacy = vocabulary && eligible(row.updatedAt) && (row.lastDictation ||
      Object.values(row.tiers || {}).some(tier => tier === "practised" || tier === "learning"));
    if (flash || quick || recalled || practice || legacy) {
      const id = reviewedWord(key, row.word);
      if ((quick || flash || recalled) && id) reviewed.add(id);
    }
    if (Array.isArray(row.reviewDays) && row.reviewDays.length) {
      for (const date of row.reviewDays) if (ordinal(date) !== null) mark(date);
    } else {
      if (flash) mark(row.flashcard.at);
      if (practice) mark(row.corePractice.at);
      mark(row.lastReviewedAt);
    }
  }

  for (const [key, a] of Object.entries(store.attempts || {})) {
    if (!a || a.planTransfer || a.type === "repeat") continue;
    for (const [day, seconds] of Object.entries(a.activity || {})) if (Number.isFinite(seconds) && seconds > 0) mark(day);
    for (const round of a.retries || []) mark(round?.completedAt);
    for (const round of a.retryHistory || []) mark(round?.at);
    for (const drill of Object.values(a.drills || {})) if (drill?.checked) mark(drill.updatedAt);
    for (const word of Object.values(a.words || {})) if (typeof word?.right === "boolean") mark(word.at);
    const answers = Object.entries(a.answers || {});
    for (const [i, answer] of answers) {
      if (!answer || !eligible(answer.submittedAt || answer.at)) continue;
      if (answer.submitted && (nonblank(answer.text) || answer.blobKey)) mark(answer.submittedAt);
      if (nonblank(answer.text)) mark(answer.editedAt);
      if (a.coreWordRun && typeof answer.right === "boolean" && byId.has(answer.id)) {
        core.add(answer.id);
        mark(answer.at);
      }
      if (a.quickSession && answer.submitted && answer.mode === "word" && a.cards?.[i]) {
        const id = reviewedWord(a.cards[i].key, a.cards[i].word);
        if (id) reviewed.add(id);
      }
    }
    if (key.startsWith("blind:")) {
      for (const [index, row] of Object.entries(a.sentences || {})) {
        if (!/^(0|[1-9]\d*)$/.test(index) || +index >= a.sentenceCount ||
            !nonblank(row?.typed) || !(row.totalRefWords > 0) || !eligible(row.updatedAt)) continue;
        blindCount++;
        mark(row.updatedAt);
      }
      continue;
    }
    const at = a.completedAt || a.timestamp;
    if (!a.completed || !eligible(at)) continue;
    if (key.startsWith("placement:")) {
      if (!(a.answered > 0)) continue;
      placement = true;
    }
    if (/^mock:[1-3]:(shared|academic|general):(listening|reading|writing|speaking)$/.test(key)) {
      if (!answers.some(([, ans]) => nonblank(ans?.text) || ans?.blobKey) && !(a.correct > 0)) continue;
      mock = true;
    }
    if (a.flashcardRound && a.wordCount > 0) flashRound = true;
    // The writing studio's completion gate checks two different drafts, word counts and a revision goal.
    if (a.outputMode === "writing" && key.startsWith("lab:writing:")) writing = true;
    const readingId = readingIdForAttempt(a);
    if (readingIds.has(readingId)) {
      if (!answers.some(([, answer]) => nonblank(answer?.text)) && !(a.correct > 0)) continue;
      readings.add(readingId);
    }
    const paper = /^pastpaper:(cam\d+-[ag]):(\d+):reading$/.exec(key);
    if (paper) paperTexts += completedPaperTexts(a, readingPassageEnds[paper[1]]?.[paper[2]] || [], eligible);
    const route = /^listening\/([^/]+)$/.exec(a.labRoute);
    const index = a.labMode === "listening" && Number.isInteger(a.labIndex) ? a.labIndex :
      route ? setIndex("listening", route[1], listeningSets.length) : null;
    if (listeningSets[index]) listening.add(index);
    mark(at || a.studyDate);
  }
  for (const s of Object.values(store.focusSessions || {})) {
    if (Number.isSafeInteger(s?.endsAt) && s.endsAt > 0 && Number.isInteger(s.minutes) && s.minutes > 0 && s.minutes <= 180)
      mark(s.endsAt);
  }
  const setsLead = listening.size / 3 > blindCount / 10;
  const milestones = [
    badge("placement", "定级启程", "placement", "compass", "完成一次 5 分钟定级", Number(placement), 1, "次"),
    badge("flashcards", "闪卡初成", "words", "stack", "完成一轮闪卡或复习 15 词",
      flashRound ? 1 : reviewed.size, flashRound ? 1 : 15, flashRound ? "轮" : "词"),
    badge("streak", "三日连胜", "plan", "calendar", "连续三天留下学习记录", longestStreak(days), 3, "天"),
    badge("core-words", "百词筑基", "words", "words", "练过 100 个不同的核心词", core.size, 100, "词"),
    badge("reading", "精读五篇", "reading", "book", "提交限时阅读或答完剑雅篇目", readings.size + paperTexts, 5, "篇"),
    badge("listening", "精听磨耳", "listening", "headphones", "盲听十句或完成三套精练",
      setsLead ? listening.size : blindCount, setsLead ? 3 : 10, setsLead ? "套" : "句"),
    badge("writing", "二稿打磨", "writing", "pen", "提交初稿与修改稿", Number(writing), 1, "篇"),
    badge("mock", "考场实战", "mocks", "flag", "交卷一科全真模考", Number(mock), 1, "科"),
  ];
  return { milestones, practisedWords: core.size, completedReadings: readings.size + paperTexts };
}
