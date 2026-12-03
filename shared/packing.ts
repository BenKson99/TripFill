/** Data-only packing model shared by generation, migration, UI and tests. No personal template state here. */
import { resolveTravelMode, type TravelMode } from "./travel.js";
import { plugsMatchHome, SAME_PLUGS_LINE } from "./plugs.js";
import { DIAPERS_FLYING_ABROAD, isRemoteForSupplies, needsMosquitoAdvice, needsReefSafeSunscreen } from "./travelAdvice.js";
import { isGrownUpPackingItem, tripHasKids } from "./family.js";
import { itineraryHasWaterPark } from "./interestVenues.js";
import { resolveActivities, activitiesFromKits, packingItemsForActivity, ACTIVITY_BY_ID, kitsFromActivities, suitableActivities } from "./activities.js";
import { precipKind, isRainy } from "./precip.js";
export const BAGS = ["unassigned", "personal", "carry-on", "checked", "day-bag", "car", "cooler"] as const;
export type Bag = typeof BAGS[number];
export const FLY_BAGS: Bag[] = ["unassigned", "personal", "carry-on", "checked"];
export const DRIVE_BAGS: Bag[] = ["unassigned", "day-bag", "car", "cooler"];
const BAG_FLY: Record<string, string> = { unassigned: "Unassigned", personal: "Personal item", "carry-on": "Carry-on", checked: "Checked bag", "day-bag": "Day bag", car: "Car / trunk", cooler: "Cooler" };
const BAG_DRIVE: Record<string, string> = { unassigned: "Unassigned", personal: "Day bag", "carry-on": "Car / trunk", checked: "Car / trunk", "day-bag": "Day bag", car: "Car / trunk", cooler: "Cooler" };
export function bagLabel(bag: string, mode: TravelMode = "flying") { return (mode === "driving" ? BAG_DRIVE : BAG_FLY)[bag] || bag; }
export function bagsFor(mode: TravelMode, current?: string) {
  const base = [...(mode === "driving" ? DRIVE_BAGS : FLY_BAGS)];
  if (current && (BAGS as readonly string[]).includes(current) && !base.includes(current as Bag)) base.push(current as Bag);
  return base;
}
export const STAGES = ["need-to-buy", "ready", "packed"] as const;
export type Stage = typeof STAGES[number];
export const ACTIVITY_KITS = ["beach", "hiking", "ski", "business", "celebration", "kids", "roadtrip", "photography"] as const;
export type ActivityKit = typeof ACTIVITY_KITS[number];
export const SHARED = "shared";
export const PROFILES = ["man", "woman", "grandparent", "girl", "boy", "infant"] as const;
export type Profile = typeof PROFILES[number];
export const PROFILE_LABELS: Record<Profile, string> = { man: "Man", woman: "Woman", grandparent: "Grandparent", girl: "Girl", boy: "Boy", infant: "Infant" };
export const MAX_TRAVELER_AGE = 120;
export const isValidTravelerAge = (age: unknown): age is number => Number.isInteger(age) && (age as number) >= 0 && (age as number) <= MAX_TRAVELER_AGE;
/** profile is optional and user-chosen; never inferred from names. Legacy `child: true` (1.9.0) is kept for compatibility. */
export interface PackingMember { id: string; name: string; child?: boolean; profile?: Profile; age?: number }
export const isChildProfile = (p?: string) => p === "girl" || p === "boy" || p === "infant";
export const isChildMember = (m: PackingMember) => m.profile ? isChildProfile(m.profile) : m.child === true;
export type MemberKind = "adult" | "child" | "infant";
export const memberKind = (m: PackingMember): MemberKind => m.profile === "infant" ? "infant" : isChildMember(m) ? "child" : "adult";
export interface PackingSettings {
  laundryEvery: number | null;
  luggage: "all" | "carry-on";
  rewearTopsEvery: number;
  rewearBottomsEvery: number;
  includeSpares: boolean;
  activityKits?: ActivityKit[];
  members: PackingMember[];
}
export interface PackingItem {
  id: string; item: string; quantity: number; reason: string; checked: boolean; bag: Bag; grownUp?: boolean;
  essential: boolean; lastMinute: boolean; skipped: boolean; edited: boolean; suggestionId?: string;
  owner: string; stage: Stage;
}
export interface PackingGroup { group: string; items: PackingItem[] }
export interface PackingList {
  modelVersion: 2; settings: PackingSettings; groups: PackingGroup[];
  leaveAtHome: { id: string; item: string; reason?: string; checked: boolean }[];
  dismissed: string[]; lastRemoved?: { group: string; index: number; item: PackingItem };
}
const key = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const identity = (s: string) => key(s.replace(/\s*×\s*\d+\b/, ""));
// A legacy combined row already covers both suggestions. Never duplicate it on refresh.
const BOOT_IDS = ["insulated-snow-boots", "waterproof-boots-with-grip"];
const itemNames = (name: string) => {
  const id = identity(name);
  if (id === "underwear-socks") return ["underwear-socks", "underwear", "socks"];
  if (BOOT_IDS.includes(id)) return BOOT_IDS;
  return [id];
};

// Deterministic 64-bit tombstones keep removed custom labels out of distributed snapshots.
const nameKey = (name: string) => { let hash = 14695981039346656037n; for (const c of name) { hash ^= BigInt(c.codePointAt(0)!); hash = BigInt.asUintN(64, hash * 1099511628211n); } return `name-${hash.toString(16)}`; };
const ownerOf = (i: { owner?: string }) => i.owner || SHARED;
const isLegacySuggestion = (i: PackingItem) => !i.suggestionId || !i.suggestionId.includes("--");
const removalKeys = (i: PackingItem) => {
  const owned = [...(i.suggestionId ? [i.suggestionId] : []), ...itemNames(i.item).map(n => `${ownerOf(i)}:${nameKey(n)}`)];
  // Pre-split rows represented every traveler. Use hashed names only — never a readable custom label.
  return isLegacySuggestion(i) ? [...owned, ...itemNames(i.item).map(nameKey)] : owned;
};
const SHARED_ITEMS = new Set([
  "bookings-tickets-offline-copies", "house-keys", "small-first-aid-blister-kit", "plug-adapter-s-voltage-check",
  "day-bag-tote", "laundry-worn-clothes-bag", "laundry-supplies-if-needed", "children-s-spare-outfit-wipes-snacks",
  "children-s-entertainment-comfort-item", "driving-licence-rental-documents", "car-charger-phone-mount",
  "dietary-translation-card-backup-snacks", "offline-trail-map-headlamp", "camera-battery-memory-card",
]);
const defaultOwner = (item: string) => SHARED_ITEMS.has(identity(item)) ? SHARED : "traveler-1";
function isDismissed(list: PackingList, next: PackingItem) {
  const owner = ownerOf(next);
  const keys = [
    ...(next.suggestionId ? [next.suggestionId] : []),
    ...itemNames(next.item).map(n => `${owner}:${nameKey(n)}`),
    ...itemNames(next.item).map(nameKey),
    `suggest-${identity(next.item)}`,
  ];
  return keys.some(k => list.dismissed.includes(k));
}
export const quantity = (n: number) => Math.max(1, Math.min(999, Math.round(Number(n) || 1)));
export const packingItems = (p: PackingList) => p.groups.flatMap(g => g.items);
export const packingProgress = (items: PackingItem[]) => { const eligible = items.filter(i => !i.skipped); const packed = eligible.filter(i => i.checked || i.stage === "packed").length; return { total: eligible.length, packed, percent: eligible.length ? Math.round(packed / eligible.length * 100) : 0 }; };

