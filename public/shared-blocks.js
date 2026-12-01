import { getDay } from "./curriculum.js";

const sharedExam = new Map();
export function isSharedBlock(day, blockId) {
  if (blockId !== "exam") return true;
  if (!sharedExam.has(day)) {
    const sets = ["academic", "general", "undecided"].map((track) =>
      getDay(Number(day), track).blocks.find((b) => b.id === "exam"),
    );
    sharedExam.set(
      day,
      sets.every(
        (b) => b && JSON.stringify(b.items) === JSON.stringify(sets[0].items),
      ),
    );
  }
  return sharedExam.get(day);
}
