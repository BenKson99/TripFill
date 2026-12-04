import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pinsFor, pinPopupLine, mapExtraLegend, RAIN_LEGEND, OTHER_LEGEND, RAIN_PIN_COLOR, QUIET_PIN_COLOR } from "../src/MapView.js";
import { mapHighlights, showsHighlightCard } from "../shared/mapPlaces.js";
import { kidSourceLabel, kidSourceText, MORE_ABOUT_PLACE, mapPinsToShow } from "../shared/kidLabels.js";
import { dayHeadingWeather } from "../shared/precip.js";
import { avoidMorningOnlyRainBackups, allDayRainFallbacks, isMorningOnlyRainIdea, curatedIndoorBackups, applyKidPlaceHints } from "../shared/interestVenues.js";

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const mapSrc = readFileSync(new URL("../src/MapView.tsx", import.meta.url), "utf8");
const activity = readFileSync(new URL("../server/activityItinerary.ts", import.meta.url), "utf8");

const LONG = "Weather guess from past years (real forecast shows ~2 weeks before)";
const itinerary = [
  { label: "Day 1 · Thu, Jul 1 · Arrive", morning: "Travel & check in", afternoon: "Easy walk", evening: "Dinner nearby: Zippy's" },
  { label: "Day 2 · Fri, Jul 2", morning: "Pearl Harbor — USS Arizona Memorial boat ride (a grown-up books ahead)", afternoon: "Hotel pool or a quiet rest at the hotel", evening: "Early dinner", rainyBackup: "If it rains: Hawaii Children's Discovery Center (hands-on play for kids — open mornings)" },
  { label: "Day 3 · Sat, Jul 3", morning: "🏖 Kailua Beach", afternoon: "Pool time", evening: "Family luau", rainyBackup: "If it rains: Royal Hawaiian Center (covered shops)" },
  { label: "Day 4 · Sun, Jul 4", morning: "🏖 Laniakea Beach", afternoon: "Nap and pool break", evening: "Casual family dinner", rainyBackup: "If it rains: Pacific Aviation Museum Pearl Harbor (real planes up close)" },
  { label: "Day 5 · Mon, Jul 5", morning: "Diamond Head crater hike", afternoon: "Waikiki Aquarium", evening: "Dinner", rainyBackup: "If it rains: USS Missouri (battleship you can walk through)" },
  { label: "Day 6 · Tue, Jul 6", morning: "🏖 Ala Moana Beach", afternoon: "Shady picnic", evening: "Food court dinner", rainyBackup: "If it rains: USS Bowfin (submarine you can walk through)" },
  { label: "Day 7 · Wed, Jul 7", morning: "Beginner surf lesson at Waikiki", afternoon: "Bishop Museum", evening: "Kids' choice dinner", rainyBackup: "If it rains: ʻIolani Palace" },
  { label: "Day 8 · Thu, Jul 8 · Depart", morning: "Pack & check out", afternoon: "Last souvenir/coffee stop", evening: "Travel home" },
];
const H = (name: string, extra: any = {}) => ({ name, lat: 21.3, lon: -157.8, source: "Wikipedia/Wikidata", url: "https://en.wikipedia.org/wiki/X", description: "A real place with a real description for families.", setting: "indoor", indoor: true, ...extra });
const plan = {
  input: { travelers: 5, members: [{ type: "woman" }, { type: "man" }, { type: "girl", age: 10 }, { type: "boy", age: 8 }, { type: "grandparent" }], interests: "volcano, turtles" },
  itinerary,
  highlights: [
    H("USS Arizona Memorial"), H("USS Missouri"), H("USS Bowfin"), H("Pacific Aviation Museum Pearl Harbor"),
    H("Honolulu Museum of Art"),
    H("First Hawaiian Center", { type: "skyscraper", setting: "mixed", indoor: false, description: "Tallest office skyscraper in Hawaii, home of a bank." }),
    { name: "Bishop Museum", source: "TripFill", setting: "indoor", indoor: true, description: "Hawaiian history museum." },
  ],
};

