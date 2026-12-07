/** Last-pass day wording fixes from live family QA (v1.20.10). Pure text; no network. */
import { FAMILY_GENERIC_DINNERS } from "./familyEats.js";

type Day = { morning?: string; afternoon?: string; evening?: string; rainyBackup?: string; notes?: string };
const SLOTS = ["morning", "afternoon", "evening", "rainyBackup", "notes"] as const;

/** One spelling for Waikiki in TripFill's own text, so a kid doesn't see "Waikīkī" and "Waikiki" on the same plan. */
export function oneWaikikiSpelling(s: string): string {
  return s.replace(/Waik[iī]k[iī]/g, "Waikiki");
}

const PICNIC = /\bpicnic\b/i;

/** A day never plans two picnics: a picnic afternoon keeps its picnic, the dinner becomes another unused generic line. */
export function noDoublePicnic<T extends Day>(days: T[]): T[] {
  const usedText = () => days.map(d => (d.evening || "").toLowerCase()).join(" | ");
  for (const d of days) {
    if (!PICNIC.test(d.afternoon || "") || !PICNIC.test(d.evening || "")) continue;
    const isGeneric = FAMILY_GENERIC_DINNERS.some(g => (d.evening || "").includes(g));
    if (!isGeneric) { d.afternoon = d.afternoon!.replace(/Shady picnic in a park.*$/i, "Quiet rest at your stay"); continue; }
    const used = usedText();
    const next = FAMILY_GENERIC_DINNERS.find(g => !PICNIC.test(g) && !used.includes(g.toLowerCase())) || "Easy dinner at your hotel or rental";
    d.evening = (d.evening || "").replace(/Takeaway dinner and a picnic back at your stay/i, next);
    if (PICNIC.test(d.evening)) d.evening = next;
  }
  return days;
}

/** The surfer icon belongs on the surf lesson. When a lesson is on the plan, a plain beach morning gets the beach icon. */
export function surfIconOnlyOnLesson<T extends Day>(days: T[]): T[] {
  const hasLesson = days.some(d => /surf lesson|learn to surf/i.test(`${d.morning || ""} ${d.afternoon || ""}`));
  if (!hasLesson) return days;
  for (const d of days) {
    for (const slot of ["morning", "afternoon"] as const) {
      const v = d[slot] || "";
      if (v.includes("🏄") && !/surf/i.test(v.replace("🏄", ""))) d[slot] = v.replace(/🏄\uFE0F?/g, "🏖");
    }
  }
  return days;
}

