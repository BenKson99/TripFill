import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rainSwitchHint, tuckRainBackup } from "../shared/precip.js";
import { farRainBackupHint } from "../shared/beachDays.js";
import { eatTagLabel, kidSourceLabel, kidSourceLinks, mapPinsToShow, hiddenMapPinCount } from "../shared/kidLabels.js";
import { MAP_FOOTNOTE, daysWithoutPins, mapMissingDaysLine } from "../src/MapView.js";
import { kidDayNoteText, kidPlainNotes, SWIM_NOTE_TEXT } from "../shared/kidNotes.js";
import { BEACH_SAFETY_NOTE, planTipText } from "../shared/travelAdvice.js";
import { capDayNotes } from "../shared/family.js";
import { PEARL_HARBOR_ALSO, explainPearlOptional } from "../shared/interestVenues.js";

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const mapSrc = readFileSync(new URL("../src/MapView.tsx", import.meta.url), "utf8");

const HINT = "Only if it's raining when you head out. If it's dry, keep the plan above.";
const honoluluBackups = [
  "If it rains: Hawaii Children's Discovery Center (hands-on play for kids — open mornings)",
  "If it rains: Royal Hawaiian Center (covered shops and free hula or lei lessons on some days)",
  "If it rains: Bishop Museum (walk-through volcano, lava show and planetarium)",
  "If it rains: USS Missouri (battleship you can walk through)",
  "If it rains: USS Bowfin (submarine you can walk through)",
  "If it rains: ʻIolani Palace (a real royal palace — guided tours)",
];

test("v1.20.22: the 'Only if it's raining…' line is on every day's rain box, not only the first", () => {
  const hints = honoluluBackups.map((b, i) => rainSwitchHint(b, i === 0));
  assert.deepEqual(hints, honoluluBackups.map(() => HINT));
  assert.equal(rainSwitchHint(honoluluBackups[3]), HINT, "no first-backup flag needed");
  assert.match(rainSwitchHint("Rain likely — try Bishop Museum", false), /go here instead/);
  assert.equal(rainSwitchHint("", true), "");
  // The Plan no longer picks out the first backup for the hint.
  assert.match(app, /rainSwitchHint\(d\.rainyBackup, true\)/);
  assert.doesNotMatch(app, /rainSwitchHint\([^)]*findIndex/);
  // A dry trip still starts with the rain box folded.
  assert.equal(tuckRainBackup("none", true), true);
  assert.ok(!/<details[^>]*rain-tuck[^>]*\bopen\b/.test(app));
});

test("v1.20.22: the North Shore far-drive hint stays only on the far North Shore backup", () => {
  const hl = [{ name: "Bishop Museum", lat: 21.333, lon: -157.871, setting: "indoor" }];
  const ns = { label: "Day 4", morning: "🏖 Laniakea Beach on the North Shore", rainyBackup: "If it rains: Bishop Museum (walk-through volcano, lava show and planetarium)" };
  assert.equal(farRainBackupHint(ns, hl, "Honolulu"), "This indoor idea is far from the North Shore, about 45 minutes to an hour by car. If it's raining, pick it before you go.");
  const town = { label: "Day 3", morning: "🏖 Kailua Beach", rainyBackup: ns.rainyBackup };
  assert.equal(farRainBackupHint(town, hl, "Honolulu"), "");
});

