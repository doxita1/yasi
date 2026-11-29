// Listening scripts avoid abbreviated forms with periods so the recording and
// the on-screen sentence buttons can share these exact boundaries.
export function tedSentences(text) {
  return (text.match(/[^.!?]+(?:[.!?]+|$)/g) || []).map(sentence => sentence.trim()).filter(Boolean);
}
