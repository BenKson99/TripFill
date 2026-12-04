import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { missingDayStops, mapMissingDaysLine, shortStopName, daysWithoutPins, pinsFor, MIDDLE_POPUP_LINE, middleTooltip } from "../src/MapView.js";
import { mapShowOthersLabel, MAP_HIDE_OTHERS } from "../shared/kidLabels.js";

// Live 1.20.29 Honolulu day shape (from the persona QA report).
const it = [
  { label: "Day 1 · Thu, Jul 1 · Arrive", morning: "Travel & check in", afternoon: "Settle in and rest", evening: "Early dinner: Zippy's (local diner)" },
  { label: "Day 2 · Fri, Jul 2", morning: "Pearl Harbor — USS Arizona Memorial boat ride (a grown-up books free tickets for a set time)", afternoon: "Hotel pool or a quiet rest at the hotel", evening: "Early dinner: Eastern Paradise Restaurant (Korean food)" },
  { label: "Day 3 · Sat, Jul 3", morning: "Kailua Beach", afternoon: "Pool time", evening: "Family luau (a grown-up books ahead) — dinner and a show" },
  { label: "Day 4 · Sun, Jul 4", morning: "Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)", afternoon: "Nap and pool break", evening: "Casual family dinner near your stay (pizza, pasta or a cafe)" },
  { label: "Day 5 · Mon, Jul 5", morning: "Diamond Head hike (a grown-up books a ticket for a set time)", afternoon: "Waikiki Aquarium", evening: "Early dinner: Bangkok Chef Nuuanu (Thai food)" },
  { label: "Day 6 · Tue, Jul 6", morning: "Ala Moana Beach", afternoon: "Shady picnic in a park near your stay — pick up sandwiches and fruit on the way and sit under a tree", evening: "Food court dinner at a nearby shopping mall — everyone picks their own plate" },
  { label: "Day 7 · Wed, Jul 7", morning: "Beginner surf lesson at Waikiki (a grown-up books a family lesson)", afternoon: "Bishop Museum (walk-through volcano, lava show and planetarium)", evening: "Kids' choice dinner — pick noodles, tacos or pizza, and a grown-up finds a spot nearby" },
  { label: "Day 8 · Thu, Jul 8 · Depart", morning: "Last souvenir/coffee stop", afternoon: "Pack & check out", evening: "Fly home" },
];
const pins = pinsFor([
  { name: "USS Arizona Memorial", lat: 21.365, lon: -157.95 },
  { name: "Diamond Head", lat: 21.26, lon: -157.80 },
  { name: "Kailua Beach" }, { name: "Laniakea Beach" }, { name: "Bishop Museum" },
], it);

