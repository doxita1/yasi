const DAY = 86400000;
export const datePattern = /^\d{4}-\d{2}-\d{2}$/;

// Put local calendar labels on a UTC scale so even a DST transition is one day.
export function ordinal(date) {
  if (typeof date !== "string" || !datePattern.test(date)) return null;
  const ms = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === date ? ms / DAY : null;
}
export function dateLabel(time, formatter) {
  if (time == null || time === "") return "";
  if (typeof time === "string" && datePattern.test(time)) return ordinal(time) === null ? "" : time;
  const date = new Date(time);
  if (!Number.isFinite(date.getTime())) return "";
  if (formatter) return formatter.format(date);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")].join("-");
}
export const fromOrdinal = value => new Date(value * DAY).toISOString().slice(0, 10);