test("v1.20.24: rain-backup pins say they are rain ideas, not 'Not in your days'", () => {
  const pins = pinsFor(mapHighlights(plan), itinerary);
  const by = (n: string) => pins.find(p => p.name === n)!;
  assert.equal(pinPopupLine(by("USS Missouri")), "Rain idea for Day 5 (only if it rains)");
  assert.equal(pinPopupLine(by("USS Bowfin")), "Rain idea for Day 6 (only if it rains)");
  assert.equal(pinPopupLine(by("Pacific Aviation Museum Pearl Harbor")), "Rain idea for Day 4 (only if it rains)");
  assert.equal(pinPopupLine(by("USS Arizona Memorial")), "Day 2 · Fri, Jul 2 · morning");
  // A place truly not on any day and not a rain idea keeps the old words.
  assert.equal(pinPopupLine(by("Honolulu Museum of Art")), "Not in your days");
  for (const n of ["USS Missouri", "USS Bowfin", "Pacific Aviation Museum Pearl Harbor"]) assert.notEqual(pinPopupLine(by(n)), "Not in your days");
  // Legend: rain ideas get their own row and color; the grey row only when a plain other place shows.
  const all = mapExtraLegend(mapPinsToShow(pins, true));
  assert.deepEqual(all.map(l => l.label), [RAIN_LEGEND, OTHER_LEGEND, "Middle of town"]);
  assert.equal(all[0].color, RAIN_PIN_COLOR); assert.equal(all[1].color, QUIET_PIN_COLOR);
  assert.equal(RAIN_LEGEND, "Rain ideas (only if it rains)");
  const rainOnly = mapExtraLegend(pins.filter(p => p.day != null || p.rainDays?.length));
  assert.ok(!rainOnly.some(l => l.label === OTHER_LEGEND), "no 'not in your days' row when every hidden pin is a rain idea");
  // Default view still shows only day pins (rain ideas come back with the show-all link).
  assert.deepEqual(mapPinsToShow(pins).map(p => p.name), ["USS Arizona Memorial"]);
  assert.match(mapSrc, /div\.append\(pinPopupLine\(p\)\)/);
  assert.match(app, /mapExtraLegend\(mapPinsToShow\(pins, mapAll\)/);
  assert.doesNotMatch(app, /label: "Other places \(not in your days\)"/);
});

test("v1.20.24: no orphan pins — a place with no card and no day/rain role gets no pin; the dark dot is explained", () => {
  const kids = true;
  const fhc = plan.highlights.find(h => h.name === "First Hawaiian Center")!;
  assert.equal(showsHighlightCard(fhc, plan, kids), false, "office tower has no card for kids");
  const names = pinsFor(mapHighlights(plan), itinerary).map(p => p.name);
  assert.ok(!names.includes("First Hawaiian Center"));
  // Every pin is either a card or has a day/rain role; nothing new is made up (only places with real coordinates).
  for (const p of pinsFor(mapHighlights(plan), itinerary)) {
    const h = plan.highlights.find(x => x.name === p.name)!;
    assert.ok(showsHighlightCard(h, plan, kids) || p.day != null || p.rainDays?.length, p.name);
    assert.equal(p.lat, (h as any).lat); assert.equal(p.lon, (h as any).lon);
  }
  assert.ok(!names.includes("Bishop Museum"), "no coordinates → no pin (none invented)");
  // Cards and pins use the same card rule.
  assert.match(app, /filter\(\(h: Any\) => showsHighlightCard\(h, plan, kids\)\)/);
  assert.match(app, /pinsFor\(mapHighlights\(plan\), plan\.itinerary \|\| \[\]\)/);
  // The dark center dot has a legend row and a tooltip.
  assert.equal(mapExtraLegend([]).at(-1)!.label, "Middle of town");
  assert.equal(mapExtraLegend([], true).at(-1)!.label, "Middle of each town");
  assert.match(mapSrc, /Middle of \$\{name\}/); // v1.20.29: moved into middleTooltip(name)
});

test("v1.20.24: no 'Source: TripFill' on cards the trip adds itself", () => {
  assert.equal(kidSourceLabel("TripFill", "Bishop Museum"), "");
  assert.equal(kidSourceText("TripFill", "Bishop Museum"), "");
  assert.doesNotMatch(kidSourceText("TripFill"), /tripfill/i);
  // Sourced cards keep their labels; Wikidata-only cards keep "More about this place".
  assert.equal(kidSourceText("Wikipedia/Wikidata", "USS Missouri"), "Source: Wikipedia");
  assert.equal(kidSourceText("Wikivoyage"), "Source: Wikivoyage");
  assert.equal(kidSourceText("OpenStreetMap"), "Source: OpenStreetMap");
  assert.equal(kidSourceLabel("Wikidata"), MORE_ABOUT_PLACE);
  assert.match(app, /return !lab \? OFFICIAL_SITE_LINE/); // v1.20.25: one shared line
  assert.doesNotMatch(app, /provenance unavailable/);
});

test("v1.20.24: day headings are short — no repeated 'Weather guess from past years'", () => {
  const w = (n: number) => `${LONG} · Usually sunny · {tr:22:${n}}`;
  assert.equal(dayHeadingWeather(w(28), true, "typical"), "Weather guess · Usually sunny · {tr:22:28}");
  assert.equal(dayHeadingWeather(w(29), false, "typical"), "Usually sunny · {tr:22:29}");
  for (let i = 0; i < 8; i++) assert.doesNotMatch(dayHeadingWeather(w(28), i === 0, "typical"), /from past years/);
  // Mixed forecast + guess trips keep a short "Weather guess" so a guess day doesn't look like a forecast.
  assert.equal(dayHeadingWeather(w(28), false, "mixed"), "Weather guess · Usually sunny · {tr:22:28}");
  assert.equal(dayHeadingWeather("Open-Meteo forecast · Rain", false, "forecast"), "Open-Meteo forecast · Rain");
  // Old saved plans' "quick showers" phrase still goes.
  assert.equal(dayHeadingWeather(`${LONG} · Usually sunny · quick showers are common but short`, false, "typical"), "Usually sunny");
  assert.match(app, /dayHeadingWeather\(d\.weather, i === 0, plan\.weather\?\.source\)/);
});

test("v1.20.24: a morning-only rain idea moves off a day whose outing is already in the morning", () => {
  assert.ok(isMorningOnlyRainIdea("If it rains: Hawaii Children's Discovery Center (hands-on play for kids — open mornings)"));
  assert.ok(!isMorningOnlyRainIdea("If it rains: USS Missouri"));
  const days = structuredClone(itinerary);
  const travel = (d: any) => /arrive|depart/i.test(d.label);
  const dest = "Honolulu, Hawaii, United States";
  avoidMorningOnlyRainBackups(days, [...curatedIndoorBackups(dest), ...plan.highlights], travel, allDayRainFallbacks(dest));
  applyKidPlaceHints(days, [...curatedIndoorBackups(dest), ...plan.highlights, ...allDayRainFallbacks(dest)]);
  assert.doesNotMatch(days[1].rainyBackup!, /Discovery Center|open mornings/);
  assert.match(days[1].rainyBackup!, /^If it rains: Ala Moana Center \(big mall with covered walkways and a food court, open all day\)$/);
  // Every rain idea is still different, and Missouri/Bowfin stay on Day 5 / Day 6 (the Pearl Harbor note's days).
  const baks = days.map(d => d.rainyBackup).filter(Boolean).map(b => b!.replace(/\s*\(.*$/, ""));
  assert.equal(new Set(baks).size, baks.length);
  assert.match(days[4].rainyBackup!, /USS Missouri/); assert.match(days[5].rainyBackup!, /USS Bowfin/);
  // With an unused real kid museum, that wins over the all-day fallback.
  const spare = structuredClone(itinerary); spare[6].afternoon = "Pool time";
  avoidMorningOnlyRainBackups(spare, [...curatedIndoorBackups(dest)], travel, allDayRainFallbacks(dest));
  assert.match(spare[1].rainyBackup!, /^If it rains: Bishop Museum/);
  // A free morning keeps the morning-only idea (it still fits there).
  const free = [{ label: "Day 2", morning: "Hotel pool or a quiet rest at the hotel", afternoon: "Bishop Museum", rainyBackup: "If it rains: Hawaii Children's Discovery Center (hands-on play for kids — open mornings)" }];
  avoidMorningOnlyRainBackups(free, curatedIndoorBackups(dest), undefined, allDayRainFallbacks(dest));
  assert.match(free[0].rainyBackup, /Discovery Center/);
  // No fallback and no unused indoor place → leave it (never invent a venue).
  const none = [{ label: "Day 2", morning: "Pearl Harbor", rainyBackup: "If it rains: Hawaii Children's Discovery Center" }];
  avoidMorningOnlyRainBackups(none, [], undefined, []);
  assert.match(none[0].rainyBackup, /Discovery Center/);
  assert.deepEqual(allDayRainFallbacks("London, England, United Kingdom"), []);
  assert.ok(allDayRainFallbacks(dest).every(f => !("lat" in f)), "fallbacks have no coordinates, so no invented pins");
  // Runs before the kid hints and before the Pearl Harbor note, so the note's day numbers are counted after the swap.
  const a = activity.indexOf("avoidMorningOnlyRainBackups(days"), b = activity.indexOf("applyKidPlaceHints(days"), c = activity.indexOf("explainPearlOptional(days)");
  assert.ok(a > 0 && a < b && b < c);
});
