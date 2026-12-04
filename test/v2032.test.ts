import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spreadPins, PIN_SPREAD_GAP, middleNudge, MIDDLE_NUDGE_GAP, centerPinStyle, pinStyle, DAY_COLORS, RAIN_PIN_COLOR, QUIET_PIN_COLOR, middleTooltip, MIDDLE_POPUP_LINE, mapMissingDaysLine } from "../src/MapView.js";
import { mapShowOthersLabel, MAP_HIDE_OTHERS } from "../shared/kidLabels.js";

const mapSrc = readFileSync(new URL("../src/MapView.tsx", import.meta.url), "utf8");
const ring = (s: { radius: number; weight: number }) => s.radius + s.weight / 2;
const DAY_R = ring(pinStyle("day", DAY_COLORS[4]));
const RAIN_R = ring(pinStyle("rain", RAIN_PIN_COLOR));
const GRAY_R = ring(pinStyle("other", QUIET_PIN_COLOR));
const MID_R = ring(centerPinStyle());
type P = { x: number; y: number; r: number };
const drawn = (pins: P[]) => { const d = spreadPins(pins); return pins.map((p, i) => ({ x: p.x + d[i].dx, y: p.y + d[i].dy, r: p.r })); };
const apart = (pins: P[]) => pins.every((a, i) => pins.every((b, j) => j <= i || Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r + PIN_SPREAD_GAP - 0.05));

test("v1.20.32: a pin that overlaps nothing stays exactly where it is", () => {
  assert.deepEqual(spreadPins([]), []);
  assert.deepEqual(spreadPins([{ x: 5, y: 5, r: DAY_R }]), [{ dx: 0, dy: 0 }]);
  assert.deepEqual(spreadPins([{ x: 0, y: 0, r: DAY_R }, { x: 40, y: 0, r: DAY_R }, { x: 0, y: 40, r: RAIN_R }]), [{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }, { dx: 0, dy: 0 }]);
});

test("v1.20.32: downtown Honolulu stack (Day 5 ʻIolani Palace, Day 6 Art Museum, Day 7 Washington Place, Aliʻiolani Hale) -> every pin drawn apart, far pin unmoved", () => {
  const pins = [{ x: 300, y: 300, r: DAY_R }, { x: 302, y: 301, r: DAY_R }, { x: 299, y: 303, r: DAY_R }, { x: 301, y: 298, r: GRAY_R }, { x: 520, y: 120, r: DAY_R }];
  const d = spreadPins(pins); const out = drawn(pins);
  assert.ok(apart(out), "no two pins overlap, so each pin's middle can be hovered and clicked");
  assert.deepEqual(d[4], { dx: 0, dy: 0 }, "Diamond Head-style far pin is not moved");
  for (const k of [0, 1, 2, 3]) assert.ok(Math.hypot(d[k].dx, d[k].dy) <= 20, "small offset, still next to the real spot");
});

test("v1.20.32: rain-idea and shown gray pins spread too; two pins on the very same spot both stay reachable", () => {
  assert.ok(apart(drawn([{ x: 0, y: 0, r: DAY_R }, { x: 0, y: 0, r: RAIN_R }])));
  assert.ok(apart(drawn([{ x: 0, y: 0, r: RAIN_R }, { x: 3, y: 0, r: GRAY_R }, { x: 0, y: 3, r: GRAY_R }])));
  const d = spreadPins([{ x: 0, y: 0, r: DAY_R }, { x: 10, y: 0, r: DAY_R }]);
  assert.ok(d[0].dx < 0 && d[1].dx > 0, "keeps their left/right order");
});

test("v1.20.32: a ring that would touch a nearby pin pulls it in, so nothing ends up stacked", () => {
  const pins = [{ x: 0, y: 0, r: DAY_R }, { x: 1, y: 0, r: DAY_R }, { x: 0, y: 1, r: DAY_R }, { x: 26, y: 0, r: DAY_R }];
  assert.ok(apart(drawn(pins)));
  const many = Array.from({ length: 12 }, (_, i) => ({ x: (i % 4) * 3, y: Math.floor(i / 4) * 3, r: i % 3 ? GRAY_R : DAY_R }));
  assert.ok(apart(drawn(many)), "a crowded spot of 12 pins still spreads cleanly");
});

