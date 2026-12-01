import { getAccountScope } from "./sync.js";

// A handoff lasts one navigation in the current account. Drafts stay with their exercise.
let handoff;

export function openStudioCoach(mode, text, context = "", genre, source) {
  handoff = { mode, text, context, genre, source, account: getAccountScope() };
  location.hash = "#/coach";
}

export function takeStudioCoachInput() {
  const entry = handoff;
  handoff = undefined;
  return entry?.account === getAccountScope() ? entry : undefined;
}
