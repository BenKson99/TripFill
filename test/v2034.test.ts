import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { polishDayWording, beachLineSaysWhat, BEACH_DOING } from "../shared/dayPolish.js";
import { varyRestAfternoons, WARM_REST_LINES, CITY_REST_LINES, KIDS_POOL_REST, POOL_SWIM_REST, PARK_DAY_REST_LINES, isRestSlot } from "../shared/family.js";
import { dayWearLines, whatToWear } from "../shared/wear.js";
import { namedBeachInSlot } from "../shared/beachDays.js";
import { scheduledHighlightDay } from "../shared/highlightSchedule.js";
import { localizeEn } from "../shared/enLocale.js";

const LANIAKEA = "🏖 Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)";
const honolulu = () => [
  { label: "Day 1 · Arrive", morning: "Travel & check in", afternoon: "Easy walk", evening: "Dinner nearby" },
  { label: "Day 2", morning: "Pearl Harbor — USS Arizona Memorial boat ride", afternoon: KIDS_POOL_REST, evening: "Early dinner" },
  { label: "Day 3", morning: "🏖 Kailua Beach", afternoon: "Pool time", evening: "Family luau (a grown-up books ahead) — dinner and a show", notes: "Swim only where lifeguards are. Check the beach flag colors. Hold little hands in the waves." },
  { label: "Day 4", morning: LANIAKEA, afternoon: "Nap and pool break", evening: "Casual family dinner" },
  { label: "Day 5", morning: "Diamond Head crater hike", afternoon: "Waikiki Aquarium", evening: "Dinner" },
  { label: "Day 6", morning: "🏖 Ala Moana Beach", afternoon: "Shady picnic in a park near your stay — pick up sandwiches and fruit on the way and sit under a tree", evening: "Food court dinner" },
  { label: "Day 7", morning: "Beginner surf lesson at Waikiki", afternoon: "Bishop Museum", evening: "Kids' choice dinner" },
  { label: "Day 8 · Depart", morning: "Pack & check out", afternoon: "Last souvenir/coffee stop, then head to the airport", evening: "Travel home" },
];

test("v1.20.34: bare beach lines say what you'll do, in kid words", () => {
  const days = polishDayWording(honolulu());
  assert.equal(days[2].morning, "🏖 Kailua Beach — swim and play in the sand");
  assert.equal(days[5].morning, "🏖 Ala Moana Beach — splash and build a sandcastle");
  for (const l of [days[2].morning, days[5].morning]) {
    assert.ok(l.length <= 60, l);
    assert.ok(!/lifeguard|flag|hours|open|parking|restroom|shower|\d/i.test(l), `no invented facilities, hours or safety paragraph: ${l}`);
    assert.equal(localizeEn(l, "uk"), l); assert.equal(localizeEn(l, "us"), l);
  }
  // Same-day safety note is not repeated on the line.
  assert.equal(days[2].notes, "Swim only where lifeguards are. Check the beach flag colors. Hold little hands in the waves.");
});

test("v1.20.34: a named beach with no icon gets the icon and the clause too; idempotent", () => {
  const days = polishDayWording([{ morning: "Ala Moana Beach", afternoon: "🏖 Kailua Beach Park" }]);
  assert.equal(days[0].morning, `🏖 Ala Moana Beach — ${BEACH_DOING[0]}`);
  assert.equal(days[0].afternoon, `🏖 Kailua Beach Park — ${BEACH_DOING[1]}`);
  assert.equal(beachLineSaysWhat([{ morning: "🏖 Playa del Carmen" }])[0].morning, `🏖 Playa del Carmen — ${BEACH_DOING[0]}`);
  const again = polishDayWording(structuredClone(days));
  assert.deepEqual(again, days);
});

test("v1.20.34: lines that already say something are not flattened or extended", () => {
  const keep = [
    LANIAKEA,
    "🏖 Beach time at a nearby beach",
    "🏖 Beach day and pool time at Ko Olina Beach",
    "🏖 Beach",
    "Beginner surf lesson at Waikiki",
    "Snorkel at Hanauma Bay (a grown-up books ahead)",
    "🏖 Waikiki Beach; then Waikiki Aquarium",
    "🏖 Kailua Beach (calm water)",
    "Diamond Head crater hike",
    "Family luau (a grown-up books ahead) — dinner and a show",
    "Last souvenir/coffee stop, then head to the airport",
    KIDS_POOL_REST,
  ];
  for (const k of keep) {
    const [d] = beachLineSaysWhat([{ morning: k, afternoon: k }]);
    assert.equal(d.morning, k); assert.equal(d.afternoon, k);
  }
  const days = polishDayWording(honolulu());
  assert.equal(days[3].morning, LANIAKEA);
  assert.equal(days[6].morning, "Beginner surf lesson at Waikiki");
  assert.equal(days[7].afternoon, "Last souvenir/coffee stop, then head to the airport");
  assert.equal(days[2].evening, "Family luau (a grown-up books ahead) — dinner and a show");
});

