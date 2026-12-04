import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { centerPinStyle, middleTooltip, MIDDLE_POPUP_LINE, CENTER_PIN_COLOR, pinStyle, mapExtraLegend, RAIN_PIN_COLOR, QUIET_PIN_COLOR, DAY_COLORS } from "../src/MapView.js";
import { mapShowOthersLabel, MAP_HIDE_OTHERS } from "../shared/kidLabels.js";

const mapSrc = readFileSync(new URL("../src/MapView.tsx", import.meta.url), "utf8");

test("v1.20.29: middle-of-town dot is added after the place pins and brought to the front", () => {
  const effect = mapSrc.slice(mapSrc.indexOf("export function MapView"));
  const pinsLoop = effect.indexOf("for (const p of [...pins]");
  const addMiddle = effect.indexOf("for (const mk of middles) mk.addTo(m);");
  const view = effect.indexOf("m.fitBounds(");
  const front = effect.indexOf("for (const mk of middles) mk.bringToFront();");
  assert.ok(front > view && view > addMiddle, "brought to the front only after the map has a view (before that Leaflet has no path to move)");
  assert.ok(pinsLoop > 0 && addMiddle > pinsLoop, "middle dot is added after every place pin");
  // The dot itself is built but not added before the pins.
  const build = effect.indexOf("for (const c of center)");
  assert.ok(build > 0 && build < pinsLoop);
  const buildLine = effect.slice(build, effect.indexOf("\n", build));
  assert.doesNotMatch(buildLine, /addTo\(m\)/, "not added to the map before the pins");
});

test("v1.20.29: same coordinates (no invented offset), never hidden", () => {
  assert.match(mapSrc, /L\.circleMarker\(\[c\.lat, c\.lon\], centerPinStyle\(\)\)/);
  const s = centerPinStyle();
  assert.equal(s.fillColor, CENTER_PIN_COLOR, "legend color stays the dark dot");
  assert.equal(s.fillOpacity, 1);
  assert.equal(s.color, "#fff", "white ring so it shows on top of a colored day pin");
  assert.ok(s.radius < pinStyle("day", DAY_COLORS[5]).radius, "smaller than a day pin, so the day pin's edge stays clickable around it");
});

test("v1.20.29: tooltip, popup and legend in kid words", () => {
  assert.equal(middleTooltip("Honolulu"), "Middle of Honolulu");
  assert.equal(middleTooltip(), "Middle of town");
  assert.equal(MIDDLE_POPUP_LINE, "Not a place to visit. It just shows the middle of town.");
  assert.match(mapSrc, /bindTooltip\(plainTooltip\(middleTooltip\(c\.name\)\)\)\.bindPopup\(middlePopup\(c\.name\)\)/);
  assert.equal(mapExtraLegend([]).at(-1)!.label, "Middle of town");
  assert.equal(mapExtraLegend([], true).at(-1)!.label, "Middle of each town");
});

test("v1.20.29: day, rain-idea and other-place pins stay distinct; show/hide wording unchanged", () => {
  const day = pinStyle("day", DAY_COLORS[6]), rain = pinStyle("rain", RAIN_PIN_COLOR), other = pinStyle("other", QUIET_PIN_COLOR);
  assert.notEqual(rain.fillColor, other.fillColor);
  assert.notEqual(rain.color, other.color);
  assert.ok(day.radius > rain.radius);
  const pin = (name: string, day: number | null, rainDays?: string[]) => ({ name, lat: 21.3, lon: -157.8, day, ...(rainDays ? { rainDays } : {}) });
  assert.equal(mapShowOthersLabel([pin("A", 0), pin("B", null), pin("C", null, ["Day 2"])] as any), "Show 2 places on the map that are not in your days (1 is a rain idea)");
  assert.equal(MAP_HIDE_OTHERS, "Hide places that are not in your days");
  assert.doesNotMatch(mapSrc, /First Hawaiian Center|Punchbowl/);
});

test("v1.20.29: version is 1.20.29 everywhere", () => {
  const v = "1.20.29";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.29/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.29/);
});
