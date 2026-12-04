import { BEACH_SAFETY_SENTENCES } from "./travelAdvice.js";
/** v1.20.20: day notes in kid-plain sentences. Stored notes keep their internal "with kids — …" tokens (the pace and
 * note-cap logic matches on them); this is the text a kid reads on the Plan, in print and in the calendar file. */

const KID_PACE_TEXT: [RegExp, string][] = [
  [/^with kids — one sight in the morning, then rest\.?$/i, "One outing this morning, then rest this afternoon."],
  [/^with kids — a busy day with two stops, so take a snack and rest break in between\.?$/i, "A busy day with two stops, so take a snack and rest break in between."],
  [/^with kids — one main attraction per day\.?$/i, "One big outing today, then rest."],
  [/^with kids — one main sight, a short add-on, then rest\.?$/i, "One big sight and a short extra stop, then rest."],
  [/^with kids — a half-day outing and a light afternoon\.?$/i, "A half-day outing this morning, then an easy afternoon."],
  [/^with kids — one main attraction and a short add-on\.?$/i, "One big sight and a short extra stop."],
  [/^with kids — a big sight and something lighter in the afternoon\.?$/i, "One big sight this morning, then something lighter this afternoon."],
  [/^with kids — keep the day light\.?$/i, "Keep today short and relaxed."],
];

/** The Big Island volcano note stays on the Diamond Head day (and keeps the ʻokina), but says it is not part of this trip. */
const OLD_VOLCANO_NOTE = /^Diamond Head is an old volcano crater\. The active volcano park \(Hawai[iʻ]i Volcanoes\) is on the Big Island, a short flight away\.?$/i;
export const VOLCANO_NOTE_TEXT = "Diamond Head is an old volcano crater. The active volcano park (Hawaiʻi Volcanoes) is on a different island, the Big Island. It is a short flight away, so it is not part of this trip.";

/** v1.20.22: the beach-safety note as three short sentences (the stored note keeps its semicolons so matching still works). */
const OLD_SWIM_NOTE = /^Swim only where lifeguards are; check the beach flag colors; hold little hands in the waves\.?$/i;
export { BEACH_SAFETY_SENTENCES as SWIM_NOTE_TEXT } from "./travelAdvice.js";

/** One stored note → one kid-plain sentence that starts with a capital and ends with a period. */
export function kidDayNoteText(note: string): string {
  let n = (note || "").trim();
  if (!n) return n;
  if (OLD_VOLCANO_NOTE.test(n)) n = VOLCANO_NOTE_TEXT;
  if (OLD_SWIM_NOTE.test(n)) n = BEACH_SAFETY_SENTENCES;
  for (const [re, text] of KID_PACE_TEXT) if (re.test(n)) { n = text; break; }
  // Any other pace line still in the old "with kids — …" voice just loses the prefix.
  n = n.replace(/^with kids — /i, "");
  n = n[0].toUpperCase() + n.slice(1);
  if (!/[.!?…]["')\]]?$/.test(n)) n += ".";
  return n;
}

/** Stored " · "-joined notes → the kid-plain lines, in the same order. */
export function kidDayNoteLines(notes?: string): string[] {
  return (notes || "").split(" · ").map(s => s.trim()).filter(Boolean).map(kidDayNoteText);
}

/** Stored notes → kid-plain stored notes (idempotent). Runs as the last step on the server and when a saved,
 * shared or imported plan loads, never while someone is typing in a notes box. */
export function kidPlainNotes(notes?: string): string {
  return kidDayNoteLines(notes).join(" · ");
}
export function kidPlainItineraryNotes<T extends { notes?: string }>(days: T[]): T[] {
  for (const d of days || []) if (typeof d.notes === "string" && d.notes.trim()) d.notes = kidPlainNotes(d.notes);
  return days;
}