test("v1.20.22: Restaurants & coffee shows a short source line, never a raw Wikivoyage URL or 'Wikidata'", () => {
  const sources = ["https://en.wikivoyage.org/wiki/Honolulu", "Wikidata (indoor venues nearby)", "Wikidata + Wikipedia (nearby, ranked by notability)", "OpenStreetMap (Overpass) restaurants & cafés"];
  const links = kidSourceLinks(sources);
  assert.deepEqual(links.map(l => l.label), ["Wikivoyage", "Wikipedia", "OpenStreetMap"]);
  assert.equal(links[0].url, "https://en.wikivoyage.org/wiki/Honolulu", "the Wikivoyage page is still linked");
  for (const l of links) { assert.doesNotMatch(l.label, /https?:|wikidata|overpass/i); assert.ok(l.url); }
  assert.deepEqual(kidSourceLinks(["https://en.wikivoyage.org/wiki/Honolulu"]).map(l => l.label), ["Wikivoyage"]);
  assert.deepEqual(kidSourceLinks([]), []);
  assert.doesNotMatch(app, /Sources: \{plan\.sources\.join/);
  assert.match(app, /kidSourceLinks\(plan\.sources\)/);
  assert.doesNotMatch(app, /Wikipedia \/ Wikidata/);
  assert.doesNotMatch(app, /provenance unavailable/);
});

test("v1.20.22: per-card source labels are plain — the site or place name, not 'Wikidata'", () => {
  assert.equal(kidSourceLabel("Wikipedia/Wikidata", "Bishop Museum"), "Wikipedia");
  // v1.20.23: Wikidata-only cards say "More about this place" instead of the place name again.
  assert.equal(kidSourceLabel("Wikidata", "Olive Tree Cafe"), "More about this place");
  assert.equal(kidSourceLabel("Wikidata"), "More about this place");
  assert.equal(kidSourceLabel("wikidata", ""), "More about this place");
  assert.equal(kidSourceLabel("Wikivoyage"), "Wikivoyage");
  assert.equal(kidSourceLabel("OpenStreetMap"), "OpenStreetMap");
  assert.equal(kidSourceLabel("TripFill"), "", "v1.20.24: no \"Source: TripFill\" on trip-made cards");
  assert.match(app, /kidSourceLabel\(h\.source, h\.name\)/);
  assert.match(app, /kidSourceText\(f\.source\)/);
});

test("v1.20.22: eat tags read in normal case — Cafe, not CAFÉ — and don't repeat the list", () => {
  assert.equal(eatTagLabel("café", "cafes"), "", "a cafe in the coffee list needs no tag");
  assert.equal(eatTagLabel("café", "restaurants"), "Cafe");
  assert.equal(eatTagLabel("bakery café", "cafes"), "Bakery cafe");
  assert.equal(eatTagLabel("bakery", "cafes"), "Bakery");
  assert.equal(eatTagLabel("restaurant", "cafes", true), "Treat");
  assert.equal(eatTagLabel("restaurant", "restaurants"), "");
  assert.equal(eatTagLabel("korean", "restaurants"), "Korean");
  assert.equal(eatTagLabel("local cuisine", "restaurants"), "Local cuisine");
  assert.equal(eatTagLabel("historic café", "cafes"), "Historic cafe");
  assert.equal(eatTagLabel(undefined, "cafes"), "");
  for (const t of ["café", "bakery café", "korean", "bakery", "ice_cream"]) { const l = eatTagLabel(t, "restaurants"); if (l) { assert.notEqual(l, l.toUpperCase(), l); assert.doesNotMatch(l, /é/); } }
  // The eat tag is not shouted by CSS either.
  assert.match(css, /\.tag\.eat\{[^}]*text-transform:none/);
  assert.match(app, /eatTagLabel\(f\.tag, k, treats\.includes\(f\)\)/);
});

test("v1.20.22: places not on the plan stay off the map once a day has a pin; no coordinates are made up", () => {
  const pins = [
    { name: "Pearl Harbor", lat: 21.36, lon: -157.95, day: 1 },
    { name: "Diamond Head", lat: 21.26, lon: -157.80, day: 4 },
    { name: "Hanauma Bay", lat: 21.27, lon: -157.69, day: null },
    { name: "Manoa Falls", lat: 21.33, lon: -157.80, day: null },
    { name: "Foster Garden", lat: 21.31, lon: -157.86, day: null },
  ];
  const shown = mapPinsToShow(pins);
  assert.deepEqual(shown.map(p => p.name), ["Pearl Harbor", "Diamond Head"]);
  assert.equal(hiddenMapPinCount(pins), 3);
  assert.equal(mapPinsToShow(pins, true).length, 5, "a grown-up can still show them");
  for (const p of shown) assert.ok(pins.includes(p), "same pins, same coordinates");
  // No day pin at all → the other places still show, so the map isn't empty.
  const none = pins.filter(p => p.day == null);
  assert.equal(mapPinsToShow(none).length, 3);
  // Unscheduled pins are small and faded when shown; the popup says "Not in your days".
  assert.match(mapSrc, /pinStyle\(rain \? "rain" : quiet \? "other" : "day", color\)/, "v1.20.25: unscheduled pins smaller than day pins; gray ones easier to see (see v2025)");
  assert.doesNotMatch(mapSrc, /Not scheduled yet/);
  assert.doesNotMatch(app, /label: "Not scheduled"/);
  assert.match(app, /pins=\{mapPinsToShow\(pins, mapAll\)\}/);
  // Footnote and the no-pin line are unchanged; arrive/depart days stay out of it.
  assert.equal(MAP_FOOTNOTE, "Pins show about where each place is, not the exact door. Map from OpenStreetMap (© OpenStreetMap contributors).");
  const itin = ["Day 1 · Thu, Jul 1 · Arrive", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7", "Day 8 · Depart"].map(label => ({ label }));
  const miss = daysWithoutPins(pins as any, itin);
  assert.deepEqual(miss, ["Day 3", "Day 4", "Day 6", "Day 7"]);
  assert.match(mapMissingDaysLine(miss), /^Day 3, Day 4, Day 6 and Day 7 have no pin\./);
});

test("v1.20.22: the swim-safety note is three short sentences with periods, still first and still a safety note", () => {
  assert.equal(kidDayNoteText(BEACH_SAFETY_NOTE), SWIM_NOTE_TEXT);
  assert.equal(SWIM_NOTE_TEXT, "Swim only where lifeguards are. Check the beach flag colors. Hold little hands in the waves.");
  assert.doesNotMatch(SWIM_NOTE_TEXT, /;/);
  assert.equal(planTipText(BEACH_SAFETY_NOTE), SWIM_NOTE_TEXT, "the overview tip matches the day note");
  assert.equal(planTipText("Same plugs as home — no adapter needed"), "Same plugs as home — no adapter needed.");
  const n = kidPlainNotes(`with kids — one sight in the morning, then rest · ${BEACH_SAFETY_NOTE}`);
  assert.equal(kidPlainNotes(n), n, "idempotent");
  assert.match(capDayNotes(n, 3), /^Swim only where lifeguards are\. Check/, "safety stays first");
});

test("v1.20.22: the Pearl Harbor optional note is shorter but keeps 'today or a rainy day' and the backup days", () => {
  const days = [
    { label: "Day 2", notes: PEARL_HARBOR_ALSO },
    { label: "Day 5", rainyBackup: "If it rains: USS Missouri (battleship you can walk through)" },
    { label: "Day 6", rainyBackup: "If it rains: USS Bowfin (submarine you can walk through)" },
  ];
  const n = explainPearlOptional(days)[0].notes!;
  assert.match(n, /See them today, or save them for rain/); // v1.20.25 wording
  assert.match(n, /Day 5 and Day 6\.$/);
  assert.ok(n.length < "Optional: the USS Missouri and USS Bowfin ships are here too. You can see them today. Or save them for a rainy day — they are the rainy-day ideas on Day 5 and Day 6.".length);
  for (const s of n.split(/[.—]/)) assert.ok(s.trim().split(/\s+/).length <= 11, s);
});
