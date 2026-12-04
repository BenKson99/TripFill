/** v1.20.18: named beaches that land in a day get a Local highlights card, and far beaches get a drive note. */
import { preferredFamilyBeaches } from "./travelAdvice.js";
import { curatedVenueDescription } from "./funHints.js";
import { scheduledHighlightDay } from "./highlightSchedule.js";
import { capDayNotes } from "./family.js";

type Day = { label?: string; morning?: string; afternoon?: string; notes?: string };
type DestRef = { name?: string; countryCode?: string } | string | undefined;

const destText = (dest: DestRef) => typeof dest === "string" ? dest : `${dest?.name || ""} ${dest?.countryCode || ""}`;
const stripLead = (t: string) => t.replace(/^[^\p{L}\p{N}\u02BB'‘]+/u, "").trim();
/** A proper-noun run that ends in Beach / Bay / Lagoon(s), or starts with Playa ("Kailua Beach", "Playa Langosta"). */
const NAMED_BEACH = /((?:[A-Z\u02BB\u00C0-\u00DE][\p{L}'ʻ’.-]*\s+){1,4}(?:Beach|Bay|Lagoons?)(?:\s+Park)?|Playa(?:\s+(?:de\s+|del\s+|la\s+|las\s+|los\s+)?[A-Z\u00C0-\u00DE][\p{L}'-]*)+)/u;
const GENERIC = /^(?:Beach|Bay|The|A|An|Easy|Quiet|Nearby|Hotel|Pool|Free|Morning|Afternoon|Snorkel(?:ing)?|Swim(?:ming)?|Beginner|Family|Local)\b/;

/** The named beach in one day slot, or undefined ("🏖 Kailua Beach" → "Kailua Beach"; "Beach time at a nearby beach" → undefined). */
export function namedBeachInSlot(text = "", dest?: DestRef): string | undefined {
  const head = stripLead(text).split(/\s*(?:;|·| — | – |\(|, then\b)\s*/)[0].trim();
  if (!head) return undefined;
  for (const n of preferredFamilyBeaches(destText(dest))) {
    const bare = n.replace(/\s*\([^)]*\)\s*$/, "").trim();
    if (bare.length >= 5 && head.toLowerCase().startsWith(bare.toLowerCase())) return bare;
  }
  let m = head.match(NAMED_BEACH)?.[1]?.trim();
  if (!m) return undefined;
  // Drop leading generic words ("Snorkel at Hanauma Bay" never reaches here as a run; "Family Kailua Beach" → "Kailua Beach").
  while (GENERIC.test(m) && m.split(/\s+/).length > 2) m = m.replace(/^\S+\s+/, "");
  if (GENERIC.test(m) || m.length < 6) return undefined;
  return m;
}

/** Any named beach scheduled in a morning or afternoon slot gets a highlight card (tagged with that day by scheduledHighlightDay).
 * Rain backups and evenings are never read, and a beach that already has a card on that slot is left alone. */
export function addScheduledBeachHighlights<H extends { name?: string }>(highlights: H[], days: Day[], dest?: DestRef): H[] {
  for (const d of days) {
    for (const slot of ["morning", "afternoon"] as const) {
      const text = d[slot] || "";
      const beach = namedBeachInSlot(text, dest);
      if (!beach) continue;
      const one = [{ morning: text }];
      if (highlights.some(h => h.name && scheduledHighlightDay(h.name, one))) continue;
      if (highlights.some(h => (h.name || "").toLowerCase() === beach.toLowerCase())) continue;
      highlights.push({ name: beach, description: curatedVenueDescription(beach) || "Sand and waves — swim where lifeguards are.", source: "TripFill", indoor: false, setting: "outdoor", type: "beach" } as unknown as H);
    }
  }
  return highlights;
}

/** Checked drive times (Waikiki → Laniakea: about 1 hour — OSRM 62 min / 36 mi; laniakeabeach.com "approximately 1 hour";
 * hawaii-guide.com "45 min with no traffic, closer to 1 hour 10 typically"). Only for stays in the Waikiki / Honolulu area. */
const FAR_BEACHES: { stay: RegExp; beach: RegExp; note: string }[] = [
  { stay: /honolulu|waik[iī]k[iī]/i, beach: /laniakea|waimea bay|sunset beach|pipeline|banzai|shark'?s cove|hale[ʻ'‘]?iwa|north shore|turtle bay|kawela bay|pupukea|pūpūkea/i,
    note: "The North Shore is a long drive — about an hour each way from Waikiki. Leave early and bring water and snacks for the car." },
];
export const GENERIC_FAR_BEACH_NOTE = "This beach is a long drive from your stay. Leave early and bring water and snacks for the car.";
/** Minutes (real routed time) at which a beach counts as far. */
export const FAR_BEACH_MIN = 50;

/** A day that goes to a far beach gets one short drive note (front of the notes, so the 3-note cap keeps it). Nearby beaches get nothing. */
export function farBeachDriveNotes<T extends Day>(days: T[], dest?: DestRef, highlights: { name?: string; driveMin?: number; driveSrc?: string; type?: string; activity?: string }[] = []): T[] {
  const where = destText(dest);
  for (const d of days) {
    const slots = `${d.morning || ""} | ${d.afternoon || ""}`;
    if (/^\s*$/.test(slots.replace("|", ""))) continue;
    let note: string | undefined;
    for (const f of FAR_BEACHES) if (f.stay.test(where) && !f.beach.test(where) && f.beach.test(slots) && /beach|bay|🏖|turtle|surf|snorkel/i.test(slots)) { note = f.note; break; }
    if (!note) {
      for (const slot of [d.morning || "", d.afternoon || ""]) {
        const beach = namedBeachInSlot(slot, dest);
        if (!beach) continue;
        const h = highlights.find(x => x.name && scheduledHighlightDay(x.name, [{ morning: slot }]));
        if (h && h.driveSrc === "osrm" && typeof h.driveMin === "number" && h.driveMin >= FAR_BEACH_MIN) { note = GENERIC_FAR_BEACH_NOTE; break; }
      }
    }
    if (!note) continue;
    const parts = (d.notes || "").split(/\s*·\s*/).filter(Boolean);
    if (parts.some(p => /long drive/i.test(p))) continue;
    d.notes = capDayNotes([note, ...parts].join(" · "), 3);
  }
  return days;
}
