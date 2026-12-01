// Apostrophes and internal hyphens belong to the same word in both editors.
export function writingWords(text) {
  return String(text || "").match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || [];
}

export function countWords(text) {
  return writingWords(text).length;
}
