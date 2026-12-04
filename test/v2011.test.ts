import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tuckRainBackup, RAIN_TUCK_SUMMARY, backupSlotLabel } from "../shared/precip.js";
import { SENIOR_PACE_NOTE } from "../shared/travelAdvice.js";
import { PEARL_HARBOR_MORNING } from "../shared/interestVenues.js";
import { highlightReason } from "../shared/familyPlaces.js";
import { beachIconOnBeaches, polishDayWording } from "../shared/dayPolish.js";
import { packingItemsForActivity, ACTIVITY_BY_ID } from "../shared/activities.js";
import { suggestPacking, packingItems, packingMembers } from "../shared/packing.js";
import { setAllTypes, travelerRows, editTraveler } from "../src/Travelers.js";
import { fixture } from "./fixtures.js";

test("v1.20.11: on a no-rain trip a dry day's rain backup is tucked away; rainy trips keep it open", () => {
  assert.equal(tuckRainBackup("none", true), true);
  assert.equal(tuckRainBackup("none", false), false, "a trip with rainy days keeps every backup open");
  assert.equal(tuckRainBackup("rain", true), false);
  assert.equal(tuckRainBackup("snow", true), false);
  assert.match(RAIN_TUCK_SUMMARY, /only if it rains/i);
  assert.equal(backupSlotLabel("none", true), "☂️ just in case");
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /tuckRainBackup\(kind, dryTrip\) \? <details className="rain-tuck/);
  assert.ok(!/<details[^>]*rain-tuck[^>]*\bopen\b/.test(app), "the tucked backup starts closed");
});

test("v1.20.11: booking lines say a grown-up books, and the senior pace note is plain", () => {
  assert.doesNotMatch(SENIOR_PACE_NOTE, /plan shade and a place to sit/);
  assert.match(SENIOR_PACE_NOTE, /easy pace/);
  assert.match(PEARL_HARBOR_MORNING, /a grown-up books free tickets/);
  const src = readFileSync(new URL("../shared/interestVenues.ts", import.meta.url), "utf8");
  for (const m of src.matchAll(/name: "([^"]*\((?:[^)]*\b[Bb]ook\b[^)]*)\))"/g)) {
    assert.match(m[1], /grown-up books/, `${m[1]} should say who books`);
  }
  assert.ok(!/\(book ahead\)|book a family lesson\)|, book ahead\)/.test(src));
  assert.match(highlightReason({ name: "USS Arizona Memorial", type: "memorial" }, true), /a grown-up books free tickets/i);
});

test("v1.20.11: Outdoor cards don't repeat 'Outdoor — check the weather' next to the OUTDOOR badge", () => {
  assert.equal(highlightReason({ name: "Kapiolani Park", type: "park", setting: "outdoor" }, true), "");
  assert.equal(highlightReason({ name: "Some Trail", type: "hiking trail", setting: "outdoor" }, false), "");
  assert.match(highlightReason({ name: "Honolulu Museum of Art", type: "art museum", setting: "indoor", indoor: true }, true), /rainy day/);
});

test("v1.20.11: named beaches all get the beach icon", () => {
  const days: any[] = [
    { morning: "🏖 Kailua Beach", afternoon: "Pool time" },
    { morning: "Ala Moana Beach", afternoon: "Shady picnic in a park" },
    { morning: "Playa Langosta (calm)", afternoon: "Rest in the shade midday" },
    { morning: "Beginner surf lesson at Waikiki (a grown-up books a family lesson)", afternoon: "Bishop Museum" },
    { morning: "Pack & check out", afternoon: "Easy walk; then Waikiki Beach" },
  ];
  beachIconOnBeaches(days);
  assert.equal(days[0].morning, "🏖 Kailua Beach");
  assert.equal(days[1].morning, "🏖 Ala Moana Beach");
  assert.equal(days[2].morning, "🏖 Playa Langosta (calm)");
  assert.doesNotMatch(days[3].morning, /🏖/);
  assert.equal(days[4].afternoon, "Easy walk; then Waikiki Beach");
  // running the polish twice never doubles the icon
  polishDayWording(days);
  // v1.20.34: a bare beach line also gets a short "what you'll do" clause; still one icon.
  assert.equal(days[1].morning, "🏖 Ala Moana Beach — splash and build a sandcastle");
  assert.equal((days[1].morning.match(/🏖/gu) || []).length, 1);
});