/** Categories for the short "Start here" packing list (about 8–10 must-haves). */
export const START_HERE_KEYS: { key: string; test: RegExp }[] = [
  { key: "id", test: /passport|photo id|travel id|government photo id/i },
  { key: "licence", test: /driving licen[cs]e|vehicle documents|driver'?s license/i },
  { key: "meds", test: /usual medicines|personal health supplies|first-aid/i },
  { key: "phone", test: /phone & charger/i },
  { key: "diapers", test: /diapers \/ nappies|diapers\/nappies/i },
  { key: "feeding", test: /feeding supplies/i },
  { key: "wipes", test: /wipes, changing mat/i },
  { key: "sun", test: /sun hat|sunscreen/i },
  { key: "water", test: /gallon per person|drinking water \(~1 gallon|reusable water bottle/i },
  { key: "jacket", test: /\b(jacket|rain shell|warm (layer|coat)|waterproof shell|fleece|hoodie|coat)\b/i },
  { key: "shoes", test: /comfortable walking shoes|hiking shoes|trail layers/i },
  { key: "payment", test: /payment card/i },
];

export function startHereItems(list: PackingList, limit = 10): PackingItem[] {
  const items = packingItems(list).filter(i => !i.skipped);
  const picked: PackingItem[] = [];
  const used = new Set<string>();
  for (const { key, test } of START_HERE_KEYS) {
    if (picked.length >= limit) break;
    const matches = items.filter(i => test.test(i.item) && !used.has(i.id));
    if (!matches.length) continue;
    // One row per category: prefer a shared item, otherwise the first traveler.
    // For passports, also keep an infant "needs their own" row so it is visible in Start here.
    const infantId = key === "id" ? matches.find(i => /needs their own/i.test(i.item)) : undefined;
    const choice = (infantId && key === "id" ? infantId : undefined) || matches.find(i => ownerOf(i) === SHARED) || matches[0];
    if (key === "jacket" && /waterproof shell|rain shell/i.test(choice.item) && !items.some(i => /rain|snow|wet conditions|umbrella/i.test(`${i.item} ${i.reason || ""}`) && !/waterproof shell/i.test(i.item))) continue;
    picked.push(choice);
    used.add(choice.id);
    if (infantId && choice !== infantId && picked.length < limit) { picked.push(infantId); used.add(infantId.id); }
    void key;
  }
  return picked.slice(0, limit);
}

export function packingEncouragement(list: PackingList, starter?: PackingItem[]): string {
  const all = packingProgress(packingItems(list));
  const start = packingProgress(starter ?? startHereItems(list));
  if (!all.total) return "Your list is empty. Add an item or restore one you skipped.";
  if (all.packed === all.total) return "You're all packed! Double-check Before you leave with a grown-up.";
  if (!start.total) {
    return all.packed === 0
      ? `${all.total} items on the full list — start with IDs, chargers and the weather layer, and ask a grown-up about the rest.`
      : `Nice work — ${all.packed} of ${all.total} items packed. Keep going, one bag at a time.`;
  }
  if (start.packed === 0 && all.packed === 0) {
    return `Start with the ${start.total} must-haves below. You don't have to pack everything at once — the rest of the list comes after.`;
  }
  if (start.packed < start.total) {
    return `Nice work — ${start.packed} of ${start.total} must-haves packed. The rest of the list can wait until you're ready.`;
  }
  return `Must-haves are packed. Keep going with the rest of the list when you're ready.`;
}

export type LaundryChoice = "none" | "mid" | "few" | "custom";
export function midTripLaundryDay(days: number) { return Math.max(1, Math.round(Math.max(1, days) / 2)); }
export function laundryChoice(days: number, laundryEvery: number | null | undefined): LaundryChoice {
  if (laundryEvery == null) return "none";
  const mid = midTripLaundryDay(days);
  if (laundryEvery === mid) return "mid";
  if (laundryEvery === 3 || laundryEvery === 4) return "few";
  return "custom";
}
export function laundryEveryFromChoice(choice: LaundryChoice, days: number, custom?: number | null): number | null {
  if (choice === "none") return null;
  if (choice === "mid") return midTripLaundryDay(days);
  if (choice === "few") return 3;
  const n = Number(custom);
  return Number.isInteger(n) && n >= 1 && n <= 30 ? n : 7;
}

export function filterPacking(items: PackingItem[], search = "", status = "all", bag = "all", owner = "all") {
  const q = search.trim().toLocaleLowerCase();
  return items.filter(i => (!q || `${i.item} ${i.reason}`.toLocaleLowerCase().includes(q)) && (bag === "all" || i.bag === bag) && (owner === "all" || ownerOf(i) === owner) &&
    (status === "all" || status === "unpacked" && !i.checked && !i.skipped || status === "essential" && i.essential && !i.skipped || status === "last-minute" && i.lastMinute && !i.skipped || status === "departure-day" && i.lastMinute && !i.skipped || status === "skipped" && i.skipped || status === "need-to-buy" && i.stage === "need-to-buy" && !i.skipped || status === "ready" && (i.stage || "ready") === "ready" && !i.checked && !i.skipped || status === "packed" && (i.checked || i.stage === "packed") && !i.skipped));
}
export function tripDays(input: any): number {
  const n = Math.round((Date.parse(input.end + "T00:00:00Z") - Date.parse(input.start + "T00:00:00Z")) / 86400000) + 1;
  return Number.isFinite(n) ? Math.max(1, n) : 1;
}
export function inferActivityKits(plan: any): ActivityKit[] {
  const text = `${plan?.input?.interests || ""} ${plan?.input?.purpose || ""} ${(plan?.input?.presets || []).join(" ")}`.toLowerCase();
  const kits: ActivityKit[] = [];
  if (/beach|swim|pool|surf|snorkel|spa/.test(text)) kits.push("beach");
  if (/hik|trek|outdoor|adventure|mountain/.test(text)) kits.push("hiking");
  if (/ski|snowboard/.test(text)) kits.push("ski");
  if (/business/.test(text)) kits.push("business");
  if (/celebration/.test(text)) kits.push("celebration");
  if (/kids|family/.test(text)) kits.push("kids");
  if (/roadtrip/.test(text)) kits.push("roadtrip");
  if (/photo|camera/.test(text)) kits.push("photography");
  for (const k of kitsFromActivities(resolveActivities(plan?.input)) as ActivityKit[]) if (!kits.includes(k)) kits.push(k);
  return kits;
}
export function inheritProfile(existing: PackingMember[]): (typeof PROFILES)[number] | undefined {
  const withP = existing.filter(m => (PROFILES as readonly string[]).includes(m.profile as string));
  if (!withP.length) return undefined;
  const counts = new Map<string, number>();
  for (const m of withP) counts.set(m.profile!, (counts.get(m.profile!) || 0) + 1);
  const max = Math.max(...counts.values());
  const tied = [...counts.entries()].filter(([, c]) => c === max).map(([p]) => p);
  // Ties go to the last chosen (latest existing member with that type).
  for (let i = existing.length - 1; i >= 0; i--) {
    if (tied.includes(existing[i].profile as string)) return existing[i].profile as (typeof PROFILES)[number];
  }
  return tied[0] as (typeof PROFILES)[number];
}
export function setAllTravelerTypes(members: PackingMember[], profile: (typeof PROFILES)[number] | ""): PackingMember[] {
  return members.map(m => {
    const next: PackingMember = { id: m.id, name: m.name };
    if (profile) {
      next.profile = profile;
      if (isChildProfile(profile)) next.child = true;
    } else if (m.child) {
      next.child = true;
    }
    if (isValidTravelerAge(m.age)) next.age = m.age;
    return next;
  });
}
export function packingMembers(raw: any = {}, travelerCount?: number): PackingMember[] {
  const existing = Array.isArray(raw?.members) ? raw.members.filter((m: any) => m && typeof m.id === "string" && /^traveler-\d+$/.test(m.id) && typeof m.name === "string") : [];
  const n = Math.max(1, Math.min(20, Math.round(Number(travelerCount) || existing.length || 1)));
  // v1.20.11: a new row starts as "Not set" — it never copies another traveler's type (a family of 5 isn't five "Woman" rows).
  return Array.from({ length: n }, (_, i) => {
    const id = `traveler-${i + 1}`;
    const found = existing.find((m: PackingMember) => m.id === id);
    if (found) return { id, name: (found.name.trim() || `Traveler ${i + 1}`).slice(0, 80), ...(found.child === true ? { child: true } : {}), ...((PROFILES as readonly string[]).includes(found.profile as string) ? { profile: found.profile } : {}), ...(isValidTravelerAge(found.age) ? { age: found.age } : {}) };
    return { id, name: `Traveler ${i + 1}` };
  });
}
export function packingSettings(raw: any = {}, plan?: any): PackingSettings {
  const settings: PackingSettings = {
    laundryEvery: Number.isInteger(raw.laundryEvery) && raw.laundryEvery >= 1 && raw.laundryEvery <= 30 ? raw.laundryEvery : null,
    luggage: raw.luggage === "carry-on" ? "carry-on" : "all",
    rewearTopsEvery: Number.isInteger(raw.rewearTopsEvery) && raw.rewearTopsEvery >= 1 && raw.rewearTopsEvery <= 7 ? raw.rewearTopsEvery : 1,
    rewearBottomsEvery: Number.isInteger(raw.rewearBottomsEvery) && raw.rewearBottomsEvery >= 1 && raw.rewearBottomsEvery <= 7 ? raw.rewearBottomsEvery : 3,
    includeSpares: raw.includeSpares === false ? false : true,
    // Members come from saved settings; a fresh plan takes them from the questionnaire (input.members).
    members: packingMembers(Array.isArray(raw.members) ? raw : { members: plan?.input?.members }, plan?.input?.travelers),
  };
  if (Array.isArray(raw.activityKits)) settings.activityKits = [...new Set(raw.activityKits.filter((k: any) => (ACTIVITY_KITS as readonly string[]).includes(k)))] as ActivityKit[];
  else if (plan) settings.activityKits = inferActivityKits(plan);
  return settings;
}
export function syncPackingMembers(list: PackingList, travelerCount: number): PackingList {
  const out = structuredClone(list);
  out.settings.members = packingMembers(out.settings, travelerCount);
  const valid = new Set([SHARED, ...out.settings.members.map(m => m.id)]);
  const fallback = out.settings.members[out.settings.members.length - 1].id;
  for (const i of packingItems(out)) if (!valid.has(ownerOf(i))) i.owner = fallback;
  if (out.lastRemoved && !valid.has(ownerOf(out.lastRemoved.item))) out.lastRemoved.item.owner = fallback;
  return out;
}
export function ownerLabel(list: PackingList, owner: string) {
  if (owner === SHARED) return "Shared";
  return list.settings.members.find(m => m.id === owner)?.name || owner;
}
function migrateItem(it: any, seen: Set<string>, modern: boolean, group: string) {
  if (!modern) {
    const match = it.item.match(/\s*×\s*(\d+)\s*$/);
    if (match) { it.quantity = quantity(Number(match[1])); it.item = it.item.slice(0, match.index).trim(); }
    it.quantity ??= 1; it.bag ??= "unassigned"; it.essential ??= false; it.lastMinute ??= false; it.skipped ??= false;
    // Legacy content is user-owned; refresh must never overwrite it.
    it.edited = true; it.reason ||= "";
  }
  it.owner ||= defaultOwner(it.item);
  it.stage ||= it.checked ? "packed" : "ready";
  if (it.checked) it.stage = "packed";
  if (it.suggestionId && typeof it.suggestionId === "string" && it.suggestionId.startsWith("suggest-") && !it.suggestionId.includes("--")) {
    it.suggestionId = `${it.suggestionId}--${it.owner}`;
  }
  if (it.id && typeof it.id === "string" && it.id.startsWith("suggest-") && !it.id.includes("--")) {
    const next = `${it.id}--${it.owner}`;
    if (!seen.has(next)) it.id = next;
  }
  if (!it.id || seen.has(it.id)) { const base = `legacy-${identity(group + " " + it.item)}`; let id = base, n = 2; while (seen.has(id)) id = `${base}-${n++}`; it.id = id; }
  seen.add(it.id);
}
/** Legacy names/checks/IDs stay intact, except a single unambiguous trailing ×quantity is separated. */
export function migratePacking(raw: any): PackingList {
  const p = structuredClone(raw), modern = p.modelVersion === 2, seen = new Set<string>();
  p.settings = packingSettings(p.settings); p.modelVersion = 2; p.dismissed ||= [];
  if (!modern) {
    const groups: PackingGroup[] = [];
    for (const g of p.groups) { const existing = groups.find(x => x.group === g.group); if (existing) existing.items.push(...g.items); else groups.push(g); }
    p.groups = groups;
  }
  for (const g of p.groups) for (const it of g.items) migrateItem(it, seen, modern, g.group);
  if (p.lastRemoved?.item) migrateItem(p.lastRemoved.item, new Set(seen), modern, p.lastRemoved.group);
  return p;
}
/** Reject malformed new fields rather than quietly converting malicious/invalid imports. */
export function validatePacking(raw: any) {
  const fail = () => { throw new Error("Invalid packing data. Use a complete TripFill export (quantities 1–999, valid bag and settings)."); };
  if (raw.modelVersion !== undefined && raw.modelVersion !== 2) fail();
  if (raw.settings !== undefined) {
    const s = raw.settings; if (!s || !["all", "carry-on"].includes(s.luggage) || !(s.laundryEvery === null || Number.isInteger(s.laundryEvery) && s.laundryEvery >= 1 && s.laundryEvery <= 30)) fail();
    if (s.rewearTopsEvery !== undefined && !(Number.isInteger(s.rewearTopsEvery) && s.rewearTopsEvery >= 1 && s.rewearTopsEvery <= 7)) fail();
    if (s.rewearBottomsEvery !== undefined && !(Number.isInteger(s.rewearBottomsEvery) && s.rewearBottomsEvery >= 1 && s.rewearBottomsEvery <= 7)) fail();
    if (s.includeSpares !== undefined && typeof s.includeSpares !== "boolean") fail();
    if (s.activityKits !== undefined && (!Array.isArray(s.activityKits) || s.activityKits.length > 20 || s.activityKits.some((k: any) => !(ACTIVITY_KITS as readonly string[]).includes(k)))) fail();
    if (s.members !== undefined && (!Array.isArray(s.members) || s.members.length < 1 || s.members.length > 20 || s.members.some((m: any) => !m || typeof m.id !== "string" || !/^traveler-\d+$/.test(m.id) || typeof m.name !== "string" || !m.name.trim() || m.name.length > 80 || m.child !== undefined && typeof m.child !== "boolean" || m.profile !== undefined && !(PROFILES as readonly string[]).includes(m.profile) || m.age !== undefined && !isValidTravelerAge(m.age)))) fail();
  }
  if (raw.modelVersion === 2 && !raw.settings) fail();
  const checkItem = (i: any) => {
    if (!i || typeof i.id !== "string" || typeof i.item !== "string" || typeof i.checked !== "boolean") fail();
    if (i.quantity !== undefined && (!Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 999)) fail();
    if (i.bag !== undefined && !BAGS.includes(i.bag)) fail();
    for (const k of ["essential", "lastMinute", "skipped", "edited", "grownUp"]) if (i[k] !== undefined && typeof i[k] !== "boolean") fail();
    if (i.suggestionId !== undefined && (typeof i.suggestionId !== "string" || !i.suggestionId.startsWith("suggest-"))) fail();
    if (i.reason !== undefined && typeof i.reason !== "string") fail();
    if (i.owner !== undefined && (typeof i.owner !== "string" || (i.owner !== SHARED && !/^traveler-\d+$/.test(i.owner)))) fail();
    if (i.stage !== undefined && !(STAGES as readonly string[]).includes(i.stage)) fail();
    if (raw.modelVersion === 2 && ["quantity", "bag", "essential", "lastMinute", "skipped", "edited", "reason"].some(k => i[k] === undefined)) fail();
  };
  const ids = new Set<string>(), suggestionIds = new Set<string>();
  if (raw.modelVersion === 2 && new Set(raw.groups.map((g: any) => g.group)).size !== raw.groups.length) fail();
  for (const g of raw.groups) for (const i of g.items) {
    checkItem(i);
    if (raw.modelVersion === 2 && (!i.id || ids.has(i.id))) fail();
    ids.add(i.id);
    if (raw.modelVersion === 2 && i.suggestionId) { if (suggestionIds.has(i.suggestionId)) fail(); suggestionIds.add(i.suggestionId); }
  }
  if (raw.dismissed !== undefined && (!Array.isArray(raw.dismissed) || raw.dismissed.length > 1000 || raw.dismissed.some((x: any) => typeof x !== "string"))) fail();
  if (raw.lastRemoved !== undefined) { if (raw.modelVersion !== 2) fail(); const r = raw.lastRemoved; if (!r || typeof r.group !== "string" || !Number.isInteger(r.index) || r.index < 0) fail(); checkItem(r.item); }
}
export function suggestPacking(plan: any, rawSettings?: Partial<PackingSettings> | PackingSettings): PackingList {
  const settings = packingSettings(rawSettings ?? plan.packing?.settings, plan);
  const input = plan.input, w = plan.weather, days = tripDays(input), cycle = Math.min(days, settings.laundryEvery ?? days);
  const members = settings.members;
  const kitsAll = rawSettings === undefined || !Array.isArray(rawSettings.activityKits) ? inferActivityKits(plan) : (settings.activityKits ?? []);
  const fitIds = new Set(suitableActivities(plan.input, w, plan.place?.name));
  const kitActivity: Partial<Record<ActivityKit, string>> = { beach: "beach", hiking: "hiking", ski: "ski", photography: "photography", kids: "family", roadtrip: "scenic" };
  const kits = kitsAll.filter(k => { const id = kitActivity[k]; return !id || !w?.stats && !w?.days || fitIds.has(id as any); });
  const driving = resolveTravelMode(input, plan.trip?.distanceKm) === "driving";
  const mapBag = (b?: Bag): Bag => {
    if (!driving) return b || (settings.luggage === "carry-on" ? "carry-on" : "unassigned");
    if (b === "personal" || b === "day-bag") return "day-bag";
    if (b === "checked" || b === "car") return "car";
    if (b === "cooler") return "cooler";
    if (b === "carry-on") return settings.luggage === "carry-on" ? "day-bag" : "car";
    return settings.luggage === "carry-on" ? "day-bag" : "unassigned";
  };
  const clothingNote = `${days} inclusive days · ${settings.laundryEvery ? `wash every ${settings.laundryEvery} days only if arranged` : "no laundry assumed"} · per person`;
  const usable = (w?.days || []).filter((d: any) => Number.isFinite(d.tmin) && Number.isFinite(d.tmax));
  // Leg stats retain departure-city extremes even if stitched weather uses arrival city that day.
  const lows = [...usable.map((d: any) => d.tmin), w?.stats?.minLow, ...(w?.legs || []).map((l: any) => l.stats?.minLow)].filter(Number.isFinite);
  const highs = [...usable.map((d: any) => d.tmax), w?.stats?.maxHigh, ...(w?.legs || []).map((l: any) => l.stats?.maxHigh)].filter(Number.isFinite);
  const lo = lows.length ? Math.min(...lows) : null, hi = highs.length ? Math.max(...highs) : null;
  const kinds = usable.map((d: any) => precipKind(d, true));
  const rain = kinds.includes("rain") || kinds.includes("mixed") || (w?.stats?.rainyDays > 0 && kinds.every((k: string) => k === "none")) || (w?.legs || []).some((l: any) => l.stats?.rainyDays > 0);
  const snow = kinds.includes("snow") || kinds.includes("mixed") || w?.stats?.snowDays > 0 || (w?.legs || []).some((l: any) => l.stats?.snowDays > 0);
  const skiTrip = (kits.includes("ski") || /ski|snowboard/i.test(`${input.purpose || ""} ${input.interests || ""} ${(input.presets || []).join(" ")}`));
  const basis = w?.source === "forecast" ? "available forecast (not a guarantee)" : w?.source === "typical" ? "seasonal estimates, not a forecast" : "mixed/unknown weather basis — verify forecast";
  const covered = usable.length, partial = !!plan.capped || covered < days;
  const uncertain = w?.source !== "forecast" || partial;
  const weatherPrefix = (strong: boolean) => `${strong && !uncertain ? "Essential" : "Optional"} · `;
  const uncertaintyNote = uncertain ? (w?.source === "forecast" && partial ? " · available data may not cover every day — weather uncertain" : " · weather uncertain") : "";
  const coldReason = `${weatherPrefix(lo !== null && lo <= 0)}${basis} · lowest available low {t:${lo}} across available legs${uncertaintyNote}`;
  const hotReason = `${weatherPrefix(false)}${basis} · highest available high {t:${hi}} across available legs${uncertaintyNote}`;
  const groups: PackingGroup[] = [], used = new Set<string>();
  const add = (group: string, item: string, reason: string, qty = 1, opts: Partial<PackingItem> = {}, owner = SHARED) => {
    const id = `suggest-${identity(item)}--${owner}`; if (used.has(id)) return; used.add(id);
    let g = groups.find(g => g.group === group); if (!g) { g = { group, items: [] }; groups.push(g); }
    const next: PackingItem = {
      id, suggestionId: id, item, reason, quantity: quantity(qty), checked: false, skipped: false,
      bag: "unassigned", essential: false, lastMinute: false, edited: false, owner, stage: "ready",
      grownUp: isGrownUpPackingItem(item), ...opts,
    };
    next.bag = mapBag(next.bag);
    next.checked = !!next.checked;
    next.stage = next.checked || next.stage === "packed" ? "packed" : (next.stage || "ready");
    g.items.push(next);
  };
  // Profiles (Man/Woman/Girl/Boy/Infant) only change which personal defaults apply; gender never changes the list.
  type Who = "all" | "adults" | "notInfant" | "children" | "infants";
  const adultsPresent = members.some(m => memberKind(m) === "adult");
  const fits = (m: PackingMember, who: Who) => { const k = memberKind(m); return who === "all" || (who === "adults" ? k === "adult" || !adultsPresent : who === "notInfant" ? k !== "infant" : who === "children" ? k === "child" : k === "infant"); };
  const each = (group: string, item: string, reason: string, qty = 1, opts: Partial<PackingItem> = {}, who: Who = "notInfant") => {
    for (const m of members) if (fits(m, who)) add(group, item, reason, qty, opts, m.id);
  };
  const D = "Documents & Money", C = "Clothing", H = "Toiletries & Health", E = "Electronics", X = "Comfort & Extras", A = "Activities";
  const topQty = Math.min(Math.max(1, Math.ceil(cycle / settings.rewearTopsEvery)), 14);
  const bottomQty = Math.min(Math.max(1, Math.ceil(cycle / settings.rewearBottomsEvery)), 7);
  const underQty = Math.min(cycle + (settings.includeSpares ? 1 : 0), 31);
  const coldEssential = !uncertain && lo !== null && lo <= 0;
  const rainEssential = !uncertain && rain;
  if (plan.trip?.domestic) {
    each(D, "Government photo ID", "Check official ID rules for every destination and transit", 1, { essential: true, bag: "personal", lastMinute: true }, "all");
  } else {
    each(D, "Passport / accepted travel ID & entry documents", "Check official entry and carrier rules for every destination and transit; requirements vary (children usually need their own)", 1, { essential: true, bag: "personal", lastMinute: true }, "notInfant");
    for (const m of members) if (memberKind(m) === "infant") {
      add(D, `Passport · ${m.name} needs their own`, "Babies need their own passport on international trips (grown-up task)", 1, { essential: true, bag: "personal", lastMinute: true, grownUp: true }, m.id);
    }
  }
  add(D, "Bookings & tickets (offline copies)", "Keep arrival details available without a connection", 1, { essential: true, bag: "personal" });
  each(D, "Payment card + backup / local cash", "Choose payment options for your route; separate backups", 1, { essential: true, bag: "personal", lastMinute: true }, "adults");
  each(D, "Travel insurance / emergency contact details", "Check coverage and keep a non-sensitive offline copy", 1, { bag: "personal" }, "adults");
  add(D, "House keys", "Keep accessible for your return", 1, { essential: true, bag: "personal", lastMinute: true });
  const rewearNote = (every: number, qty: number, cap: number) => (every === 1 ? `change daily: one per day for ${cycle} day(s)` : `rewear about every ${every} days: ${cycle} day(s) ÷ ${every}`) + (settings.laundryEvery && settings.laundryEvery < days ? " between washes" : "") + ` = ${qty}; capped at ${cap}`;
  each(C, "Tops", clothingNote + " · " + rewearNote(settings.rewearTopsEvery, topQty, 14), topQty);
  each(C, "Underwear", clothingNote + " · " + (settings.includeSpares ? "one spare; " : "no spare added; ") + "capped at 31", underQty);
  each(C, "Socks", clothingNote + " · " + (settings.includeSpares ? "one spare; " : "no spare added; ") + "capped at 31", underQty);
  each(C, "Bottoms", clothingNote + " · " + rewearNote(settings.rewearBottomsEvery, bottomQty, 7), bottomQty);
  each(C, "Comfortable walking shoes", "One pair including the pair worn in transit; adjust for your mobility needs");
  each(C, "Sleepwear", "Reuse between washes", days > 7 ? 2 : 1);
  if (lo !== null && lo <= 8) each(C, lo <= 0 ? "Insulated winter coat" : "Warm jacket", coldReason, 1, { essential: coldEssential && lo <= 0 }, "all");
  if (lo !== null && lo < 15) each(C, "Light sweater / fleece", coldReason);
  if (lo !== null && lo <= 0) { each(C, "Hat, gloves & scarf", coldReason, 1, { essential: coldEssential }, "all"); each(C, "Thermal base layers", coldReason, 2, { essential: coldEssential }); }
  if (hi !== null && hi >= 27) { each(C, "Sun hat", hotReason, 1, {}, "all"); each(C, "Lightweight shorts / warm-weather layer", hotReason, Math.min(2, cycle)); }
  const shellReason = snow && !rain ? (skiTrip ? "Fresh snow — waterproof shell and warm layers, not an umbrella" : "Snow expected — waterproof shell and warm layers, not an umbrella") : kits.includes("hiking") && !rain && !snow ? "Hiking — exposed conditions can change; check route-specific weather" : `${weatherPrefix(rainEssential && rain)}${rain ? `${basis} · wet conditions appear in available data${uncertaintyNote}` : snow ? "Snow expected — waterproof shell and warm layers, not an umbrella" : "Hiking — exposed conditions can change; check route-specific weather"}`;
  const desertHot = !rain && !snow && hi !== null && hi >= 32;
  const wetCount = typeof w?.stats?.rainyDays === "number" ? w.stats.rainyDays : 0;
  const coldOrLegRain = (lo != null && lo < 16) || (w?.legs || []).some((l: any) => (l.stats?.rainyDays || 0) > 0 || (l.stats?.minLow != null && l.stats.minLow < 16));
  const hotMostlyDry = !snow && !coldOrLegRain && hi !== null && hi >= 28 && (lo == null || lo >= 16) && wetCount <= 2;
  // Warm places where only short showers pass (no rainy day in the data): no poncho, shell or umbrella.
  const strictRain = wetCount > 0 || usable.some((d: any) => isRainy(d)) || (w?.legs || []).some((l: any) => l.stats?.rainyDays > 0);
  const showersOnly = hotMostlyDry && !snow && !strictRain;
  if (hotMostlyDry && rain && !snow && !showersOnly) {
    each(C, "Light rain poncho", `${weatherPrefix(false)}${basis} · handy if a warm shower rolls through${uncertaintyNote}`, 1, { essential: false });
  } else if (((rain && !showersOnly) || snow || (kits.includes("hiking") && !desertHot && !showersOnly))) {
    each(C, "Packable waterproof shell", shellReason, 1, { essential: (rainEssential && rain) || (!uncertain && snow && skiTrip) });
  }
  if (snow || (lo !== null && lo <= 0 && rain)) each(C, snow ? "Insulated snow boots" : "Waterproof boots with grip", snow ? (skiTrip ? "Snow underfoot — insulated snow boots; dress warm" : "Snow expected — insulated snow boots, not an umbrella") : `${coldReason} · wet/snow conditions possible; verify locally`, 1, { essential: coldEssential || (!uncertain && snow) });
  each(H, "Toothbrush & toothpaste", "Daily essentials"); each(H, "Deodorant & personal care", "Adjust to your routine; travel sizes if useful", 1, {}, "adults");
  each(H, "Usual medicines / personal health supplies (if needed)", "Bring your own required supplies; check official transport/import rules. No medical advice or details needed", 1, { essential: true, bag: "personal", lastMinute: true }, "all");
  add(H, "Small first-aid / blister kit", members.length > 4 ? `Choose supplies appropriate to your needs · pack ${Math.max(1, Math.ceil(members.length / 8))} for a group of ${members.length}` : "Choose supplies appropriate to your needs", Math.max(1, Math.ceil(members.length / 8)), { bag: "personal" });
  if (hi !== null && hi >= 18 || kits.includes("hiking") || kits.includes("ski") || kits.includes("beach")) each(H, "Sunscreen & sunglasses", "Sun protection can matter even in cool weather; follow product guidance (check age suitability)", 1, {}, "all");
  const destName = plan.place?.name || input.destination || "";
  const destCC = plan.place?.countryCode || "";
  const interestText = `${input.interests || ""} ${input.purpose || ""} ${(input.presets || []).join(" ")} ${(input.activities || []).join(" ")}`;
  if (needsReefSafeSunscreen(interestText, destName, destCC) || /snorkel/i.test(interestText)) {
    each(H, "Reef-safe sunscreen", "Ocean and reef days — use a reef-safe formula; follow product guidance", 1, {}, "all");
  }
  if (needsMosquitoAdvice(destCC, destName)) {
    each(H, "Insect repellent", "Tropical places — follow product guidance (check age suitability)", 1, { lastMinute: true }, "all");
  }
  if (/snorkel/i.test(interestText)) {
    add(A, "Snorkel set (mask & snorkel)", "A named calm reef or bay is on this trip — a well-fitting set is nicer than a rental guess", 1);
  }

  if (lo !== null && lo <= 8) each(H, "Lip balm & moisturiser", coldReason);
  each(E, "Phone & charger", "Daily navigation and communication", 1, { essential: true, bag: "personal", lastMinute: true }, "adults");
  each(E, "Power bank (if needed)", driving ? "Useful on the road; keep it accessible" : "Verify carrier/security battery rules, ratings and permitted bag; assignment is not clearance", 1, { bag: "personal" }, "adults");
  if (!plan.trip?.domestic) {
    const rawCCs: string[] = (plan.legs?.length > 1 ? plan.legs.map((l: any) => l.place?.countryCode) : [plan.place?.countryCode]).filter((c: any): c is string => typeof c === "string" && !!c);
    const destCCs = [...new Set(rawCCs)];
    if (plugsMatchHome(plan.trip?.home?.countryCode, destCCs)) {
      add(E, SAME_PLUGS_LINE, "Your destination uses the same plug type as home");
    } else {
      const nAd = Math.max(1, Math.ceil(members.length / 3));
      add(E, "Plug adapter(s) & voltage check", `Check official socket information for all stops and your devices' voltage compatibility; adapters do not convert voltage · about 1 per 3 travelers = ${nAd}`, nAd);
    }
  }
  if (!driving) {
    add(X, "Neck pillow", "For the flight — especially a long one", 1, { bag: "personal" });
    each(X, "Headphones", "For the flight and quiet time", 1, { bag: "personal" }, "notInfant");
    // v1.20.16: each child already packs their own entertainment item (below), so the shared flight one would say the same thing twice.
    if (tripHasKids(input, members) && !members.some(m => memberKind(m) === "child")) add(X, "Kids' entertainment for the flight", "Books, downloaded shows or a small game — ask a grown-up about screen rules", 1, { bag: "personal" });
  }
  if (kits.includes("photography")) add(E, "Camera, battery & memory card", driving ? "Photography interest — keep spares from heat and view when parked" : "Photography interest — verify spare battery transport rules");
  if (kits.includes("business")) { each(C, "Business outfit", "Business plans — adjust to meetings and dress code", Math.min(3, cycle), {}, "adults"); each(E, "Laptop & charger", driving ? "Business plans; keep it out of sight when the car is parked" : "Business plans; check security and carrier rules", 1, { bag: "personal" }, "adults"); }
  if (kits.includes("celebration")) each(C, "Dressy outfit", "Celebration plans — check dress code");
  // Activities picker: extra kits (golf, dive, spa, …) plus weather/mode-aware items. Skip when tests pass activityKits: [].
  const activityIds0 = plan.input?.activities != null ? resolveActivities(plan.input) : Array.isArray(rawSettings?.activityKits) ? activitiesFromKits(rawSettings.activityKits) : resolveActivities(plan.input);
  const activityIds = (w?.stats || w?.days) ? activityIds0.filter(id => fitIds.has(id)) : activityIds0;
  const packWarm = hi != null && hi >= 18;
  for (const aid of activityIds) {
    const def = ACTIVITY_BY_ID[aid];
    if (!def) continue;
    for (const it of packingItemsForActivity(def, { driving, snow, warm: packWarm, cycle })) {
      // v1.20.16: each child already packs their own entertainment / comfort item, so skip the shared family-kit one.
      if (it.item === "Children's entertainment / comfort item" && members.some(m => memberKind(m) === "child")) continue;
      const opts: Partial<PackingItem> = {};
      if (it.essential != null) opts.essential = it.essential;
      if (it.bag) opts.bag = it.bag;
      if (it.lastMinute != null) opts.lastMinute = it.lastMinute;
      if (it.who === "shared") add(it.group, it.item, it.reason, it.qty ?? 1, opts);
      else each(it.group, it.item, it.reason, it.qty ?? 1, opts, (it.who || "notInfant") as Who);
    }
  }
  if (desertHot || (hi !== null && hi >= 32) || kits.includes("hiking")) {
    const people = Math.max(1, members.length);
    add(X, "Drinking water (~1 gallon per person per day)", `Hot or hiking days — about ${people} gallon${people === 1 ? "" : "s"} per day for this group; refill wherever drinking water is safe`, Math.max(1, people), { essential: true, bag: driving ? "car" : "day-bag" });
  }
  each(X, "Reusable water bottle", driving ? "Refill where drinking water is safe" : "Refill where drinking water is safe; empty before security if required");
  add(X, "Day bag / tote", "Daily essentials"); if (rain && !snow && !showersOnly) add(X, "Compact umbrella", `${basis} · handy for rain and drizzle in town; the shell still covers heavier weather${uncertaintyNote}`, 1);
  add(X, "Laundry / worn-clothes bag", settings.laundryEvery ? "Laundry planned — confirm facilities and drying time" : "Separate worn clothing; no washing facilities assumed");
  if (settings.laundryEvery) add(X, "Laundry supplies (if needed)", `Wash every ${settings.laundryEvery} days — arrange facilities; check product transport rules`);
  if (kits.includes("beach")) { each(A, "Swimwear", "Beach / swimming activity selected", Math.min(2, days)); each(A, "Beach towel / sarong", "Check whether accommodation provides one"); each(A, "Sandals", "Beach / swimming activity selected"); }
  if (kits.includes("hiking")) { each(A, "Hiking shoes / trail layers", "Hiking activity — choose gear for the actual route and check conditions"); each(A, "Daypack, trail snacks & water capacity", "Hiking activity — tailor water and supplies to the route, not a fixed universal amount"); add(A, "Offline trail map & headlamp", "Hiking activity — know your route and daylight limits"); }
  if (kits.includes("ski")) { each(A, "Ski jacket & pants", "Ski activity — weather-appropriate layers"); each(A, "Ski socks", "Ski activity — dry spare pairs", Math.min(3, cycle + 1)); each(A, "Goggles & helmet / rental booking", "Ski activity — confirm fit and rentals"); }
  if (kits.includes("kids")) { add(A, "Children's spare outfit, wipes & snacks", "Family plans — tailor to age and individual needs"); if (!members.some(m => memberKind(m) === "child")) add(A, "Children's entertainment / comfort item", "Family plans — transit and downtime"); }
  if (kits.includes("roadtrip")) { if (!driving) add(A, "Driving licence & rental documents", "Road-trip activity — check official licence/permit and insurance rules", 1, { bag: "personal", essential: true }); if (!driving) add(A, "Car charger / phone mount", "Road-trip activity — navigation"); }
  if (driving) {
    add(D, "Driving licence & vehicle documents", "Check official licence, insurance and any rental or permit rules", 1, { essential: true, bag: "personal" });
    add(E, "Car charger / phone mount", "Navigation and charging on the road", 1, { bag: "personal" });
    add(X, "Road snacks & drinking water", "Keep the car stocked between stops", 1, { bag: "cooler" });
    add(X, "Car emergency kit", "Jumper cables, warning triangle, basic tools, hi-vis — check local requirements", 1, { bag: "car" });
    if (members.some(m => memberKind(m) !== "adult")) add(A, "Car entertainment (playlists, games, chargers)", "For the journey; tailor to the children on this trip", 1, { bag: "day-bag" });
  }
  // Infant basics (editable defaults): no assumption about formula vs breastfeeding or medical needs.
  const infantDays = Math.min(days, 14);
  each(C, "Baby outfits / bodysuits (~2 a day)", `${clothingNote} · about two per day for ${infantDays} day(s) for changes; capped at 14 — adjust to your baby`, Math.min(14, infantDays * 2), {}, "infants");
  each(C, "Baby sleepwear / sleep sack", "Familiar sleep setup helps; check accommodation cot/crib", 2, {}, "infants");
  const diapersPerDay = 8;
  const flyingAbroad = !driving && plan.trip?.domestic === false;
  const remoteSupplies = isRemoteForSupplies(plan.place?.name || input.destination || "", plan.place?.countryCode || "");
  const diaperCarryOn = flyingAbroad && !remoteSupplies;
  const diaperQty = diaperCarryOn ? diapersPerDay * 2 : diapersPerDay * infantDays;
  const diaperItem = diaperCarryOn
    ? "Diapers / nappies (~2 days in your carry-on; buy the rest there)"
    : `Diapers / nappies (~${diapersPerDay} a day × ${infantDays} days ≈ ${diaperQty} diapers)`;
  const diaperReason = diaperCarryOn ? DIAPERS_FLYING_ABROAD : "Enough for travel days plus a buffer; buy more locally if available";
  each(H, diaperItem, diaperReason, diaperQty, { essential: true, lastMinute: true, grownUp: true, bag: diaperCarryOn ? "carry-on" : undefined }, "infants");
  const wipePacks = Math.max(1, Math.ceil(infantDays / 4));
  each(H, `Wipes, changing mat & diaper cream (~1 pack every 4 days × ${infantDays} days ≈ ${wipePacks} pack${wipePacks === 1 ? "" : "s"})`, "Changing basics for transit and outings", wipePacks, { essential: true, bag: "personal", grownUp: true }, "infants");
  each(H, "Feeding supplies (as you feed)", driving ? "Whatever this baby uses — e.g. bottles, pump, formula or food. Pack what you need between stops" : "Whatever this baby uses — e.g. bottles, pump, formula or food. Check carrier/security rules for liquids", 1, { essential: true, bag: "personal", lastMinute: true }, "infants");
  each(H, "Bibs & burp cloths", "Feeding and spills", 3, {}, "infants");
  each(X, "Baby carrier or travel stroller", driving ? "Check car-seat laws, boot space and local terrain; a carrier helps at stops" : "Check airline gate-check and local terrain", 1, {}, "infants");
  if ((kits.includes("beach") || /beach|swim|snorkel/i.test(`${input.interests || ""} ${(input.activities || []).join(" ")}`)) && members.some(m => memberKind(m) === "infant")) {
    each(A, "Swim diapers", "For pool and beach time with a baby", Math.min(14, infantDays * 2), {}, "infants");
    add(A, "Sun tent / shade for the baby", "A pop-up tent or beach umbrella keeps an infant out of direct sun", 1, { grownUp: true });
    each(A, "Baby rash guard", "Light sun protection in the water", 1, {}, "infants");
  }
  const themeParkTrip = /disney|universal|theme park|theme parks|legoland|seaworld|six flags|islands of adventure|magic kingdom|epcot/i.test(`${input.interests || ""} ${input.purpose || ""} ${(input.presets || []).join(" ")} ${(input.activities || []).join(" ")}`);
  const under5 = members.some(m => memberKind(m) !== "adult" && memberKind(m) !== "infant" && Number.isInteger(m.age) && (m.age as number) < 5);
  const toddlers = members.some(m => memberKind(m) !== "infant" && Number.isInteger(m.age) && (m.age as number) < 3);
  if (themeParkTrip && under5) {
    add(X, "Travel stroller (for little ones under 5)", "Theme-park days are a lot of walking — a stroller helps with naps and tired legs", 1, { grownUp: true });
  }
  if (toddlers) {
    add(C, "Toddler outfits (~2 a day)", "Little ones under 3 go through extra changes; about two outfits a day", Math.min(14, infantDays * 2));
  }

  each(X, "Comfort item / small toys", "Familiar items for transit and sleep", 1, { lastMinute: true }, "infants");
  each(X, "Entertainment / comfort item for transit", driving ? "Books, games or a favourite item; tailor to this child" : "For the flight and quiet time — books, downloaded shows or a small game; ask a grown-up about screen rules", 1, {}, "children");
  if (input.walkingTolerance === "low") each(X, "Usual mobility aids & accessibility notes", "Adjust to your own needs; verify route access, not medical advice", 1, {}, "all");
  if (input.walkingTolerance === "high") each(H, "Spare walking socks / foot care", "Longer outings selected — adjust to your needs");
  if (input.dietaryNeeds && input.dietaryNeeds !== "none") add(X, "Dietary translation card & backup snacks", "Confirm ingredients and cross-contact directly; not an allergy-safety guarantee");

  // Collapse near-duplicate licence/document rows (across groups) and a bare Headlamp when a trail-map headlamp exists.
  const hasTrailLamp = groups.some(g => g.items.some(i => /headlamp/i.test(i.item) && /trail map|offline/i.test(i.item)));
  const hasVehicleDocs = groups.some(g => g.items.some(i => /vehicle documents/i.test(i.item)));
  const seenLicence = new Set<string>();
  for (const g of groups) {
    g.items = g.items.filter(i => {
      if (hasTrailLamp && /^headlamp$/i.test(i.item.trim())) return false;
      if (hasVehicleDocs && /rental documents/i.test(i.item) && !/vehicle documents/i.test(i.item)) return false;
      const n = i.item.toLowerCase().replace(/licen[cs]e/g, "license");
      const a = /driving license.*documents|vehicle documents/.test(n) ? "licence-docs" : "";
      if (!a) return true;
      if (seenLicence.has(a)) return false;
      seenLicence.add(a);
      return true;
    });
  }
  // Sunscreen once: when reef-safe sunscreen is on the list, the general sun row is just sunglasses.
  if (groups.some(g => g.items.some(i => /^reef-safe sunscreen$/i.test(i.item)))) {
    for (const g of groups) for (const i of g.items) if (i.item === "Sunscreen & sunglasses") {
      const id = `suggest-${identity("Sunglasses")}--${i.owner}`;
      Object.assign(i, { item: "Sunglasses", id, suggestionId: id, reason: "Sunny days — sunscreen is the reef-safe one on this list" });
    }
  }
  // v1.20.14: swimwear once. A beach + surfing trip keeps one "Swimwear & rash guard" row (with the beach row's count).
  for (const m of members) {
    const all = groups.flatMap(g => g.items.map(i => ({ g, i }))).filter(x => x.i.owner === m.id);
    const plain = all.find(x => /^swimwear$/i.test(x.i.item.trim()));
    const rash = all.find(x => /^swimwear & rash guard$/i.test(x.i.item.trim()));
    if (!plain || !rash) continue;
    rash.i.quantity = quantity(Math.max(plain.i.quantity, rash.i.quantity));
    rash.i.reason = "Beach days and surfing — 2 sets so one can dry; the rash guard top helps with sun and board rub";
    rash.i.essential = rash.i.essential || plain.i.essential;
    plain.g.items = plain.g.items.filter(i => i !== plain.i);
  }
  for (let k = groups.length - 1; k >= 0; k--) if (!groups[k].items.length) groups.splice(k, 1);
  return { modelVersion: 2, settings: { ...settings, activityKits: kits, members: members.map(m => ({ ...m })) }, groups, dismissed: [], leaveAtHome: [] };
}
/** Explicit refresh: update unedited suggestions only, preserve checks/skips; never delete or resurrect removals. */
export function mergeSuggestions(current: PackingList, suggestions: PackingList): PackingList {
  const out = structuredClone(current), items = packingItems(out);
  for (const g of suggestions.groups) for (const next of g.items) {
    if (isDismissed(out, next)) continue;
    const found = items.find(i => i.suggestionId === next.suggestionId || (itemNames(i.item).includes(identity(next.item)) && (ownerOf(i) === ownerOf(next) || isLegacySuggestion(i) && itemNames(i.item).length > 1 && identity(i.item) !== identity(next.item))));
    if (found) { if (!found.edited && found.suggestionId) Object.assign(found, next, { id: found.id, checked: found.checked, skipped: found.skipped, stage: found.stage, owner: found.owner }); }
    else { let target = out.groups.find(x => x.group === g.group); if (!target) { target = { group: g.group, items: [] }; out.groups.push(target); } const copy = structuredClone(next); target.items.push(copy); items.push(copy); }
  }
  return out;
}
export function updatePackingItem(list: PackingList, id: string, patch: Partial<PackingItem>, readOnly = false): PackingList {
  const out = structuredClone(list); if (readOnly) return out;
  const i = packingItems(out).find(i => i.id === id); if (!i) return out;
  Object.assign(i, patch); if (patch.quantity !== undefined) i.quantity = quantity(patch.quantity);
  if (patch.stage !== undefined) { i.stage = patch.stage; i.checked = patch.stage === "packed"; }
  else if (patch.checked !== undefined) { i.checked = patch.checked; i.stage = patch.checked ? "packed" : (i.stage === "need-to-buy" ? "need-to-buy" : "ready"); }
  if (Object.keys(patch).some(k => !["checked", "skipped", "stage"].includes(k))) i.edited = true;
  return out;
}
/** One clone, many check/stage updates — used by Simple-mode group "mark all packed". Skipped items are left alone. */
export function updatePackingItems(list: PackingList, ids: string[], patch: Partial<PackingItem>, readOnly = false): PackingList {
  const out = structuredClone(list); if (readOnly) return out;
  const want = new Set(ids);
  for (const i of packingItems(out)) {
    if (!want.has(i.id) || i.skipped) continue;
    Object.assign(i, patch); if (patch.quantity !== undefined) i.quantity = quantity(patch.quantity);
    if (patch.stage !== undefined) { i.stage = patch.stage; i.checked = patch.stage === "packed"; }
    else if (patch.checked !== undefined) { i.checked = patch.checked; i.stage = patch.checked ? "packed" : (i.stage === "need-to-buy" ? "need-to-buy" : "ready"); }
    if (Object.keys(patch).some(k => !["checked", "skipped", "stage"].includes(k))) i.edited = true;
  }
  return out;
}
export function removePackingItem(list: PackingList, id: string, readOnly = false): PackingList {
  const out = structuredClone(list); if (readOnly) return out;
  for (const g of out.groups) { const index = g.items.findIndex(i => i.id === id); if (index < 0) continue;
    const [item] = g.items.splice(index, 1); out.lastRemoved = { group: g.group, index, item };
    for (const k of removalKeys(item)) if (!out.dismissed.includes(k)) out.dismissed.push(k); break;
  } return out;
}
export function undoPackingRemoval(list: PackingList): PackingList {
  const out = structuredClone(list), r = out.lastRemoved; if (!r) return out;
  if (!packingItems(out).some(i => i.id === r.item.id)) { let g = out.groups.find(g => g.group === r.group); if (!g) { g = { group: r.group, items: [] }; out.groups.push(g); } g.items.splice(Math.min(r.index, g.items.length), 0, r.item); }
  out.dismissed = out.dismissed.filter(id => !removalKeys(r.item).includes(id)); delete out.lastRemoved; return out;
}
export function addPackingItem(list: PackingList, group: string, item: PackingItem): PackingList {
  const out = structuredClone(list); if (packingItems(out).some(i => i.id === item.id)) return out;
  const copy = structuredClone(item);
  copy.owner ||= defaultOwner(copy.item);
  copy.stage ||= copy.checked ? "packed" : "ready";
  let g = out.groups.find(g => g.group === group); if (!g) { g = { group, items: [] }; out.groups.push(g); } g.items.push(copy); return out;
}
export function movePackingItem(list: PackingList, id: string, category: string): PackingList {
  const out = structuredClone(list), item = packingItems(out).find(i => i.id === id); if (!item) return out;
  for (const g of out.groups) g.items = g.items.filter(i => i.id !== id);
  item.edited = true;
  return addPackingItem(out, category, item);
}
export const TEMPLATE_KEY = "tripfill:packing-essentials:v1";
export function makeEssentials(list: PackingList) {
  return { version: 1, items: list.groups.flatMap(g => g.items.filter(i => i.essential && !i.skipped).map(i => ({ item: i.item, quantity: i.quantity, group: g.group, bag: i.bag, essential: true, lastMinute: i.lastMinute }))) };
}
export function parseEssentials(text: string): ReturnType<typeof makeEssentials> {
  if (text.length > 100000) throw new Error("Essentials template too large.");
  const t = JSON.parse(text);
  if (t?.version !== 1 || !Array.isArray(t.items) || t.items.length > 200 || t.items.some((i: any) => !i || typeof i.item !== "string" || !i.item.trim() || i.item.length > 300 || typeof i.group !== "string" || !i.group.trim() || i.group.length > 100 || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 999 || !BAGS.includes(i.bag) || i.essential !== true || typeof i.lastMinute !== "boolean")) throw new Error("Personal essentials could not be read. Save a new template to replace it.");
  return { version: 1, items: t.items.map((i: any) => ({ item: i.item, quantity: i.quantity, group: i.group, bag: i.bag, essential: true, lastMinute: i.lastMinute })) };
}
export function applyEssentials(list: PackingList, template: ReturnType<typeof makeEssentials>): PackingList {
  let out = structuredClone(list);
  const owner = out.settings.members[0]?.id || "traveler-1";
  for (const i of template.items) { const found = packingItems(out).find(x => identity(x.item) === identity(i.item));
    if (found) { found.essential = true; continue; }
    out = addPackingItem(out, i.group, { ...i, id: `personal-${identity(i.item)}`, reason: "Applied from your personal essentials", checked: false, skipped: false, edited: true, owner, stage: "ready" });
  } return out;
}

/** Simple-mode view model (v1.9.0). View-only: rows reference the real items; nothing is merged, copied or migrated.
 * Kids = items owned by travelers explicitly marked Child in settings, plus shared children's-kit suggestions.
 * Everything else (adult travelers, shared, unknown owners) is under Adults. Ages are never inferred from names. */
export interface SimpleRow { item: PackingItem; ownerName: string; shared: boolean }
const KIDS_KIT_IDS = ["children-s-spare-outfit-wipes-snacks", "children-s-entertainment-comfort-item"];
export function simpleLists(list: PackingList): { adults: SimpleRow[]; kids: SimpleRow[] | null } {
  const childIds = new Set(list.settings.members.filter(isChildMember).map(m => m.id));
  const adults: SimpleRow[] = [], kids: SimpleRow[] = [];
  for (const it of packingItems(list)) {
    const owner = ownerOf(it), shared = owner === SHARED;
    const kidsKit = shared && KIDS_KIT_IDS.some(k => it.suggestionId?.startsWith(`suggest-${k}--`));
    const row = { item: it, ownerName: shared ? "Shared" : ownerLabel(list, owner), shared };
    (childIds.has(owner) || kidsKit ? kids : adults).push(row);
  }
  return { adults, kids: childIds.size || kids.length ? kids : null };
}

export interface SimpleGroup { key: string; name: string; quantity: number | null; rows: SimpleRow[]; packed: number; total: number }
export type SimpleEntry = { kind: "group"; group: SimpleGroup } | { kind: "shared"; row: SimpleRow };
function finishGroup(g: SimpleGroup): SimpleGroup {
  const active = g.rows.filter(r => !r.item.skipped);
  const qtys = [...new Set(g.rows.map(r => r.item.quantity))];
  return { ...g, name: g.rows[0].item.item, quantity: qtys.length === 1 ? qtys[0] : null, packed: active.filter(r => r.item.checked).length, total: active.length };
}
/** Collapse identical personal items in a Simple-mode list (Adults or Kids). Shared rows stay ungrouped, in place. */
export function groupSimpleRows(rows: SimpleRow[]): { entries: SimpleEntry[]; groups: SimpleGroup[]; shared: SimpleRow[] } {
  const seen = new Map<string, SimpleGroup>(), entries: SimpleEntry[] = [];
  for (const r of rows) {
    if (r.shared) { entries.push({ kind: "shared", row: r }); continue; }
    if (r.item.skipped) {
      entries.push({ kind: "group", group: finishGroup({ key: r.item.id, name: r.item.item, quantity: r.item.quantity, rows: [r], packed: 0, total: 0 }) });
      continue;
    }
    const k = identity(r.item.item);
    const existing = seen.get(k);
    if (existing) existing.rows.push(r);
    else {
      const g: SimpleGroup = { key: k, name: r.item.item, quantity: r.item.quantity, rows: [r], packed: 0, total: 0 };
      seen.set(k, g);
      entries.push({ kind: "group", group: g });
    }
  }
  const finished = new Map([...seen.values()].map(g => [g.key, finishGroup(g)]));
  for (const e of entries) if (e.kind === "group") { const f = finished.get(e.group.key); if (f) e.group = f; }
  return { entries, groups: [...finished.values()], shared: entries.filter((e): e is { kind: "shared"; row: SimpleRow } => e.kind === "shared").map(e => e.row) };
}
export function simpleGroupLabel(g: SimpleGroup): string {
  const n = g.rows.length;
  const names = g.rows.map(r => r.ownerName).filter(Boolean);
  // Plain words for kids: "Tops — 8 each for Mom, Dad" or "Tops — 8 each for 5 people", never "8 × Tops · 5 people".
  const forWho = n <= 4 && names.length === n ? names.join(", ") : `${n} people`;
  if (n <= 1) return `${g.quantity ?? g.rows[0]?.item.quantity ?? 1} × ${g.name}`;
  if (g.quantity == null) return `${g.name} — for ${forWho}`;
  return `${g.name} — ${g.quantity} each for ${forWho}`;
}
export function shouldConfirmMarkAll(g: SimpleGroup): boolean {
  const people = new Set(g.rows.filter(r => !r.item.skipped).map(r => r.item.owner || r.ownerName));
  return people.size > 1;
}


/** Repair (v1.10.0): travelers who own no items at all — e.g. pre-1.8 lists whose rows all migrated to traveler-1,
 * or travelers added later — get their own personal suggestions. Shared items are never added here, nothing
 * existing is touched, and a traveler with any item or any removal on record is left alone, so it runs once. */
export function fillEmptyTravelers(list: PackingList, plan: any): PackingList {
  const items = packingItems(list);
  const empty = list.settings.members.filter(m => !items.some(i => ownerOf(i) === m.id) && ownerOf(list.lastRemoved?.item ?? { owner: SHARED }) !== m.id
    && !(list.dismissed || []).some(d => d.endsWith(`--${m.id}`) || d.startsWith(`${m.id}:`)));
  if (!empty.length || !plan?.input) return list;
  const ids = new Set(empty.map(m => m.id));
  return mergeSuggestions(list, { ...suggestPacking(plan, list.settings), groups: suggestPacking(plan, list.settings).groups.map(g => ({ ...g, items: g.items.filter(i => ids.has(ownerOf(i))) })).filter(g => g.items.length) });
}

/** Drop "Swimwear (if a water park)" when the itinerary never visits a water park. */
export function dropUnusedWaterParkSwimwear<T extends { groups?: { items: { item: string }[] }[] }>(list: T, days: { morning?: string; afternoon?: string; evening?: string; notes?: string }[] | undefined): T {
  if (!list?.groups || itineraryHasWaterPark(days || [])) return list;
  return { ...list, groups: list.groups.map(g => ({ ...g, items: g.items.filter(i => !/swimwear \(if a water park\)/i.test(i.item)) })).filter(g => g.items.length) };
}

export const SIMPLE_MUST_PACK_LIMIT = 25;

export function itemCategory(list: PackingList, id: string): string {
  return list.groups.find(g => g.items.some(i => i.id === id))?.group || "Other";
}

/** Simple-mode My stuff: essentials first, grouped by category. */
/** v1.20.14: how many rows Simple mode shows ("Toothbrush — 1 each for 5 people" is one thing). */
export function simpleThingsCount(list: PackingList): number {
  return simpleMustPackGroups(list).reduce((n, g) => n + g.entries.length, 0);
}
/** v1.20.14: the full list counts each person's things one by one; say so, and give the Simple-mode number too. */
export function fullListCountNote(total: number, things: number): string {
  if (!total || things >= total) return "";
  return `This full list counts each person's things one by one (5 toothbrushes count as 5). Simple mode puts the same things together, so it shows ${things} things.`;
}
export function simpleMustPackGroups(list: PackingList): { group: string; entries: SimpleEntry[]; rows: SimpleRow[] }[] {
  const { adults, kids } = simpleLists(list);
  const rows = [...adults, ...(kids || [])].filter(r => !r.item.skipped);
  const ordered = [...rows.filter(r => r.item.essential), ...rows.filter(r => !r.item.essential)];
  const catOrder = list.groups.map(g => g.group);
  const byCat = new Map<string, SimpleRow[]>();
  for (const r of ordered) {
    const c = itemCategory(list, r.item.id);
    const arr = byCat.get(c) || [];
    arr.push(r);
    byCat.set(c, arr);
  }
  const cats = [...byCat.keys()].sort((a, b) => {
    const ae = (byCat.get(a) || []).some(r => r.item.essential) ? 0 : 1;
    const be = (byCat.get(b) || []).some(r => r.item.essential) ? 0 : 1;
    if (ae !== be) return ae - be;
    const ia = catOrder.indexOf(a), ib = catOrder.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return cats.map(group => {
    const grouped = groupSimpleRows(byCat.get(group) || []);
    return { group, entries: grouped.entries, rows: byCat.get(group) || [] };
  });
}

