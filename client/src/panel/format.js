export const API_BASE = import.meta.env.VITE_API_URL || "";

/** YYYY-MM-DD part of a date value, or the fallback. */
export function dateOnly(value, fallback = "—") {
  return value ? String(value).slice(0, 10) : fallback;
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** Turns a stored upload path into a URL the browser can load. */
export function mediaUrl(src) {
  if (!src) return "";
  return /^(data:|blob:|https?:\/\/)/i.test(src) ? src : `${API_BASE}${src}`;
}

/** Today's local date as YYYY-MM-DD, for date inputs. */
export function today() {
  return new Date().toLocaleDateString("en-CA");
}

export const PROGRESS_STEPS = [0, 25, 50, 75, 100].map((n) => [n, `${n}%`]);

/** First day of the current month, as a Date. */
export function monthStart() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

const TONES = {
  green: ["published", "live", "active", "approved", "present", "completed", "open", "hired", "shortlisted", "issued", "enabled", "new", "selected"],
  amber: ["pending", "applied", "late", "reviewing", "needs revision", "medium", "on hold"],
  red: ["rejected", "terminated", "absent", "overdue", "revoked", "disabled", "urgent"],
  blue: ["contacted", "in progress", "half day", "featured", "high", "on leave"],
};

export function toneOf(status) {
  const key = String(status ?? "").toLowerCase();
  return Object.keys(TONES).find((name) => TONES[name].includes(key)) || "neutral";
}
