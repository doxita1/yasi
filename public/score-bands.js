// Thresholds use the British Council's published reference ranges where available.
// IELTS does not publish a universal cut score for every raw mark on every paper.
function bandRanges(thresholds) {
  return thresholds.map(([min, band], i) => ({
    min, max: i + 1 < thresholds.length ? thresholds[i + 1][0] - 1 : 40, band,
  }));
}

export const RAW_SCORE_TABLES = {
  listening: bandRanges([
    [0, 0], [1, 1], [2, 2], [3, 2.5], [5, 3], [7, 3.5], [11, 4], [13, 4.5],
    [16, 5], [18, 5.5], [23, 6], [26, 6.5], [30, 7], [32, 7.5], [35, 8], [37, 8.5], [39, 9],
  ]),
  reading_a: bandRanges([
    [0, 0], [1, 1], [2, 2], [3, 2.5], [5, 3], [7, 3.5], [10, 4], [13, 4.5],
    [15, 5], [19, 5.5], [23, 6], [27, 6.5], [30, 7], [33, 7.5], [35, 8], [37, 8.5], [39, 9],
  ]),
  reading_g: bandRanges([
    [0, 0], [1, 1], [2, 1.5], [3, 2], [6, 2.5], [9, 3], [12, 3.5], [15, 4], [19, 4.5],
    [23, 5], [27, 5.5], [30, 6], [32, 6.5], [34, 7], [36, 7.5], [37, 8], [39, 8.5], [40, 9],
  ]),
};

export function rawScoreToBand(mode, correct) {
  if (!Object.hasOwn(RAW_SCORE_TABLES, mode)) throw new RangeError("未知的听读估分类型");
  if (!Number.isInteger(correct) || correct < 0 || correct > 40) throw new RangeError("正确题数应为 0 至 40 的整数");
  return RAW_SCORE_TABLES[mode].find(range => correct <= range.max).band;
}

export const roundHalfBand = (average) => Math.round(average * 2) / 2;