/** Starts with a capitalised place name whose first part (before ; · — or a bracket) says Beach/Playa, and no leading icon. */
const NAMED_BEACH_NO_ICON = /^(?!\p{Extended_Pictographic}|Beach time)(?=[A-Z\u02BB])[^;·—(]*\b(?:Beach|Playa)\b/u;

/** A named beach slot shows the beach icon, not the family-activity icon ("👨‍👩‍👧 Ala Moana Beach"). */
export function beachIconOnBeaches<T extends Day>(days: T[]): T[] {
  for (const d of days) {
    for (const slot of ["morning", "afternoon"] as const) {
      const v = d[slot] || "";
      if (/^👨‍👩‍👧(?:‍👦)?\s+[^;·]*\b(?:beach|bay|playa)\b/i.test(v)) d[slot] = v.replace(/^👨‍👩‍👧(?:‍👦)?/, "🏖");
      // A named beach with no icon at all ("Ala Moana Beach") gets the same 🏖 as Kailua (v1.20.11).
      else if (NAMED_BEACH_NO_ICON.test(v) && !/surf lesson|snorkel/i.test(v)) d[slot] = `🏖 ${v}`;
    }
  }
  return days;
}

const BEACHY_ICON = /^(?:🏖|🏄|🏊|🌊|🤿)\uFE0F?(?:\u200D[♀♂]\uFE0F?)?\s*/u;
const REST_POOL_LINE = /hotel pool|quiet rest|pool time|nap and pool|rest at the hotel/i;

/** v1.20.19: a pool or hotel rest is a rest break, not a beach — no beach, wave or swimmer icon unless the slot names a beach. */
export function noBeachIconOnRest<T extends Day>(days: T[]): T[] {
  for (const d of days) {
    for (const slot of ["morning", "afternoon", "evening"] as const) {
      const v = d[slot] || "";
      if (!BEACHY_ICON.test(v)) continue;
      const text = v.replace(BEACHY_ICON, "");
      if (REST_POOL_LINE.test(text) && !/\b(?:beach|playa|bay)\b/i.test(text)) d[slot] = text;
    }
  }
  return days;
}

/** v1.20.34: a beach slot that is only an icon and a name ("🏖 Kailua Beach"). Anything with more words is left alone. */
const BARE_NAMED_BEACH = /^🏖\uFE0F?\s+((?!Beach\b)(?:[A-Z\u02BB][\p{L}\u02BB'’.-]*\s+){1,4}Beach(?:\s+Park)?|Playa(?:\s+(?:de|del|la|las|los)?\s*[A-Z\u00C0-\u00DE][\p{L}'’-]*)+)\s*$/u;
/** What you do at a beach, in kid words. Honest for any swimming beach: no facilities, hours or places are claimed. */
export const BEACH_DOING = ["swim and play in the sand", "splash and build a sandcastle"];

/** v1.20.34: a bare beach line says what you'll do there ("🏖 Kailua Beach — swim and play in the sand").
 * Lines that already say something ("Laniakea Beach on the North Shore — view sea turtles…") are not touched. */
export function beachLineSaysWhat<T extends Day>(days: T[]): T[] {
  let n = 0;
  for (const d of days) {
    for (const slot of ["morning", "afternoon"] as const) {
      const v = d[slot] || "";
      const m = v.match(BARE_NAMED_BEACH);
      if (!m || /\bBeach time\b/i.test(v)) continue;
      d[slot] = `🏖 ${m[1].trim()} — ${BEACH_DOING[n++ % BEACH_DOING.length]}`;
    }
  }
  return days;
}

export function polishDayWording<T extends Day>(days: T[]): T[] {
  for (const d of days) for (const s of SLOTS) if (d[s]) (d as any)[s] = oneWaikikiSpelling(d[s]!);
  surfIconOnlyOnLesson(days);
  beachIconOnBeaches(days);
  noBeachIconOnRest(days);
  beachLineSaysWhat(days);
  noDoublePicnic(days);
  return days;
}

/** A highlight card whose title names a beach gets the same 🏖 as the day lines (v1.20.12). Title text itself is not changed. */
export function beachCardIcon(name?: string): string {
  const n = (name || "").trim();
  if (!n || /^\p{Extended_Pictographic}/u.test(n)) return "";
  const title = n.split(/\s+[—–-]\s+|[;(·]/)[0];
  if (/surf lesson|snorkel/i.test(n) || /\b(?:museum|aquarium|hotel|resort|station|airport|library|gallery|cent(?:er|re)|school)\b/i.test(title)) return "";
  return /\b(?:beach|playa)\b/i.test(title) ? "🏖" : "";
}

/** Fixes a common listing typo: "among Honolulu resident's," means the plural "residents" (v1.20.12). */
export function tidyBlurb(text?: string): string {
  if (!text) return text || "";
  // Kids don't know mainland chains: "The island equivalent of Denny's, though far more popular with the locals." → plain words.
  text = text.replace(/^(?:the|an?)\s+(?:island|local|hawaiian|city)\s+(?:equivalent|version|answer)\s+(?:of|to)\s+(?:denny'?s|ihop|waffle house|a diner)\b[^.…]*[.…]?\s*/i, "A local family diner that people who live here love. ");
  return text.replace(/\b(among|with|by|for)((?:\s+[A-Z][\w'-]*)*\s+)(resident|local|visitor|tourist|student)'s(?=[\s,.;:!?…]|$)/g, (_m, pre, mid, w) => `${pre}${mid}${w}s`);
}

/** v1.20.21: listing typos in place names. Wikivoyage lists "Bangkok Chef Nuuana" at 1627 Nuuanu Ave — the street
 * (and the valley) is Nuuanu. Fixed in TripFill's own text; the source listing is not changed. */
const NAME_TYPOS: [RegExp, string][] = [[/\bNuuana\b/g, "Nuuanu"]];
export function tidyPlaceName(text?: string): string {
  let t = text || "";
  for (const [re, fix] of NAME_TYPOS) t = t.replace(re, fix);
  return t;
}
/** v1.20.26: one ʻokina (U+02BB) in Hawaiian place names, so a day line and its card never mix "'Iolani" and "ʻIolani".
 * Only names where the ʻokina belongs: Hawaiʻi (when written with a mark, e.g. Hawaiʻi Volcanoes), ʻIolani and
 * Aliʻiolani Hale. Plain "Hawaii" (Hawaii's kings, Hawaii State Art Museum) stays as TripFill writes it, and no
 * kahakō (macron) is added; one from a source listing is dropped so the name reads the same everywhere (like Waikiki). */
export const OKINA = "\u02BB";
export function hawaiianOkina(text?: string): string {
  if (!text) return text || "";
  return text
    .replace(/\bHawai['‘’`\u02BB]i(?=\b|\s)/g, `Hawai${OKINA}i`)
    .replace(/\bAli['‘’`\u02BB]?i['‘’`\u02BB]?[oō]lani\s+Hale\b/gi, `Ali${OKINA}iolani Hale`)
    .replace(/(^|[^\p{L}\p{N}])['‘’`\u02BB]?Iolani\b/gu, `$1${OKINA}Iolani`);
}
/** v1.20.37: Lanikai (windward side, next to Kailua) and Laniakea (North Shore turtle beach) are two different beaches.
 * No TripFill code writes "Lanikai", but if a plan ever carries "Lanikai" together with the North Shore or turtle
 * wording (the curated Laniakea turtle line), put Laniakea back. A plain "Lanikai Beach" with no such wording is left alone. */
export const LANIAKEA_TURTLE_LINE = "Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)";
const NORTH_SHORE_OR_TURTLE = /north shore|turtles?/i;
export function restoreLaniakeaName(text?: string): string {
  const t = text || "";
  if (!/\bLanikai\b/i.test(t) || !NORTH_SHORE_OR_TURTLE.test(t)) return t;
  return t.replace(/\bLanikai\b/gi, m => (m === m.toUpperCase() ? "LANIAKEA" : m[0] === m[0].toUpperCase() ? "Laniakea" : "laniakea"));
}
/** Fix name typos everywhere a plan shows them: restaurant cards, place cards and the day lines (Dinner: …). Idempotent. */
export function tidyPlanPlaceNames<P extends { eats?: { restaurants?: { name: string }[]; cafes?: { name: string }[] }; itinerary?: Record<string, any>[]; highlights?: Record<string, any>[]; activityNotes?: string[] }>(plan: P): P {
  const fix = (t: string) => hawaiianOkina(tidyPlaceName(t));
  for (const e of [...(plan.eats?.restaurants || []), ...(plan.eats?.cafes || [])]) if (e && typeof e.name === "string") e.name = fix(e.name);
  for (const d of plan.itinerary || []) {
    for (const k of ["morning", "afternoon", "evening", "rainyBackup", "notes"]) if (typeof d?.[k] === "string") d[k] = restoreLaniakeaName(fix(d[k]));
  }
  for (const h of plan.highlights || []) {
    // A card named "Lanikai Beach" whose own text talks about turtles is the Laniakea turtle card.
    const cardText = ["name", "description"].map(k => (typeof h?.[k] === "string" ? h[k] : "")).join(" | ");
    for (const k of ["name", "description"]) if (typeof h?.[k] === "string") h[k] = restoreLaniakeaName(hawaiianOkina(h[k]));
    if (/\bLanikai\b/i.test(h.name || "") && NORTH_SHORE_OR_TURTLE.test(cardText)) h.name = h.name.replace(/\bLanikai\b/gi, "Laniakea");
  }
  if (Array.isArray(plan.activityNotes)) plan.activityNotes = plan.activityNotes.map(n => typeof n === "string" ? hawaiianOkina(n) : n);
  return plan;
}

/** v1.20.14: rows for an editable highlight blurb — one row per ~60 characters, never extra blank rows (min 1, max 6). */
export function highlightDescRows(text: string): number {
  const t = (text || "").trim();
  if (!t) return 1;
  const lines = t.split("\n").reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 60)), 0);
  return Math.min(6, Math.max(1, lines));
}

/** v1.20.18: first-paint rows for a day-notes box before the real wrapped height is measured — one row per ~70 characters
 * (the old 42 left empty rows on wide screens), never extra blank rows (min 1, max 8). */
export function wrapTextRows(text: string): number {
  const t = (text || "").replace(/\n+$/, "");
  if (!t.trim()) return 1;
  const lines = (text || "").split("\n").reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 70)), 0);
  return Math.min(8, Math.max(1, lines));
}