test("v1.20.30: the no-pin line names each in-trip day's main stop and says the days are still in the plan", () => {
  assert.deepEqual(pins.map(p => p.day), [1, 4], "no coordinates → no pin (none invented)");
  const miss = missingDayStops(pins, it);
  assert.deepEqual(miss.map(m => m.day), daysWithoutPins(pins, it), "same days as before");
  assert.deepEqual(miss, [
    { day: "Day 3", stop: "Kailua Beach" }, { day: "Day 4", stop: "Laniakea Beach" },
    { day: "Day 6", stop: "Ala Moana Beach" }, { day: "Day 7", stop: "surf lesson at Waikiki" },
  ]);
  const line = mapMissingDaysLine(miss);
  assert.equal(line, "Day 3 (Kailua Beach), Day 4 (Laniakea Beach), Day 6 (Ala Moana Beach) and Day 7 (surf lesson at Waikiki) have no pin. Those days are still in your plan. We just don't have a map spot for them yet.");
  assert.doesNotMatch(line, /Day 1|Day 8|Arrive|Depart|Fly/, "arrive/depart days never listed");
  assert.doesNotMatch(line, /…|\(a grown-up|—|pool|dinner/i);
  assert.ok(line.split(". ").length <= 3, "three short sentences, not a paragraph");
});

test("v1.20.30: one day uses singular wording", () => {
  const more = [...pins, { name: "a", lat: 1, lon: 1, day: 3 }, { name: "b", lat: 1, lon: 1, day: 5 }, { name: "c", lat: 1, lon: 1, day: 6 }] as any;
  assert.equal(mapMissingDaysLine(missingDayStops(more, it)), "Day 3 (Kailua Beach) has no pin. That day is still in your plan. We just don't have a map spot for it yet.");
  assert.equal(mapMissingDaysLine([{ day: "Day 3" }]), "Day 3 has no pin. That day is still in your plan. We just don't have a map spot for it yet.");
  assert.equal(mapMissingDaysLine([]), "");
});

test("v1.20.30: stop names skip rest/dinner slots and fall back to the kind of stop", () => {
  assert.equal(shortStopName("Family luau (a grown-up books ahead) — dinner and a show"), "luau");
  assert.equal(shortStopName("🏖 Kailua Beach"), "Kailua Beach");
  assert.equal(shortStopName("Hotel pool or a quiet rest at the hotel"), undefined);
  assert.equal(shortStopName("Early dinner: Zippy's (local diner)"), undefined);
  assert.equal(shortStopName("Casual family dinner near your stay (pizza, pasta or a cafe)"), undefined);
  assert.equal(shortStopName("Snorkeling at a calm family beach with lifeguards and shallow water"), "snorkeling");
  // A light luau day: rest morning and afternoon, the luau is the stop.
  assert.deepEqual(missingDayStops([], [{ label: "Day 2", morning: "Sleep in and pool time", afternoon: "Nap", evening: "Family luau (a grown-up books ahead) — dinner and a show" }]), [{ day: "Day 2", stop: "luau" }]);
  // Nothing clear → listed by day only.
  assert.deepEqual(missingDayStops([], [{ label: "Day 2", morning: "Quiet rest or a park/playground" }]), [{ day: "Day 2" }]);
});

test("v1.20.30: long trips drop the names so the line stays short; flight days still skipped", () => {
  const days = ["Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"].map(day => ({ day, stop: "Some Beach" }));
  assert.equal(mapMissingDaysLine(days), "Day 2, Day 3, Day 4, Day 5, Day 6 and Day 7 have no pin. Those days are still in your plan. We just don't have a map spot for them yet.");
  assert.deepEqual(missingDayStops([], [{ label: "Day 1 · Sat, Jul 10 · Fly", morning: "Big Beach" }, { label: "Day 2 · Sun, Jul 11 · Arrive" }, { label: "Day 3 · Mon, Jul 12", morning: "Hanauma Bay" }]), [{ day: "Day 3", stop: "Hanauma Bay" }]);
});

test("v1.20.30: App shows the named line through T(); show/hide, midpoint and cache keys unchanged", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /missingDayStops\(pins, plan\.itinerary \|\| \[\]\)/);
  assert.match(app, /\{T\(mapMissingDaysLine\(miss\)\)\}/);
  assert.equal(MAP_HIDE_OTHERS, "Hide places that are not in your days");
  assert.equal(typeof mapShowOthersLabel, "function");
  assert.equal(middleTooltip("Honolulu"), "Middle of Honolulu");
  assert.equal(MIDDLE_POPUP_LINE, "Not a place to visit. It just shows the middle of town.");
  assert.match(readFileSync(new URL("../server/eats.ts", import.meta.url), "utf8"), /eats\|v13\|/);
  assert.match(readFileSync(new URL("../server/places.ts", import.meta.url), "utf8"), /places\|v25\|/);
});

test("v1.20.30: version is 1.20.30 everywhere", () => {
  const v = "1.20.30";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.30/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.30/);
});

test("v1.20.30: London's Warner Bros. day is named too", () => {
  assert.equal(shortStopName("Warner Bros. Studio Tour London (a grown-up books ahead)"), "Warner Bros. Studio Tour London");
  assert.equal(shortStopName("Quiet rest at the hotel or a nearby park/playground"), undefined);
});
