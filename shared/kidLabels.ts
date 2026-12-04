/** v1.20.22: kid-plain labels for eat tags, source links and map pins. */

/** One eat-card tag in normal case and plain words ("Cafe", "Bakery", "Korean"), never all caps.
 * Returns "" when the tag only repeats the list it sits in ("cafe" in Coffee shops, "restaurant" in Restaurants). */
export function eatTagLabel(tag: string | undefined, list: "restaurants" | "cafes", treat = false): string {
  let t = (tag || "").trim();
  if (!t) return "";
  if (treat && /^restaurant$/i.test(t)) return "Treat";
  t = t.replace(/caf[ée](s?)(?![a-z])/gi, (_m, pl) => "cafe" + pl).replace(/_/g, " ").replace(/\s+/g, " ").toLowerCase();
  if (list === "cafes" && /^(cafe|coffee shop|coffee)$/.test(t)) return "";
  if (list === "restaurants" && /^restaurant$/.test(t)) return "";
  return t[0].toUpperCase() + t.slice(1);
}

/** v1.20.23: Wikidata-only cards link with this instead of repeating the place name ("Source: Ewa Plantation Beach"). */
export const MORE_ABOUT_PLACE = "More about this place";
/** The whole source line text: "Source: Wikipedia", or just "More about this place" (no "Source:" in front). */
export function kidSourceText(source: string | undefined, name?: string): string {
  const lab = kidSourceLabel(source, name);
  return !lab || lab === MORE_ABOUT_PLACE || lab === "Source" ? lab : `Source: ${lab}`;
}
/** v1.20.23: the look-alike line for a chain with several places, in words a 10-year-old can read. */
export function sameNamePlacesLine(n: number): string {
  if (!(n > 1)) return "";
  const how = n === 2 ? "two" : n <= 5 ? "a few" : "lots of";
  return `There are ${how} places with this name. Go to the one closest to you.`;
}

/** A per-card source link label a 10-year-old can read: the site name for Wikipedia/Wikivoyage/OpenStreetMap,
 * and "More about this place" instead of the word "Wikidata" (v1.20.23; was the place name again). The link itself still points at the source. */
export function kidSourceLabel(source: string | undefined, _name?: string): string {
  const s = (source || "").trim();
  if (/wikipedia/i.test(s)) return "Wikipedia";
  if (/wikivoyage/i.test(s)) return "Wikivoyage";
  if (/openstreetmap|\bosm\b|overpass/i.test(s)) return "OpenStreetMap";
  if (/wikidata/i.test(s)) return MORE_ABOUT_PLACE;
  // v1.20.24: cards the trip adds itself (Bishop Museum, the luau, a surf lesson) have no outside source.
  // "Source: TripFill" was jargon for a kid, so there is no source label at all (the card keeps its hours & prices tip).
  if (/^tripfill$/i.test(s)) return "";
  return s || "Source";
}

export interface SourceLink { label: string; url?: string }
/** The plan's source list ("https://en.wikivoyage.org/wiki/Honolulu", "Wikidata + Wikipedia (nearby, …)", …) →
 * short named links: Wikivoyage · Wikipedia · OpenStreetMap. No raw URLs and no "Wikidata" label (its facts are CC0;
 * the Wikipedia link covers the CC BY-SA text). Unknown sources keep a plain name. */
export function kidSourceLinks(sources: string[] | undefined): SourceLink[] {
  const out: SourceLink[] = [];
  const add = (label: string, url?: string) => { const have = out.find(o => o.label === label); if (have) { if (!have.url && url) have.url = url; return; } out.push({ label, url }); };
  for (const raw of sources || []) {
    const s = String(raw || "").trim();
    if (!s) continue;
    const isUrl = /^https?:\/\//i.test(s);
    if (/wikivoyage/i.test(s)) add("Wikivoyage", isUrl ? s : "https://en.wikivoyage.org/");
    if (/wikipedia/i.test(s) || (/wikidata/i.test(s) && !isUrl)) add("Wikipedia", isUrl && /wikipedia/i.test(s) ? s : "https://www.wikipedia.org/");
    if (/openstreetmap|overpass/i.test(s)) add("OpenStreetMap", "https://www.openstreetmap.org/copyright");
    if (!/wikivoyage|wikipedia|wikidata|openstreetmap|overpass/i.test(s)) {
      if (isUrl) { try { add(new URL(s).hostname.replace(/^www\./, ""), s); } catch { /* skip */ } }
      else add(s.replace(/\s*\([^)]*\)\s*/g, " ").trim());
    }
  }
  return out;
}

export interface MapPinLike { day: number | null }
/** v1.20.22: places that are not on the plan stay off the map once any day has a pin, so the scheduled days stand out.
 * With no scheduled pin at all, the other places show (quietly) so the map is not empty. `showAll` brings them back. */
export function mapPinsToShow<P extends MapPinLike>(pins: P[], showAll = false): P[] {
  const scheduled = pins.filter(p => p.day != null);
  if (showAll || !scheduled.length) return pins;
  return scheduled;
}
export function hiddenMapPinCount(pins: MapPinLike[], showAll = false): number {
  return pins.length - mapPinsToShow(pins, showAll).length;
}
/** v1.20.28: the map's show/hide link in kid words. "Show 13 other places on the map" could sound like 13 more stops on the plan,
 * so it says these places are NOT in your days, and how many of them are rain ideas. The hide side says the same thing back. */
export const MAP_HIDE_OTHERS = "Hide places that are not in your days";
export function mapShowOthersLabel(pins: (MapPinLike & { rainDays?: string[] })[], showAll = false): string {
  if (showAll) return MAP_HIDE_OTHERS;
  const hidden = pins.filter(p => !mapPinsToShow(pins, false).includes(p));
  const n = hidden.length, rain = hidden.filter(p => p.rainDays?.length).length;
  if (n && rain === n) return `Show ${n} rain ${n === 1 ? "idea" : "ideas"} on the map (only if it rains)`;
  const base = `Show ${n} ${n === 1 ? "place" : "places"} on the map that ${n === 1 ? "is" : "are"} not in your days`;
  return rain ? `${base} (${rain} ${rain === 1 ? "is a rain idea" : "are rain ideas"})` : base;
}