test("v1.20.34: beach card, map and highlight matching still find the beach after the clause", () => {
  const days = polishDayWording(honolulu());
  assert.equal(namedBeachInSlot(days[2].morning, "Honolulu"), "Kailua Beach");
  assert.equal(namedBeachInSlot(days[5].morning, "Honolulu"), "Ala Moana Beach");
  assert.equal(scheduledHighlightDay("Kailua Beach Park", days)?.dayN, "Day 3");
  assert.equal(scheduledHighlightDay("Ala Moana Beach", days)?.dayN, "Day 6");
});

test("v1.20.34: thin 'Pool time' becomes a clear hotel-pool rest; Day 2 keeps its line; rests still vary", () => {
  assert.equal(POOL_SWIM_REST, "Swim in the hotel pool, then a quiet rest");
  assert.ok(!WARM_REST_LINES.includes("Pool time"));
  assert.ok(isRestSlot(POOL_SWIM_REST));
  const days = varyRestAfternoons(honolulu().slice(1, 7), "Honolulu");
  assert.equal(days[0].afternoon, KIDS_POOL_REST);
  assert.equal(days[1].afternoon, POOL_SWIM_REST);
  const rests = days.map(d => d.afternoon).filter(a => isRestSlot(a));
  assert.equal(new Set(rests).size, rests.length, rests.join(" | "));
  // A leftover bare "Pool time" (older generator) is re-picked, never kept.
  const one = varyRestAfternoons([{ morning: "🏖 Kailua Beach", afternoon: "Pool time" }], "Honolulu");
  assert.notEqual(one[0].afternoon, "Pool time");
  // Cool cities still never get a pool; theme-park rest lines unchanged.
  assert.ok(CITY_REST_LINES.every(l => !/pool/i.test(l)));
  assert.deepEqual(PARK_DAY_REST_LINES, [KIDS_POOL_REST, "Pool time back at the hotel", "Nap and pool break"]);
  // A rest line never gets a beach icon or the beach clause.
  assert.equal(polishDayWording([{ afternoon: `🏊 ${POOL_SWIM_REST}` }])[0].afternoon, POOL_SWIM_REST);
});

test("v1.20.34: 'What to wear' under the days is said once, then again only when the advice changes", () => {
  const w = (date: string, tmax: number, tmin = 22) => ({ date, tmax, tmin, precipProb: 10, summary: "Usually sunny" });
  const weather = [w("2027-07-01", 28), w("2027-07-02", 28), w("2027-07-03", 31), w("2027-07-04", 28), w("2027-07-05", 28)];
  const days = weather.map(x => ({ date: x.date }));
  const lines = dayWearLines(days, weather);
  assert.deepEqual(lines, ["Shorts & t-shirt", "", "Shorts & t-shirt, plus a sun hat and sunscreen", "Shorts & t-shirt", ""]);
  assert.equal(lines[0], whatToWear(weather[0]));
  assert.deepEqual(dayWearLines([{ date: "x" }], []), [""]);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /dayWearLines\(plan\.itinerary, plan\.weather\?\.days \|\| \[\]\)\[i\]/);
  // The weather strip at the top still shows each day's own wear line.
  assert.match(app, /const line = T\(whatToWear\(d\)\); return line \? <small className="wx-wear"/);
});

test("v1.20.34: leave-alones hold", () => {
  assert.match(readFileSync(new URL("../server/eats.ts", import.meta.url), "utf8"), /eats\|v13\|/);
  assert.match(readFileSync(new URL("../server/places.ts", import.meta.url), "utf8"), /places\|v25\|/);
  const days = polishDayWording([{ morning: "🏖 Waikīkī Beach" }, { morning: "Hawaiʻi Volcanoes National Park" }]);
  assert.equal(days[0].morning, `🏖 Waikiki Beach — ${BEACH_DOING[0]}`);
  assert.equal(days[1].morning, "Hawaiʻi Volcanoes National Park");
});

test("v1.20.34: version is 1.20.34 everywhere", () => {
  const v = "1.20.34";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.34/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.34/);
});
