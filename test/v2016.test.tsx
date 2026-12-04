import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rainBackupHighlightDays, scheduledHighlightDay } from "../shared/highlightSchedule.js";
import { explainPearlOptional, PEARL_HARBOR_ALSO } from "../shared/interestVenues.js";
import { FAMILY_GENERIC_DINNERS, CASUAL_DINNER_FALLBACK } from "../shared/familyEats.js";
import { SENIOR_PACE_NOTE, SENIOR_PACE_HIKE_NOTE } from "../shared/travelAdvice.js";
import { suggestPacking, packingItems } from "../shared/packing.js";
import { fixture } from "./fixtures.js";

const days = [
  { label: "Day 1 · Arrive", morning: "Travel & check in", afternoon: "", evening: "", rainyBackup: "" },
  { label: "Day 2", morning: "Pearl Harbor — USS Arizona Memorial boat ride", afternoon: "Pool", evening: "", notes: `${PEARL_HARBOR_ALSO} · with kids — one sight in the morning, then rest`, rainyBackup: "If it rains: Hawaii Children's Discovery Center (hands-on play)" },
  { label: "Day 4", morning: "Beach", afternoon: "", evening: "", rainyBackup: "If it rains: Pacific Aviation Museum Pearl Harbor (real planes up close)" },
  { label: "Day 5", morning: "Diamond Head", afternoon: "Waikiki Aquarium", evening: "", rainyBackup: "If it rains: USS Missouri (battleship you can walk through)" },
  { label: "Day 6", morning: "Ala Moana Beach", afternoon: "", evening: "", rainyBackup: "If it rains: USS Bowfin (submarine you can walk through)" },
];

test("v1.20.16: rain-backup places are tagged with their rainy day, not shown as unused", () => {
  assert.deepEqual(rainBackupHighlightDays("USS Missouri", days), ["Day 5"]);
  assert.deepEqual(rainBackupHighlightDays("USS Bowfin", days), ["Day 6"]);
  assert.deepEqual(rainBackupHighlightDays("Pacific Aviation Museum Pearl Harbor", days), ["Day 4"]);
  assert.deepEqual(rainBackupHighlightDays("Hanauma Bay Nature Preserve", days), []);
  assert.equal(scheduledHighlightDay("USS Missouri", days), undefined);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /Rainy-day ideas \(only if it rains\)/);
  assert.match(app, /const more = unplanned\.filter\(\(h: Any\) => !rainy\.includes\(h\)\)/);
  assert.match(app, /if it rains<\/span>/);
});

test("v1.20.16: the Pearl Harbor optional note says the ships are also rainy-day ideas", () => {
  const out = explainPearlOptional(days.map(d => ({ ...d })));
  const n = out[1].notes || "";
  assert.doesNotMatch(n, /also tour the USS Missouri or USS Bowfin/);
  assert.match(n, /^Optional: the USS Missouri and USS Bowfin ships are here too\. See them today, or save them for a rainy day — they are the rain ideas on Day 5 and Day 6\.(?: · |$)/); // v1.20.22 wording
  assert.doesNotMatch(n.split(" · ")[0], /·/);
  const one = explainPearlOptional(days.map(d => ({ ...d, rainyBackup: /Bowfin/.test(d.rainyBackup || "") ? "If it rains: Bishop Museum" : d.rainyBackup })));
  assert.match(one[1].notes || "", /also see the USS Bowfin here today\. The USS Missouri is the rainy-day idea on Day 5\. See it today, or save it for rain\./);
  const none = explainPearlOptional([{ ...days[1] }]);
  assert.match(none[0].notes || "", /Optional: also tour the USS Missouri or USS Bowfin/);
});

test("v1.20.16: kids' choice dinner doesn't read like a second casual family dinner", () => {
  const k = FAMILY_GENERIC_DINNERS.find(d => /noodles, tacos or pizza/.test(d))!;
  assert.ok(k);
  assert.doesNotMatch(k, /casual|family dinner/i);
  assert.match(k, /grown-up/);
  assert.equal(FAMILY_GENERIC_DINNERS.filter(d => /casual/i.test(d)).length, 1);
  assert.equal(CASUAL_DINNER_FALLBACK, FAMILY_GENERIC_DINNERS[0]);
});

test("v1.20.16: the easy-pace sentence is said once; a later hike day gets a short form", () => {
  assert.notEqual(SENIOR_PACE_HIKE_NOTE, SENIOR_PACE_NOTE);
  assert.doesNotMatch(SENIOR_PACE_HIKE_NOTE, /easy pace today/);
  const src = readFileSync(new URL("../server/activityItinerary.ts", import.meta.url), "utf8");
  assert.match(src, /said \? SENIOR_PACE_HIKE_NOTE : SENIOR_PACE_NOTE/);
});

test("v1.20.16: a flying family packs one entertainment item per child, not a second shared one", () => {
  const p = fixture();
  const members = [
    { id: "traveler-1", name: "Mom", profile: "woman" }, { id: "traveler-2", name: "Dad", profile: "man" },
    { id: "traveler-3", name: "Girl", profile: "girl", age: 10 }, { id: "traveler-4", name: "Boy", profile: "boy", age: 8 },
  ];
  p.input = { ...p.input, travelMode: "flying", travelers: "4", members, interests: "beach, kids, zoo", purpose: "Family" } as any;
  const items = packingItems(suggestPacking(p, { laundryEvery: null, luggage: "all", members } as any));
  const ent = items.filter(i => /entertainment/i.test(i.item));
  assert.ok(!ent.some(i => i.item === "Kids' entertainment for the flight"), ent.map(i => i.item).join(" | "));
  assert.ok(!ent.some(i => i.item === "Children's entertainment / comfort item"), ent.map(i => i.item).join(" | "));
  const own = ent.filter(i => i.item === "Entertainment / comfort item for transit");
  assert.equal(own.length, 2, ent.map(i => i.item).join(" | "));
  assert.match(own[0].reason, /flight/);
});

test("v1.20.16: the four 'What you like' selects fill the card two across", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.like-selects\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /<div className="like-selects" data-testid="like-selects">/);
});
