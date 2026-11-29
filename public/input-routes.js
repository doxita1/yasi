// Numeric URLs are weeks in the original curriculum. Later sets have stable set-N URLs.
const weeklySetCount = { listening: 4, lexis: 6 };

export function canonicalInputUnit(mode, index) {
  return index < weeklySetCount[mode] ? String(index + 1) : "set-" + (index + 1);
}

export function setIndex(mode, route, length) {
  const numberedSet = /^set-([1-9]\d*)$/.exec(route);
  if (numberedSet) {
    const index = Number(numberedSet[1]) - 1;
    return index >= weeklySetCount[mode] && index < length ? index : null;
  }
  const week = Number(route);
  return Number.isSafeInteger(week) && week > 0
    ? (week - 1) % weeklySetCount[mode]
    : null;
}