test("v1.20.11: flying trips don't pack a surfboard, bike, golf clubs or fishing rod; driving trips still can", () => {
  const surf = ACTIVITY_BY_ID.surf;
  const fly = packingItemsForActivity(surf, { driving: false, snow: false, warm: true, cycle: 7 }).map(i => i.item);
  assert.ok(!fly.some(i => /only if driving|Surfboard/i.test(i)), fly.join(", "));
  const drive = packingItemsForActivity(surf, { driving: true, snow: false, warm: true, cycle: 7 }).map(i => i.item);
  assert.ok(drive.some(i => /Surfboard/i.test(i)), drive.join(", "));
  for (const id of ["golf", "cycling", "fishing"] as const) {
    const def = (ACTIVITY_BY_ID as any)[id]; if (!def) continue;
    assert.ok(!packingItemsForActivity(def, { driving: false, snow: false, warm: true, cycle: 7 }).some(i => /only if driving/i.test(i.item)), id);
  }
});

test("v1.20.11: a Honolulu flying family packs sunscreen once (reef-safe) plus sunglasses", () => {
  const p: any = fixture();
  p.input = { ...p.input, destination: "Honolulu", interests: "volcano, turtles, surfing lessons, luau, beach", activities: ["surf", "beach"], travelers: 5, travelMode: "flying" };
  p.place = { name: "Honolulu", country: "United States", countryCode: "US", lat: 21.3069, lon: -157.8583 };
  p.trip = { domestic: true, home: { countryCode: "US", name: "Seattle" }, distanceKm: 4300 };
  const members = packingMembers({ members: [
    { id: "traveler-1", name: "Mom", profile: "woman" }, { id: "traveler-2", name: "Dad", profile: "man" },
    { id: "traveler-3", name: "Girl", profile: "girl", age: 10 }, { id: "traveler-4", name: "Boy", profile: "boy", age: 8 },
    { id: "traveler-5", name: "Grandma", profile: "grandparent" as any },
  ] }, 5);
  p.packing = suggestPacking(p, { members } as any);
  const items = packingItems(p.packing).map(i => i.item);
  const uniq = [...new Set(items)];
  assert.ok(uniq.includes("Reef-safe sunscreen"), uniq.join("\n"));
  assert.ok(!uniq.includes("Sunscreen & sunglasses"), "no second sunscreen row");
  assert.ok(uniq.includes("Sunglasses"));
  assert.ok(!uniq.some(i => /Surfboard|only if driving/i.test(i)), uniq.join("\n"));
});

test("v1.20.11: raising the traveler count never copies a type onto the new rows", () => {
  let m = editTraveler([], 2, "traveler-1", { name: "Mom" });
  m = editTraveler(m, 2, "traveler-1", { type: "woman" });
  const rows = travelerRows(m, 5);
  assert.equal(rows[0].profile, "woman");
  assert.deepEqual(rows.slice(1).map(r => r.profile), [undefined, undefined, undefined, undefined]);
  // Set everyone still works on purpose
  assert.ok(setAllTypes(rows, 5, "girl").every(r => r.profile === "girl"));
  const tsx = readFileSync(new URL("../src/Travelers.tsx", import.meta.url), "utf8");
  assert.match(tsx, /Use for everyone/);
  assert.ok(!/onChange=\{e => \{ const v = e\.target\.value; if \(v !== ""\) onEditAll/.test(tsx), "choosing in the list alone no longer applies to everyone");
});
