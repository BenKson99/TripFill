const MAJOR_PARK = /\b(epcot|magic kingdom|animal kingdom|hollywood studios|islands of adventure|universal studios|universal orlando|disneyland|disney\s*world|disney'?s?\s+(?:hollywood|animal|magic|california|typhoon|blizzard)|seaworld|busch gardens|legoland|six flags|cedar point|knott'?s|hersheypark|theme park|amusement park|water park|wet\s*['’]?n['’]?\s*wild|aquatica|volcano bay|typhoon lagoon|blizzard beach|discovery cove|funway|safari park)\b/i;

const BRANDS: { id: string; test: RegExp; name: RegExp }[] = [
  { id: "disney", test: /\bdisney/i, name: /\b(disney|epcot|magic kingdom|animal kingdom|hollywood studios|typhoon lagoon|blizzard beach|disney\s*springs)\b/i },
  { id: "universal", test: /\buniversal\b/i, name: /\b(universal|islands of adventure|volcano bay|epic universe)\b/i },
  { id: "seaworld", test: /\bsea\s*world\b/i, name: /\b(seaworld|discovery cove|aquatica)\b/i },
  { id: "legoland", test: /\blegoland\b/i, name: /\blegoland\b/i },
];

export function isMajorAttraction(h: { name?: string; type?: string; description?: string } | string): boolean {
  const blob = typeof h === "string" ? h : `${h.name || ""} ${h.type || ""} ${h.description || ""}`;
  return MAJOR_PARK.test(blob);
}

const FULL_OR_HALF_DAY = /warner\s*bros|studio tour|wizarding world|legoland|windsor castle|theme park|amusement park|water park|universal studios|magic kingdom|epcot|animal kingdom|hollywood studios|disneyland|disney\s*world|seaworld|busch gardens|islands of adventure|volcano bay|aquatica|safari park|chich[eé]n\s*itz[aá]|tulum archaeological/i;
const BIG_SIGHT = /tower of london|buckingham palace|kensington palace|palace of whitehall|british museum|natural history museum|science museum|victoria and albert|\bv&a\b|national gallery|tate modern|tate britain|westminster abbey|st paul'?s cathedral|madame tussauds|london eye|the shard|colosseum|eiffel|louvre|notre-?dame|statue of liberty|met(?:ropolitan)? museum|smithsonian|\bcastles?\b|\bpalaces?\b|cathedral|acropolis/i;
const LIGHT_ACTIVITY = /platform\s*9|double-?decker|hop-?on hop-?off|playground|play park|hyde park|st\.? james'?s? park|green park|regent'?s park|kensington gardens|short (?:rim |easy )?walk|rim trail|easy walk|market|ice cream|picnic|hotel pool|quiet rest|rest in the shade|set up at (?:your )?camp|sunset at|tower bridge|garden walk|nature trail|boardwalk|tide pools?|paved/i;
const REST_SLOT = /hotel pool|quiet rest|indoor rest|rest in the shade|long lunch|downtime|check in & rest|keep today light|pool time|nap and pool|shady picnic|slow afternoon at the hotel|quiet sit-down/i;

export function slotText(text?: string): string {
  return (text || "").replace(/^[\s\W]*(?:then\s+)?/i, "").trim();
}

export function isFullOrHalfDayAttraction(text?: string): boolean {
  const t = slotText(text);
  return !!t && (FULL_OR_HALF_DAY.test(t) || isMajorAttraction(t));
}

export function isBigSight(text?: string): boolean {
  const t = slotText(text);
  if (!t) return false;
  if (isFullOrHalfDayAttraction(t)) return true;
  if (LIGHT_ACTIVITY.test(t) && !BIG_SIGHT.test(t)) return false;
  return BIG_SIGHT.test(t);
}

export function isLightActivity(text?: string): boolean {
  const t = slotText(text);
  if (!t) return false;
  if (isFullOrHalfDayAttraction(t)) return false;
  if (isBigSight(t) && !LIGHT_ACTIVITY.test(t)) return false;
  return LIGHT_ACTIVITY.test(t) || REST_SLOT.test(t);
}

export function isRestSlot(text?: string): boolean {
  return REST_SLOT.test(slotText(text));
}

const NAMED_SIGHT = /\b(museum|manor|gallery|castle|palace|cathedral|zoo|aquarium|studio tour|tower of london)\b/i;

/** A named attraction that counts toward the under-8 daily cap, including lesser-known museums. */
export function isNamedSight(text?: string): boolean {
  const t = slotText(text);
  if (!t || isRestSlot(t) || isLightActivity(t)) return false;
  return isBigSight(t) || isFullOrHalfDayAttraction(t) || NAMED_SIGHT.test(t);
}

export function splitAddOns(text?: string): string[] {
  return (text || "").split(/\s*;\s*then\s+|\s*→\s*/i).map(s => s.trim()).filter(Boolean);
}

export function joinAddOns(parts: string[]): string {
  const clean = parts.map(s => s.trim()).filter(Boolean);
  if (!clean.length) return "";
  return clean.slice(1).reduce((s, p) => `${s}; then ${p}`, clean[0]);
}

export const HIGH_ALT_FT = 6500;

export function elevationFeet(elevationM?: number | null): number | undefined {
  if (elevationM == null || !Number.isFinite(elevationM)) return;
  return elevationM * 3.28084;
}

export function altitudeNote(elevationM?: number | null): string | undefined {
  const ft = elevationFeet(elevationM);
  if (ft == null || ft < HIGH_ALT_FT) return;
  const rounded = Math.max(HIGH_ALT_FT, Math.round(ft / 500) * 500);
  return `You're up high (~${rounded.toLocaleString("en-US")} ft) — drink extra water and take it slow the first day`;
}

export function interestBrands(interests = ""): string[] {
  return BRANDS.filter(b => b.test.test(interests)).map(b => b.id);
}

export function matchesBrand(name: string, brand: string): boolean {
  const b = BRANDS.find(x => x.id === brand);
  return !!b && b.name.test(name);
}

/** True when this is a competitor park and at least one preferred-brand park is still unused. */
export function isCompetitorPark(name: string, interests: string, unusedPreferred: { name: string }[]): boolean {
  const brands = interestBrands(interests);
  if (!brands.length || !isMajorAttraction(name)) return false;
  if (brands.some(b => matchesBrand(name, b))) return false;
  return unusedPreferred.some(h => brands.some(b => matchesBrand(h.name, b)));
}

function looksLikeChild(m: any): boolean {
  return !!m && (m.child === true || m.profile === "girl" || m.profile === "boy" || m.profile === "infant");
}

