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

/** v1.20.21: far-away outing areas with a checked center and drive time from the places a rain backup is usually in.
 * North Shore center ≈ Haleʻiwa/Laniakea; OSRM Laniakea → Pacific Aviation Museum (Pearl Harbor) is 48 min / 43 km,
 * and Waikiki is about an hour, so "45 minutes to an hour". */
const FAR_OUTING_AREAS: { stay: RegExp; area: RegExp; center: { lat: number; lon: number }; name: string; drive: string }[] = [
  { stay: FAR_BEACHES[0].stay, area: FAR_BEACHES[0].beach, center: { lat: 21.62, lon: -158.07 }, name: "the North Shore", drive: "45 minutes to an hour" },
];
/** Straight-line km at which a rain backup counts as a long drive from the day's outing. */
export const FAR_RAIN_KM = 25;
const kmBetween = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const r = (x: number) => x * Math.PI / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
const hasXY = <X extends { lat?: number; lon?: number }>(h?: X): h is X & { lat: number; lon: number } => !!h && Number.isFinite(h.lat) && Number.isFinite(h.lon) && typeof h.lat === "number" && typeof h.lon === "number";
const backupStem = (t?: string) => (t || "").replace(/^If it rains:\s*/i, "").replace(/^Rain likely — try\s*/i, "")
  .replace(/^Mixed rain and snow — waterproof layers; indoor option:\s*/i, "").replace(/\s*\([^)]*\)\s*$/, "").trim();

/** A short kid-plain line under the rain chip when the indoor idea is a long drive from that day's outing
 * (North Shore beach day → a Pearl Harbor museum). Nearby backups get nothing. Never changes the backup itself. */
export function farRainBackupHint(
  day: Day & { rainyBackup?: string },
  highlights: { name?: string; lat?: number; lon?: number }[] = [],
  dest?: DestRef,
): string {
  const bak = backupStem(day.rainyBackup);
  if (!bak || /^(?:café|cafe|museum|indoor)\b/i.test(bak) || /,\s*museum or/i.test(bak)) return "";
  const card = highlights.find(h => { const n = (h.name || "").replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase(); return n.length >= 4 && (bak.toLowerCase() === n || bak.toLowerCase().startsWith(n)); });
  const slots = `${day.morning || ""} | ${day.afternoon || ""}`;
  const where = destText(dest);
  for (const a of FAR_OUTING_AREAS) {
    if (!a.stay.test(where) || a.area.test(where) || !a.area.test(slots) || !/beach|bay|🏖|turtle|surf|snorkel|north shore/i.test(slots)) continue;
    if (a.area.test(bak)) return "";
    if (hasXY(card) && kmBetween(a.center, card) < FAR_RAIN_KM) return "";
    return `This indoor idea is far from ${a.name}, about ${a.drive} by car. If it's raining, pick it before you go.`;
  }
  if (!hasXY(card)) return "";
  const today = highlights.filter(h => hasXY(h) && h !== card && h.name && scheduledHighlightDay(h.name, [{ morning: day.morning, afternoon: day.afternoon }]));
  if (!today.length) return "";
  const near = Math.min(...today.map(h => kmBetween(h as { lat: number; lon: number }, card)));
  return near >= FAR_RAIN_KM ? "This indoor idea is a long drive from today's outing. If it's raining, pick it before you go." : "";
}
