/** Short "why it's fun" hints a 10-year-old can follow, for places whose name doesn't say it. No network. */

const NAME_HINTS: { re: RegExp; hint: string }[] = [
  { re: /bishop museum/i, hint: "walk-through volcano, lava show and planetarium" },
  { re: /children'?s discovery cent(?:re|er)/i, hint: "hands-on play for kids — open mornings" },
  { re: /royal hawaiian cent(?:re|er)/i, hint: "covered shops and free hula or lei lessons on some days" },
  { re: /ala moana cent(?:re|er)/i, hint: "big mall with covered walkways and a food court, open all day" },
  { re: /(?:^|[\sʻ'‘])iolani palace/i, hint: "where Hawaii's kings and queens lived" },
  { re: /ali[ʻ'‘]?i[ʻ'‘]?[oō]lani hale/i, hint: "the gold King Kamehameha statue stands out front" },
  { re: /hawai[ʻ'‘]?i state art museum/i, hint: "free art made by Hawaii artists" },
  { re: /honolulu museum of art/i, hint: "art from all over the world, plus quiet courtyards" },
  { re: /washington place/i, hint: "home of Hawaii's last queen" },
  { re: /punchbowl crater/i, hint: "an old volcano crater with big city views" },
  { re: /^diamond head$/i, hint: "hike up an old volcano crater for big views" },
  { re: /pacific aviation museum/i, hint: "real planes up close" },
  { re: /^ford island$/i, hint: "the island in Pearl Harbor with the battleship and plane museum" },
];

const TYPE_HINTS: { re: RegExp; hint: string }[] = [
  { re: /\bcastle\b/i, hint: "a real castle to explore" },
  { re: /\bpalace\b/i, hint: "see how kings and queens lived" },
  { re: /volcan|tuff cone|\bcrater\b/i, hint: "a volcano you can see up close" },
  { re: /\bart museum\b/i, hint: "paintings and art to look at" },
  { re: /\b(?:aviation|aircraft|air and space) museum\b/i, hint: "real planes up close" },
];

/** Hint from the place's own name (curated, true facts). */
export function funPlaceHint(name?: string): string | undefined {
  const n = (name || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (!n) return undefined;
  return NAME_HINTS.find(h => h.re.test(n))?.hint;
}

/** Name hint first, then a plain hint from the place type (palace, castle, volcano, art museum). */
export function funHighlightHint(h: { name?: string; type?: string }): string | undefined {
  return funPlaceHint(h.name) || TYPE_HINTS.find(t => t.re.test(h.type || ""))?.hint;
}

const OFFICE_TYPE = /\b(skyscraper|tower block|office building|high-rise|bank building|courthouse|commercial building)\b/i;
const OFFICE_NAME = /\b(bank|financial cent(?:re|er)|trade cent(?:re|er)|office tower|corporate)\b/i;
const VIEW_DECK = /observation|observatory|viewing (?:deck|platform|gallery)|sky ?deck|lookout|empire state|burj khalifa|the shard|willis tower|one world|taipei 101|petronas|marina bay sands|rockefeller|top of the rock|sky ?tower|space needle|cn tower|skytree|tokyo tower|eiffel|chrysler/i;

/** Office towers, banks and courthouses with nothing for a kid to do (unless there's a viewing deck or a fun hint). */
export function isDullBuildingForKids(h: { name?: string; type?: string; description?: string }): boolean {
  if (funPlaceHint(h.name)) return false;
  const blob = `${h.name || ""} ${h.type || ""} ${h.description || ""}`;
  if (VIEW_DECK.test(blob)) return false;
  return OFFICE_TYPE.test(h.type || "") || OFFICE_NAME.test(h.name || "");
}

/** The old placeholder for interest venues; never shown to a kid as-is. */
export const GENERIC_VENUE_DESCRIPTION = "A well-known place that matches your interests.";

/** v1.20.36: short, honest, kid-plain line for a beach card with nothing place-specific to say ("Kailua Beach", "Ala Moana Beach").
 * Same words as the 1.20.34 bare beach day line. No lifeguard repeat, no facilities, hours or map spots. */
export const GENERIC_BEACH_CARD_HINT = "swim and play in the sand";
export const GENERIC_BEACH_CARD = "Swim and play in the sand.";
/** The one-size-fits-all line older saved or shared plans stored on their beach cards. */
const OLD_GENERIC_BEACH_CARD = /^sand and waves\s*[—–-]\s*swim where lifeguards are\.?$/i;

// Plain "why it's fun" lines for the curated interest venues (no UK/US-variant words, so no T() needed).
const CURATED_HINTS: { re: RegExp; hint: string }[] = [
  { re: /luau|l[ūu]ʻ?au/i, hint: "Hawaiian food, music and hula dancing" },
  { re: /surf lesson|learn to surf/i, hint: "a teacher helps you stand up on a surfboard" },
  { re: /turtle|laniakea/i, hint: "watch real sea turtles resting on the sand" },
  { re: /snorkel/i, hint: "float with a mask and see fish under the water" },
  { re: /diamond head/i, hint: "hike up an old volcano crater for big views" },
  { re: /wizarding world/i, hint: "Harry Potter rides, wands and Butterbeer" },
  { re: /studio tour/i, hint: "walk through real Harry Potter film sets and props" },
  { re: /platform\s*9/i, hint: "take a photo with the luggage trolley going into the wall" },
  { re: /double-?decker/i, hint: "sit up top for the best views of the city" },
  { re: /legoland/i, hint: "rides and giant LEGO models" },
  { re: /disney|magic kingdom|epcot|animal kingdom|hollywood studios|california adventure/i, hint: "rides, shows and characters all day" },
  { re: /chich[eé]n|tulum|archaeolog|arqueol[oó]gica|el meco/i, hint: "old Mayan ruins to walk around" },
  { re: /cutty sark/i, hint: "walk under a real old sailing ship" },
  { re: /maritime museum/i, hint: "ships, maps and sea adventures" },
  { re: /statue of liberty/i, hint: "ride a ferry to the giant statue" },
  { re: /sainte-chapelle/i, hint: "walls made of bright stained glass" },
  { re: /pal[eé]ontologie|natural history/i, hint: "dinosaur skeletons and animals" },
  { re: /science museum/i, hint: "hands-on science" },
  { re: /castle|tower of london|ch[aâ]teau/i, hint: "a real castle to explore" },
  { re: /\bzoo\b/i, hint: "see animals from around the world" },
  { re: /aquarium/i, hint: "see sea animals indoors" },
  { re: /museo maya/i, hint: "old Mayan treasures indoors" },
  { re: /junior ranger/i, hint: "earn a ranger badge" },
  { re: /ice cream/i, hint: "a sweet treat break" },
  { re: /stargaz/i, hint: "see lots of stars on a dark night" },
  { re: /wildlife/i, hint: "spot animals in the wild" },
  { re: /\bmall\b|shopping|plaza/i, hint: "covered shops and snacks" },
  // v1.20.36: was "sand and waves — swim where lifeguards are", which repeated the day's swim-safety note on the beach day.
  { re: /beach|playa|\bbay\b/i, hint: GENERIC_BEACH_CARD_HINT },
];

/** Why-it's-fun sentence for a curated interest venue, or "" when we have nothing useful to say. */
export function curatedVenueDescription(name?: string): string {
  const n = name || "";
  const hit = CURATED_HINTS.find(h => h.re.test(n))?.hint;
  return hit ? hit[0].toUpperCase() + hit.slice(1) + "." : "";
}

// Kid-sized card text for places whose encyclopedia blurb is too grown-up ("volcanic tuff cone", "Balao-class").
// No UK/US-variant words, so no T() needed.
const KID_BLURBS: { re: RegExp; text: string }[] = [
  { re: /^diamond head$/i, text: "An old volcano crater next to Waikiki. A trail with stairs and a tunnel climbs to the top, where you can see the beach and the whole city." },
  { re: /^uss bowfin\b/i, text: "A real World War II submarine. You can walk inside and see the tiny beds where the sailors slept." },
  { re: /^uss missouri\b/i, text: "A giant battleship parked in Pearl Harbor. Walk on the deck and see the huge guns up close." },
  { re: /^pacific aviation museum/i, text: "Real World War II planes inside old hangars on Ford Island, next to the battleship." },
  { re: /^uss arizona memorial$/i, text: "A white memorial over a battleship that sank in 1941. A Navy boat takes you out to it — the tickets are free, but a grown-up has to book them ahead online." },
  { re: /^[ʻ'‘]?iolani palace$/i, text: "The only royal palace in the United States, where Hawaii's last king and queen lived. Walk through the throne room and royal bedrooms." },
  { re: /^ali[ʻ'‘]?i[ʻ'‘]?[oō]lani hale$/i, text: "An old government building downtown. The gold King Kamehameha statue out front is a great photo spot." },
  { re: /^washington place$/i, text: "The home of Hawaii's last queen, now a museum house." },
  { re: /^punchbowl crater$/i, text: "An old volcano crater above the city with big views. It's a quiet military cemetery, so speak softly." },
  { re: /^national memorial cemetery of the pacific$/i, text: "A quiet military cemetery inside Punchbowl Crater, with views over the city. Speak softly here." },
  { re: /^ford island$/i, text: "A small island in the middle of Pearl Harbor. A shuttle bus takes you there to see the USS Missouri and the plane museum." },
  { re: /^honolulu museum of art$/i, text: "Art from all over the world, with quiet open-air courtyards to rest in." },
  { re: /^hanauma bay\b/i, text: "A calm bay inside an old volcano crater, full of fish. Great for a first snorkel — a grown-up books a time slot ahead." },
];

/** v1.20.25: one official-site line on every card (rain ideas, app-added and sourced cards). */
export const OFFICIAL_SITE_LINE = "Check the official site for hours & prices";
/** The same line after a source link ("Source: Wikipedia · check the official site …"). */
export function officialSiteTail(): string { return OFFICIAL_SITE_LINE[0].toLowerCase() + OFFICIAL_SITE_LINE.slice(1); }
/** v1.20.25: the small tag on past-years weather tiles, in normal case (was all-caps "GUESS FROM PAST YEARS"). */
export const WX_STRIP_TAG = "Weather guess";

// v1.20.25: short card text taken from the place's own Wikivoyage listing, for places whose
// Wikidata line is only a bare type tag ("building in Honolulu, …"). Never invented — reworded source text only.
const SOURCED_BLURBS: { re: RegExp; text: string }[] = [
  // Wikivoyage Honolulu/Downtown: "second floor of a beautifully restored historic building with displays of visual art by Hawaii artists in three galleries".
  { re: /^hawaii state art museum$/i, text: "Art made by Hawaii artists, in three galleries upstairs in a fixed-up old building downtown." },
];

/** A bare encyclopedia type tag like "building in Honolulu, Hawaii, United States" — says nothing a kid can use. */
export function isThinDescription(d?: string): boolean {
  const t = (d || "").trim();
  if (!t) return true;
  if (/^beach \(wikidata\)$/i.test(t)) return true;
  // Wikidata shape: lowercase type, then "in Place, Region, Country", no sentence.
  return t.length < 90 && t.split(/\s+/).length <= 10 && /^[a-z][a-z \-']*\bin [A-Z][\p{L} ,'ʻ.-]*$/u.test(t);
}

/** A highlight's description worth showing: placeholder lines and bare type tags become a real hint or nothing. With kids, grown-up blurbs for known places become kid-sized text. */
export function usefulHighlightDescription(h: { name?: string; description?: string; descEdited?: boolean }, opts: { kids?: boolean } = {}): string {
  if (h.descEdited) return h.description || "";
  const n = (h.name || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (opts.kids) {
    const kid = KID_BLURBS.find(b => b.re.test(n))?.text;
    if (kid) return kid;
  }
  const d = (h.description || "").trim();
  // v1.20.36: a card that stored the old one-size beach line shows the new kid-plain beach line (display only, stored plan unchanged).
  if (OLD_GENERIC_BEACH_CARD.test(d)) return GENERIC_BEACH_CARD;
  if (!d || d === GENERIC_VENUE_DESCRIPTION || isThinDescription(d)) return SOURCED_BLURBS.find(b => b.re.test(n))?.text || curatedVenueDescription(h.name);
  return d;
}

/** With kids: an unscheduled card with no description and no why-it's-fun hint has nothing to say, so it's hidden. */
export function isEmptyCardForKids(h: { name?: string; type?: string; description?: string }, scheduled = false): boolean {
  if (scheduled) return false;
  return !usefulHighlightDescription(h, { kids: true }) && !funHighlightHint(h);
}

const normName = (n?: string) => (n || "").toLowerCase().replace(/[ʻ'‘’]/g, "").replace(/\s+/g, " ").trim();

/**
 * Hide a highlight card that only repeats another card or says nothing useful:
 * a curated "Diamond Head hike / crater" card when the real "Diamond Head" card is there,
 * or an unscheduled curated card with no why-it's-fun line.
 */
export function isRedundantHighlightCard(h: { name?: string; source?: string; description?: string }, all: { name?: string; source?: string }[] = [], scheduled = false): boolean {
  if (h.source !== "TripFill") return false;
  const n = normName(h.name);
  const twin = all.some(o => o !== h && o.source !== "TripFill" && normName(o.name).length >= 6 && n.startsWith(normName(o.name)) && n !== normName(o.name));
  if (twin) return true;
  return !scheduled && !usefulHighlightDescription(h);
}

/** v1.20.15: a short safety line for kids on hike cards (heat, steep path, rest, water). Same advice as the day's hike notes. */
export const KID_STEEP_HIKE_TIP = "Hike tip for kids: steep and hot with little shade — go early, bring lots of water and take rest stops on the way up";
export const KID_HIKE_TIP = "Hike tip for kids: go early before it gets hot, bring lots of water and take rest stops";
export function kidHikeTip(h: { name?: string; type?: string; indoor?: boolean; setting?: string }): string | undefined {
  if (h.indoor || h.setting === "indoor") return undefined;
  const n = h.name || "";
  if (/punchbowl|museum|cemetery|memorial|beach|aquarium|\bzoo\b/i.test(n)) return undefined;
  if (/diamond head|koko (?:head|crater)|crater hike|\bsummit\b|\bpeak\b/i.test(n)) return KID_STEEP_HIKE_TIP;
  if (/\b(?:hike|hiking|trail|trailhead)\b/i.test(`${n} ${h.type || ""}`)) return KID_HIKE_TIP;
  return undefined;
}

/** v1.20.15: the short-restaurant-list warning in words a kid can read ("We only found 3 restaurants and 1 coffee shop…"). */
export function limitedEatsLine(restaurants: number, cafes: number): string {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  return `We only found ${n(restaurants, "restaurant", "restaurants")} and ${n(cafes, "coffee shop", "coffee shops")} for this place, so these lists are short. We didn't add made-up places to fill them.`;
}

/** v1.20.21: one place listed under two names (Punchbowl Crater is the National Memorial Cemetery of the Pacific).
 * Each group lists its names in order of preference; the first name is the clearest one for a kid to look up. */
const SAME_PLACE_GROUPS: RegExp[][] = [
  [/^national memorial cemetery of the pacific$/i, /^punchbowl(?: crater| cemetery| national cemetery)?$/i],
  [/^statue of liberty(?: national monument)?$/i, /^liberty island$/i],
  [/^palace of westminster$/i, /^houses of parliament$/i],
  [/^big ben$/i, /^elizabeth tower$/i],
  [/^hotel zone$/i, /^zona hotelera(?: de canc[uú]n)?$/i],
];
/** Name endings that don't change which place it is ("Diamond Head State Monument" is "Diamond Head"). */
const PLACE_SUFFIX = /\s+(?:state|national|county)\s+(?:park|monument|memorial|historic(?:al)? (?:site|park)|recreation area)$|\s+nature preserve$|\s+historic district$/i;
const placeStem = (n?: string) => normName((n || "").replace(/\s*\([^)]*\)\s*$/, "")).replace(/^\p{Extended_Pictographic}\s*/u, "");
const groupOf = (n: string) => SAME_PLACE_GROUPS.findIndex(g => g.some(re => re.test(n)));
const rankIn = (g: number, n: string) => SAME_PLACE_GROUPS[g].findIndex(re => re.test(n));
const kmApart = (a: { lat?: number; lon?: number }, b: { lat?: number; lon?: number }) => {
  if (![a.lat, a.lon, b.lat, b.lon].every(x => typeof x === "number" && Number.isFinite(x))) return Infinity;
  const r = (x: number) => x * Math.PI / 180;
  const h = Math.sin(r(b.lat! - a.lat!) / 2) ** 2 + Math.cos(r(a.lat!)) * Math.cos(r(b.lat!)) * Math.sin(r(b.lon! - a.lon!) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
type PlaceCard = { name?: string; description?: string; lat?: number; lon?: number };
const mentions = (desc: string | undefined, name: string) => name.length >= 6 && normName(desc).includes(name);

/** Are these two cards the same place under two names? Known pairs, the same name with a park/monument ending,
 * or two pins within 200 m where one card's text names the other. */
export function isSamePlace(a: PlaceCard, b: PlaceCard): boolean {
  const na = placeStem(a.name), nb = placeStem(b.name);
  if (!na || !nb || na === nb) return !!na && na === nb;
  const ga = groupOf(na);
  if (ga >= 0 && ga === groupOf(nb)) return true;
  const sa = na.replace(PLACE_SUFFIX, ""), sb = nb.replace(PLACE_SUFFIX, "");
  if (sa.length >= 5 && sa === sb) return true;
  return kmApart(a, b) <= 0.2 && (mentions(a.description, nb) || mentions(b.description, na));
}

/** Keep one card per place. A card that is in the days (or is a rain backup) always stays; otherwise the clearer
 * name from the known list stays, then the card whose text explains the other, then the earlier card. */
export function dropSamePlaceTwins<H extends PlaceCard>(list: H[], used: (h: H) => boolean = () => false): H[] {
  const hide = samePlaceTwinLosers(list, used);
  return hide.size ? list.filter(h => !hide.has(h)) : list;
}

/** Which card loses to which (loser → the card that stays). Shared by the cards and the map pins. */
export function samePlaceTwinLosers<H extends PlaceCard>(list: H[], used: (h: H) => boolean = () => false): Map<H, H> {
  const hide = new Map<H, H>();
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (hide.has(a) || hide.has(b) || !isSamePlace(a, b)) continue;
      const ua = used(a), ub = used(b);
      if (ua && ub) continue;
      let loser: H;
      if (ua !== ub) loser = ua ? b : a;
      else {
        const na = placeStem(a.name), nb = placeStem(b.name), g = groupOf(na);
        if (g >= 0 && g === groupOf(nb)) loser = rankIn(g, na) <= rankIn(g, nb) ? b : a;
        else if (mentions(b.description, na) && !mentions(a.description, nb)) loser = a;
        else loser = b;
      }
      hide.set(loser, loser === a ? b : a);
    }
  }
  return hide;
}

const hasXY = (h: PlaceCard) => typeof h.lat === "number" && typeof h.lon === "number" && Number.isFinite(h.lat) && Number.isFinite(h.lon);
/** v1.20.23: the map uses the same one-card-per-place rule as the cards, so a merged twin leaves no extra pin
 * ("Punchbowl Crater" next to the National Memorial Cemetery card). If only the dropped twin has a map spot,
 * the card that stays borrows that real spot (same place, same coordinates); nothing is made up. */
export function mergeTwinsForMap<H extends PlaceCard>(list: H[], used: (h: H) => boolean = () => false): H[] {
  const losers = samePlaceTwinLosers(list, used);
  if (!losers.size) return list;
  const borrow = new Map<H, H>();
  for (const [loser, winner] of losers) {
    let w = winner; while (losers.has(w)) w = losers.get(w)!;
    if (!hasXY(w) && hasXY(loser) && !borrow.has(w)) borrow.set(w, loser);
  }
  return list.filter(h => !losers.has(h)).map(h => borrow.has(h) ? { ...h, lat: borrow.get(h)!.lat, lon: borrow.get(h)!.lon } : h);
}