export function tripHasKids(input?: any, members?: any[]): boolean {
  const list = members || input?.members || [];
  if (Array.isArray(list) && list.some(looksLikeChild)) return true;
  if ((input?.presets || []).includes("kids")) return true;
  if ((input?.activities || []).includes("family")) return true;
  if (/^family$/i.test(input?.purpose || "")) return true;
  if (Array.isArray(list) && list.some(m => Number.isFinite(m?.age) && m.age <= 17)) return true;
  return false;
}

/** Ages of travelers who look like children. */
export function childAges(input?: any, members?: any[]): number[] {
  const list = members || input?.members || [];
  return (Array.isArray(list) ? list : []).filter(looksLikeChild).map(m => Number(m.age)).filter(n => Number.isFinite(n) && n >= 0);
}

export function hasChildUnder(maxAge: number, input?: any, members?: any[]): boolean {
  const list = members || input?.members || [];
  if (Array.isArray(list) && list.some(m => m?.profile === "infant") && maxAge > 1) return true;
  return childAges(input, members).some(a => a < maxAge);
}

export const HOT_HIKE_C = 32.2; // 90°F

export function isHotDay(d?: { tmax?: number | null } | null, threshold = HOT_HIKE_C): boolean {
  return d != null && Number.isFinite(d.tmax) && (d.tmax as number) >= threshold;
}

export function isCanyonOrCliff(dest?: { name?: string; type?: string } | string): boolean {
  const t = typeof dest === "string" ? dest : `${dest?.name || ""} ${dest?.type || ""}`;
  return /canyon|cliff|gorge|rim|overlook|precipice/i.test(t);
}

export function isNatureDestination(dest?: { name?: string; type?: string; featureCode?: string } | string): boolean {
  const t = typeof dest === "string" ? dest : `${dest?.name || ""} ${dest?.type || ""} ${dest?.featureCode || ""}`;
  return /national park|nature|forest|wilderness|reserve|monument|canyon|cape|reef|safari|wildlife|state park|^PRK$|recreation area/i.test(t);
}

export const HEAT_HIKE_NOTE = "Hot! Walk early or late, rest in shade midday, bring lots of water";
export const CLIFF_NOTE = "Stay behind railings and hold little hands near the edge";
export const EASY_RIM_WALK = "🥾 Short rim or easy walk — keep it short, go early or late";
export const EASY_RIM_AFTERNOON = "Rest in the shade midday; another short easy walk if it's cooler";

export function shouldEaseHikes(input: any, weather?: { days?: { tmax?: number | null }[]; stats?: { avgHigh?: number } }): boolean {
  if (hasChildUnder(6, input)) return true;
  if ((weather?.stats?.avgHigh ?? 0) >= HOT_HIKE_C) return true;
  return (weather?.days || []).some(d => isHotDay(d));
}

export function softenHikesForKidsAndHeat<T extends { date?: string; morning: string; afternoon: string; notes?: string }>(
  days: T[],
  input: any,
  weather?: { days?: { date?: string; tmax?: number | null }[]; stats?: { avgHigh?: number } },
  destName?: string,
): T[] {
  if (!days?.length) return days;
  const ease = shouldEaseHikes(input, weather);
  const canyon = isCanyonOrCliff(destName || input?.destination);
  for (const d of days) {
    const wx = (weather?.days || []).find(x => x.date && d.date && x.date === d.date);
    const hot = isHotDay(wx) || (weather?.stats?.avgHigh ?? 0) >= HOT_HIKE_C;
    if (ease) {
      if (/Day hike|Hike continues/i.test(d.morning || "")) d.morning = EASY_RIM_WALK;
      if (/Day hike|Hike continues/i.test(d.afternoon || "")) d.afternoon = EASY_RIM_AFTERNOON;
    }
    const extra: string[] = [];
    if (hot || (ease && /rim or easy walk|hike|trail|canyon/i.test(`${d.morning} ${d.afternoon}`))) extra.push(HEAT_HIKE_NOTE);
    if (canyon) extra.push(CLIFF_NOTE);
    for (const n of extra) {
      if (n && !(d.notes || "").includes(n)) d.notes = [d.notes, n].filter(Boolean).join(" · ");
    }
  }
  return days;
}

export function sunsetViewpointLine(highlights: { name?: string; type?: string; description?: string }[] = []): string {
  const scored = highlights.map(h => {
    const name = h.name || "";
    const blob = `${name} ${h.type || ""} ${h.description || ""}`;
    if (!/viewpoint|overlook|lookout|sunset|rim point|mather point|yavapai|hopi point|desert view/i.test(blob)) return { h, s: -1 };
    let s = 0;
    if (/\b(point|overlook|lookout)\b/i.test(name)) s += 6;
    if (/\bviewpoint\b/i.test(h.type || "")) s += 4;
    if (/mather point|hopi point|yavapai point|desert view/i.test(name)) s += 4;
    if (/sunset/i.test(blob)) s += 2;
    if (/museum|visitor|studio|geology/i.test(blob) && !/\b(point|overlook|lookout)\b/i.test(name)) s -= 8;
    return { h, s };
  }).filter(x => x.s >= 0).sort((a, b) => b.s - a.s);
  const v = scored[0]?.h;
  return v?.name ? `Sunset at ${v.name}` : "Sunset at a viewpoint";
}

export function isUsThanksgiving(iso: string): boolean {
  const [y, m, d] = iso.split("-").map(Number);
  if (m !== 11 || !y || !d) return false;
  // Fourth Thursday in November.
  const first = new Date(Date.UTC(y, 10, 1));
  const firstThu = 1 + ((11 - first.getUTCDay()) % 7);
  return d === firstThu + 21;
}

export function holidayNote(iso: string, countryCode?: string): string | undefined {
  const [, mo, d] = (iso || "").split("-").map(Number);
  if ((mo === 12 && (d === 24 || d === 25 || d === 31)) || (mo === 1 && d === 1)) {
    return "Holiday — some places close or get busy, so a grown-up checks times and books ahead";
  }
  const cc = (countryCode || "").toUpperCase();
  if ((cc === "US" || cc === "UM" || !cc) && isUsThanksgiving(iso)) {
    return "Holiday — some places close or get busy, so a grown-up checks times and books ahead";
  }
  return undefined;
}

