import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OFFICIAL_SITE_LINE, officialSiteTail, WX_STRIP_TAG, usefulHighlightDescription, isEmptyCardForKids } from "../shared/funHints.js";
import { pinsFor, pinPopupLine, pinTooltip, pinStyle, mapExtraLegend, QUIET_PIN_COLOR, RAIN_PIN_COLOR, OTHER_LEGEND } from "../src/MapView.js";
import { explainPearlOptional, PEARL_HARBOR_ALSO } from "../shared/interestVenues.js";

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const mapSrc = readFileSync(new URL("../src/MapView.tsx", import.meta.url), "utf8");

test("v1.20.25: one official-site line on every card", () => {
  assert.equal(OFFICIAL_SITE_LINE, "Check the official site for hours & prices");
  assert.equal(officialSiteTail(), "check the official site for hours & prices");
  // No old "Check official site" wording left anywhere in the app; rain rows and normal cards use the same constant.
  assert.doesNotMatch(app, /[Cc]heck official site/);
  assert.equal((app.match(/OFFICIAL_SITE_LINE/g) || []).length >= 3, true);
  assert.match(app, /data-testid="hl-source">\{OFFICIAL_SITE_LINE\}/);
  assert.doesNotMatch(app, /Source: TripFill|provenance unavailable/);
  assert.match(app, /lab === MORE_ABOUT_PLACE/);
});

test("v1.20.25: weather tiles say 'Weather guess' in normal case, not all-caps jargon", () => {
  assert.equal(WX_STRIP_TAG, "Weather guess");
  assert.doesNotMatch(app, />Guess from past years</);
  assert.match(app, /className="wx-typical" data-testid="wx-typical">\{WX_STRIP_TAG\}/);
  const rule = css.match(/\.wxd \.wx-typical\{[^}]*\}/)![0];
  assert.doesNotMatch(rule, /uppercase/);
});

test("v1.20.25: Hawaii State Art Museum gets a blurb from its own Wikivoyage listing", () => {
  const h = { name: "Hawaii State Art Museum", description: "building in Honolulu, Hawaii, United States" };
  const d = usefulHighlightDescription(h, { kids: true });
  assert.match(d, /^Art made by Hawaii artists/);
  assert.match(d, /\.$/);
  assert.equal(usefulHighlightDescription(h), d, "same text without kids");
  assert.equal(isEmptyCardForKids(h), false);
  // A real description still wins; other thin tags are not given made-up text.
  assert.equal(usefulHighlightDescription({ name: "Hawaii State Art Museum", description: "A real long description of the museum written by an editor." }), "A real long description of the museum written by an editor.");
  assert.equal(usefulHighlightDescription({ name: "Some Office Tower", description: "building in Honolulu, Hawaii, United States" }), "");
  // Grown-up kid blurbs still win for known places.
  assert.match(usefulHighlightDescription({ name: "Honolulu Museum of Art", description: "x in Honolulu" }, { kids: true }), /courtyards/);
});

test("v1.20.25: gray 'other places' pins are easier to see but still different from rain and day pins", () => {
  const other = pinStyle("other", QUIET_PIN_COLOR), rain = pinStyle("rain", RAIN_PIN_COLOR), day = pinStyle("day", "#e6194b");
  assert.ok(other.radius >= 7 && other.fillOpacity >= 0.8, "big and solid enough to spot and tap");
  assert.notEqual(other.color, "#fff", "dark ring, not a white ring that fades into the map");
  assert.equal(rain.color, "#fff");
  assert.notEqual(other.fillColor, rain.fillColor);
  assert.ok(day.radius > other.radius, "day pins stay the biggest");
  assert.notEqual(QUIET_PIN_COLOR, "#c4c7cf");
  assert.match(mapSrc, /pinStyle\(rain \? "rain" : quiet \? "other" : "day", color\)/);
  const itinerary = [
    { label: "Day 2", morning: "Pearl Harbor — USS Arizona Memorial", afternoon: "Pool", evening: "Dinner" },
    { label: "Day 5", morning: "Diamond Head", afternoon: "Aquarium", evening: "Dinner", rainyBackup: "If it rains: USS Missouri (battleship you can walk through)" },
  ];
  const pins = pinsFor([
    { name: "USS Arizona Memorial", lat: 21.36, lon: -157.95 },
    { name: "USS Missouri", lat: 21.362, lon: -157.953 },
    { name: "Hawaii State Art Museum", lat: 21.3086, lon: -157.858 },
  ], itinerary);
  const by = (n: string) => pins.find(p => p.name === n)!;
  assert.equal(pinPopupLine(by("Hawaii State Art Museum")), "Not in your days");
  assert.equal(pinTooltip(by("Hawaii State Art Museum")), "Hawaii State Art Museum · not in your days");
  assert.equal(pinTooltip(by("USS Missouri")), "USS Missouri");
  assert.equal(pinTooltip(by("USS Arizona Memorial")), "USS Arizona Memorial");
  const legend = mapExtraLegend(pins);
  assert.equal(legend.find(l => l.label === OTHER_LEGEND)!.color, QUIET_PIN_COLOR);
});

test("v1.20.25: Pearl Harbor note is a bit shorter but keeps the ships, both choices and the rain days", () => {
  const days = [
    { label: "Day 2", notes: PEARL_HARBOR_ALSO },
    { label: "Day 5", rainyBackup: "If it rains: USS Missouri (battleship you can walk through)" },
    { label: "Day 6", rainyBackup: "If it rains: USS Bowfin (submarine you can walk through)" },
  ];
  const n = explainPearlOptional(days)[0].notes!;
  assert.equal(n, "Optional: the USS Missouri and USS Bowfin ships are here too. See them today, or save them for rain — they are the rain ideas on Day 5 and Day 6.");
});
