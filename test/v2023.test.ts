import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { formatPlaceDistance, placeDistanceUnit, formatDistance } from "../shared/distance.js";
import { kidSourceLabel, kidSourceText, sameNamePlacesLine, MORE_ABOUT_PLACE, eatTagLabel } from "../shared/kidLabels.js";
import { mergeTwinsForMap, dropSamePlaceTwins } from "../shared/funHints.js";
import { pinsFor } from "../src/MapView.js";
import { highlightReason } from "../shared/familyPlaces.js";
import { dropRainReason, scheduledHighlightDay } from "../shared/highlightSchedule.js";
import { eatCuisineLabel, dinnerFoodHint } from "../shared/familyEats.js";

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");

test("v1.20.23: a US plan shows venue distances in miles and feet, kid-plain, no made-up precision", () => {
  assert.equal(placeDistanceUnit("US"), "mi");
  assert.equal(placeDistanceUnit("us"), "mi");
  assert.equal(placeDistanceUnit("PR"), "mi");
  const mi = (km: number) => formatPlaceDistance(km, "mi");
  assert.equal(mi(0.9), "about half a mile", "900 m");
  assert.equal(mi(1.2), "about three quarters of a mile");
  assert.equal(mi(1.6), "about 1 mile");
  assert.equal(mi(2.1), "about 1.5 miles");
  assert.equal(mi(5.3), "about 3.5 miles");
  assert.equal(mi(8.3), "about 5 miles", "8.3 km");
  assert.equal(mi(0.15), "about 500 feet");
  assert.equal(mi(0.01), "about 100 feet");
  assert.equal(mi(0.45), "about a quarter mile");
  assert.equal(mi(30), "about 19 miles");
  for (const km of [0.05, 0.3, 0.9, 1.2, 2.1, 8.3, 25]) assert.doesNotMatch(mi(km), /\bkm\b|\d m\b|\d\.\d\d/);
  assert.equal(formatPlaceDistance(NaN, "mi"), "");
});

