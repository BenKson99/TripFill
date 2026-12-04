import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dropSamePlaceTwins, isSamePlace } from "../shared/funHints.js";
import { farRainBackupHint, farBeachDriveNotes } from "../shared/beachDays.js";
import { tidyPlaceName, tidyPlanPlaceNames } from "../shared/dayPolish.js";
import { planTipText, SENIOR_PACE_NOTE, SENIOR_PACE_TIP } from "../shared/travelAdvice.js";
import { refreshKidPaceNotes, capDayNotes } from "../shared/family.js";
import { kidPlainNotes } from "../shared/kidNotes.js";
import { mapMissingDaysLine, MAP_FOOTNOTE, daysWithoutPins } from "../src/MapView.js";

const cemetery = { name: "National Memorial Cemetery of the Pacific", description: "A quiet military cemetery inside Punchbowl Crater.", lat: 21.31235, lon: -157.846086, source: "Wikipedia/Wikidata" };
const punchbowl = { name: "Punchbowl Crater", description: "Extinct volcanic tuff cone in Honolulu.", lat: 21.3125, lon: -157.846111, source: "Wikipedia/Wikidata" };
const palace = { name: "ʻIolani Palace", description: "Royal palace.", lat: 21.306622, lon: -157.858958 };
const hale = { name: "Aliiolani Hale", description: "Government building.", lat: 21.305278, lon: -157.86 };

test("v1.20.21: Punchbowl Crater and the National Memorial Cemetery of the Pacific are one card", () => {
  assert.ok(isSamePlace(cemetery, punchbowl));
  const kept = dropSamePlaceTwins([punchbowl, palace, cemetery, hale]);
  assert.deepEqual(kept.map(h => h.name), ["ʻIolani Palace", "National Memorial Cemetery of the Pacific", "Aliiolani Hale"], "the cemetery name stays, Punchbowl goes");
  // Nearby but different places stay apart.
  assert.equal(isSamePlace(palace, hale), false);
  // Without pins the known pair still merges.
  assert.ok(isSamePlace({ name: "Punchbowl Crater" }, { name: "National Memorial Cemetery of the Pacific" }));
});

test("v1.20.21: a twin that is in the days or is a rain backup is never the one dropped", () => {
  const used = (h: { name?: string }) => h.name === "Punchbowl Crater";
  assert.deepEqual(dropSamePlaceTwins([cemetery, punchbowl], used).map(h => h.name), ["Punchbowl Crater"]);
  const both = () => true;
  assert.equal(dropSamePlaceTwins([cemetery, punchbowl], both).length, 2, "two used cards are left alone");
});

test("v1.20.21: the same two-names pattern elsewhere (park/monument endings, known pairs, pins that name each other)", () => {
  assert.ok(isSamePlace({ name: "Diamond Head" }, { name: "Diamond Head State Monument" }));
  assert.ok(isSamePlace({ name: "Big Ben" }, { name: "Elizabeth Tower" }));
  assert.ok(isSamePlace({ name: "Statue of Liberty" }, { name: "Liberty Island" }));
  assert.ok(isSamePlace({ name: "Old Fort", lat: 1, lon: 1 }, { name: "Harbor Lookout", description: "A viewpoint on the walls of the Old Fort.", lat: 1.0005, lon: 1 }));
  assert.equal(isSamePlace({ name: "Old Fort", lat: 1, lon: 1 }, { name: "Harbor Lookout", description: "A viewpoint near the Old Fort.", lat: 1.01, lon: 1 }), false, "far apart = different places");
  assert.equal(isSamePlace({ name: "Waikiki Beach" }, { name: "Waikiki Aquarium" }), false);
  assert.equal(isSamePlace({ name: "USS Missouri" }, { name: "USS Bowfin" }), false);
});

test("v1.20.21: the More ideas list dedupes twins, keeping scheduled/rain cards", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /const list = dropSamePlaceTwins\(sortForFamily\(raw, kids\), \(h: Any\) => !!scheduledHighlightDay\(h\.name, plan\.itinerary \|\| \[\]\) \|\| rainBackupHighlightDays\(h\.name, plan\.itinerary \|\| \[\]\)\.length > 0\)/);
});

