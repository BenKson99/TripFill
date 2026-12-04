import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { polishDayWording } from "../shared/dayPolish.js";
import { varyRestAfternoons, KIDS_POOL_REST, POOL_SWIM_REST, PARK_DAY_REST_LINES } from "../shared/family.js";
import { dayWearLines, whatToWear } from "../shared/wear.js";
import { localizeEn } from "../shared/enLocale.js";

const w = (date: string, tmax: number, tmin = 22, precipProb = 10) => ({ date, tmax, tmin, precipProb, summary: "Usually sunny" });

test("v1.20.35: 'What to wear' under the days shows on every day with weather, even when it matches the day before", () => {
  // Honolulu-like 8 days: Day 3 hotter, the rest the same.
  const temps = [28, 28, 31, 28, 28, 28, 28, 28];
  const weather = temps.map((t, i) => w(`2027-07-0${i + 1}`, t));
  const days = weather.map(x => ({ date: x.date }));
  const lines = dayWearLines(days, weather);
  assert.equal(lines.length, 8);
  lines.forEach((l, i) => {
    assert.ok(l, `day ${i + 1} has a wear line`);
    assert.equal(l, whatToWear(weather[i]), "each day's own advice, not a pointer");
    assert.ok(!/same as|yesterday|above|day before/i.test(l), l);
  });
  assert.equal(lines[1], "Shorts & t-shirt");
  assert.equal(lines[2], "Shorts & t-shirt, plus a sun hat and sunscreen");
  for (const i of [4, 5, 6, 7]) assert.equal(lines[i], "Shorts & t-shirt");
});

test("v1.20.35: days without weather show no wear line; itinerary order follows dates, not weather order", () => {
  const weather = [w("2027-07-02", 31), w("2027-07-01", 28)];
  assert.deepEqual(dayWearLines([{ date: "2027-07-01" }, { date: "2027-07-02" }, { date: "2027-07-03" }], weather),
    ["Shorts & t-shirt", "Shorts & t-shirt, plus a sun hat and sunscreen", ""]);
  assert.deepEqual(dayWearLines([], weather), []);
  assert.deepEqual(dayWearLines(undefined, undefined), []);
});

test("v1.20.35: wear lines still go through T()/localizeEn; strip at the top unchanged", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /const raw = dayWearLines\(plan\.itinerary, plan\.weather\?\.days \|\| \[\]\)\[i\]; const line = raw \? T\(raw\) : ""/);
  assert.match(app, /const line = T\(whatToWear\(d\)\); return line \? <small className="wx-wear"/);
  const cold = whatToWear({ tmax: 8, tmin: 2 });
  assert.match(cold, /jumper/);
  assert.match(localizeEn(cold, "us"), /sweater/);
});

test("v1.20.35: 1.20.34 beach and pool clauses and other leave-alones unchanged", () => {
  const days = polishDayWording([
    { morning: "🏖 Kailua Beach" }, { morning: "🏖 Ala Moana Beach" },
    { morning: "🏖 Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)" },
    { afternoon: "Last souvenir/coffee stop, then head to the airport" },
  ]);
  assert.equal(days[0].morning, "🏖 Kailua Beach — swim and play in the sand");
  assert.equal(days[1].morning, "🏖 Ala Moana Beach — splash and build a sandcastle");
  assert.equal(days[2].morning, "🏖 Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)");
  assert.equal(days[3].afternoon, "Last souvenir/coffee stop, then head to the airport");
  assert.equal(POOL_SWIM_REST, "Swim in the hotel pool, then a quiet rest");
  assert.equal(KIDS_POOL_REST, "Hotel pool or a quiet rest at the hotel");
  assert.ok(PARK_DAY_REST_LINES.includes("Nap and pool break"));
  assert.equal(typeof varyRestAfternoons, "function");
  assert.match(readFileSync(new URL("../server/eats.ts", import.meta.url), "utf8"), /eats\|v13\|/);
  assert.match(readFileSync(new URL("../server/places.ts", import.meta.url), "utf8"), /places\|v25\|/);
});

test("v1.20.35: version is 1.20.35 everywhere", () => {
  const v = "1.20.35";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.35/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.35/);
});
