export function blindInputLimit(text, sentenceCount) {
  // A UTF-16 unit can occupy six JSON bytes (for example, an escaped control
  // character). Reserve 32 KiB of the 128 KiB API limit for record metadata.
  const perCueLimit = Math.floor(96 * 1024 / (6 * sentenceCount));
  return Math.min(perCueLimit, Math.max(128, text.length * 3));
}

export function blindSummary(sentences, sentenceCount) {
  const completedIndices = Object.keys(sentences).map(Number).filter(index =>
    Number.isSafeInteger(index) && index >= 0 && index < sentenceCount).sort((a, b) => a - b);
  let matched = 0, totalRefWords = 0;
  for (const index of completedIndices) {
    matched += sentences[index].matched;
    totalRefWords += sentences[index].totalRefWords;
  }
  const accuracy = totalRefWords ? Math.round(100 * matched / totalRefWords) : 0;
  return { completedIndices, matched, totalRefWords, accuracy, completed: completedIndices.length === sentenceCount };
}