test("v1.20.21: 'Bangkok Chef Nuuana' reads Nuuanu, in cards, day lines and saved plans", () => {
  assert.equal(tidyPlaceName("Bangkok Chef Nuuana"), "Bangkok Chef Nuuanu");
  assert.equal(tidyPlaceName("Bangkok Chef Nuuanu"), "Bangkok Chef Nuuanu");
  assert.equal(tidyPlaceName("Nuuanu Pali Lookout"), "Nuuanu Pali Lookout");
  const plan = { eats: { restaurants: [{ name: "Bangkok Chef Nuuana" }], cafes: [] }, itinerary: [{ evening: "Early dinner: Bangkok Chef Nuuana (Thai food)" }] };
  tidyPlanPlaceNames(plan);
  assert.equal(plan.eats.restaurants[0].name, "Bangkok Chef Nuuanu");
  assert.equal(plan.itinerary[0].evening, "Early dinner: Bangkok Chef Nuuanu (Thai food)");
  const places = readFileSync(new URL("../server/places.ts", import.meta.url), "utf8");
  assert.match(places, /tidyPlaceEats\(structuredClone/, "fixed after the cache, so no cache bump is needed");
  assert.match(readFileSync(new URL("../server/eats.ts", import.meta.url), "utf8"), /eats\|v13\|/, "eats cache key unchanged");
  assert.match(places, /places\|v25\|/, "places cache key unchanged");
  assert.match(readFileSync(new URL("../shared/portable.ts", import.meta.url), "utf8"), /tidyPlanPlaceNames\(p\)/);
});

test("v1.20.21: the map footnote is kid-plain and the no-pin line skips arrive/depart/fly days", () => {
  assert.doesNotMatch(MAP_FOOTNOTE, /wikidata|fair-use|caching|tiles|coordinates/i);
  assert.match(MAP_FOOTNOTE, /^Pins show about where each place is/);
  assert.match(MAP_FOOTNOTE, /© OpenStreetMap contributors/);
  const mapSrc = readFileSync(new URL("../src/MapView.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(mapSrc, /Wikidata coordinates|fair-use policy/);
  const it = [{ label: "Day 1 · Arrive" }, { label: "Day 2" }, { label: "Day 3" }, { label: "Day 4" }, { label: "Day 5 · Depart" }, { label: "Day 6 · Fly" }];
  const miss = daysWithoutPins([{ name: "x", lat: 1, lon: 1, day: 1 }], it);
  assert.deepEqual(miss, ["Day 3", "Day 4"]);
  assert.equal(mapMissingDaysLine(miss), "Day 3 and Day 4 have no pin. Those days are still in your plan. We just don't have a map spot for them yet.", "v1.20.30 wording (see v2030)");
  assert.equal(mapMissingDaysLine(["Day 3"]), "Day 3 has no pin. That day is still in your plan. We just don't have a map spot for it yet.");
  assert.equal(mapMissingDaysLine(["Day 3", "Day 4", "Day 6", "Day 7"]), "Day 3, Day 4, Day 6 and Day 7 have no pin. Those days are still in your plan. We just don't have a map spot for them yet.");
  assert.equal(mapMissingDaysLine([]), "");
});

const hl = [
  { name: "Pacific Aviation Museum Pearl Harbor", lat: 21.36, lon: -157.962 },
  { name: "USS Missouri", lat: 21.362222, lon: -157.953333 },
  { name: "ʻIolani Palace", lat: 21.306622, lon: -157.858958 },
  { name: "Bishop Museum" },
];

test("v1.20.21: a North Shore day with a far rain backup gets a short drive hint; nearby backups don't", () => {
  const ns = { morning: "🏖 Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)", afternoon: "Nap and pool break", rainyBackup: "If it rains: Pacific Aviation Museum Pearl Harbor (real planes up close)" };
  const hint = farRainBackupHint(ns, hl, { name: "Honolulu", countryCode: "US" });
  assert.equal(hint, "This indoor idea is far from the North Shore, about 45 minutes to an hour by car. If it's raining, pick it before you go.");
  assert.ok(hint.split(/\s+/).length <= 25, "short");
  // A curated in-town backup (no pin) on a North Shore day is also far.
  assert.ok(farRainBackupHint({ ...ns, rainyBackup: "If it rains: Bishop Museum (walk-through volcano)" }, hl, "Honolulu"));
  // A town beach day with the same backup: nearby, no noise.
  assert.equal(farRainBackupHint({ morning: "🏖 Ala Moana Beach", afternoon: "Pool time", rainyBackup: ns.rainyBackup }, hl, "Honolulu"), "");
  assert.equal(farRainBackupHint({ morning: "Diamond Head crater hike", afternoon: "Waikiki Aquarium", rainyBackup: "If it rains: USS Missouri (battleship)" }, hl, "Honolulu"), "");
  // A North Shore backup on a North Shore day is not far.
  assert.equal(farRainBackupHint({ ...ns, rainyBackup: "If it rains: Haleʻiwa town shops" }, hl, "Honolulu"), "");
  // No backup, generic backup: nothing.
  assert.equal(farRainBackupHint({ ...ns, rainyBackup: "" }, hl, "Honolulu"), "");
  assert.equal(farRainBackupHint({ ...ns, rainyBackup: "If it rains: café, museum or covered market" }, hl, "Honolulu"), "");
});

test("v1.20.21: any city — a backup more than 25 km from the day's pinned outing gets the generic hint", () => {
  const h2 = [{ name: "Windsor Castle", lat: 51.4839, lon: -0.6044 }, { name: "Science Museum", lat: 51.4978, lon: -0.1745 }, { name: "Natural History Museum", lat: 51.4967, lon: -0.1764 }, { name: "Tower of London", lat: 51.5081, lon: -0.0759 }];
  assert.equal(farRainBackupHint({ morning: "Windsor Castle", afternoon: "Nap", rainyBackup: "If it rains: Science Museum (hands-on science)" }, h2, "London"), "This indoor idea is a long drive from today's outing. If it's raining, pick it before you go.");
  assert.equal(farRainBackupHint({ morning: "Tower of London", afternoon: "Park", rainyBackup: "If it rains: Natural History Museum (dinosaurs)" }, h2, "London"), "");
});

test("v1.20.21: the far-backup hint lives on the rain chip, not in the day notes (3-note cap untouched)", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /const far = farRainBackupHint\(d, plan\.highlights \|\| \[\], plan\.place\);/);
  assert.match(app, /data-testid="rain-far">🚗 \{T\(far\)\}/);
  // The North Shore drive note is still added as a day note.
  const days = [{ morning: "🏖 Laniakea Beach on the North Shore", afternoon: "Pool", notes: "Swim only where lifeguards are · Go at an easy pace today — find shady spots and benches for rest breaks" }];
  farBeachDriveNotes(days, "Honolulu");
  assert.match(days[0].notes, /North Shore is a long drive/);
});

test("v1.20.21: every one-outing-then-rest day gets the light-day line when it has room; easy-pace stays once", () => {
  const days = [
    { morning: "Pearl Harbor — USS Arizona Memorial boat ride", afternoon: "Hotel pool or a quiet rest at the hotel", notes: "Go at an easy pace today — find shady spots and benches for rest breaks · with kids — one sight in the morning, then rest" },
    { morning: "🏖 Kailua Beach", afternoon: "Pool time", notes: "Swim only where lifeguards are; check the beach flag colors; hold little hands in the waves" },
    { morning: "🏖 Laniakea Beach on the North Shore", afternoon: "Nap and pool break", notes: "The North Shore is a long drive — about an hour each way from Waikiki. Leave early and bring water and snacks for the car." },
    { morning: "🏖 Ala Moana Beach", afternoon: "Pool time", notes: "Note one · Note two · Note three" },
  ];
  refreshKidPaceNotes(days);
  const plain = days.map(d => kidPlainNotes(capDayNotes(d.notes, 3)));
  for (const i of [0, 1, 2]) assert.match(plain[i], /One outing this morning, then rest this afternoon\./, `day ${i}`);
  assert.match(plain[1], /^Swim only where lifeguards are/, "swim safety kept");
  assert.match(plain[2], /North Shore is a long drive/, "drive note kept");
  assert.equal(plain[3], "Note one. · Note two. · Note three.", "a full day keeps its 3 notes and gets no 4th");
  assert.equal(plain.join(" ").match(/Go at an easy pace today/g)?.length, 1);
});

test("v1.20.21: plan-level tips end with a period; the day-level easy-pace note keeps 'today'", () => {
  assert.equal(planTipText("Same plugs as home — no adapter needed"), "Same plugs as home — no adapter needed.");
  assert.equal(planTipText("Money: US dollars (USD). Cards work in most places; carry a little cash for tips (grown-up)."), "Money: US dollars (USD). Cards work in most places; carry a little cash for tips (grown-up).");
  assert.equal(planTipText(SENIOR_PACE_NOTE), `${SENIOR_PACE_TIP}.`);
  assert.doesNotMatch(planTipText(SENIOR_PACE_NOTE), /today/);
  assert.match(SENIOR_PACE_NOTE, /today/);
  assert.equal(planTipText(""), "");
});
