/** Codes returned by the calendar API: [code, label, tone]. */
export const CODES = [["P", "Present", "green"], ["L", "Late", "amber"], ["A", "Absent", "red"], ["H", "Half day", "blue"], ["OL", "On leave", "neutral"]];
const TONE = Object.fromEntries(CODES.map(([code, , tone]) => [code, tone]));

/** Turns one calendar API entry into what a calendar day shows. A day without a code is a holiday. */
export function dayFor(entry) {
  if (!entry) return {};
  return {
    tone: entry.code && (TONE[entry.code] || "neutral"),
    holiday: !entry.code,
    label: entry.label,
    mark: entry.code,
  };
}