const GROWN_UP_PACKING = /passport|photo id|licence|license|vehicle documents|insurance|bookings? & tickets|house keys|medicines?|medication|health supplies|feeding supplies|cash|payment card|thermostat|car emergency|driving|plug adapter|voltage/i;
const GROWN_UP_TASKS = /passport|visa|entry rules|insurance|bank|card issuer|roaming|esim|car:|tyres|tires|fluids|papers|parking|tolls|hold mail|thermostat|lock up|plant & pet|empty the fridge|bookings?|documents|medicines?|feeding|photo id|online check-in|plug adapter|voltage|grown-up task|check voltage|confirm id|forecast|packing list|trail conditions|hut reservations|finalize packing|finalise packing/i;

export function isGrownUpPackingItem(name: string): boolean {
  return GROWN_UP_PACKING.test(name || "");
}

export function isGrownUpTask(task: string): boolean {
  return GROWN_UP_TASKS.test(task || "");
}

export const GROWN_UP_LABEL = "🧑 Grown-up task";

export function farDayTrip(h: { dayTrip?: boolean; driveMin?: number; distanceKm?: number } | null | undefined): boolean {
  if (!h) return false;
  if (h.driveMin != null) return h.driveMin > 60;
  if (h.distanceKm != null) return h.distanceKm > 40;
  return !!h.dayTrip;
}

export const KIDS_DRIVE_DAY = "Drive day: break every 2 hours; check in & rest";

/** Split a long overnight drive into two legs, rounding so the first is the shorter whole hour. */
export function overnightDriveHours(driveMin: number): { firstH: number; secondH: number } {
  const total = Math.max(1, Number(driveMin) / 60);
  const firstH = Math.max(1, Math.floor(total / 2));
  const secondH = Math.max(1, Math.round(total - firstH));
  return { firstH, secondH };
}
export function overnightStopName(stop?: string | null): string {
  const s = (stop || "").trim();
  return s && s !== "a town around the midpoint" ? s : "a midpoint town";
}
export function overnightDay1Morning(stop: string | null | undefined, driveMin: number): string {
  const { firstH } = overnightDriveHours(driveMin);
  return `Drive day — about ${firstH} h to ${overnightStopName(stop)}; overnight there`;
}
export function overnightDay2Morning(driveMin: number): string {
  const { secondH } = overnightDriveHours(driveMin);
  return `Finish the drive (~${secondH} h) and check in`;
}
/** Arrive/depart days, long drive days, and the morning after an overnight midpoint. */
export function isTravelOrLeaveDay(d: { label?: string; morning?: string } | string): boolean {
  const text = typeof d === "string" ? d : `${d.label || ""} ${d.morning || ""}`;
  return /Arrive|Depart|Finish the drive|Drive day|Fly overnight|you fly tonight|land the next morning|You land this morning|Get outside in daylight/i.test(text);
}

/** Eastbound long-haul overnight flight: 6h+ in the air and the destination is 4h or more ahead. */
export function isOvernightFlight(opts: { travelMode?: string; domestic?: boolean; flightHours?: number | null; tzDiffHours?: number | null } = {}): boolean {
  if ((opts.travelMode || "flying") !== "flying" || opts.domestic) return false;
  return (opts.flightHours || 0) >= 6 && (opts.tzDiffHours || 0) >= 4;
}

export function jetLagNote(placeName: string | undefined, tzDiffHours: number | null | undefined): string | undefined {
  if (tzDiffHours == null || Math.abs(tzDiffHours) < 4) return undefined;
  const abs = Math.abs(tzDiffHours);
  const n = Number.isInteger(abs) ? String(abs) : abs.toFixed(1).replace(/\.0$/, "");
  const name = (placeName || "Your destination").trim() || "Your destination";
  const ahead = tzDiffHours > 0;
  return `${name} is ${n} hours ${ahead ? "ahead of" : "behind"} home — your body will want to sleep at the wrong times for a day or two. ${ahead ? `Go to bed at ${name} bedtime, even if you're not sleepy,` : `Try to stay up until ${name} bedtime,`} and get outside in daylight in the morning.`;
}

/** Day 1 of an eastbound overnight flight: say plainly when you leave and when you land. */
/** Order a kid can follow: still home in the morning → airport in the afternoon → on the plane at night. */
export const OVERNIGHT_FLY_DAY1 = "Pack and get ready at home — you fly tonight";
export const OVERNIGHT_FLY_DAY1_AFTERNOON = "Go to the airport (overnight flights usually leave in the late afternoon or evening)";
export function overnightFlyEvening(destName?: string): string {
  const name = (destName || "").split(",")[0].trim();
  return `On the plane — try to sleep. You land${name ? ` in ${name}` : ""} tomorrow morning, ${name ? `${name} time` : "local time"}`;
}
export const OVERNIGHT_FLY_DAY2 = "You land this morning — get outside in daylight, early bedtime tonight";


/** v1.20.19: no icon — the swimmer emoji reads as waves/beach, and this line is a rest break, not a beach. */
export const KIDS_POOL_REST = "Hotel pool or a quiet rest at the hotel";
export const KIDS_CITY_REST = "Quiet rest at the hotel or a nearby park/playground";
/** v1.20.15: say where and what, so a kid can follow it without asking. Starts with "Shady picnic in a park" for older matchers. */
export const SHADY_PICNIC = "Shady picnic in a park near your stay — pick up sandwiches and fruit on the way and sit under a tree";
/** v1.20.34: was a bare "Pool time" — now says what you do there, in the same "hotel pool … rest" shape as KIDS_POOL_REST. */
export const POOL_SWIM_REST = "Swim in the hotel pool, then a quiet rest";
export const WARM_REST_LINES = [
  KIDS_POOL_REST,
  POOL_SWIM_REST,
  "Nap and pool break",
  SHADY_PICNIC,
];
/** Theme-park days keep a pool or hotel rest (v1.18.2 rule), so they rotate only these. */
export const PARK_DAY_REST_LINES = [KIDS_POOL_REST, "Pool time back at the hotel", "Nap and pool break"];
export const CITY_REST_LINES = [
  KIDS_CITY_REST,
  "A quiet sit-down in a nearby park",
  "Nap and a slow afternoon at the hotel",
  SHADY_PICNIC,
];

const WARM_RESORT_DEST = /orlando|canc[uú]n|riviera maya|playa del carmen|\btulum\b|honolulu|waikiki|oahu|oʻahu|maui|kauai|kauaʻi|hawaii|hawai[iʻ]i|miami|fort lauderdale|tampa|clearwater|key west|florida|caribbean|punta cana|cabo(?:\s+san\s+lucas)?|puerto vallarta|jamaica|bahamas|nassau|aruba|phuket|bali|ko olina|san juan|puerto rico|costa rica|guam/i;

