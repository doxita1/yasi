let pendingIndex;

// Both the dictionary and paper workspaces read the same index on demand.
export function loadExamWordIndex() {
  pendingIndex ??= fetch("/exam-word-index.json")
    .then(async response => {
      if (!response.ok) throw Error("Vocabulary index unavailable");
      const index = await response.json();
      if (!index?.words || !index.paperWords) throw Error("Incomplete vocabulary index");
      return index;
    })
    .catch(() => {
      pendingIndex = undefined;
      return null;
    });
  return pendingIndex;
}

export const isHighFrequencyWord = word => word.tier === "high-freq" || word.tier === "answer-key";
export const isDifficultWord = word => word.tier === "advanced" || word.tier === "trap";

// The older phrase books have six single-word entries with no recorded POS.
const legacyPos = {
  corroborate: "v.", "cross-check": "v.", landlord: "n.",
  tenant: "n.", counteroffer: "n.", successor: "n.",
};
export const wordPartOfSpeech = word => word.pos || legacyPos[word.term] || "短语";
