import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jetLagNote, OVERNIGHT_FLY_DAY1, OVERNIGHT_FLY_DAY1_AFTERNOON, OVERNIGHT_FLY_DAY2, overnightFlyEvening, isTravelOrLeaveDay, indoorRestOnRainyDays, moveAddOnsOffBigDays, refreshKidPaceNotes, RAINY_INDOOR_REST, isRestSlot, KIDS_CITY_REST } from "../shared/family.js";
import { daysWord, shortWeatherLine, rainSwitchHint, wetDaysSummary, kidWeatherNote } from "../shared/precip.js";
import { dinnerFoodHint, familyDinnerList, isAdultScene, isFineDining } from "../shared/familyEats.js";
import { isPubVenue } from "../shared/junkVenues.js";
import { simpleGroupLabel } from "../shared/packing.js";
import { localizeEn } from "../shared/enLocale.js";

test("v1.20.4: weather header uses plain words, not 'Wet days ~1' or 'not a forecast yet'", () => {
  assert.equal(daysWord(1, "rainy"), "About 1 rainy day");
  assert.equal(daysWord(3, "snowy"), "About 3 snowy days");
  const wet = [{ date: "2027-07-15", precipProb: 70, typical: true, tmax: 20 }] as any;
  assert.equal(wetDaysSummary(wet).label, "About 1 rainy day");
  const app = readFileSync("src/App.tsx", "utf8");
  assert.ok(!/Wet days ~|wet days ~|Snow days ~|not a forecast yet/.test(app));
  assert.match(app, /WX_STRIP_TAG/); // v1.20.25: "Weather guess" tag in normal case
  // The long weather-guess explanation shows on the first day only.
  const long = "Weather guess from past years (real forecast shows ~2 weeks before) · Usually sunny";
  assert.equal(shortWeatherLine(long), "Weather guess · Usually sunny");
  assert.equal(shortWeatherLine("Open-Meteo forecast · Rain"), "Open-Meteo forecast · Rain");
  // v1.20.8: the day heading goes through dayHeadingWeather, which keeps this first-day-only rule.
  assert.match(app, /dayHeadingWeather\(d\.weather, i === 0[,)]/);
  // The source note drops archive/model jargon, and typical day cards don't repeat the long guess line under their tag.
  assert.match(kidWeatherNote("typical", "Typical for this season — averages … (Open-Meteo historical archive). Not a forecast."), /^Weather guess: .*about 2 weeks before you go\.$/);
  assert.ok(!/archive|model run|Not a forecast/i.test(["typical", "mixed", "forecast"].map(s => kidWeatherNote(s, "x")).join(" ")));
  assert.match(app, /d\.typical \? T\(formatDayWeather\(d\)\) :/);
});

test("v1.20.4: overnight-flight days say when you land, and the jet-lag note says what to do about sleep", () => {
  assert.match(OVERNIGHT_FLY_DAY1, /you fly tonight/i);
  assert.match(OVERNIGHT_FLY_DAY1_AFTERNOON, /airport/);
  assert.equal(overnightFlyEvening("London, England"), "On the plane — try to sleep. You land in London tomorrow morning, London time");
  assert.match(OVERNIGHT_FLY_DAY2, /You land this morning/);
  assert.ok(isTravelOrLeaveDay({ label: "Day 1 · Fly", morning: OVERNIGHT_FLY_DAY1 }));
  assert.ok(isTravelOrLeaveDay({ label: "Day 2", morning: OVERNIGHT_FLY_DAY2 }));
  const ahead = jetLagNote("London", 6)!;
  assert.match(ahead, /6 hours ahead of home/);
  assert.match(ahead, /Go to bed at London bedtime/);
  assert.match(ahead, /daylight in the morning/);
  assert.match(jetLagNote("Honolulu", -5)!, /behind home.*stay up until Honolulu bedtime/i);
  assert.equal(jetLagNote("Paris", 2), undefined);
});

