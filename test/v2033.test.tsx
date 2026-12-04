import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { MapView, pinShortName, PIN_LABEL_MAX, pinLabelSize, pinLabelBox, pinLabelAnchor, placePinLabels, mapPinNameRows, RAIN_NAMES_LEAD, OTHER_NAMES_LEAD, spreadPins, PIN_SPREAD_GAP, pinStyle, DAY_COLORS, RAIN_PIN_COLOR, QUIET_PIN_COLOR, centerPinStyle, middleTooltip, MIDDLE_POPUP_LINE, mapMissingDaysLine, pinTooltip, RAIN_LEGEND, OTHER_LEGEND } from "../src/MapView.js";
import { mapShowOthersLabel, MAP_HIDE_OTHERS } from "../shared/kidLabels.js";
import { localizeEn } from "../shared/enLocale.js";
import { travelModeFormHint } from "../shared/travel.js";

const mapSrc = readFileSync(new URL("../src/MapView.tsx", import.meta.url), "utf8");
const appSrc = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const ring = (s: { radius: number; weight: number }) => s.radius + s.weight / 2;
const DAY_R = ring(pinStyle("day", DAY_COLORS[0])), RAIN_R = ring(pinStyle("rain", RAIN_PIN_COLOR)), GRAY_R = ring(pinStyle("other", QUIET_PIN_COLOR)), MID_R = ring(centerPinStyle());
const pin = (name: string, day: number | null, rainDays?: string[]) => ({ name, lat: 21.3, lon: -157.8, day, ...(rainDays ? { rainDays } : {}) });
type Box = { x: number; y: number; w: number; h: number };
const boxHitsCircle = (b: Box, c: { x: number; y: number; r: number }) => { const nx = Math.max(b.x, Math.min(c.x, b.x + b.w)), ny = Math.max(b.y, Math.min(c.y, b.y + b.h)); return Math.hypot(c.x - nx, c.y - ny) < c.r; };
const boxesHit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("v1.20.33: short pin label names — plain, no trailing note, long names cut at a word with …", () => {
  assert.equal(pinShortName("Bishop Museum"), "Bishop Museum");
  assert.equal(pinShortName("Diamond Head hike (a grown-up books ahead)"), "Diamond Head hike");
  const long = pinShortName("Hawaii State Art Museum and Sculpture Garden");
  assert.ok(long.length <= PIN_LABEL_MAX && long.endsWith("…") && !/\s…$/.test(long), long);
  assert.equal(long, "Hawaii State Art…");
  assert.equal(pinShortName("ʻIolani Palace"), "ʻIolani Palace", "ʻokina kept");
  assert.equal(pinShortName("  "), "");
  assert.ok(pinLabelSize("Bishop Museum").w > 60 && pinLabelSize("Bishop Museum").h === 16);
});

test("v1.20.33: a lone gray or rain-idea pin gets its label on the right, clear of its own pin", () => {
  const l = { x: 100, y: 100, r: GRAY_R, ...pinLabelSize("Kapiʻolani Park") };
  assert.deepEqual(placePinLabels([l], [{ x: 100, y: 100, r: GRAY_R }], { w: 400, h: 300 }), ["right"]);
  assert.ok(!boxHitsCircle(pinLabelBox(l, "right"), { x: 100, y: 100, r: GRAY_R }));
  // At the right edge of the map it flips to the left instead of being cut off.
  const edge = { ...l, x: 390 };
  assert.deepEqual(placePinLabels([edge], [{ x: 390, y: 100, r: GRAY_R }], { w: 400, h: 300 }), ["left"]);
  // A pin spread up-left out of a cluster tries the up-left side first.
  assert.equal(placePinLabels([{ ...l, x: 200, away: { dx: -5, dy: -5 } }], [{ x: 200, y: 100, r: GRAY_R }], { w: 400, h: 300 })[0], "top-left");
  assert.deepEqual(pinLabelAnchor({ r: GRAY_R, w: 80, h: 16 }, "right"), [-(GRAY_R + 2), 8]);
});

