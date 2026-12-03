import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { itinerary } from "../server/plan.js";
import { runActivitySchedule } from "../server/activityItinerary.js";
import { daysWord } from "../shared/precip.js";
import { OVERNIGHT_FLY_DAY1, OVERNIGHT_FLY_DAY1_AFTERNOON, overnightFlyEvening, isTravelOrLeaveDay, luauIsDinner } from "../shared/family.js";
import { CASUAL_DINNER_FALLBACK, FAMILY_GENERIC_DINNERS, isUpscaleForLittleKids } from "../shared/familyEats.js";
import { SENIOR_PACE_NOTE } from "../shared/travelAdvice.js";
import { honoluluLiveInput, londonLiveInput } from "./liveInputs.js";

const wx = (start: string, n = 8) => ({
  days: Array.from({ length: n }, (_, i) => { const d = new Date(`${start}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + i); return { date: d.toISOString().slice(0, 10), tmax: 30, tmin: 23, precipProb: 10, precipMm: 0, typical: true, summary: "Usually sunny" }; }),
  source: "typical", stats: { avgHigh: 30, avgLow: 23, rainyDays: 0, snowDays: 0 },
}) as any;

test("v1.20.5: zero rainy days reads 'No rainy days expected', not 'About 0'", () => {
  assert.equal(daysWord(0, "rainy"), "No rainy days expected");
  assert.equal(daysWord(0, "snowy"), "No snowy days expected");
  assert.equal(daysWord(1, "rainy"), "About 1 rainy day");
  assert.equal(daysWord(3, "rainy"), "About 3 rainy days");
});

test("v1.20.5: Clear resets the trip form, not just the plan", () => {
  const app = readFileSync("src/App.tsx", "utf8");
  // 1.20.6 moved the reset into clearTrip(), run from the in-app confirm dialog.
  const btn = app.match(/const clearTrip = \(\) => \{[^\n]*/)?.[0] || "";
  assert.ok(btn, "clearTrip found");
  assert.match(btn, /setPlan\(null\)/);
  assert.match(btn, /setForm\(startForm\(null, null\)\)/);
  assert.match(btn, /setEditTrip\(true\)/);
  assert.match(app, /useState<Any>\(\(\) => startForm\(saved\?\.form, saved\?\.plan\)\)/);
});

test("v1.20.5: gallery 'dining experience' rooms are skipped with kids under 8; casual places stay", () => {
  const portrait = { name: "The Portrait Restaurant", description: "Offers spectacular food accompanied by spectacular art on the 5th floor of the National Portrait Gallery. A must-do dining experience." };
  assert.ok(isUpscaleForLittleKids(portrait));
  assert.ok(!isUpscaleForLittleKids({ name: "Pizza Pilgrims", tag: "pizza" }));
  assert.ok(!isUpscaleForLittleKids({ name: "Chequers", description: "Sandwiches and soup" }));
  assert.ok(!isUpscaleForLittleKids({ name: "Museum Cafe", description: "Family-friendly cafe on the 2nd floor of the museum" }));
  const eats = [portrait, { name: "Pizza Pilgrims", tag: "pizza" }, { name: "Wagamama", tag: "japanese" }, { name: "Koshari Street", tag: "egyptian" }];
  const opts = { domestic: false, travelMode: "flying" as const, destName: "London", countryCode: "GB" };
  const young = itinerary(londonLiveInput() as any, wx("2027-07-10"), [], eats as any, [], opts);
  assert.ok(!young.some(d => /Portrait Restaurant/.test(d.evening || "")), young.map(d => d.evening).join(" | "));
  const older = { ...londonLiveInput(), members: londonLiveInput().members.map(m => m.child ? { ...m, age: 12 } : m) };
  const big = itinerary(older as any, wx("2027-07-10"), [], eats as any, [], opts);
  assert.ok(big.some(d => /Pizza Pilgrims/.test(d.evening || "")));
});

test("v1.20.5: overnight Day 1 reads home → airport → plane, in order", () => {
  assert.match(OVERNIGHT_FLY_DAY1, /at home/i);
  assert.ok(!/airport|plane/i.test(OVERNIGHT_FLY_DAY1));
  assert.match(OVERNIGHT_FLY_DAY1_AFTERNOON, /^Go to the airport/);
  assert.match(overnightFlyEvening("London, England"), /^On the plane — try to sleep\. You land in London tomorrow morning/);
  assert.ok(isTravelOrLeaveDay({ label: "Day 1 · Fly", morning: OVERNIGHT_FLY_DAY1 }));
  const days = itinerary(londonLiveInput() as any, wx("2027-07-10"), [], [], [], { domestic: false, travelMode: "flying", flightHours: 8, tzDiffHours: 6, destName: "London", countryCode: "GB" });
  assert.equal(days[0].morning, OVERNIGHT_FLY_DAY1);
  assert.equal(days[0].afternoon, OVERNIGHT_FLY_DAY1_AFTERNOON);
  assert.match(days[0].evening || "", /On the plane/);
});

test("v1.20.5: the grandparent pace note is said once (plus hike days), not every day", () => {
  const inp = honoluluLiveInput();
  const days = itinerary(inp as any, wx("2027-07-01"), [], [], [], { domestic: true, travelMode: "flying", destName: "Honolulu", countryCode: "US" });
  runActivitySchedule(days, inp as any, wx("2027-07-01"), [], [] as any, "Honolulu", { restaurants: [] });
  const withNote = days.filter(d => (d.notes || "").includes(SENIOR_PACE_NOTE));
  assert.ok(withNote.length >= 1, days.map(d => d.notes).join(" | "));
  const plain = withNote.filter(d => !/\b(hike|hiking|climb|crater|trail|summit|steps)\b/i.test(`${d.morning} ${d.afternoon}`));
  assert.equal(plain.length, 1, withNote.map(d => `${d.label}: ${d.morning} / ${d.afternoon}`).join(" | "));
});

test("v1.20.5: a luau is the dinner — no second dinner on the same evening", () => {
  const days = [
    { evening: "Family luau (a grown-up books ahead); Dinner: Bangkok Chef Nuuana (Thai food)" },
    { evening: "Early dinner: Zippy's" },
    { evening: "Family luau (a grown-up books ahead)" },
  ];
  luauIsDinner(days);
  assert.equal(days[0].evening, "Family luau (a grown-up books ahead) — dinner and a show");
  assert.equal(days[1].evening, "Early dinner: Zippy's");
  assert.equal(days[2].evening, "Family luau (a grown-up books ahead) — dinner and a show");
  const hInp = honoluluLiveInput();
  const food = [{ name: "Bangkok Chef Nuuana", tag: "thai" }, { name: "Eastern Paradise", tag: "korean" }, { name: "Zippy's", tag: "restaurant" }];
  const hon = itinerary(hInp as any, wx("2027-07-01"), [], food as any, [], { domestic: true, travelMode: "flying", destName: "Honolulu", countryCode: "US" });
  runActivitySchedule(hon, hInp as any, wx("2027-07-01"), [], [] as any, "Honolulu", { restaurants: food });
  const luau = hon.filter(d => /luau/i.test(d.evening || ""));
  assert.ok(luau.length >= 1, hon.map(d => d.evening).join(" | "));
  for (const d of luau) assert.ok(!/;\s*.*dinner:/i.test(d.evening || "") && !/Dinner:/.test(d.evening || ""), d.evening);
});

test("v1.20.5: family dinner lines never say pub", () => {
  assert.ok(!/\bpub\b/i.test(CASUAL_DINNER_FALLBACK));
  assert.ok(!FAMILY_GENERIC_DINNERS.some(l => /\bpub\b/i.test(l)));
});
