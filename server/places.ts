import { getJSON, UA, cached } from "./fetchy.js";
import { tidyPlaceName } from "../shared/dayPolish.js";
import { filterHighlightList, preferFamilySights, isJunkEat, isNamelessFoodStall } from "../shared/junkVenues.js";
import type { Place } from "./weather.js";
import { getEats, wvListings, type Eat, type Eats } from "./eats.js";

import { isBroadRegion } from "../shared/region.js";
import { isMajorAttraction } from "../shared/family.js";
import { cleanVenueName, isAdminOrReligiousOrg, isRestDayFriendly, isSkiSector } from "../shared/activities.js";
export interface Highlight { name: string; driveMin?: number; driveSrc?: "osrm" | "estimate"; dayTrip?: boolean; distanceKm?: number; ski?: boolean; description: string; indoor: boolean; setting?: "indoor" | "outdoor" | "mixed"; type?: string; views30d?: number; source: string; url?: string; lat?: number; lon?: number; activity?: string }

const WV = "https://en.wikivoyage.org/w/api.php";
async function wikitext(title: string): Promise<{ title: string; text: string } | null> {
  try {
    const d = await getJSON<any>(`${WV}?action=parse&page=${encodeURIComponent(title)}&prop=wikitext&redirects=1&format=json&formatversion=2`);
    if (!d.parse) return null;
    return { title: d.parse.title, text: d.parse.wikitext };
  } catch { return null; }
}