test("v1.20.33: downtown cluster after pin spread — labels never cover a pin, the middle dot or each other; crowded ones are left off, not stacked", () => {
  // Day 5 ʻIolani Palace, Day 6 Art Museum, Day 7 Washington Place, Aliʻiolani Hale (gray), Honolulu Museum of Art (rain), Chinatown (gray)
  const raw = [
    { x: 300, y: 200, r: DAY_R }, { x: 302, y: 201, r: DAY_R }, { x: 299, y: 203, r: DAY_R },
    { x: 301, y: 198, r: GRAY_R }, { x: 306, y: 204, r: RAIN_R }, { x: 296, y: 199, r: GRAY_R },
  ];
  const d = spreadPins(raw); const drawn = raw.map((p, i) => ({ x: p.x + d[i].dx, y: p.y + d[i].dy, r: p.r }));
  const mid = { x: 340, y: 240, r: MID_R };
  const names = ["Aliʻiolani Hale", "Honolulu Museum of Art", "Chinatown"];
  const quiet = [4, 3, 5]; // rain first
  const labels = quiet.map((i, k) => ({ ...drawn[i], ...pinLabelSize(pinShortName(names[[1, 0, 2][k]])), away: d[i] }));
  const sides = placePinLabels(labels, [...drawn, mid], { w: 640, h: 440 });
  assert.ok(sides[0], "the rain idea gets a label first");
  const boxes = sides.map((s, k) => s ? pinLabelBox(labels[k], s) : null).filter(Boolean) as Box[];
  assert.ok(boxes.length >= 2, "most cluster labels still fit");
  for (const b of boxes) for (const c of [...drawn, mid]) assert.ok(!boxHitsCircle(b, c), "no label covers a pin or the middle dot");
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) assert.ok(!boxesHit(boxes[i], boxes[j]), "labels don't overlap");
  // Twelve gray pins in a tight spread ring: some labels must be dropped, and the ones kept are clean.
  const tight = Array.from({ length: 12 }, (_, i) => ({ x: 200 + (i % 4) * 3, y: 200 + Math.floor(i / 4) * 3, r: GRAY_R }));
  const td = spreadPins(tight); const tDrawn = tight.map((p, i) => ({ x: p.x + td[i].dx, y: p.y + td[i].dy, r: p.r }));
  const tl = tDrawn.map((p, i) => ({ ...p, ...pinLabelSize("Some Long Place Name"), away: td[i] }));
  const ts = placePinLabels(tl, tDrawn, { w: 640, h: 440 });
  assert.ok(ts.some(s => s === null), "no room -> label left off (the list under the map still names it)");
  const tb = ts.map((s, k) => s ? pinLabelBox(tl[k], s) : null).filter(Boolean) as Box[];
  for (let i = 0; i < tb.length; i++) for (let j = i + 1; j < tb.length; j++) assert.ok(!boxesHit(tb[i], tb[j]));
});

test("v1.20.33: labels never move a pin — non-overlapping pins still stay exactly where they are", () => {
  const far = [{ x: 0, y: 0, r: DAY_R }, { x: 80, y: 0, r: GRAY_R }, { x: 0, y: 80, r: RAIN_R }];
  assert.deepEqual(spreadPins(far), far.map(() => ({ dx: 0, dy: 0 })));
  assert.equal(PIN_SPREAD_GAP, 2);
  const effect = mapSrc.slice(mapSrc.indexOf("const placeLabels"), mapSrc.indexOf("nudgeMiddles(); placeLabels();"));
  assert.doesNotMatch(effect, /\bmk\.setLatLng|placeMarks\[[^\]]+\]\.mk\.setLatLng/, "placeLabels only moves label markers");
  assert.match(effect, /l\.lab\.setLatLng\(l\.mk\.getLatLng\(\)\)/, "label sits at the pin's drawn (spread) spot");
});

