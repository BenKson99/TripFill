import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { refreshKidPaceNotes, capDayNotes, TWO_OUTINGS_PACE_NOTE, KIDS_POOL_REST } from "../shared/family.js";
import { PEARL_HARBOR_ALSO, explainPearlOptional } from "../shared/interestVenues.js";
import { SENIOR_PACE_NOTE, SENIOR_PACE_HIKE_NOTE } from "../shared/travelAdvice.js";
import { kidDayNoteText, kidDayNoteLines, kidPlainItineraryNotes, VOLCANO_NOTE_TEXT } from "../shared/kidNotes.js";
import { highlightReason, settingLabel, RAINY_DAY_REASON, DIAMOND_HEAD_TICKET_REASON } from "../shared/familyPlaces.js";
import { dropRainReason } from "../shared/highlightSchedule.js";
import { kidHikeTip } from "../shared/funHints.js";
import { migrateLayoutOrder, LAYOUT_VERSION } from "../src/Sections.js";
import { parsePlan } from "../shared/portable.js";
import { fixture } from "./fixtures.js";

const VOLCANO = "Diamond Head is an old volcano crater. The active volcano park (Hawaiʻi Volcanoes) is on the Big Island, a short flight away";
const DRIVE = "The North Shore is a long drive — about an hour each way from Waikiki. Leave early and bring water and snacks for the car.";
const honolulu = () => [
  { label: "Day 2", morning: "Pearl Harbor — USS Arizona Memorial boat ride (free tickets for a set time — a grown-up books them ahead)", afternoon: KIDS_POOL_REST, notes: `${PEARL_HARBOR_ALSO} · ${SENIOR_PACE_NOTE} · with kids — one sight in the morning, then rest` },
  { label: "Day 3", morning: "🏖 Kailua Beach", afternoon: "Pool time", notes: "Swim only where lifeguards are; check the beach flag colors; hold little hands in the waves" },
  { label: "Day 4", morning: "🏖 Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)", afternoon: "Nap and pool break", notes: DRIVE },
  { label: "Day 5", morning: "Diamond Head crater hike (the hike needs a ticket for a set time — a grown-up books it ahead)", afternoon: "Waikiki Aquarium (see sea animals indoors)", rainyBackup: "If it rains: USS Missouri (battleship you can walk through)", notes: `${VOLCANO} · ${SENIOR_PACE_HIKE_NOTE} · with kids — a busy day with two stops, so take a snack and rest break in between` },
  { label: "Day 6", morning: "🏖 Ala Moana Beach", afternoon: "Shady picnic in a park near your stay", rainyBackup: "If it rains: USS Bowfin (submarine you can walk through)", notes: "" },
  { label: "Day 7", morning: "Beginner surf lesson at Waikiki (a grown-up books a family lesson)", afternoon: "Bishop Museum (walk-through volcano, lava show and planetarium)", notes: "" },
];
const pipeline = () => {
  const days = refreshKidPaceNotes(honolulu() as any[]);
  explainPearlOptional(days);
  for (const d of days) d.notes = capDayNotes(d.notes, 3);
  return kidPlainItineraryNotes(days);
};

test("v1.20.20: the Day 2 one-outing line is kid-plain and every day note ends with a period", () => {
  assert.equal(kidDayNoteText("with kids — one sight in the morning, then rest"), "One outing this morning, then rest this afternoon.");
  assert.equal(kidDayNoteText(TWO_OUTINGS_PACE_NOTE), "A busy day with two stops, so take a snack and rest break in between.");
  const days = pipeline();
  const lines = days.flatMap(d => kidDayNoteLines(d.notes));
  assert.ok(lines.length >= 8);
  for (const l of lines) { assert.match(l, /[.!?]$/, l); assert.match(l, /^[A-Z]/, l); assert.ok(!/with kids —/i.test(l), l); }
  assert.ok(days[0].notes!.includes("One outing this morning, then rest this afternoon."));
});

test("v1.20.20: the two-stop note stays on every two-stop day; Pearl Harbor, North Shore and volcano notes survive; max 3", () => {
  const days = pipeline();
  const two = "A busy day with two stops, so take a snack and rest break in between.";
  assert.ok(days[3].notes!.includes(two) && days[5].notes!.includes(two), days[5].notes);
  assert.match(days[0].notes!, /^Optional: the USS Missouri/);
  assert.ok(days[2].notes!.includes(DRIVE));
  assert.ok(days[3].notes!.includes(VOLCANO_NOTE_TEXT));
  assert.ok(days.every(d => kidDayNoteLines(d.notes).length <= 3));
  // The full easy-pace note (with "today") is on one day only.
  const easy = days.filter(d => /Go at an easy pace today/.test(d.notes || ""));
  assert.equal(easy.length, 1);
  assert.ok(easy[0].notes!.includes(`${SENIOR_PACE_NOTE}.`));
});