test("v1.20.32: midpoint still steps aside from the spread cluster, and stays put when nothing overlaps", () => {
  const pins = drawn([{ x: 200, y: 200, r: DAY_R }, { x: 201, y: 199, r: DAY_R }, { x: 199, y: 202, r: DAY_R }]);
  const m = middleNudge({ x: 200, y: 200 }, pins, MID_R);
  assert.ok(pins.every(p => Math.hypot(p.x - 200 - m.dx, p.y - 200 - m.dy) >= p.r + MID_R + MIDDLE_NUDGE_GAP));
  assert.deepEqual(middleNudge({ x: 0, y: 0 }, drawn([{ x: 80, y: 0, r: DAY_R }]), MID_R), { dx: 0, dy: 0 });
});

test("v1.20.32: MapView spreads only drawn spots, from the true spots, before the midpoint nudge and after each zoom", () => {
  assert.match(mapSrc, /L\.circleMarker\(\[p\.lat, p\.lon\], style\)/, "pins created at their stored spot");
  assert.match(mapSrc, /\(mk as Any\)\._tfTrue = L\.latLng\(p\.lat, p\.lon\)/);
  assert.match(mapSrc, /m\.latLngToLayerPoint\(mk\._tfTrue\)/, "measured from the true spot, so zooming never drifts");
  assert.match(mapSrc, /mk\.setLatLng\(dx \|\| dy \? m\.layerPointToLatLng\(L\.point\(at\[i\]\.x \+ dx, at\[i\]\.y \+ dy\)\) : mk\._tfTrue\)/);
  const nudge = mapSrc.slice(mapSrc.indexOf("const nudgeMiddles"));
  assert.ok(nudge.indexOf("spreadPlaces();") < nudge.indexOf("middleNudge("), "pins spread first, then the midpoint steps aside from where they are drawn");
  assert.match(mapSrc, /m\.on\("zoomend viewreset", nudgeMiddles\)/);
  const effect = mapSrc.slice(mapSrc.indexOf("export function MapView"));
  assert.doesNotMatch(effect, /[cp]\.(lat|lon)\s*[+-]?=[^=]/, "stored coordinates are never changed");
  assert.doesNotMatch(effect, /setStyle\(\{[^}]*opacity:\s*0|removeLayer/, "no pin hidden");
  assert.doesNotMatch(mapSrc, /First Hawaiian Center|Punchbowl/);
});

test("v1.20.32: colors, midpoint words, show/hide link, no-pin line and cache keys unchanged", () => {
  assert.equal(RAIN_PIN_COLOR, "#6fa8dc"); assert.equal(QUIET_PIN_COLOR, "#8f949c");
  assert.equal(centerPinStyle().radius, 5); assert.equal(centerPinStyle().color, "#fff");
  assert.equal(middleTooltip("Honolulu"), "Middle of Honolulu");
  assert.equal(MIDDLE_POPUP_LINE, "Not a place to visit. It just shows the middle of town.");
  assert.equal(MAP_HIDE_OTHERS, "Hide places that are not in your days");
  const pin = (name: string, day: number | null, rainDays?: string[]) => ({ name, lat: 21.3, lon: -157.8, day, ...(rainDays ? { rainDays } : {}) });
  assert.equal(mapShowOthersLabel([pin("A", 0), pin("B", null), pin("C", null, ["Day 2"])] as any), "Show 2 places on the map that are not in your days (1 is a rain idea)");
  assert.equal(mapMissingDaysLine([{ day: "Day 2", stop: "Laniakea Beach" }]), "Day 2 (Laniakea Beach) has no pin. That day is still in your plan. We just don't have a map spot for it yet.");
  assert.match(readFileSync(new URL("../server/eats.ts", import.meta.url), "utf8"), /eats\|v13\|/);
  assert.match(readFileSync(new URL("../server/places.ts", import.meta.url), "utf8"), /places\|v25\|/);
});

test("v1.20.32: version is 1.20.32 everywhere", () => {
  const v = "1.20.32";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.32/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.32/);
});