test("v1.20.33: name list under the legend names every rain-idea and gray pin, in kid words", () => {
  const shown = [pin("ʻIolani Palace", 4), pin("Bishop Museum", null, ["Day 3"]), pin("Honolulu Museum of Art", null, ["Day 5"]), pin("Aliʻiolani Hale", null), pin("Chinatown", null), pin("Chinatown", null)] as any;
  const rows = mapPinNameRows(shown);
  assert.deepEqual(rows.map(r => [r.lead, r.names]), [["Rain-idea pins:", ["Bishop Museum", "Honolulu Museum of Art"]], ["Pins not in your days:", ["Aliʻiolani Hale", "Chinatown"]]]);
  assert.equal(rows[0].color, RAIN_PIN_COLOR); assert.equal(rows[1].color, QUIET_PIN_COLOR);
  assert.deepEqual(mapPinNameRows([pin("ʻIolani Palace", 4)] as any), [], "no list when only day pins show");
  const html = renderToStaticMarkup(<MapView pins={shown} center={[{ lat: 21.3, lon: -157.85, name: "Honolulu" }]} legend={[]} t={s => localizeEn(s, "us")} />);
  assert.match(html, /data-testid="map-pin-names-rain"[^>]*>.*Rain-idea pins: Bishop Museum, Honolulu Museum of Art/);
  assert.match(html, /data-testid="map-pin-names-other"[^>]*>.*Pins not in your days: Aliʻiolani Hale, Chinatown/);
  assert.equal(localizeEn(RAIN_NAMES_LEAD, "us"), RAIN_NAMES_LEAD); assert.equal(localizeEn(OTHER_NAMES_LEAD, "uk"), OTHER_NAMES_LEAD);
  assert.doesNotMatch(RAIN_NAMES_LEAD + OTHER_NAMES_LEAD, /gr[ae]y|colou?r/i, "no US/UK spelling trap");
  assert.match(mapSrc, /\{t\(row\.lead\)\}/, "lead words go through T()");
  assert.match(appSrc, /<DeferredMapView t=\{T\}/, "App passes T to the map");
});

test("v1.20.33: MapView wires labels for quiet pins only, after spread and nudge, redone on zoom/pan; labels are not clickable", () => {
  assert.match(mapSrc, /if \(quiet\) \{ const text = pinShortName\(p\.name\)/, "only rain-idea and gray pins get labels");
  assert.match(mapSrc, /L\.marker\(\[p\.lat, p\.lon\], \{ interactive: false, keyboard: false \}\)/);
  assert.match(mapSrc, /span\.textContent = l\.text/, "name set as text, not HTML");
  assert.match(mapSrc, /nudgeMiddles\(\); placeLabels\(\); m\.on\("zoomend viewreset", nudgeMiddles\); m\.on\("zoomend viewreset moveend resize", placeLabels\)/);
  assert.match(readFileSync(new URL("../src/styles.css", import.meta.url), "utf8"), /\.tf-pin-label\{pointer-events:none!important/);
  assert.match(mapSrc, /mk\.bindTooltip\(plainTooltip\(pinTooltip\(p\)\)\)/, "hover names kept");
  assert.equal(pinTooltip(pin("Chinatown", null) as any), "Chinatown · not in your days");
});

test("v1.20.33: settled wording and keys unchanged", () => {
  assert.equal(RAIN_LEGEND, "Rain ideas (only if it rains)"); assert.equal(OTHER_LEGEND, "Other places (not in your days)");
  assert.equal(middleTooltip("Honolulu"), "Middle of Honolulu");
  assert.equal(MIDDLE_POPUP_LINE, "Not a place to visit. It just shows the middle of town.");
  assert.equal(MAP_HIDE_OTHERS, "Hide places that are not in your days");
  assert.equal(mapShowOthersLabel([pin("A", 0), pin("B", null), pin("C", null, ["Day 2"])] as any), "Show 2 places on the map that are not in your days (1 is a rain idea)");
  assert.equal(mapMissingDaysLine([{ day: "Day 2", stop: "Laniakea Beach" }]), "Day 2 (Laniakea Beach) has no pin. That day is still in your plan. We just don't have a map spot for it yet.");
  assert.equal(travelModeFormHint("mi"), "Drive times use a typical road route when one is available (traffic is not included). Old trips without a saved choice use Driving if the trip is under about 190 miles, otherwise Flying.");
  assert.match(readFileSync(new URL("../server/eats.ts", import.meta.url), "utf8"), /eats\|v13\|/);
  assert.match(readFileSync(new URL("../server/places.ts", import.meta.url), "utf8"), /places\|v25\|/);
});

test("v1.20.33: version is 1.20.33 everywhere", () => {
  const v = "1.20.33";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.33/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.33/);
});