/** Warm beach or resort destinations where a hotel pool is a natural afternoon rest. */
export function isWarmResortDestination(dest?: string): boolean {
  return WARM_RESORT_DEST.test(dest || "");
}

/** Pool rest in warm/resort places; a park or hotel sit-down in cool or city destinations. Callers that omit a destination keep the historic pool rest. */
export function restLinesFor(dest?: string): string[] {
  if (!(dest || "").trim()) return WARM_REST_LINES;
  return isWarmResortDestination(dest) ? WARM_REST_LINES : CITY_REST_LINES;
}

export function nextKidsRestAfternoon(dest?: string, used?: Set<string>): string {
  const lines = restLinesFor(dest);
  const pick = lines.find(l => !used?.has(l.toLowerCase())) || lines[(used?.size || 0) % lines.length];
  used?.add(pick.toLowerCase());
  return pick;
}

export function kidsRestAfternoon(dest?: string): string {
  return restLinesFor(dest)[0];
}

export function varyRestAfternoons<T extends { morning?: string; afternoon?: string }>(days: T[], dest = ""): T[] {
  const used = new Set<string>();
  // "Pool time" (before v1.20.34) still counts, so any leftover bare line is re-picked from today's clearer list.
  const standard = new Set([...WARM_REST_LINES, ...CITY_REST_LINES, ...PARK_DAY_REST_LINES, "Pool time"].map(l => l.toLowerCase()));
  const warm = isWarmResortDestination(dest) || !(dest || "").trim();
  for (const d of days) {
    const parts = splitAddOns(d.afternoon);
    if (!parts.some(p => standard.has(p.toLowerCase()))) continue;
    const park = warm && isMajorAttraction(d.morning || "");
    d.afternoon = joinAddOns(parts.map(p => {
      if (!standard.has(p.toLowerCase())) return p;
      if (!park) return nextKidsRestAfternoon(dest, used);
      const pick = PARK_DAY_REST_LINES.find(l => !used.has(l.toLowerCase())) || KIDS_POOL_REST;
      used.add(pick.toLowerCase());
      return pick;
    }));
  }
  return days;
}

export function isBeachSlot(text?: string): boolean {
  return /🏖|beach|playa|snorkel|waik[iī]k[iī]|kailua|ko olina|ala moana|hanauma/i.test(slotText(text));
}

export function isIndoorMuseumSlot(text?: string): boolean {
  const t = slotText(text);
  if (!t || isRestSlot(t) || isBeachSlot(t)) return false;
  return /\b(museum|gallery|art institute|tussauds)\b/i.test(t);
}

/** One beach per day: a second beach moves to a beach-free day (its own slot), otherwise it becomes a rest. */
export function polishBeachDays<T extends { morning?: string; afternoon?: string; label?: string }>(days: T[], dest = "", isTravel?: (d: T) => boolean): T[] {
  const mid = days.filter(d => !isTravel?.(d) && !isTravelOrLeaveDay(d));
  const hasBeach = (d: T) => isBeachSlot(d.morning) || splitAddOns(d.afternoon).some(isBeachSlot);
  for (const d of mid) {
    if (!isBeachSlot(d.morning)) continue;
    const parts = splitAddOns(d.afternoon);
    const extra = parts.filter(isBeachSlot);
    if (!extra.length) continue;
    const keep = parts.filter(p => !isBeachSlot(p));
    for (const beach of extra) {
      const host = mid.find(x => x !== d && !hasBeach(x) && !/pearl harbor —/i.test(x.morning || "") && !isFullOrHalfDayAttraction(x.morning)
        && (isRestSlot(x.afternoon) || !x.afternoon || (!isNamedSight(x.afternoon) && !isLightActivity(x.afternoon))))
        || mid.find(x => x !== d && !hasBeach(x) && !/pearl harbor —/i.test(x.morning || "") && !isFullOrHalfDayAttraction(x.morning) && !isMajorAttraction(x.afternoon || ""));
      if (host) host.afternoon = beach;
    }
    d.afternoon = keep.length ? joinAddOns(keep) : kidsRestAfternoon(dest);
  }
  return days;
}

/** Put a luau evening on a lighter day (not a two-beach or Pearl Harbor day) when one exists. */
export function placeLuauOnLightDay<T extends { morning?: string; afternoon?: string; evening?: string; label?: string }>(
  days: T[],
  isTravel?: (d: T) => boolean,
): T[] {
  const host = days.find(d => /luau|l[ūu]ʻ?au/i.test(d.evening || "") && !isTravel?.(d));
  if (!host) return days;
  const heavy = isFullOrHalfDayAttraction(host.morning) || isBeachSlot(host.morning) && isBeachSlot(host.afternoon) || /pearl harbor|uss arizona/i.test(host.morning || "");
  if (!heavy) return days;
  const mid = days.filter(d => d !== host && !isTravel?.(d));
  const lighter = mid.find(d => !/luau/i.test(d.evening || "") && !isFullOrHalfDayAttraction(d.morning) && !(isBeachSlot(d.morning) && isBeachSlot(d.afternoon)) && (!d.evening || /dinner/i.test(d.evening || "")))
    || mid.find(d => !/luau/i.test(d.evening || "") && (!d.evening || /dinner/i.test(d.evening || "")));
  if (!lighter) return days;
  const swap = lighter.evening;
  lighter.evening = host.evening;
  host.evening = swap && !/luau/i.test(swap) ? swap : "Early dinner near your stay";
  return days;
}

/** A luau is dinner and a show: never stack a second dinner on the same evening. */
export const LUAU_DINNER_NOTE = "dinner and a show";
/** A named dinner line ("Early dinner: Bangkok Chef (Thai food)"), not a generic one. */
const NAMED_DINNER = /^(?:early |relaxed )?dinner(?: nearby)?:\s*\S/i;
/** A generic dinner line that a real named place can replace. */
const GENERIC_DINNER = /^(?:casual family dinner near your stay|food court dinner|food trucks or a food court|kids pick dinner tonight|noodles, tacos or pizza|try a local dish at a food market|dinner at the local market or food hall|easy dinner at your hotel or rental|dinner near your stay — your pick|early dinner near your stay|relaxed dinner near your stay)/i;
export function luauIsDinner<T extends { evening?: string }>(days: T[]): T[] {
  for (const d of days) {
    const ev = d.evening || "";
    if (!/luau|l[ūu]ʻ?au/i.test(ev)) continue;
    const parts = ev.split(/\s*;\s*/).filter(Boolean);
    const luau = parts.find(p => /luau|l[ūu]ʻ?au/i.test(p)) || ev;
    const others = parts.filter(p => p !== luau && !/dinner|eat|food/i.test(p));
    const main = /dinner/i.test(luau) ? luau : `${luau} — ${LUAU_DINNER_NOTE}`;
    d.evening = [main, ...others].join("; ");
    // v1.20.12: a real restaurant the luau pushed out moves to a later generic-dinner night instead of being lost.
    const named = parts.filter(p => p !== luau && NAMED_DINNER.test(p));
    for (const n of named) {
      const at = days.indexOf(d);
      // Prefer replacing a vaguer line; the single "Casual family dinner" line is allowed once, so it goes last.
      const order = [...days.slice(at + 1), ...days.slice(0, at)].filter(o => GENERIC_DINNER.test(o.evening || ""));
      const host = order.find(o => !/^casual family dinner/i.test(o.evening || "")) || order[0];
      if (host) host.evening = n;
    }
  }
  return days;
}