test("v1.20.4: a rain-likely day never keeps a picnic or park rest, and backups say when to switch", () => {
  const days = [
    { morning: "London Museum", afternoon: "Shady picnic in a park", rainyBackup: "Rain likely — try Young V&A (toys and play)" },
    { morning: "London Eye", afternoon: "Shady picnic in a park", rainyBackup: "If it rains: SEA LIFE London Aquarium" },
    { morning: "Tower of London", afternoon: KIDS_CITY_REST, rainyBackup: "Mixed rain and snow — waterproof layers; indoor option: Science Museum" },
  ];
  indoorRestOnRainyDays(days);
  assert.equal(days[0].afternoon, RAINY_INDOOR_REST);
  assert.equal(days[1].afternoon, "Shady picnic in a park");
  assert.equal(days[2].afternoon, RAINY_INDOOR_REST);
  assert.ok(isRestSlot(RAINY_INDOOR_REST));
  assert.match(rainSwitchHint("Rain likely — try Young V&A", false), /raining when you head out, go here instead/);
  assert.match(rainSwitchHint("If it rains: Science Museum", true), /Only if it's raining/);
  assert.match(rainSwitchHint("If it rains: Science Museum", false), /Only if it's raining/); // v1.20.22: every day's rain box
  assert.equal(rainSwitchHint("", true), "");
});

test("v1.20.4: a half-day outing keeps a light afternoon — its short add-on moves to a calmer day", () => {
  const days = [
    { label: "Day 3", morning: "Warner Bros. Studio Tour London (a grown-up books ahead)", afternoon: KIDS_CITY_REST, notes: "with kids — a half-day outing and a light afternoon · Short add-on: Platform 9¾ at King's Cross", rainyBackup: "If it rains: London Transport Museum" },
    { label: "Day 4", morning: "Tower of London", afternoon: "A quiet sit-down in a nearby park", notes: "with kids — one main attraction per day · Short add-on: Ride the top deck of a red double-decker bus", rainyBackup: "If it rains: Natural History Museum" },
    { label: "Day 6", morning: "London Museum", afternoon: RAINY_INDOOR_REST, notes: "with kids — keep the day light", rainyBackup: "Rain likely — try Young V&A" },
    { label: "Day 7", morning: "London Eye", afternoon: "Nap and a slow afternoon at the hotel", notes: "with kids — a big sight and something lighter in the afternoon", rainyBackup: "If it rains: SEA LIFE London Aquarium" },
  ];
  moveAddOnsOffBigDays(days, () => false);
  assert.ok(!/Platform/.test(days[0].notes), days[0].notes);
  assert.ok(!/Platform/.test(days[2].notes), "not onto the rain-likely day");
  assert.match(days[3].notes, /Short add-on: Platform 9¾ at King's Cross/);
  assert.equal((days[1].notes.match(/Short add-on/g) || []).length, 1, "a day keeps at most one add-on");
  refreshKidPaceNotes(days);
  assert.match(days[1].notes, /with kids — one main sight, a short add-on, then rest/);
  assert.ok(!/with kids/.test(days[3].notes), "the same pace line is not repeated on Day 7");
  assert.ok(!/keep the day light/.test(days.map(d => d.notes).join(" | ")));
  // Each pace line shows once per trip.
  const lines = days.flatMap(d => (d.notes.match(/with kids — [^·]+/g) || []).map(s => s.trim()));
  assert.equal(new Set(lines).size, lines.length, lines.join(" | "));
});

test("v1.20.4: named dinners say what kind of food they are; grown-up-scene and dress-code places are skipped for kids", () => {
  assert.equal(dinnerFoodHint({ name: "Chequers", description: "Sandwiches" }), "sandwiches");
  assert.match(dinnerFoodHint({ name: "Zippy's" }), /local diner/);
  assert.match(dinnerFoodHint({ name: "Zippy's Makiki" }), /local diner/);
  assert.equal(dinnerFoodHint({ name: "Lanzhou Lamian Noodle Bar", description: "Chinese" }), "Chinese food");
  assert.equal(dinnerFoodHint({ name: "Koshari Street", description: "An Egyptian restaurant" }), "Egyptian food");
  assert.equal(dinnerFoodHint({ name: "Eastern Paradise Restaurant", description: "Basic, decent Korean food at a budget price." }), "Korean food");
  assert.equal(dinnerFoodHint({ name: "Ben's Traditional Fish & Chips", description: "fish and chips" }), "");
  assert.equal(dinnerFoodHint({ name: "The Portrait Restaurant", description: "Offers spectacular food." }), "");
  const rules = { name: "Rules", description: "Claims to the oldest restaurant in London. Rules has a dress code: \"jacket or tie\"" };
  const browns = { name: "Brown's", description: "Always buzzing, this popular restaurant is frequented by hip (often single) clientele" };
  assert.ok(isFineDining(rules));
  assert.ok(isAdultScene(browns));
  const picked = familyDinnerList([rules, browns, { name: "Chequers", description: "Sandwiches" }], true).map(e => e.name);
  assert.deepEqual(picked, ["Chequers"]);
  // Wikidata blurbs and formal London dining rooms (live QA, London).
  assert.ok(isPubVenue({ name: "The French House", tag: "restaurant", description: "pub and dining room at 49 Dean Street, Soho, London" }));
  assert.ok(!isPubVenue({ name: "Wong Kei", tag: "restaurant", description: "restaurant in London" }));
  assert.ok(!isPubVenue({ name: "Fuller's Kitchen", description: "family-friendly pub with a kids' menu" }));
  for (const n of ["Rules", "Simpson's-in-the-Strand", "Criterion Restaurant"]) assert.ok(isFineDining({ name: n, description: "restaurant in London" }), n);
  assert.ok(!isFineDining({ name: "Rules of the Game Pizza" }));
});

test("v1.20.4: packing groups read as plain words, and the show-all button names the count", () => {
  const row = (owner: string, q: number) => ({ ownerName: owner, item: { id: owner, item: "Tops", quantity: q } });
  const five = { key: "tops", name: "Tops", quantity: 8, rows: ["Mom", "Dad", "Boy", "Girl A", "Girl B"].map(n => row(n, 8)), packed: 0, total: 5 } as any;
  assert.equal(simpleGroupLabel(five), "Tops — 8 each for 5 people");
  const bag = { key: "bag", name: "Small day bag for museums", quantity: 1, rows: ["Mom", "Dad", "Boy", "Girl A", "Girl B"].map(n => row(n, 1)), packed: 0, total: 5 } as any;
  assert.equal(simpleGroupLabel(bag), "Small day bag for museums — 1 each for 5 people");
  const mixed = { key: "socks", name: "Socks", quantity: null, rows: [row("Mom", 7), row("Boy", 9)], packed: 0, total: 2 } as any;
  assert.equal(simpleGroupLabel(mixed), "Socks — for Mom, Boy");
  const acts = readFileSync("shared/activities.ts", "utf8");
  assert.ok(!/meets museum bag rules/.test(acts));
  const packing = readFileSync("src/Packing.tsx", "utf8");
  assert.match(packing, /Show all \$\{thingsTotal\} things/);
  assert.ok(!/Show everything/.test(packing));
});

test("v1.20.4: Traveller labels go through T() so US homes see Traveler and UK homes see Traveller", () => {
  assert.equal(localizeEn("Traveller 1 name", "us"), "Traveler 1 name");
  assert.equal(localizeEn("Travellers", "us"), "Travelers");
  assert.equal(localizeEn("Who’s travelling?", "us"), "Who’s traveling?");
  assert.equal(localizeEn("Traveller type", "uk"), "Traveller type");
  const trav = readFileSync("src/Travelers.tsx", "utf8");
  assert.match(trav, /T\(`Traveller \$\{i \+ 1\} name`\)/);
  assert.match(trav, /T\("Traveller type"\)/);
  assert.ok(!/<label>Traveler /.test(trav));
});
