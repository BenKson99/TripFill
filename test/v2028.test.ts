import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mapShowOthersLabel, MAP_HIDE_OTHERS, mapPinsToShow, hiddenMapPinCount } from "../shared/kidLabels.js";
import { pinPopupLine, pinTooltip, mapExtraLegend, RAIN_LEGEND, OTHER_LEGEND, RAIN_PIN_COLOR, QUIET_PIN_COLOR, pinStyle } from "../src/MapView.js";

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const pin = (name: string, day: number | null, rainDays?: string[]) => ({ name, lat: 21.3, lon: -157.8, day, ...(rainDays ? { rainDays } : {}) });
/** Live Honolulu shape: some day pins, 7 plain other places, 6 rain ideas. */
const honolulu = [
  pin("Pearl Harbor", 1), pin("Diamond Head", 2), pin("Laniakea Beach", 3), pin("Bishop Museum", 4),
  ...["Hanauma Bay", "Manoa Falls", "Foster Garden", "Kapiolani Park", "Waikiki Beach", "Kailua Beach", "Makapuu Point"].map(n => pin(n, null)),
  pin("Ala Moana Center", null, ["Day 2"]), pin("Royal Hawaiian Center", null, ["Day 3"]), pin("Pacific Aviation Museum Pearl Harbor", null, ["Day 4"]),
  pin("USS Missouri", null, ["Day 5"]), pin("USS Bowfin", null, ["Day 6"]), pin("ʻIolani Palace", null, ["Day 7"]),
];

test("v1.20.28: the map link says the hidden places are NOT in your days and how many are rain ideas", () => {
  const label = mapShowOthersLabel(honolulu as any);
  assert.equal(label, "Show 13 places on the map that are not in your days (6 are rain ideas)");
  assert.doesNotMatch(label, /\bother places on the map\b/, "no more 'Show 13 other places' that sounds like 13 more stops");
  assert.match(label, /not in your days/);
  // The count still matches the pins it brings back.
  assert.equal(hiddenMapPinCount(honolulu as any), 13);
});

test("v1.20.28: singular/plural and rain-only/plain-only wording stays kid-plain", () => {
  const days = [pin("A", 0), pin("B", 1)];
  assert.equal(mapShowOthersLabel([...days, pin("C", null)] as any), "Show 1 place on the map that is not in your days");
  assert.equal(mapShowOthersLabel([...days, pin("C", null), pin("D", null)] as any), "Show 2 places on the map that are not in your days");
  assert.equal(mapShowOthersLabel([...days, pin("C", null), pin("R", null, ["Day 2"])] as any), "Show 2 places on the map that are not in your days (1 is a rain idea)");
  assert.equal(mapShowOthersLabel([...days, pin("R", null, ["Day 2"])] as any), "Show 1 rain idea on the map (only if it rains)");
  assert.equal(mapShowOthersLabel([...days, pin("R", null, ["Day 2"]), pin("S", null, ["Day 3"])] as any), "Show 2 rain ideas on the map (only if it rains)");
  for (const l of [mapShowOthersLabel(honolulu as any), MAP_HIDE_OTHERS]) assert.doesNotMatch(l, /neighbour|colour|grey|centre/);
});

test("v1.20.28: the hide side agrees with the show side; the button still toggles the same pins", () => {
  assert.equal(mapShowOthersLabel(honolulu as any, true), MAP_HIDE_OTHERS);
  assert.equal(MAP_HIDE_OTHERS, "Hide places that are not in your days");
  assert.match(app, /\{mapShowOthersLabel\(pins, mapAll\)\}/);
  assert.doesNotMatch(app, /Show only places in your days/);
  assert.match(app, /data-testid="map-show-all" aria-pressed=\{mapAll\}/);
  assert.match(app, /pins=\{mapPinsToShow\(pins, mapAll\)\}/);
  // Hidden until shown; same pins and coordinates once shown.
  assert.equal(mapPinsToShow(honolulu as any).length, 4);
  assert.equal(mapPinsToShow(honolulu as any, true).length, honolulu.length);
});

test("v1.20.28: rain-idea pins stay light blue and distinct from gray 'not in your days' pins", () => {
  const rain = honolulu.find(p => p.name === "Ala Moana Center") as any, other = honolulu.find(p => p.name === "Hanauma Bay") as any;
  assert.equal(pinPopupLine(rain), "Rain idea for Day 2 (only if it rains)");
  assert.equal(pinPopupLine(other), "Not in your days");
  assert.equal(pinTooltip(other), "Hanauma Bay · not in your days");
  const legend = mapExtraLegend(honolulu as any);
  assert.deepEqual(legend.map(l => l.label), [RAIN_LEGEND, OTHER_LEGEND, "Middle of town"]);
  assert.equal(RAIN_PIN_COLOR, "#6fa8dc");
  assert.notDeepEqual(pinStyle("rain", RAIN_PIN_COLOR), pinStyle("other", QUIET_PIN_COLOR));
  // Nothing hidden (no day pins) → no link at all, so the map isn't empty and nothing is miscounted.
  const none = honolulu.filter(p => p.day == null);
  assert.equal(hiddenMapPinCount(none as any), 0);
});

test("v1.20.28: version is 1.20.28 everywhere", () => {
  const v = "1.20.28";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.28/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.28/);
});