test("v1.20.23: non-US plans keep metric venue distances (London, Paris, Cancún)", () => {
  for (const cc of ["GB", "FR", "MX", "JP", "", undefined]) assert.equal(placeDistanceUnit(cc), "km");
  const k = (km: number) => formatPlaceDistance(km, "km");
  assert.equal(k(0.9), "900 m");
  assert.equal(k(1.2), "1.2 km");
  assert.equal(k(8.3), "8.3 km");
  // The flight/drive distance in the trip snapshot still follows the Settings unit (unchanged).
  assert.equal(formatDistance(4300, "mi"), "2,672 miles");
  // The Restaurants line uses the place's country, not hard-coded metres/km.
  assert.match(app, /formatPlaceDistance\(f\.km, placeDistanceUnit\(/);
  assert.doesNotMatch(app, /Math\.round\(f\.km \* 1000\) \+ " m"/);
});

test("v1.20.23: look-alike chain line is kid-plain", () => {
  assert.equal(sameNamePlacesLine(4), "There are a few places with this name. Go to the one closest to you.");
  assert.equal(sameNamePlacesLine(2), "There are two places with this name. Go to the one closest to you.");
  assert.equal(sameNamePlacesLine(9), "There are lots of places with this name. Go to the one closest to you.");
  assert.equal(sameNamePlacesLine(1), "");
  assert.doesNotMatch(app, /around town — go to the closest one/);
  assert.match(app, /sameNamePlacesLine\(branchesOf\(f\)\)/);
});

const honoluluItin = [
  { label: "Day 1 · Thu, Jul 1 · Arrive", morning: "Travel & check in", afternoon: "", evening: "" },
  { label: "Day 2 · Fri, Jul 2", morning: "Pearl Harbor — USS Arizona Memorial boat ride", afternoon: "Hotel pool", evening: "", rainyBackup: "If it rains: Hawaii Children's Discovery Center (hands-on play for kids — open mornings)" },
  { label: "Day 7 · Wed, Jul 7", morning: "Beginner surf lesson at Waikiki", afternoon: "Bishop Museum (walk-through volcano, lava show and planetarium)", evening: "", rainyBackup: "If it rains: ʻIolani Palace (where Hawaii's kings and queens lived)" },
];
const cemetery = { name: "National Memorial Cemetery of the Pacific", lat: 21.31235, lon: -157.8463, source: "Wikipedia/Wikidata", setting: "outdoor" };
const punchbowl = { name: "Punchbowl Crater", lat: 21.3125, lon: -157.8458, source: "Wikipedia/Wikidata", setting: "outdoor" };

test("v1.20.23: a merged Punchbowl twin leaves no extra 'Punchbowl Crater' pin on the map", () => {
  const hl = [{ name: "USS Arizona Memorial", lat: 21.3649, lon: -157.95 }, cemetery, punchbowl];
  const used = (h: any) => !!scheduledHighlightDay(h.name, honoluluItin);
  assert.deepEqual(dropSamePlaceTwins(hl, used).map(h => h.name), ["USS Arizona Memorial", "National Memorial Cemetery of the Pacific"]);
  const pins = pinsFor(mergeTwinsForMap(hl, used), honoluluItin);
  assert.deepEqual(pins.map(p => p.name), ["USS Arizona Memorial", "National Memorial Cemetery of the Pacific"]);
  assert.ok(!pins.some(p => /punchbowl/i.test(p.name)));
  // Order doesn't matter: Punchbowl first still keeps the cemetery pin.
  assert.deepEqual(pinsFor(mergeTwinsForMap([punchbowl, cemetery], used), honoluluItin).map(p => p.name), ["National Memorial Cemetery of the Pacific"]);
});

test("v1.20.23: when only the dropped twin has a real map spot, the kept card uses it (nothing made up)", () => {
  const noXY = { name: "National Memorial Cemetery of the Pacific", source: "Wikipedia/Wikidata" };
  const merged = mergeTwinsForMap([noXY, punchbowl] as any[]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].name, "National Memorial Cemetery of the Pacific");
  assert.equal(merged[0].lat, punchbowl.lat);
  assert.equal(merged[0].lon, punchbowl.lon);
  assert.equal((noXY as any).lat, undefined, "the stored card is not changed");
  // Neither twin has a spot → no pin at all, never an invented one.
  const pins = pinsFor(mergeTwinsForMap([{ name: "Big Ben" }, { name: "Elizabeth Tower" }] as any[]), []);
  assert.deepEqual(pins, []);
  // The other known aliases follow the same rule.
  const lib = pinsFor(mergeTwinsForMap([{ name: "Statue of Liberty", lat: 40.6892, lon: -74.0445 }, { name: "Liberty Island", lat: 40.6897, lon: -74.0454 }]), []);
  assert.deepEqual(lib.map(p => p.name), ["Statue of Liberty"]);
  const parl = pinsFor(mergeTwinsForMap([{ name: "Houses of Parliament", lat: 51.4995, lon: -0.1248 }, { name: "Palace of Westminster", lat: 51.4994, lon: -0.1246 }]), []);
  assert.deepEqual(parl.map(p => p.name), ["Palace of Westminster"]);
  // The Plan's map uses the merge.
  // v1.20.24: the twin merge moved into mapHighlights (shared/mapPlaces.ts).
  assert.match(app, /pinsFor\(mapHighlights\(plan\)/);
  assert.match(readFileSync(new URL("../shared/mapPlaces.ts", import.meta.url), "utf8"), /return mergeTwinsForMap\(/);
});

test("v1.20.23: Wikidata-only cards say 'More about this place', not the place name or 'Wikidata'", () => {
  assert.equal(kidSourceLabel("Wikidata", "Ewa Plantation Beach"), MORE_ABOUT_PLACE);
  assert.equal(kidSourceText("Wikidata", "Hickam Harbor Beach"), "More about this place");
  assert.equal(kidSourceText("Wikipedia/Wikidata", "Bishop Museum"), "Source: Wikipedia");
  assert.equal(kidSourceText("https://en.wikivoyage.org/wiki/Honolulu"), "Source: Wikivoyage");
  assert.equal(kidSourceText(undefined), "Source");
  for (const s of ["Wikidata", "wikidata (indoor venues nearby)"]) {
    const t = kidSourceText(s, "Ewa Plantation Beach");
    assert.doesNotMatch(t, /wikidata|provenance unavailable|Ewa Plantation/i);
  }
  assert.match(app, /lab === MORE_ABOUT_PLACE/);
  assert.doesNotMatch(app, /provenance unavailable/i);
});

test("v1.20.23: a place already on a day doesn't also say 'A good pick on a rainy day'", () => {
  const bishop = { name: "Bishop Museum", setting: "indoor", indoor: true, source: "TripFill" };
  const reason0 = highlightReason(bishop, true);
  const day = scheduledHighlightDay(bishop.name, honoluluItin);
  assert.ok(day, "Bishop Museum is on Day 7");
  assert.doesNotMatch(dropRainReason(reason0), /rainy day/i);
  // Places not on any day still get the tag.
  assert.match(highlightReason({ name: "Honolulu Museum of Art", type: "art museum", setting: "indoor", indoor: true }, true), /A good pick on a rainy day/);
  assert.match(app, /const reason = rd\.length \|\| day \? dropRainReason\(reason0\) : reason0;/);
});

test("v1.20.23: restaurant cards show the cuisine the dinner line already knows (Korean, Thai), in normal case", () => {
  const korean = { name: "Eastern Paradise Restaurant", description: "Korean restaurant with family-style plates." };
  const thai = { name: "Bangkok Chef Nuuanu", tag: "thai" };
  assert.equal(dinnerFoodHint(korean), "Korean food");
  assert.equal(eatCuisineLabel(korean), "Korean");
  assert.equal(eatCuisineLabel(thai), "Thai");
  assert.equal(eatCuisineLabel({ name: "Zippy's" }), "", "Zippy's dinner line explains it; no brand tag");
  assert.equal(eatCuisineLabel({ name: "Some Place" }), "", "no cuisine known → no tag");
  assert.equal(eatCuisineLabel({ name: "Thai Palace", tag: "thai" }), "", "the name already says it");
  assert.equal(eatTagLabel("restaurant", "restaurants"), "", "no generic 'restaurant' tag");
  assert.doesNotMatch(eatCuisineLabel({ name: "X", tag: "café" }), /CAF/);
  assert.match(app, /eatTagLabel\(f\.tag, k, treats\.includes\(f\)\) \|\| \(k === "restaurants" && !treats\.includes\(f\) \? eatCuisineLabel\(f\) : ""\)/);
});