test("v1.20.20: the Big Island note keeps the ʻokina and says the park is not part of this trip", () => {
  const t = kidDayNoteText(VOLCANO);
  assert.equal(t, VOLCANO_NOTE_TEXT);
  assert.match(t, /Hawaiʻi Volcanoes/);
  assert.match(t, /not part of this trip/);
  assert.match(t, /short flight away/);
  assert.equal(kidDayNoteText(t), t, "idempotent");
});

test("v1.20.20: note text is idempotent and keeps endings that already have punctuation", () => {
  const s = `${PEARL_HARBOR_ALSO} · ${DRIVE} · Bring your usual medicines (grown-up reminder)`;
  const once = kidDayNoteLines(s);
  assert.deepEqual(kidDayNoteLines(once.join(" · ")), once);
  assert.equal(once[0], `${PEARL_HARBOR_ALSO}.`);
  assert.equal(once[1], DRIVE);
  assert.equal(once[2], "Bring your usual medicines (grown-up reminder).");
});

test("v1.20.20: older saved/shared plans load with kid-plain notes", () => {
  const p = fixture();
  p.itinerary[1].notes = "with kids — one sight in the morning, then rest";
  const back = parsePlan(JSON.stringify(p));
  assert.equal(back.itinerary[1].notes, "One outing this morning, then rest this afternoon.");
});

test("v1.20.20: Diamond Head card mentions the ticket and keeps the kids hike tip", () => {
  const dh = { name: "Diamond Head", type: "volcanic cone, state monument", setting: "outdoor", indoor: false, description: "A volcanic tuff cone" };
  const r = highlightReason(dh, true);
  assert.ok(r.includes(DIAMOND_HEAD_TICKET_REASON), r);
  assert.match(r, /grown-up books it ahead/);
  assert.match(kidHikeTip(dh) || "", /steep and hot.*go early.*water.*rest stops/i);
  // A curated card whose name already says the ticket doesn't repeat it.
  assert.ok(!highlightReason({ ...dh, name: "Diamond Head crater hike (the hike needs a ticket for a set time — a grown-up books it ahead)" }, true).includes(DIAMOND_HEAD_TICKET_REASON));
});

test("v1.20.20: setting tags and the rain line are kid-plain; rain-tagged cards still drop the rain line", () => {
  assert.equal(settingLabel("indoor"), "Inside");
  assert.equal(settingLabel("outdoor"), "Outside");
  assert.equal(settingLabel("mixed"), "Inside and outside");
  assert.equal(settingLabel(undefined), "Outside");
  const museum = highlightReason({ name: "Some Museum", indoor: true });
  assert.equal(museum, RAINY_DAY_REASON);
  assert.ok(!/Indoor|INDOOR|MIXED/.test(museum));
  assert.equal(dropRainReason(museum), "");
  assert.equal(dropRainReason(`Real planes up close · ${RAINY_DAY_REASON}`), "Real planes up close");
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.ok(!app.includes('<span className="tag indoor">indoor</span>'));
  assert.ok(!/\{h\.setting \|\| \(h\.indoor \? "indoor" : "outdoor"\)\}<\/span>/.test(app));
  assert.ok(app.includes("settingLabel("));
});

test("v1.20.20: Day by day comes before Local highlights, Map and Restaurants (default and migrated layouts)", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  const secs = /id: "plan"[^}]*secs: \[([^\]]+)\]/.exec(app)![1];
  assert.equal(secs.replace(/[\s"]/g, ""), "weather,itinerary,highlights,map,food");
  const titles = /const TITLES[^{]*\{([^}]+)\}/.exec(app)![1];
  const keys = [...titles.matchAll(/(\w+):/g)].map(m => m[1]);
  assert.ok(keys.indexOf("itinerary") < keys.indexOf("highlights") && keys.indexOf("itinerary") < keys.indexOf("map") && keys.indexOf("itinerary") < keys.indexOf("food"));
  // An untouched old saved layout moves the days up; a hand-made order is kept.
  const old = ["weather", "highlights", "map", "food", "packing", "prep", "itinerary", "timeline", "budget"];
  const moved = migrateLayoutOrder(old, undefined);
  assert.deepEqual(moved.filter(id => ["weather", "highlights", "map", "food", "itinerary"].includes(id)), ["weather", "itinerary", "highlights", "map", "food"]);
  assert.equal(moved.length, old.length);
  const custom = ["itinerary", "weather", "food", "map", "highlights", "packing", "prep", "timeline", "budget"];
  assert.deepEqual(migrateLayoutOrder(custom, undefined), custom);
  const mine = ["weather", "highlights", "map", "food", "itinerary", "packing", "prep", "timeline", "budget"];
  assert.deepEqual(migrateLayoutOrder(mine, LAYOUT_VERSION), mine, "a v2 layout the person set is kept");
  // The jump link still lands on the Day by day heading.
  assert.ok(app.includes('href="#day-by-day"'));
  assert.ok(readFileSync(new URL("../src/Sections.tsx", import.meta.url), "utf8").includes('id={id === "itinerary" ? "day-by-day" : undefined}'));
});
