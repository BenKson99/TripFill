import { tripDays } from "./packing.js";

export type DateWarnings = { past?: string; order?: string; long?: string };

/** Native date inputs hold earliest-year, half-typed or 5+ digit years mid-edit; only a real yyyy-mm-dd counts. */
export function isCompleteDate(v?: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1900 || y > 2999) return false;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/** Friendly inline date hints for the Plan form. `endEditing` hides the order hint while the End field has focus. */
export function dateWarnings(start: string, end: string, today: string, opts: { endEditing?: boolean } = {}): DateWarnings {
  const out: DateWarnings = {};
  const both = isCompleteDate(start) && isCompleteDate(end);
  if (isCompleteDate(start) && today && start < today) {
    out.past = "That day is in the past. Pick today or a future day, or plan it anyway as a typical-weather trip.";
  }
  if (both && !opts.endEditing && end < start) {
    out.order = "The end date is before the start date. Pick a day on or after your start date.";
  }
  if (both && end >= start && tripDays({ start, end }) > 30) {
    out.long = "This trip is longer than 30 days. We'll plan the first 14 days in detail — try a shorter trip if you want the full stay covered.";
  }
  return out;
}
