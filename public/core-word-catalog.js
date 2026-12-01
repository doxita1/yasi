import { bank } from "./core-word-bank.js";
import { isHighFrequencyWord, isDifficultWord } from "./exam-vocab-lookup.js";

export const catalogueTiers = ["全部", "真题高频", "题目疑难", "真题答案词", "四级夯基", "雅思核心"];

function inTier(word, tier, entry) {
  if (!word.topic) return tier === "全部";
  switch (tier) {
    case "真题高频": return isHighFrequencyWord(word);
    case "题目疑难": return isDifficultWord(word);
    case "真题答案词": return entry ? entry.answerCount > 0 : word.tier === "answer-key";
    case "四级夯基": return word.topic.startsWith("cet4-");
    case "雅思核心": return !word.tier && !word.topic.startsWith("cet4-");
    default: return true;
  }
}

export function selectCatalogueWords({ query = "", tier = "全部", sort = "default", index = null, source = bank } = {}) {
  const needle = query.trim().toLowerCase();
  const entries = index?.words || {};
  const words = source.filter(word =>
    inTier(word, tier, entries[word.id]) &&
    (!needle || word.term.toLowerCase().includes(needle) || word.gloss?.includes(needle)));
  if (sort === "frequency") {
    words.sort((a, b) => (entries[b.id]?.examCount || 0) - (entries[a.id]?.examCount || 0));
  }
  return words;
}
