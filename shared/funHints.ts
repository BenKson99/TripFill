/** Short "why it's fun" hints a 10-year-old can follow, for places whose name doesn't say it. No network. */

const NAME_HINTS: { re: RegExp; hint: string }[] = [
  { re: /bishop museum/i, hint: "walk-through volcano, lava show and planetarium" },
  { re: /children'?s discovery cent(?:re|er)/i, hint: "hands-on play for kids — open mornings" },
  { re: /royal hawaiian cent(?:re|er)/i, hint: "covered shops and free hula or lei lessons on some days" },
  { re: /(?:^|[\sʻ'‘])iolani palace/i, hint: "where Hawaii's kings and queens lived" },
  { re: /ali[ʻ'‘]?i[ʻ'‘]?[oō]lani hale/i, hint: "the gold King Kamehameha statue stands out front" },
  { re: /hawai[ʻ'‘]?i state art museum/i, hint: "free art made by Hawaii artists" },
  { re: /honolulu museum of art/i, hint: "art from all over the world, plus quiet courtyards" },
  { re: /washington place/i, hint: "home of Hawaii's last queen" },
  { re: /punchbowl crater/i, hint: "an old volcano crater with big city views" },
  { re: /^diamond head$/i, hint: "hike up an old volcano crater for big views" },
  { re: /^ford island$/i, hint: "the island in Pearl Harbor with the battleship and plane museum" },
];

const TYPE_HINTS: { re: RegExp; hint: string }[] = [
  { re: /\bcastle\b/i, hint: "a real castle to explore" },
  { re: /\bpalace\b/i, hint: "see how kings and queens lived" },
  { re: /volcan|tuff cone|\bcrater\b/i, hint: "a volcano you can see up close" },
  { re: /\bart museum\b/i, hint: "paintings and art to look at" },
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
  { re: /beach|playa|\bbay\b/i, hint: "sand and waves — swim where lifeguards are" },
];

/** Why-it's-fun sentence for a curated interest venue, or "" when we have nothing useful to say. */
export function curatedVenueDescription(name?: string): string {
  const n = name || "";
  const hit = CURATED_HINTS.find(h => h.re.test(n))?.hint;
  return hit ? hit[0].toUpperCase() + hit.slice(1) + "." : "";
}

/** A highlight's description worth showing: placeholder lines and bare "beach (Wikidata)" tags become a real hint or nothing. */
export function usefulHighlightDescription(h: { name?: string; description?: string }): string {
  const d = (h.description || "").trim();
  if (!d || d === GENERIC_VENUE_DESCRIPTION || /^beach \(wikidata\)$/i.test(d)) return curatedVenueDescription(h.name);
  return d;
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