/** A full or long hike morning — not a short crater walk, beach, or surf lesson that merely mentions "hike". */
export function isLongHikeMorning(text?: string): boolean {
  const t = text || "";
  if (!t) return false;
  if (/surf lesson|luau|beach|museum|memorial|snorkel/i.test(t) && !/day hike|long hike|hike continues/i.test(t)) return false;
  if (/short rim|easy walk|short hike/i.test(t) && !/day hike|long hike/i.test(t)) return false;
  return /🥾\s*Day hike|Day hike \(start early|Hike continues|full-?day hike|long hike|\btrekking\b|\bbackpacking\b/i.test(t);
}

/** Drop "Hike continues" afternoons when the morning is not actually a long hike. */
export function stripOrphanHikeContinues<T extends { morning?: string; afternoon?: string }>(days: T[], dest?: string): T[] {
  const cont = /^(?:🥾\s*)?Hike continues — back by late afternoon(?:\s*;\s*then\s+)?/i;
  for (const d of days) {
    if (!/Hike continues/i.test(d.afternoon || "")) continue;
    if (isLongHikeMorning(d.morning)) continue;
    const rest = (d.afternoon || "").replace(cont, "").replace(/^;\s*then\s+/i, "").trim();
    d.afternoon = rest || kidsRestAfternoon(dest);
  }
  return days;
}

function stripAlsoNearbyMajor(text: string): string {
  return (text || "").replace(/\s*Also nearby: [\s\S]*$/i, "").trim();
}

export const ONE_OUTING_PACE_NOTE = "with kids — one sight in the morning, then rest";
export const TWO_OUTINGS_PACE_NOTE = "with kids — a busy day with two stops, so take a snack and rest break in between";

function kidPaceNote(d: { morning: string; afternoon: string }): string {
  const parts = splitAddOns(d.afternoon);
  const lightAfternoon = !d.afternoon || isRestSlot(d.afternoon) || (parts.length <= 1 && isLightActivity(d.afternoon));
  if (isFullOrHalfDayAttraction(d.morning) && isRestSlot(d.afternoon)) return "with kids — one main attraction per day";
  if (isFullOrHalfDayAttraction(d.morning) && lightAfternoon) return "with kids — a half-day outing and a light afternoon";
  if (isBigSight(d.morning) && isRestSlot(d.afternoon)) return "with kids — one main attraction per day";
  if (isBigSight(d.morning) && lightAfternoon) return "with kids — one main attraction and a short add-on";
  if (isBigSight(d.morning) && !isBigSight(d.afternoon)) return "with kids — a big sight and something lighter in the afternoon";
  if (d.morning && isRestSlot(d.afternoon)) return ONE_OUTING_PACE_NOTE;
  // Two real outings (a hike, then an aquarium) is not a light day — say so and plan a break.
  const outing = (t?: string) => !!slotText(t) && !isRestSlot(t) && !isLightActivity(t) && !/easy walk|free morning|long lunch|explore a market/i.test(t || "");
  if (outing(d.morning) && outing(d.afternoon)) return TWO_OUTINGS_PACE_NOTE;
  return "with kids — keep the day light";
}

function replaceKidNote(notes: string | undefined, line: string): string {
  const cleaned = (notes || "").replace(/\s*·\s*with kids — [^·]+/g, "").replace(/^with kids — [^·]+(?:\s*·\s*)?/i, "").trim();
  return cleaned ? `${cleaned} · ${line}` : line;
}

function outdoorLightFrom(highlights: { name?: string; type?: string; description?: string; setting?: string }[], used: Set<string>): string | undefined {
  const hit = highlights.find(h => {
    if (!h.name || used.has(h.name.toLowerCase())) return false;
    const blob = `${h.name} ${h.type || ""} ${h.description || ""}`;
    return /playground|play park|\bpark\b|garden|green|meadow|boardwalk|paved|viewpoint|rim trail/i.test(blob) && !/national park$|bar|nightclub/i.test(blob);
  });
  return hit?.name;
}

/** Pace family days: one full/half-day outing plus rest or a single light add-on; spread extras. */
export function paceItineraryForKids<T extends { morning: string; afternoon: string; evening?: string; notes?: string; label?: string }>(
  days: T[],
  input: any,
  highlights: { name?: string; type?: string; description?: string; setting?: string }[] = [],
): T[] {
  if (!tripHasKids(input) || !days?.length) return days;
  const young = hasChildUnder(8, input);
  const maxAddOns = young ? 1 : 2;
  const rest = kidsRestAfternoon(input?.destination || input?.destName || "");
  const leftover: string[] = [];
  const used = new Set<string>();
  const remember = (text?: string) => {
    for (const p of splitAddOns(text)) {
      const n = slotText(p);
      if (n) used.add(n.toLowerCase());
    }
  };

  for (const d of days) {
    if (isTravelOrLeaveDay(d)) continue;
    d.afternoon = stripAlsoNearbyMajor(d.afternoon || "");
    const parts = splitAddOns(d.afternoon);
    const heavyMorning = isFullOrHalfDayAttraction(d.morning);
    if (heavyMorning) {
      const filler = (p: string) => /Explore a market|Long lunch|Free morning|Easy walk around|local street/i.test(p);
      if (isMajorAttraction(d.morning)) {
        const lights = parts.filter(p => isLightActivity(p) && !isBigSight(p) && !filler(p));
        const keep = lights.slice(0, 1);
        leftover.push(...parts.filter(p => !isRestSlot(p) && !keep.includes(p) && !filler(p)));
        d.afternoon = rest;
        if (keep[0]) attachShortAddOn(d, keep[0]);
      } else {
        const lights = parts.filter(p => isLightActivity(p) && !isBigSight(p) && !filler(p));
        const keep = lights.slice(0, 1);
        leftover.push(...lights.slice(1), ...parts.filter(p => !keep.includes(p) && !isRestSlot(p) && !isLightActivity(p) && !filler(p)));
        d.afternoon = keep[0] || rest;
      }
    } else if (young && isBigSight(d.morning) && (isBigSight(d.afternoon) || parts.some(p => isBigSight(p)))) {
      leftover.push(...parts.filter(p => isBigSight(p) || isFullOrHalfDayAttraction(p)));
      const light = parts.find(p => isLightActivity(p) && !isBigSight(p)) || outdoorLightFrom(highlights, used);
      d.afternoon = light || rest;
    } else if (parts.length > maxAddOns) {
      d.afternoon = joinAddOns(parts.slice(0, maxAddOns));
      leftover.push(...parts.slice(maxAddOns));
    }
    if (d.evening && !/early dinner/i.test(d.evening)) d.evening = d.evening.replace(/^Dinner:/, "Early dinner:");
    remember(d.morning);
    remember(d.afternoon);
  }

  const uniqueLeft = leftover.filter((p, i, arr) => isLightActivity(p) && arr.findIndex(x => x.toLowerCase() === p.toLowerCase()) === i && !used.has(slotText(p).toLowerCase()));
  for (const item of uniqueLeft) {
    const host = days.find(d => {
      if (isTravelOrLeaveDay(d)) return false;
      const parts = splitAddOns(d.afternoon);
      const extras = Math.max(0, parts.length - (d.afternoon ? 1 : 0));
      if (extras >= maxAddOns) return false;
      if (isFullOrHalfDayAttraction(d.morning)) {
        return isLightActivity(item) && (isRestSlot(d.afternoon) || !d.afternoon);
      }
      if (isBigSight(d.afternoon) && young) return false;
      return isRestSlot(d.afternoon) || isLightActivity(d.afternoon) || !d.afternoon || /Explore a market|Long lunch|Free morning|Easy walk/i.test(d.afternoon);
    });
    if (!host) break;
    if (!host.afternoon || /Explore a market|Long lunch|Free morning|Easy walk/i.test(host.afternoon || "")) host.afternoon = item;
    else if (isRestSlot(host.afternoon)) host.notes = [host.notes, `Short add-on: ${item}`].filter(Boolean).join(" · ");
    else host.afternoon = joinAddOns([...splitAddOns(host.afternoon), item].slice(0, maxAddOns));
    used.add(slotText(item).toLowerCase());
  }

  for (const d of days) {
    if (isTravelOrLeaveDay(d)) continue;
    d.notes = replaceKidNote(d.notes, kidPaceNote(d));
  }
  const parkDay = days.find(d => isMajorAttraction(`${d.morning} ${d.afternoon}`) && !isTravelOrLeaveDay(d));
  if (parkDay && !/height limits/i.test(days.map(d => d.notes || "").join(" "))) {
    parkDay.notes = parkDay.notes ? `${parkDay.notes} · Some rides have height limits — check with a grown-up` : "Some rides have height limits — check with a grown-up";
  }
  return days;
}

/** Refresh kid-pacing notes after later passes may have changed a day's slots. */
export function applyKidPaceNotes<T extends { morning: string; afternoon: string; notes?: string; label?: string }>(days: T[], input: any, highlights: { name?: string; type?: string; description?: string; setting?: string }[] = []): T[] {
  if (!tripHasKids(input) || !days?.length) return days;
  const young = hasChildUnder(8, input);
  const used = new Set<string>();
  for (const d of days) for (const p of [...splitAddOns(d.morning), ...splitAddOns(d.afternoon)]) if (p) used.add(slotText(p).toLowerCase());
  for (const d of days) {
    if (isTravelOrLeaveDay(d)) continue;
    if (young && isBigSight(d.morning) && isBigSight(d.afternoon) && !isLightActivity(d.afternoon)) {
      d.afternoon = outdoorLightFrom(highlights, used) || kidsRestAfternoon(input?.destination || input?.destName || "");
      used.add(slotText(d.afternoon).toLowerCase());
    }
    d.notes = replaceKidNote(d.notes, kidPaceNote(d));
  }
  return days;
}

export function applyHolidayNotes<T extends { date: string; notes?: string }>(days: T[], countryCode?: string): T[] {
  for (const d of days) {
    const note = holidayNote(d.date, countryCode);
    if (note && !(d.notes || "").includes("Holiday —")) {
      d.notes = d.notes ? `${d.notes} · ${note}` : note;
    }
  }
  return days;
}

/** After activity scheduling, use leftover interest-matched parks before competitors or weaker fillers. */
const MAIN_THEME_PARK = /magic kingdom|\bepcot\b|hollywood studios|animal kingdom|disneyland(?:\s+park)?|california adventure/i;
const WATER_PARK_DAY = /typhoon lagoon|blizzard beach|discovery cove|aquatica|volcano bay|wet\s*['’]?n['’]?\s*wild/i;

export function fillPreferredParks<T extends { morning: string; afternoon: string; label?: string }>(days: T[], highlights: { name: string }[] = [], interests = "", dest = ""): T[] {
  const brands = interestBrands(interests);
  if (!brands.length || !days?.length) return days;
  const mentioned = (d: T) => `${d.morning || ""} ${d.afternoon || ""}`;
  const used = new Set<string>();
  for (const d of days) for (const h of highlights) if (h?.name && mentioned(d).includes(h.name)) used.add(h.name);
  const leftover = highlights.filter(h => h?.name && brands.some(b => matchesBrand(h.name, b)) && !used.has(h.name));
  leftover.sort((a, b) => Number(MAIN_THEME_PARK.test(b.name)) - Number(MAIN_THEME_PARK.test(a.name)));
  for (const d of days) {
    if (isTravelOrLeaveDay(d) || !leftover.length) continue;
    const alreadyBrand = brands.some(b => matchesBrand(d.morning || "", b) || matchesBrand(d.afternoon || "", b));
    const waterOnly = WATER_PARK_DAY.test(mentioned(d)) && leftover.some(h => MAIN_THEME_PARK.test(h.name));
    if (alreadyBrand && !waterOnly) continue;
    const next = leftover.shift()!;
    used.add(next.name);
    const prefix = /^[^A-Za-z0-9"]+/.exec(d.morning || "");
    d.morning = prefix ? `${prefix[0].trimEnd()} ${next.name}` : next.name;
    if (isMajorAttraction(next.name) || isMajorAttraction(d.morning)) d.afternoon = kidsRestAfternoon(dest);
  }
  return days;
}

/** A major theme-park morning always pairs with a pool or rest afternoon. */

/** Keep a single rest line per afternoon; drop a second hotel-pool / quiet-rest phrase. */
export function dedupeRestAfternoon<T extends { afternoon?: string }>(days: T[], dest = ""): T[] {
  for (const d of days) {
    const parts = splitAddOns(d.afternoon);
    if (parts.length < 2) continue;
    const rests = parts.filter(p => isRestSlot(p));
    const other = parts.filter(p => !isRestSlot(p));
    if (rests.length <= 1) continue;
    d.afternoon = joinAddOns([kidsRestAfternoon(dest), ...other]);
  }
  return days;
}


function attachShortAddOn<T extends { notes?: string }>(d: T, item: string) {
  const note = `Short add-on: ${item}`;
  if ((d.notes || "").includes(item)) return;
  d.notes = [d.notes, note].filter(Boolean).join(" · ");
}

export function ensureParkDayRest<T extends { morning: string; afternoon: string; notes?: string; label?: string }>(days: T[], dest = ""): T[] {
  const rest = kidsRestAfternoon(dest);
  for (const d of days) {
    if (isTravelOrLeaveDay(d)) continue;
    if (!isMajorAttraction(d.morning) && !isFullOrHalfDayAttraction(d.morning)) continue;
    const lights = splitAddOns(d.afternoon).filter(p => isLightActivity(p) && !isRestSlot(p) && !isBigSight(p) && !/Explore a market|local street|Rest in the shade/i.test(p));
    if (isRestSlot(d.afternoon) && !lights.length) {
      // Keep a city rest in cool destinations; in resort/unknown dests, use the standard pool line even if a shade rest was left behind.
      if (isWarmResortDestination(dest) || !(dest || "").trim()) d.afternoon = rest;
      continue;
    }
    d.afternoon = rest;
    if (lights[0]) attachShortAddOn(d, lights[0]);
  }
  return days;
}

const SAFETY_NOTE = /lifeguard|beach flag|swim where|railings|hold little hands|altitude|drink extra water|^Hot!|height limits|waterproof|Wet departure|pack a rain layer|never approach or feed|check flags|stay behind|long drive/i;
const OPTIONAL_NOTE = /^Optional(?: big day trip)?:/i;

const dictionaryNotes = new Set<string>();
/** Interest-dictionary notes register here so the 3-note cap keeps them above generic pacing lines. */
export function registerDictionaryNotes(notes: string[]): void {
  for (const n of notes) if (n) dictionaryNotes.add(n.trim());
}
export function isDictionaryInterestNote(text?: string): boolean {
  const p = (text || "").trim();
  if (!p) return false;
  if (dictionaryNotes.has(p)) return true;
  return /old volcano crater|Hawai[iʻ]i Volcanoes|short flight away/i.test(p);
}

/** At most 3 notes per day: safety first, then the optional trip, then one more. */
export function capDayNotes(notes?: string, max = 3): string {
  const bareToken = /^(beach|beaches|surfing|surf|snorkeling|snorkel|hiking|hike|museums?|tasting|nightlife|boats?|fishing|cycling|camping|dive|food|family|sightseeing)$/i;
  const parts = (notes || "").split(/\s*·\s*/).map(s => s.trim()).filter(s => s && !bareToken.test(s));
  if (!parts.length) return "";
  const seen = new Set<string>();
  const uniq: string[] = [];
  for (const p of parts) {
    const k = p.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    uniq.push(p);
  }
  const optionals = uniq.filter(p => OPTIONAL_NOTE.test(p));
  const rest = uniq.filter(p => !OPTIONAL_NOTE.test(p));
  const merged = optionals.length ? [optionals.find(p => /Optional big day trip:/.test(p)) || optionals[0]] : [];
  const safety = rest.filter(p => SAFETY_NOTE.test(p));
  const dict = rest.filter(p => !SAFETY_NOTE.test(p) && isDictionaryInterestNote(p));
  const other0 = rest.filter(p => !SAFETY_NOTE.test(p) && !isDictionaryInterestNote(p));
  // v1.20.19: the once-per-trip easy-pace note and the two-stop snack/rest note outrank other generic lines,
  // so neither is cut by the cap when a day runs long.
  const keepFirst = (p: string) => /^Go at an easy pace today\b/i.test(p) ? 0 : p.toLowerCase() === TWO_OUTINGS_PACE_NOTE.toLowerCase() ? 1 : 2;
  const room = max - safety.length - dict.length - merged.length;
  const other = other0.length <= room ? other0 : other0.map((p, i) => ({ p, i })).sort((a, b) => keepFirst(a.p) - keepFirst(b.p) || a.i - b.i).map(x => x.p);
  return [...safety, ...dict, ...merged, ...other].filter(Boolean).slice(0, max).join(" · ");
}

export function capItineraryNotes<T extends { notes?: string }>(days: T[], max = 3): T[] {
  for (const d of days) d.notes = capDayNotes(d.notes, max);
  return days;
}

/** If a rest line was chained with another add-on, keep the rest in the slot and move the add-on to a note. */
export function unglueRestAddOns<T extends { afternoon?: string; notes?: string }>(days: T[]): T[] {
  for (const d of days) {
    const parts = splitAddOns(d.afternoon);
    const rests = parts.filter(p => isRestSlot(p));
    const other = parts.filter(p => !isRestSlot(p));
    if (!rests.length || !other.length) continue;
    d.afternoon = rests[0];
    for (const item of other) attachShortAddOn(d, item);
  }
  return days;
}

/** Keep at most `max` items in a morning/afternoon/evening slot; never chain three with "then". */
export function capItinerarySlots<T extends { morning?: string; afternoon?: string; evening?: string }>(days: T[], max = 2): T[] {
  for (const d of days) {
    for (const slot of ["morning", "afternoon", "evening"] as const) {
      const parts = splitAddOns(d[slot]);
      if (parts.length > max) d[slot] = joinAddOns(parts.slice(0, max));
    }
  }
  return days;
}

/** Under-8s: each full day gets a rest or quiet afternoon, and at most two named sights in the whole day. */
export function ensureYoungChildRest<T extends { morning?: string; afternoon?: string; evening?: string; notes?: string; label?: string }>(
  days: T[],
  input: any,
  highlights: { name?: string; type?: string; description?: string; setting?: string }[] = [],
): T[] {
  if (!hasChildUnder(8, input) || !days?.length) return days;
  const dest = input?.destination || input?.destName || "";
  const used = new Set<string>();
  const freeMorning = (t?: string) => !t || /^Free morning|wander a new neighbou?rhood|Explore a market/i.test(slotText(t));
  for (const d of days) {
    if (isTravelOrLeaveDay(d)) continue;
    const parts = splitAddOns(d.afternoon);
    if (parts.length === 1 && isRestSlot(parts[0])) continue;
    const lights = parts.filter(p => isLightActivity(p) && !isRestSlot(p) && !isNamedSight(p));
    const sights = parts.filter(p => !isRestSlot(p) && !lights.includes(p));
    // A sight on a free-morning day moves up to the morning instead of being dropped.
    if (sights.length && freeMorning(d.morning)) d.morning = sights.shift()!;
    for (const l of lights) attachShortAddOn(d, l);
    for (const sight of sights) {
      const later = days.find(x => x !== d && !isTravelOrLeaveDay(x) && freeMorning(x.morning));
      if (later) later.morning = sight;
    }
    d.afternoon = nextKidsRestAfternoon(dest, used);
  }
  void highlights;
  return days;
}


/** A light add-on (bus ride, Platform 9¾) is scheduled once per trip, as a note or a slot. */
export function dedupeShortAddOns<T extends { morning?: string; afternoon?: string; notes?: string }>(days: T[]): T[] {
  const seen = new Set<string>();
  const key = (t: string) => slotText(t).replace(/^Short add-on:\s*/i, "").toLowerCase().slice(0, 40);
  for (const d of days) for (const p of [...splitAddOns(d.morning), ...splitAddOns(d.afternoon)]) if (isLightActivity(p) && !isRestSlot(p)) seen.add(key(p));
  for (const d of days) {
    const notes = (d.notes || "").split(/\s*·\s*/).filter(Boolean);
    const kept = notes.filter(n => {
      if (!/^Short add-on:/i.test(n)) return true;
      const k = key(n);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    if (kept.length !== notes.length) d.notes = kept.join(" · ");
  }
  return days;
}

/** The beach-safety line lives on the first day that actually has a beach, once per trip. */
export function placeBeachSafetyNote<T extends { morning?: string; afternoon?: string; notes?: string }>(days: T[], note: string, isTravel?: (d: T) => boolean): T[] {
  const had = days.some(d => (d.notes || "").includes(note));
  if (!had) return days;
  for (const d of days) if ((d.notes || "").includes(note)) d.notes = (d.notes || "").split(/\s*·\s*/).filter(n => n && n !== note).join(" · ");
  const first = days.find(d => !isTravel?.(d) && (isBeachSlot(d.morning) || splitAddOns(d.afternoon).some(isBeachSlot)));
  if (first) first.notes = [note, first.notes].filter(Boolean).join(" · ");
  return days;
}


const OUTDOOR_REST = /shady picnic|sit-down in a nearby park|nearby park\/playground/i;
export const RAINY_INDOOR_REST = "Indoor rest at the hotel (rain is likely today)";
const RAIN_DAY = /^(Rain likely|Mixed rain)/i;

/** On a rain-likely day, an outdoor rest (picnic, park) becomes an indoor rest. */
export function indoorRestOnRainyDays<T extends { afternoon?: string; rainyBackup?: string }>(days: T[]): T[] {
  for (const d of days) {
    if (!RAIN_DAY.test(d.rainyBackup || "")) continue;
    const parts = splitAddOns(d.afternoon);
    if (!parts.some(p => isRestSlot(p) && OUTDOOR_REST.test(p))) continue;
    d.afternoon = joinAddOns(parts.map(p => isRestSlot(p) && OUTDOOR_REST.test(p) ? RAINY_INDOOR_REST : p));
  }
  return days;
}

const noteParts = (n?: string) => (n || "").split(/\s*·\s*/).map(x => x.trim()).filter(Boolean);
const isAddOnNote = (n: string) => /^Short add-on:/i.test(n);

/** A half- or full-day outing (Warner Bros. Studio Tour) keeps its afternoon light: its short add-on moves to a calmer day with a rest afternoon. */
export function moveAddOnsOffBigDays<T extends { morning?: string; afternoon?: string; notes?: string; rainyBackup?: string; label?: string }>(days: T[], isTravel: (d: T) => boolean = isTravelOrLeaveDay as any): T[] {
  const mid = days.filter(d => !isTravel(d));
  for (const d of mid) {
    if (!isFullOrHalfDayAttraction(d.morning)) continue;
    const adds = noteParts(d.notes).filter(isAddOnNote);
    for (const a of adds) {
      const host = mid.find(x => x !== d && !isFullOrHalfDayAttraction(x.morning) && !noteParts(x.notes).some(isAddOnNote) && isRestSlot(x.afternoon) && !RAIN_DAY.test(x.rainyBackup || ""))
        || mid.find(x => x !== d && !isFullOrHalfDayAttraction(x.morning) && !noteParts(x.notes).some(isAddOnNote) && isRestSlot(x.afternoon));
      if (!host) continue;
      d.notes = noteParts(d.notes).filter(n => n !== a).join(" · ");
      host.notes = [...noteParts(host.notes), a].join(" · ");
    }
  }
  return days;
}

/** Recompute the "with kids — …" pace line from the final slots, and show each line only on the first day it applies. */
export function refreshKidPaceNotes<T extends { morning?: string; afternoon?: string; notes?: string }>(days: T[]): T[] {
  const seen = new Set<string>();
  for (const d of days) {
    const base = kidPaceNote({ morning: d.morning || "", afternoon: d.afternoon || "" });
    // v1.20.19: every two-stop day gets the snack/rest-break line (it is day advice, not a once-per-trip tip),
    // even when an earlier pass left that day without a kid note.
    // v1.20.21: a light day (one outing, then rest) says so on every such day, but only when the day has room
    // under the 3-note cap, so no safety, drive or optional note is pushed out.
    const roomForLight = base === ONE_OUTING_PACE_NOTE && noteParts(d.notes).filter(n => !/^with kids — /i.test(n)).length < 3;
    if (!/with kids — /i.test(d.notes || "") && base !== TWO_OUTINGS_PACE_NOTE && !roomForLight) continue;
    const line = noteParts(d.notes).some(isAddOnNote) && /one main attraction per day|one sight in the morning, then rest/.test(base) ? "with kids — one main sight, a short add-on, then rest" : base;
    if (seen.has(line) && line !== TWO_OUTINGS_PACE_NOTE && !(line === ONE_OUTING_PACE_NOTE && roomForLight)) { d.notes = noteParts(d.notes).filter(n => !/^with kids — /i.test(n)).join(" · "); continue; }
    seen.add(line);
    d.notes = replaceKidNote(d.notes, line);
  }
  return days;
}
