import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kidHikeTip, KID_STEEP_HIKE_TIP, KID_HIKE_TIP, limitedEatsLine } from "../shared/funHints.js";
import { addScheduledCuratedHighlights } from "../shared/interestVenues.js";
import { SHADY_PICNIC, WARM_REST_LINES, CITY_REST_LINES, nextKidsRestAfternoon, indoorRestOnRainyDays, RAINY_INDOOR_REST } from "../shared/family.js";
import { FAMILY_GENERIC_DINNERS } from "../shared/familyEats.js";
import { noDoublePicnic } from "../shared/dayPolish.js";
import { scheduledHighlightDay } from "../shared/highlightSchedule.js";

test("v1.20.15: 'How you'll get there' and 'What you like' each get a full-width row (no empty gap beside the short card)", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const tail = css.slice(css.indexOf("/* v1.20.15:"));
  assert.match(tail, /\.form>\.form-step\[data-testid=step-how\],\.form>\.form-step\[data-testid=step-like\]\{grid-column:1\/-1\}/);
  // Nothing after it puts them back to sharing a row.
  assert.doesNotMatch(tail.slice(tail.indexOf("grid-column:1/-1}") + 1), /step-(?:how|like)\]\{grid-column:span/);
});

test("v1.20.15: picnic and food-court lines say where and what", () => {
  assert.ok(SHADY_PICNIC.startsWith("Shady picnic in a park"));
  assert.match(SHADY_PICNIC, /near your stay/);
  assert.match(SHADY_PICNIC, /sandwiches/);
  assert.doesNotMatch(SHADY_PICNIC, /\bthen\b/, "no 'then' chains in a rest slot");
  assert.ok(WARM_REST_LINES.includes(SHADY_PICNIC) && CITY_REST_LINES.includes(SHADY_PICNIC));
  assert.ok(!WARM_REST_LINES.includes("Shady picnic in a park"));
  const used = new Set<string>();
  const picks = [0, 1, 2, 3].map(() => nextKidsRestAfternoon("Honolulu", used));
  assert.ok(picks.includes(SHADY_PICNIC));
  const fc = FAMILY_GENERIC_DINNERS.find(d => /food court/i.test(d))!;
  assert.equal(fc, "Food court dinner at a nearby shopping mall — everyone picks their own plate");
  // Still a picnic for the rain swap and the no-double-picnic rule.
  const wet = indoorRestOnRainyDays([{ afternoon: SHADY_PICNIC, rainyBackup: "Rain likely — try Bishop Museum" }]);
  assert.equal(wet[0].afternoon, RAINY_INDOOR_REST);
  const two = noDoublePicnic([{ afternoon: SHADY_PICNIC, evening: "Picnic Point Grill (burgers)" }]);
  assert.equal(two[0].afternoon, "Quiet rest at your stay");
});

test("v1.20.15: hike cards get a short kid safety tip; museums and beaches don't", () => {
  assert.equal(kidHikeTip({ name: "Diamond Head", setting: "outdoor" }), KID_STEEP_HIKE_TIP);
  assert.equal(kidHikeTip({ name: "Diamond Head hike / crater (a grown-up books ahead)" }), KID_STEEP_HIKE_TIP);
  assert.equal(kidHikeTip({ name: "Manoa Falls Trail" }), KID_HIKE_TIP);
  assert.equal(kidHikeTip({ name: "Punchbowl Crater" }), undefined);
  assert.equal(kidHikeTip({ name: "Waikiki Aquarium", indoor: true }), undefined);
  assert.equal(kidHikeTip({ name: "Bishop Museum" }), undefined);
  assert.equal(kidHikeTip({ name: "Kailua Beach" }), undefined);
  for (const t of [KID_STEEP_HIKE_TIP, KID_HIKE_TIP]) { assert.match(t, /water/); assert.match(t, /rest/); assert.match(t, /early/); assert.ok(t.length < 120); }
  assert.match(KID_STEEP_HIKE_TIP, /steep/); assert.match(KID_STEEP_HIKE_TIP, /hot/);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /kids \? kidHikeTip\(h\) : undefined/);
  assert.match(app, /data-testid="hl-hike-tip">🥾 \{T\(tip\)\}/);
});

test("v1.20.15: a curated place on the plan (Waikiki Aquarium) also gets a Local highlights card", () => {
  const days = [{ morning: "Diamond Head hike / crater (a grown-up books ahead)", afternoon: "Waikiki Aquarium (see sea animals indoors)" }, { morning: "Ala Moana Beach", afternoon: SHADY_PICNIC }];
  const hl: any[] = [{ name: "Diamond Head" }, { name: "Bishop Museum" }];
  addScheduledCuratedHighlights(hl, days, "Honolulu");
  const names = hl.map(h => h.name);
  assert.ok(names.includes("Waikiki Aquarium"));
  assert.equal(names.filter(n => n === "Bishop Museum").length, 1, "no duplicate cards");
  assert.ok(!names.includes("Royal Hawaiian Center"), "rain-only places stay out");
  const aq = hl.find(h => h.name === "Waikiki Aquarium");
  assert.equal(aq.setting, "indoor");
  assert.equal(scheduledHighlightDay(aq.name, days.map((d, i) => ({ ...d, label: `Day ${i + 5}` })))?.dayN, "Day 5");
  // Rain backups alone don't add cards; other cities untouched.
  const rainOnly: any[] = [];
  addScheduledCuratedHighlights(rainOnly, [{ morning: "Kailua Beach", afternoon: "Pool time", rainyBackup: "If it rains: Waikiki Aquarium" } as any], "Honolulu");
  assert.equal(rainOnly.length, 0);
  const paris: any[] = [];
  addScheduledCuratedHighlights(paris, days, "Paris");
  assert.equal(paris.length, 0);
});

test("v1.20.15: the short-restaurant-list warning is kid-plain", () => {
  assert.equal(limitedEatsLine(3, 1), "We only found 3 restaurants and 1 coffee shop for this place, so these lists are short. We didn't add made-up places to fill them.");
  assert.match(limitedEatsLine(1, 0), /1 restaurant and 0 coffee shops/);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(app, /Limited source coverage/);
  assert.match(app, /a grown-up can/);
});