function clean(s: string): string {
  return s
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "").replace(/<[^>]+>/g, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1")
    .replace(/\[https?:\/\/\S+\s([^\]]+)\]/g, "$1").replace(/\[https?:\/\/\S+\]/g, "")
    .replace(/'''?/g, "").replace(/\s+/g, " ").trim();
}
function firstSentences(s: string, max = 220): string {
  const c = clean(s); if (c.length <= max) return c;
  const cut = c.slice(0, max); const i = cut.lastIndexOf(". ");
  return (i > 60 ? cut.slice(0, i + 1) : cut + "…");
}
function section(text: string, name: string): string {
  const re = new RegExp(`^==\\s*${name}\\s*==\\s*$`, "mi");
  const m = re.exec(text); if (!m) return "";
  const rest = text.slice(m.index + m[0].length);
  const n = /^==[^=].*==\s*$/m.exec(rest);
  return n ? rest.slice(0, n.index) : rest;
}
// Parse {{see|name=..|content=..}} style listings, handling nested templates.
function listings(text: string, kinds: string[]): Record<string, string>[] {
  const out: Record<string, string>[] = [];
  const re = new RegExp(`\\{\\{\\s*(${kinds.join("|")})\\s*\\|`, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    let depth = 0, i = m.index;
    for (; i < text.length - 1; i++) {
      if (text[i] === "{" && text[i + 1] === "{") { depth++; i++; }
      else if (text[i] === "}" && text[i + 1] === "}") { depth--; i++; if (depth === 0) break; }
    }
    const body = text.slice(m.index + 2, i - 1);
    const fields: Record<string, string> = {};
    // split on top-level pipes
    let d = 0, cur = "", parts: string[] = [];
    for (let k = 0; k < body.length; k++) {
      const c = body[k];
      if ((c === "{" || c === "[") ) d++; else if (c === "}" || c === "]") d--;
      if (c === "|" && d === 0) { parts.push(cur); cur = ""; } else cur += c;
    }
    parts.push(cur);
    for (const p of parts.slice(1)) { const e = p.indexOf("="); if (e > 0) fields[p.slice(0, e).trim().toLowerCase()] = p.slice(e + 1).trim(); }
    fields._kind = m[1].toLowerCase();
    out.push(fields);
  }
  return out;
}
const INDOOR = /museum|gallery|palace|church|cathedral|basilica|monastery|aquarium|theat|cinema|market hall|library|mall|temple hall|indoor|exhibit|oceanarium|hall\b|tower|shrine museum|castle interior/i;
const isIndoor = (s: string) => INDOOR.test(s);



async function nearbyQids(p: Place): Promise<string[]> {
  const d = await getJSON<any>(`https://en.wikipedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${p.lat}|${p.lon}&ggsradius=10000&ggslimit=300&prop=pageprops&ppprop=wikibase_item&format=json&formatversion=2`);
  return (d.query?.pages || []).map((pg: any) => pg.pageprops?.wikibase_item).filter(Boolean);
}
// Wider-radius search (CirrusSearch nearcoord) for day trips and activity-specific places like ski fields
async function searchQids(p: Place, query: string, km: number, limit = 25): Promise<string[]> {
  const d = await getJSON<any>(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(`${query} nearcoord:${km}km,${p.lat},${p.lon}`)}&gsrlimit=${limit}&prop=pageprops&ppprop=wikibase_item&format=json&formatversion=2`).catch(() => null);
  return (d?.query?.pages || []).sort((a: any, b: any) => (a.index ?? 0) - (b.index ?? 0)).map((pg: any) => pg.pageprops?.wikibase_item).filter(Boolean);
}
// Places people live in, not things to visit
const SETTLEMENT_C = /suburb|locality|town\b|village|hamlet|populated place|settlement|census|urban area|city\b|municipality|county|district|statistical area|unincorporated|barrio|neighbo|ward|census tract/i;
const SETTLEMENT_D = /^(suburb|locality|town|village|hamlet|small town|neighbourhood|neighborhood|residential|census|populated|city|municipality|district|area)\b|\b(suburb|locality|census-designated|populated place)\b/i;
const SKI_C = /ski (resort|area|field)|skiing area|ski station|winter sports resort/i;
const SIGHT = /museum|palace|castle|cathedral|church|temple|shrine|park|garden|monument|tower|square|plaza|market|monastery|basilica|gallery|fort|viewpoint|aquarium|zoo|landmark|tourist|historic|memorial|bridge|statue|neighbo|quarter|district|street|avenue|abbey|mosque|synagogue|ruins|beach|lake|observ|theatre|opera|stadium|arch|gate|fountain|sanctuary|pagoda|cemetery/i;
const NOT_SIGHT = /railway station|metro station|subway station|school|university|hospital|company|business|bank|ministry|embassy|hotel|office|stock exchange|university|college|diocese|archdiocese|stadium|sports venue|skyscraper|office building|human settlement|parish|ward of|municipality|civil parish|administrative|electoral|road\b|highway|line\b|airport|organization|enterprise|newspaper|television|football club|family name|given name|disambiguation/i;

export type Setting = "indoor" | "outdoor" | "mixed";
// Classes (Wikidata instance-of labels) that are not visitor attractions
const BAD_CLASS = /massacre|attack|incident|disaster|battle|event|fire\b|riot|stock exchange|skyscraper|office building|office|headquarters|bank|ministry|government|embassy|consulate|company|business|enterprise|corporation|university|college|school|hospital|hotel|railway station|metro station|train station|station|stadium|sports venue|arena|diocese|archdiocese|courthouse|prison|police|parliament building|legislative|city hall|residential|apartment|shopping|department store|organization|broadcaster|research|military|port|airport|interchange|road|street|highway|line|human settlement|administrative|ward|district of|neighborhood|quarter|commercial building|high-rise|tower block|destroyed|demolished|former|trade fair|convention center/i;
const NAME_BAD = /stock exchange|headquarters|\bHQ\b|ministry|embassy|bank\b|office|university|station|stadium|hotel|diocese|archdiocese|bishopric|episcopal see/i;
const INDOOR_C = /museum|gallery|theatre|theater|opera house|concert hall|aquarium|oceanarium|library|cinema|planetarium|exhibition|church|cathedral|basilica|chapel|mosque|synagogue|indoor|market hall|arcade/i;
const MIXED_C = /winery|vineyard|wine estate|palace|castle|monastery|abbey|temple|shrine|fortress|fort\b|citadel|zoo|botanical garden|tower|observation|complex|market|historic site|world heritage|ruins|mausoleum|imperial|royal residence|lift|elevator/i;
const OUTDOOR_C = /park|garden|square|plaza|bridge|monument|statue|memorial|viewpoint|street|avenue|beach|lake|river|mountain|hill|fountain|gate|arch|cemetery|neighbo|promenade|pier|waterfront|landmark/i;
function setting(text: string): Setting {
  // Gardens, parks, zoos and theme parks are outdoor, even if another class looks indoor or mixed.
  if (/\b(theme park|amusement park|water park|zoo|botanical garden|nature reserve|arboretum|playground)\b/i.test(text)
    || (/\b(garden|park|trail|beach)\b/i.test(text) && !/\b(car park|parking|business park|industrial park|museum|gallery|theatre|theater)\b/i.test(text))) {
    return "outdoor";
  }
  if (MIXED_C.test(text)) return "mixed";
  if (INDOOR_C.test(text)) return "indoor";
  if (OUTDOOR_C.test(text)) return "outdoor";
  return "mixed";
}
async function pageviews(titles: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  for (let i = 0; i < titles.length; i += 50) {
    let cont = "";
    for (let k = 0; k < 10; k++) {
      const d = await getJSON<any>(`https://en.wikipedia.org/w/api.php?action=query&prop=pageviews&pvipdays=14&redirects=1&titles=${titles.slice(i, i + 50).map(encodeURIComponent).join("|")}&format=json&formatversion=2${cont}`).catch(() => null);
      const redir = new Map<string, string>((d?.query?.redirects || []).map((r: any) => [r.to, r.from]));
      for (const pg of d?.query?.pages || []) if (pg.pageviews) { const v = Object.values(pg.pageviews).reduce((s: number, x: any) => s + (x || 0), 0) as number; out.set(pg.title, v); if (redir.has(pg.title)) out.set(redir.get(pg.title)!, v); }
      if (!d?.continue) break; cont = "&" + new URLSearchParams(d.continue).toString();
    }
  }
  return out;
}

// Real drive times from the public OSRM demo router (free, no key); straight-line × 1.4 road factor at 60 km/h as fallback
async function driveMinutes(p: Place, dests: { lat: number; lon: number; factor?: number }[]): Promise<{ min: number; src: "osrm" | "estimate" }[]> {
  // one batched OSRM table request for all destinations; minutes = km × road factor at 60 km/h
  const est = dests.map(d => ({ min: Math.round(haversine(p, d) * (d.factor ?? 1.4)), src: "estimate" as const }));
  if (!dests.length) return est;
  try {
    const coords = [p, ...dests].map(c => `${c.lon.toFixed(5)},${c.lat.toFixed(5)}`).join(";");
    const d = await getJSON<any>(`https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration`, 12000);
    const row: (number | null)[] = d?.durations?.[0] || [];
    // If OSRM had to snap a point >2 km to reach a road (mountain ranges, parks), its time is for the wrong place — use the estimate
    return dests.map((_, i) => row[i + 1] != null && (d.destinations?.[i + 1]?.distance ?? 0) <= 2000 ? { min: Math.round(row[i + 1]! / 60), src: "osrm" as const } : est[i]);
  } catch { return est; }
}

/** Fill missing driveMin values from a batched OSRM table (or a road-factor estimate). */
export async function annotateDriveTimes<T extends { lat?: number; lon?: number; driveMin?: number; driveSrc?: string }>(place: Place, items: T[]): Promise<T[]> {
  const need = items.map((it, i) => ({ it, i, has: it.driveMin != null || it.lat == null || it.lon == null }));
  const dests = need.filter(n => !n.has).map(n => ({ lat: n.it.lat as number, lon: n.it.lon as number }));
  if (!dests.length) return items;
  const times = await driveMinutes(place, dests);
  let j = 0;
  return items.map(it => {
    if (it.driveMin != null || it.lat == null || it.lon == null) return it;
    const t = times[j++];
    return t ? { ...it, driveMin: t.min, driveSrc: t.src } : it;
  });
}

export const MAX_DRIVE_MIN = 150;

// Wikidata SPARQL (free, no key): museums, galleries, theatres, cinemas, aquariums, planetariums, market halls within 10 km,
// including ones with no English Wikipedia article
export const elsewhere = (f: { description?: string }, p: { name: string; admin1?: string; country?: string }) => {
  const m = (f.description || "").match(/(?:originat\w*|originally|speciality|specialty|delicacy|typical)[^.]{0,30}?\b(?:from|of|in)\s+(?:the\s+)?(\p{Lu}[\p{L}-]+)/u);
  if (!m) return false; const w = m[1].toLowerCase();
  return ![p.name, p.admin1, p.country].some(x => x && x.toLowerCase().includes(w));
};
const wikidataIndoor = (p: Place) => cached(`wdIndoor|${p.lat.toFixed(3)},${p.lon.toFixed(3)}`, () => wikidataIndoor0(p));
async function wikidataIndoor0(p: Place): Promise<Highlight[]> {
  const q = `SELECT ?i ?l ?cl ?c WHERE { SERVICE wikibase:around { ?i wdt:P625 ?c. bd:serviceParam wikibase:center "Point(${p.lon} ${p.lat})"^^geo:wktLiteral; wikibase:radius "10". } VALUES ?k { wd:Q33506 wd:Q1007870 wd:Q207694 wd:Q24354 wd:Q41253 wd:Q2281788 wd:Q57660343 wd:Q11315 wd:Q15206070 } ?i wdt:P31/wdt:P279? ?k. ?i rdfs:label ?l. FILTER(LANG(?l) IN ("en","mul")) OPTIONAL { ?k rdfs:label ?cl FILTER(LANG(?cl) = "en") } } LIMIT 80`;
  try {
    const r = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`, { headers: { "User-Agent": UA, Accept: "application/sparql-results+json" }, signal: AbortSignal.timeout(7000) });
    if (!r.ok) return [];
    const j: any = await r.json(); const seen = new Set<string>();
    const rank = (c: string) => /art museum|gallery/.test(c) ? 0 : /museum/.test(c) ? 1 : /aquarium|planetarium/.test(c) ? 2 : /theat|performing/.test(c) ? 3 : /market/.test(c) ? 4 : 5;
    return j.results.bindings.filter((b: any) => !/shopping/i.test(b.cl?.value || "") && !seen.has(b.l.value) && seen.add(b.l.value))
      .map((b: any) => { const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(b.c?.value || ""); const cl = b.cl?.value || "indoor venue"; return { name: b.l.value as string, description: cl, setting: "indoor" as const, indoor: true, type: cl, source: "Wikidata", url: b.i.value, lat: m ? +m[2] : undefined, lon: m ? +m[1] : undefined, _r: rank(cl) }; })
      .sort((a: any, b: any) => a._r - b._r).map(({ _r, ...h }: any) => h as Highlight);
  } catch { return []; }
}

// OpenStreetMap (Overpass, free, no key): named museums, galleries, aquariums, theatres, cinemas near the centre
const osmIndoor = (p: Place) => cached(`osmIndoor|${p.lat.toFixed(3)},${p.lon.toFixed(3)}`, () => osmIndoor0(p));
async function osmIndoor0(p: Place): Promise<Highlight[]> {
  const q = `[out:json][timeout:4];(nwr(around:10000,${p.lat},${p.lon})["tourism"~"^(museum|gallery|aquarium)$"]["name"];nwr(around:10000,${p.lat},${p.lon})["amenity"~"^(theatre|cinema|arts_centre|planetarium)$"]["name"];);out center 60;`;
  // Public Overpass instances are busy: POST (GET gets 406), retry briefly, then try a mirror
  // Optional extra: one ~4 s attempt per mirror, raced, never blocks generation for long
  const one = async (host: string): Promise<Highlight[]> => {
      const r = await fetch(host, { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(4000) });
      if (!r.ok) throw new Error("overpass " + r.status);
      const d: any = await r.json();
      const rank = (k: string) => ["museum", "gallery", "aquarium", "planetarium", "arts_centre", "theatre", "cinema"].indexOf(k);
      const seen = new Set<string>();
      return (d.elements || []).map((e: any) => ({ e, kind: e.tags.tourism || e.tags.amenity, name: (e.tags["name:en"] || e.tags.name) as string }))
        .filter((x: any) => x.name && x.name.length > 3 && /^\p{Lu}|^\d/u.test(x.name) && !seen.has(x.name) && seen.add(x.name))
        .sort((a: any, b: any) => rank(a.kind) - rank(b.kind))
        .map((x: any) => ({ name: x.name, description: `${x.kind.replace("_", " ")} (OpenStreetMap)`, setting: "indoor" as const, indoor: true, type: x.kind.replace("_", " "), source: "OpenStreetMap", lat: x.e.lat ?? x.e.center?.lat, lon: x.e.lon ?? x.e.center?.lon }));
  };
  return Promise.any(["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"].map(one)).catch(() => []);
}

async function wikidataRank(qids: string[], curated: Set<string>, p: Place, wide: Set<string> = new Set(), ski: Set<string> = new Set(), want = 14): Promise<{ top: Highlight[]; extras: Highlight[] }> {
  const uniq = [...new Set(qids)];
  const ents: any[] = [];
  const chunks = (a: string[]) => Array.from({ length: Math.ceil(a.length / 50) }, (_, i) => a.slice(i * 50, i * 50 + 50));
  for (const d of await Promise.all(chunks(uniq).map(c => getJSON<any>(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${c.join("|")}&props=sitelinks|descriptions|labels|claims&languages=en&format=json`, 12000).catch(() => null))))
    if (d?.entities) ents.push(...Object.values(d.entities));
  // Resolve instance-of (P31) class labels
  const p31 = (e: any): string[] => (e.claims?.P31 || []).map((c: any) => c.mainsnak?.datavalue?.value?.id).filter(Boolean);
  const classIds = [...new Set(ents.flatMap(p31))];
  const classLabel = new Map<string, string>();
  for (const d of await Promise.all(chunks(classIds).map(c => getJSON<any>(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${c.join("|")}&props=labels&languages=en&format=json`, 10000).catch(() => null))))
    for (const [k, v] of Object.entries<any>(d?.entities || {})) classLabel.set(k, v.labels?.en?.value || "");
  let rows = ents.filter(e => e.labels?.en && e.sitelinks?.enwiki).map(e => {
    const classes = p31(e).map(c => classLabel.get(c) || "").filter(Boolean);
    const desc = e.descriptions?.en?.value || "";
    const coord = e.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
    return { id: e.id, name: e.labels.en.value as string, desc, classes, title: e.sitelinks.enwiki.title as string, sl: Object.keys(e.sitelinks).length, lat: coord?.latitude, lon: coord?.longitude };
  });
  const isSight = (r: typeof rows[number]) => {
    const cls = r.classes.join("; ");
    const goodClass = INDOOR_C.test(cls) || MIXED_C.test(cls) || OUTDOOR_C.test(cls) || /tourist attraction|heritage|landmark|monument/i.test(cls);
    const badClass = r.classes.length > 0 && r.classes.every(c => BAD_CLASS.test(c) && !/tourist attraction|heritage|museum|palace|castle|temple|shrine|park|garden|square|tower|market/i.test(c));
    if (r.classes.some(c => /border (checkpoint|crossing)|customs/i.test(c))) return false;
    if (badClass || NAME_BAD.test(r.name) || /stock exchange|skyscraper|office|headquarters|company|bank\b|ministry|embassy/i.test(r.desc)) return false;
    const settlement = r.classes.length > 0 && r.classes.every(c => SETTLEMENT_C.test(c)) || SETTLEMENT_D.test(r.desc);
    if (settlement && !(curated.has(r.id) && /barrio|quarter|neighbo/i.test(r.classes.join(" ") + r.desc))) return false;
    if (SKI_C.test(r.classes.join("; ")) || /ski (area|resort|field)/i.test(r.desc)) return ski.size > 0;
    return goodClass || curated.has(r.id) || (SIGHT.test(r.desc) && !NOT_SIGHT.test(r.desc));
  };
  rows = rows.filter(isSight);
  rows.sort((a, b) => b.sl - a.sl);
  const km = (r: typeof rows[number]) => r.lat != null ? haversine(p, { lat: r.lat, lon: r.lon }) : 0;
  rows = rows.filter(r => km(r) <= 160); // beyond ~2 h each way is not a day trip (and river/region centroids can be far off)
  // Drive times for anything outside the city; drop places more than ~2.5 h each way by road
  const far = rows.filter(r => km(r) > 15 && r.lat != null).slice(0, 80);
  // Mountain access roads (ski fields, parks, peaks) wind far more than city roads: road factor 2.0 instead of 1.4
  const MOUNT = /ski|mountain|peak|range|national park|glacier|summit|volcano|pass\b/i;
  const [dm, pv] = await Promise.all([
    driveMinutes(p, far.map(r => ({ lat: r.lat, lon: r.lon, factor: MOUNT.test(r.classes.join(" ") + " " + r.desc) || ski.has(r.id) ? 2.0 : 1.4 }))),
    pageviews(rows.slice(0, 60).map(r => r.title)),
  ]);
  const drive = new Map(far.map((r, i) => [r.id, dm[i]]));
  rows = rows.filter(r => !(drive.get(r.id)?.min! > MAX_DRIVE_MIN));
  const pool = rows.slice(0, 50);
  // Popularity: log pageviews + log sitelinks, small boost for guide-curated sights
  const score = (r: typeof rows[number]) => Math.log10((pv.get(r.title) || 0) + 10) * 2 + Math.log10(r.sl + 1) + (curated.has(r.id) ? 1 : 0) - (wide.has(r.id) && km(r) > 15 ? 1.5 : 0);
  const skiOrder = [...ski];
  // Ski fields: classed as ski resorts, or a top search hit for "ski area" that is a mountain/range (Coronet Peak, The Remarkables)
  const NOT_ALPINE = /cross-country|nordic|terrain park|snow ?park|snow ?farm|heli-?ski|snowfields?\b|tubing|hillclimb|road\b/i;
  const isSki = (r: typeof rows[number]) => ski.has(r.id) && !NOT_ALPINE.test(r.name + " " + r.desc + " " + r.classes.join(" ")) && (SKI_C.test(r.classes.join("; ")) || /ski/i.test(r.desc) || (skiOrder.indexOf(r.id) < 5 && /mountain|range|peak|snowfield/i.test(r.classes.join("; ") + r.desc)));
  const keepPlace = (r: typeof rows[number]) => isSki(r) || !isBroadRegion({ name: r.name, type: r.classes.join(", "), description: r.desc, classes: r.classes });
  rows = rows.filter(keepPlace);
  const ranked = pool.filter(keepPlace);
  ranked.sort((a, b) => score(b) - score(a));
  // Ski areas first when skiing, then the rest; max 4 day trips so the city still leads
  const skis = rows.filter(isSki).sort((a, b) => (score(b) - skiOrder.indexOf(b.id) * 0.4) - (score(a) - skiOrder.indexOf(a.id) * 0.4)).slice(0, 4);
  let trips = 0;
  const rest = ranked.filter(r => !skis.includes(r) && !isSki(r)).filter(r => !(km(r) > 15) || trips++ < 4);
  const top = [...skis, ...rest].slice(0, want);
  const ex = await getJSON<any>(`https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exsentences=2&exlimit=20&redirects=1&titles=${top.map(t => encodeURIComponent(t.title)).join("|")}&format=json&formatversion=2`).catch(() => null);
  const byTitle = new Map<string, string>();
  for (const pg of ex?.query?.pages || []) byTitle.set(pg.title, pg.extract || "");
  for (const r of ex?.query?.redirects || []) byTitle.set(r.from, byTitle.get(r.to) || "");
  // Extra indoor venues (not shown as highlights) so rainy-day backups can name real places
  const worship = /church|cathedral|basilica|chapel|mosque|synagogue|temple|shrine/i;
  const ext0 = rows.filter(r => !top.includes(r) && !(km(r) > 15) && !isSki(r) && /indoor|mixed/.test(setting(r.classes.join("; ") || r.desc + " " + r.name)) && INDOOR_C.test(r.classes.join("; ") + " " + r.desc + " " + r.name)).sort((a, b) => Number(worship.test(a.classes.join(" "))) - Number(worship.test(b.classes.join(" "))));
  let w = 0; const extras: Highlight[] = ext0.filter(r => !worship.test(r.classes.join(" ")) || w++ < 1).slice(0, 12)
    .map(t => ({ name: t.name, description: t.desc, setting: "indoor" as const, indoor: true, type: t.classes.slice(0, 2).join(", "), source: "Wikipedia/Wikidata", url: `https://en.wikipedia.org/wiki/${encodeURIComponent(t.title.replace(/ /g, "_"))}`, lat: t.lat, lon: t.lon }));
  return { extras, top: top.map(t => {
    const raw = (byTitle.get(t.title) || t.desc).replace(/\s*\([^()]*(\([^()]*\)[^()]*)*\)/g, "").replace(/\s+([,.])/g, "$1");
    const st = setting(t.classes.join("; ") || t.desc + " " + t.name);
    return { name: t.name, description: firstSentences(raw, 240) || t.desc, setting: st, indoor: st === "indoor", type: t.classes.slice(0, 2).join(", "), views30d: pv.get(t.title) || 0, source: "Wikipedia/Wikidata", url: `https://en.wikipedia.org/wiki/${encodeURIComponent(t.title.replace(/ /g, "_"))}`, lat: t.lat, lon: t.lon, ...(() => { const minutes = drive.get(t.id)?.min; const far = minutes != null ? minutes > 60 : km(t) > 40; return far ? { dayTrip: true, distanceKm: Math.round(km(t)) } : {}; })(), ...(isSki(t) ? { ski: true } : {}), ...(drive.get(t.id) ? { driveMin: drive.get(t.id)!.min, driveSrc: drive.get(t.id)!.src } : {}) };
  }) };
}

function haversine(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371, r = (x: number) => x * Math.PI / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

type PlacesOut = { highlights: Highlight[]; indoorExtra: Highlight[]; eats: Eats; sources: string[]; guideUrl?: string };
/** Whole-place result cached in memory + on disk for 24 h (repeat or shared trips are instant). */
export function getPlaces(p: Place, opts: { ski?: boolean; want?: number } = {}): Promise<PlacesOut> {
  return cached(`places|v25|${p.name}|${p.lat.toFixed(3)},${p.lon.toFixed(3)}|${!!opts.ski}|${opts.want || 14}`, async () => { const r = await getPlaces0(p, opts); return r.highlights.length >= 8 && r.eats.restaurants.length >= 4 ? r : (null as any); /* never cache a throttled/partial result */ }).then(async r => tidyPlaceEats(structuredClone(r ?? await getPlaces0(p, opts))));
}
/** v1.20.21: name typos are fixed after the cache, so cached eats show the fix without a cache bump. */
function tidyPlaceEats(r: PlacesOut): PlacesOut {
  for (const e of [...(r.eats?.restaurants || []), ...(r.eats?.cafes || [])]) e.name = tidyPlaceName(e.name);
  return r;
}
async function getPlaces0(p: Place, opts: { ski?: boolean; want?: number } = {}): Promise<PlacesOut> {
  const sources: string[] = [];
  const wdIndoorP = wikidataIndoor(p); const osmP = osmIndoor(p); // start slow optional lookups now
  const page = await wikitext(p.name) ;
  let highlights: Highlight[] = []; let indoorExtra: Highlight[] = []; let wvEats: Eat[] = []; let guideUrl: string | undefined;
  const curated = new Set<string>(); const extra = new Set<string>();
  if (page && !/^#REDIRECT/i.test(page.text) && !/\{\{disamb/i.test(page.text)) {
    guideUrl = `https://en.wikivoyage.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`;
    sources.push(guideUrl);
    const see = section(page.text, "See");
    // Curated sights: wikilinks with Wikidata anchors ([[Page#Q123|Name]]) and {{see|wikidata=Q..}} listings
    for (const m of see.matchAll(/#(Q\d+)\|/g)) curated.add(m[1]);
    for (const f of listings(page.text, ["see"])) if (f.wikidata && /^Q\d+$/.test(f.wikidata)) curated.add(f.wikidata);
    const prefix = "[[" + page.title + "/";
    const subs = [...new Set(page.text.split(prefix).slice(1).map(x => page.title + "/" + x.split(/[|\]#]/)[0]))].slice(0, 12);
    const subTexts = await Promise.all(subs.map(t => wikitext(t)));
    for (const st of subTexts) if (st) for (const f of listings(st.text, ["see"])) if (f.wikidata && /^Q\d+$/.test(f.wikidata)) extra.add(f.wikidata);
    wvEats = [page, ...subTexts.filter(Boolean)].flatMap(pg => wvListings(listings(pg!.text, ["eat", "drink"]), p, clean, pg!.title));
  }
  const hlTask = (async () => { try {
    const [near, wideL, skiL] = await Promise.all([nearbyQids(p), Promise.all([searchQids(p, "tourist attraction", 70, 30), searchQids(p, "museum OR park OR plaza OR church OR winery OR monument OR beach", 40, 30), searchQids(p, "museum OR gallery OR aquarium OR theatre OR market OR library OR planetarium", 12, 40), searchQids(p, "national park OR mountain OR lake OR waterfall OR glacier OR vineyard", 120, 15)]).then(a => [...new Set(a.flat())]), opts.ski ? searchQids(p, "ski area", 80, 15) : Promise.resolve([] as string[])]);
    const want = opts.want || 14;
    const qids = [...curated, ...extra, ...near, ...wideL, ...skiL];
    const rk = await wikidataRank(qids, curated, p, new Set(wideL.filter(q => !near.includes(q))), new Set(skiL), want);
    highlights = rk.top; indoorExtra = rk.extras;
    if (indoorExtra.length < 8) {
      const have = new Set([...highlights, ...indoorExtra].map(h => h.name.toLowerCase()));
      const wd = (await wdIndoorP).filter(h => !have.has(h.name.toLowerCase()) && (have.add(h.name.toLowerCase()), true));
      if (wd.length) { indoorExtra = [...indoorExtra, ...wd].slice(0, 12); sources.push("Wikidata (indoor venues nearby)"); }
      if (indoorExtra.length < 8) {
        const osm = (await osmP).filter(h => !have.has(h.name.toLowerCase()));
        if (osm.length) { indoorExtra = [...indoorExtra, ...osm].slice(0, 12); sources.push("OpenStreetMap (Overpass) indoor venues"); }
      }
    }
    sources.push("Wikidata + Wikipedia (nearby, ranked by notability)");
  } catch (e) { console.warn("highlights failed", e); } })();
  const [, eats] = await Promise.all([hlTask, getEats(p, wvEats)]);
  if (eats.restaurants.some(e => e.source === "OpenStreetMap")) sources.push("OpenStreetMap (Overpass) restaurants & cafés");
  // Near-duplicates: "Table Mountain" vs "Table Mountain National Park" within a few km — keep the higher-ranked one
  const near5 = (a: Highlight, b: Highlight) => a.lat == null || b.lat == null || haversine(a as any, b as any) < 40; // park centroids sit far from the landmark
  const nm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^the /, "");
  // keep the shorter, landmark name ("Table Mountain"), drop the longer umbrella entry
  const tidy = (h: Highlight): Highlight | null => {
    const name = cleanVenueName(h.name);
    if (!name || name.length < 3 || isAdminOrReligiousOrg({ ...h, name })) return null;
    return name === h.name ? h : { ...h, name };
  };
  highlights = highlights.map(tidy).filter((h): h is Highlight => !!h).filter(h => h.ski || !isBroadRegion(h));
  indoorExtra = indoorExtra.map(tidy).filter((h): h is Highlight => !!h).filter(h => !isBroadRegion(h));
  // Keep a few museums, lakes and villages in the top list so ski rest days are not only peaks.
  const restful = [...indoorExtra, ...highlights].filter(h => !h.ski && !isSkiSector(h) && isRestDayFriendly(h));
  const haveN = new Set(highlights.map(h => h.name.toLowerCase()));
  const boost = restful.filter(h => haveN.has(h.name.toLowerCase()) || (haveN.add(h.name.toLowerCase()), true)).slice(0, 3);
  if (boost.length) {
    highlights = [...boost, ...highlights.filter(h => !boost.some(b => b.name.toLowerCase() === h.name.toLowerCase()))];
  }
  // Drop "Table Mountain National Park" when "Table Mountain" exists, but keep "Matterhorn Museum".
  highlights = highlights.filter(h => isRestDayFriendly(h) || isMajorAttraction(h) || !highlights.some(o => o !== h && !o.ski && nm(h.name) !== nm(o.name) && nm(h.name).includes(nm(o.name)) && near5(o, h)));
  { const seenN = new Set<string>(); highlights = highlights.filter(h => { const k = nm(h.name); if (seenN.has(k)) return false; seenN.add(k); return true; }); }
  // Prefer items with real descriptions
  highlights.sort((a, b) => Number(!!b.ski) - Number(!!a.ski) || Number(b.description.length > 40) - Number(a.description.length > 40));
  highlights = preferFamilySights(filterHighlightList(highlights));
  indoorExtra = filterHighlightList(indoorExtra);
  if (eats?.restaurants) eats.restaurants = eats.restaurants.filter(e => !isJunkEat(e) && !isNamelessFoodStall(e));
  if (eats?.cafes) eats.cafes = eats.cafes.filter(e => !isJunkEat(e) && !isNamelessFoodStall(e));
  return { indoorExtra, highlights: highlights.slice(0, Math.max(12, opts.want || 0)), eats, sources, guideUrl };
}
