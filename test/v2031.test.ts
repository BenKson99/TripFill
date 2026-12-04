import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { middleNudge, MIDDLE_NUDGE_GAP, MIDDLE_NUDGE_MAX, centerPinStyle, pinStyle, DAY_COLORS, RAIN_PIN_COLOR, QUIET_PIN_COLOR, middleTooltip, MIDDLE_POPUP_LINE, mapExtraLegend, mapMissingDaysLine } from "../src/MapView.js";
import { mapShowOthersLabel, MAP_HIDE_OTHERS } from "../shared/kidLabels.js";

const mapSrc = readFileSync(new URL("../src/MapView.tsx", import.meta.url), "utf8");
const ring = (s: { radius: number; weight: number }) => s.radius + s.weight / 2;
const MID_R = ring(centerPinStyle());
const DAY_R = ring(pinStyle("day", DAY_COLORS[4]));
const clear = (mid: { x: number; y: number }, pins: { x: number; y: number; r: number }[]) => pins.every(p => Math.hypot(p.x - mid.x, p.y - mid.y) >= p.r + MID_R + MIDDLE_NUDGE_GAP);

test("v1.20.31: nothing under the dot -> it stays at the true middle", () => {
  assert.deepEqual(middleNudge({ x: 100, y: 100 }, [], MID_R), { dx: 0, dy: 0 });
  assert.deepEqual(middleNudge({ x: 100, y: 100 }, [{ x: 160, y: 100, r: DAY_R }, { x: 100, y: 40, r: DAY_R }], MID_R), { dx: 0, dy: 0 });
});

test("v1.20.31: live QA overlap (Day 5/6/7 downtown pins on the same spot) -> dot moves just clear of them", () => {
  const mid = { x: 200, y: 200 };
  const pins = [{ x: 200, y: 200, r: DAY_R }, { x: 201, y: 199, r: DAY_R }, { x: 199, y: 202, r: DAY_R }];
  const d = middleNudge(mid, pins, MID_R);
  assert.ok(d.dx || d.dy, "nudged");
  assert.ok(clear({ x: mid.x + d.dx, y: mid.y + d.dy }, pins), "no longer on any day pin, so each pin's middle can be hovered");
  assert.ok(Math.hypot(d.dx, d.dy) <= 26, "a small nudge, still next to the real middle");
});

test("v1.20.31: rain-idea and other-place pins count too; pins around it are avoided", () => {
  const mid = { x: 0, y: 0 };
  const rain = { x: 2, y: 0, r: ring(pinStyle("rain", RAIN_PIN_COLOR)) };
  const other = { x: 14, y: -14, r: ring(pinStyle("other", QUIET_PIN_COLOR)) };
  const d = middleNudge(mid, [rain, other], MID_R);
  assert.ok(d.dx || d.dy);
  assert.ok(clear({ x: d.dx, y: d.dy }, [rain, other]), "first try (up-right) was blocked by the gray pin, so it picks another side");
});

test("v1.20.31: very crowded spots still give a capped nudge", () => {
  const pins = [] as { x: number; y: number; r: number }[];
  for (let x = -60; x <= 60; x += 12) for (let y = -60; y <= 60; y += 12) pins.push({ x, y, r: DAY_R });
  const d = middleNudge({ x: 0, y: 0 }, pins, MID_R);
  assert.ok(Math.hypot(d.dx, d.dy) <= MIDDLE_NUDGE_MAX + 1);
});

test("v1.20.31: MapView nudges only the drawn spot, after the view is set and after each zoom", () => {
  assert.match(mapSrc, /L\.circleMarker\(\[c\.lat, c\.lon\], centerPinStyle\(\)\)/, "created at the real middle");
  assert.match(mapSrc, /_tfTrue = L\.latLng\(c\.lat, c\.lon\)/, "true middle kept");
  assert.match(mapSrc, /mk\.setLatLng\(dx \|\| dy \? m\.layerPointToLatLng\(L\.point\(at\.x \+ dx, at\.y \+ dy\)\) : mk\._tfTrue\)/, "goes back to the true middle when nothing overlaps");
  assert.match(mapSrc, /m\.on\("zoomend viewreset", nudgeMiddles\)/);
  const effect = mapSrc.slice(mapSrc.indexOf("export function MapView"));
  assert.ok(effect.indexOf("nudgeMiddles();") > effect.indexOf("m.fitBounds("), "measured after the map has a view");
  assert.doesNotMatch(effect, /c\.lat\s*[+-]=|c\.lon\s*[+-]=|p\.lat\s*[+-]=|p\.lon\s*[+-]=/, "stored coordinates are never changed");
  assert.doesNotMatch(mapSrc, /First Hawaiian Center|Punchbowl/);
});

test("v1.20.31: dot looks and reads the same as 1.20.29; show/hide and no-pin wording unchanged", () => {
  const s = centerPinStyle();
  assert.equal(s.color, "#fff"); assert.equal(s.radius, 5); assert.ok(s.radius < pinStyle("day", DAY_COLORS[0]).radius);
  assert.equal(middleTooltip("Honolulu"), "Middle of Honolulu");
  assert.equal(MIDDLE_POPUP_LINE, "Not a place to visit. It just shows the middle of town.");
  assert.equal(mapExtraLegend([]).at(-1)!.label, "Middle of town");
  assert.equal(MAP_HIDE_OTHERS, "Hide places that are not in your days");
  const pin = (name: string, day: number | null, rainDays?: string[]) => ({ name, lat: 21.3, lon: -157.8, day, ...(rainDays ? { rainDays } : {}) });
  assert.equal(mapShowOthersLabel([pin("A", 0), pin("B", null), pin("C", null, ["Day 2"])] as any), "Show 2 places on the map that are not in your days (1 is a rain idea)");
  assert.equal(mapMissingDaysLine([{ day: "Day 2", stop: "Laniakea Beach" }]), "Day 2 (Laniakea Beach) has no pin. That day is still in your plan. We just don't have a map spot for it yet.");
  assert.match(readFileSync(new URL("../server/eats.ts", import.meta.url), "utf8"), /eats\|v13\|/);
  assert.match(readFileSync(new URL("../server/places.ts", import.meta.url), "utf8"), /places\|v25\|/);
});

test("v1.20.31: version is 1.20.31 everywhere", () => {
  const v = "1.20.31";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.31/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.31/);
});
