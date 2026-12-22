/** Applicant stages in order, with the colour used for each. */
export const STATUS_TONES = { New: "amber", Reviewing: "neutral", Shortlisted: "blue", Rejected: "red", Hired: "green" };
export const STATUS_OPTIONS = Object.keys(STATUS_TONES);

export function toTitleStatus(status) {
  const normalized = String(status || "new").toLowerCase();
  return STATUS_OPTIONS.find((item) => item.toLowerCase() === normalized) || "New";
}
