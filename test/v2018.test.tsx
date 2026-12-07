import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addScheduledBeachHighlights, namedBeachInSlot, farBeachDriveNotes, GENERIC_FAR_BEACH_NOTE } from "../shared/beachDays.js";
import { addScheduledCuratedHighlights } from "../shared/interestVenues.js";
import { scheduledHighlightDay, rainBackupHighlightDays } from "../shared/highlightSchedule.js";
import { wrapTextRows } from "../shared/dayPolish.js";
import { capDayNotes } from "../shared/family.js";

const LANI = "🏖 Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)";
const honDays = () => [
  { label: "Day 1 · Arrive", morning: "Travel & check in", afternoon: "Easy walk around your neighbourhood" },
  { label: "Day 2", morning: "Pearl Harbor — USS Arizona Memorial boat ride (free tickets for a set time — a grown-up books them ahead)", afternoon: "🏊 Hotel pool or a quiet rest at the hotel", rainyBackup: "If it rains: Hawaii Children's Discovery Center (hands-on play for kids — open mornings)" },
  { label: "Day 3", morning: "🏖 Kailua Beach", afternoon: "Pool time", rainyBackup: "If it rains: Royal Hawaiian Center (covered shops and free hula or lei lessons on some days)", notes: "Swim only where lifeguards are; check the beach flag colors; hold little hands in the waves" },
  { label: "Day 4", morning: LANI, afternoon: "Nap and pool break", rainyBackup: "If it rains: Pacific Aviation Museum Pearl Harbor (real planes up close)", notes: "" },
  { label: "Day 5", morning: "Diamond Head crater hike (the hike needs a ticket for a set time — a grown-up books it ahead)", afternoon: "Waikiki Aquarium (see sea animals indoors)", rainyBackup: "If it rains: USS Missouri (battleship you can walk through)" },
  { label: "Day 6", morning: "🏖 Ala Moana Beach", afternoon: "Shady picnic in a park near your stay — pick up sandwiches and fruit on the way and sit under a tree", rainyBackup: "If it rains: USS Bowfin (submarine you can walk through)", notes: "" },
  { label: "Day 7", morning: "Beginner surf lesson at Waikiki (a grown-up books a family lesson)", afternoon: "Bishop Museum (walk-through volcano, lava show and planetarium)", rainyBackup: "If it rains: ʻIolani Palace (where Hawaii's kings and queens lived)" },
  { label: "Day 8 · Depart", morning: "Pack & check out", afternoon: "Last souvenir/coffee stop, then head to the airport" },
];

test("v1.20.18: named beach in a slot is found; generic beach lines are not", () => {
  assert.equal(namedBeachInSlot("🏖 Kailua Beach", "Honolulu"), "Kailua Beach");
  assert.equal(namedBeachInSlot("🏖 Ala Moana Beach", "Honolulu"), "Ala Moana Beach");
  assert.equal(namedBeachInSlot("Ala Moana Beach", "Honolulu"), "Ala Moana Beach");
  assert.equal(namedBeachInSlot(LANI, "Honolulu"), "Laniakea Beach");
  assert.equal(namedBeachInSlot("🏖 Playa Langosta (calm)", "Cancún"), "Playa Langosta");
  assert.equal(namedBeachInSlot("🏖 Isla Verde", "San Juan"), "Isla Verde");
  assert.equal(namedBeachInSlot("🏖 Eagle Beach — swim where lifeguards are", "Aruba"), "Eagle Beach");
  assert.equal(namedBeachInSlot("🏖 Beach time at a nearby beach", "Honolulu"), undefined);
  assert.equal(namedBeachInSlot("Pool time", "Honolulu"), undefined);
  assert.equal(namedBeachInSlot("Beginner surf lesson at Waikiki (a grown-up books a family lesson)", "Honolulu"), undefined);
  assert.equal(namedBeachInSlot("Waikiki Aquarium (see sea animals indoors)", "Honolulu"), undefined);
});

test("v1.20.18: every beach on the plan gets an 'In your days' card tagged with its day (Kailua Day 3, Ala Moana Day 6)", () => {
  const days = honDays();
  const hl: any[] = [{ name: "Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)" }, { name: "Waikiki Beach" }, { name: "Bishop Museum" }, { name: "Ewa Beach" }];
  addScheduledCuratedHighlights(hl, days, "Honolulu");
  addScheduledBeachHighlights(hl, days, "Honolulu");
  const names = hl.map(h => h.name);
  assert.ok(names.includes("Kailua Beach") && names.includes("Ala Moana Beach"));
  assert.equal(names.filter(n => /Laniakea/.test(n)).length, 1, "Laniakea keeps its one card");
  assert.equal(scheduledHighlightDay("Kailua Beach", days)?.dayN, "Day 3");
  assert.equal(scheduledHighlightDay("Ala Moana Beach", days)?.dayN, "Day 6");
  // Unused beaches stay under More ideas; rain backups are not copied into In your days.
  assert.equal(scheduledHighlightDay("Waikiki Beach", days), undefined);
  assert.equal(scheduledHighlightDay("Ewa Beach", days), undefined);
  for (const rain of ["Royal Hawaiian Center", "USS Missouri", "USS Bowfin", "Hawaii Children's Discovery Center"]) assert.ok(!names.includes(rain));
  assert.deepEqual(rainBackupHighlightDays("USS Missouri", days), ["Day 5"]);
  const k = hl.find(h => h.name === "Kailua Beach");
  assert.equal(k.setting, "outdoor"); assert.equal(k.indoor, false); assert.equal(k.source, "TripFill");
  assert.equal(k.description, "Swim and play in the sand."); // v1.20.36 beach card line
  // Running again adds nothing (no duplicates).
  const n = hl.length; addScheduledBeachHighlights(hl, days, "Honolulu"); assert.equal(hl.length, n);
});

test("v1.20.18: a beach only in a rain backup or evening gets no card; a 'Beach Park' card already matches", () => {
  const rainOnly: any[] = [];
  addScheduledBeachHighlights(rainOnly, [{ morning: "Pool time", afternoon: "Quiet rest", rainyBackup: "If it rains: Kailua Beach" } as any], "Honolulu");
  assert.equal(rainOnly.length, 0);
  const park: any[] = [{ name: "Kailua Beach Park" }];
  const ds = [{ label: "Day 3", morning: "🏖 Kailua Beach", afternoon: "Pool time" }];
  addScheduledBeachHighlights(park, ds, "Honolulu");
  assert.deepEqual(park.map(h => h.name), ["Kailua Beach Park"]);
  assert.equal(scheduledHighlightDay("Kailua Beach Park", ds)?.dayN, "Day 3");
  // Booking suffixes on day lines still match.
  assert.equal(scheduledHighlightDay("Hanauma Bay Nature Preserve", [{ morning: "🤿 Hanauma Bay Nature Preserve (calm snorkeling — a grown-up books ahead)" }])?.dayN, "Day 1");
});

test("v1.20.18: a far beach day (Laniakea from Waikiki) gets one short drive note; nearby beaches don't", () => {
  const days = honDays();
  farBeachDriveNotes(days, "Honolulu");
  assert.match(days[3].notes!, /^The North Shore is a long drive — about an hour each way from Waikiki\. Leave early and bring water and snacks for the car\.$/);
  for (const i of [2, 5, 4, 6]) assert.doesNotMatch(days[i].notes || "", /long drive/);
  assert.equal(days[2].notes, "Swim only where lifeguards are; check the beach flag colors; hold little hands in the waves");
  // Once only, kept by the 3-note cap, and no UK spellings.
  farBeachDriveNotes(days, "Honolulu");
  assert.equal(days[3].notes!.split(" · ").length, 1);
  const full = capDayNotes(`With kids — one sight in the morning, then rest · Go at an easy pace today · Take a hat · ${days[3].notes}`, 3);
  assert.match(full, /long drive/);
  assert.doesNotMatch(days[3].notes!, /neighbour|colour|metre|travell/);
  // A North Shore stay is not "far" from itself; another city gets nothing.
  const ns = honDays(); farBeachDriveNotes(ns, "Haleiwa North Shore"); assert.doesNotMatch(ns[3].notes || "", /long drive/);
  const pa = honDays(); farBeachDriveNotes(pa, "Paris"); assert.doesNotMatch(pa[3].notes || "", /long drive/);
  // General case: a beach card with a real routed drive of 50+ minutes.
  const far = [{ label: "Day 2", morning: "🏖 Lanikuhonua Beach", afternoon: "Pool time", notes: "" }];
  farBeachDriveNotes(far, "Somewhere", [{ name: "Lanikuhonua Beach", driveMin: 65, driveSrc: "osrm" }]);
  assert.equal(far[0].notes, GENERIC_FAR_BEACH_NOTE);
  const near = [{ label: "Day 2", morning: "🏖 Lanikuhonua Beach", afternoon: "Pool time", notes: "" }];
  farBeachDriveNotes(near, "Somewhere", [{ name: "Lanikuhonua Beach", driveMin: 25, driveSrc: "osrm" }]);
  assert.equal(near[0].notes, "");
});

test("v1.20.18: day notes size to wrapped lines (no leftover empty rows) and still save typed new lines", () => {
  assert.equal(wrapTextRows(""), 1);
  assert.equal(wrapTextRows("Swim only where lifeguards are; check the beach flag colors; hold little hands"), 2);
  assert.equal(wrapTextRows("Short note"), 1);
  assert.equal(wrapTextRows("one\ntwo\nthree"), 3);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /<Editable wrap fit value=\{lines\} onChange=\{v => onChange\(v\.split\("\\n"\)\.join\(" · "\)\)\} \/>/);
  assert.match(app, /useFitToWrappedLines\(ref, value\)/);
  assert.match(app, /className="ed wrap fit-lines" data-testid=\{testid\}/);
  assert.match(app, /testid = "notes-text"/, "notes box keeps its notes-text test id (v1.20.19 slot boxes use slot-text)");
  const checklist = readFileSync(new URL("../src/Checklist.tsx", import.meta.url), "utf8");
  const hook = checklist.split("export function useFitToWrappedLines")[1].split("\n}\n")[0];
  assert.match(hook, /scheduleChecklistResize\(el\)/);
  assert.match(hook, /observer\(\)/);
  assert.doesNotMatch(hook, /scrollHeight/, "no per-box reflow in the effect");
  // The rows= guess must not be a floor for notes, or a wide screen keeps empty rows.
  assert.match(checklist, /el\.classList\.contains\("fit-lines"\) \? "0px" : "auto"/);
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.slot textarea\.ed\.fit-lines\{min-height:0;overflow:hidden\}/);
  // Stored " · " join round-trips a new line.
  const stored = "Note one\nNote two".split("\n").join(" · ");
  assert.equal(stored.split(" · ").join("\n"), "Note one\nNote two");
});

test("v1.20.18: server adds beach cards and far-beach notes after the schedule (single and multi-city)", () => {
  const idx = readFileSync(new URL("../server/index.ts", import.meta.url), "utf8");
  assert.ok(idx.indexOf("farBeachDriveNotes(it, place.name, places.highlights)") < idx.indexOf("capItineraryNotes(it, 3)"));
  assert.match(idx, /addScheduledBeachHighlights\(places\.highlights, it, place\.name\)/);
  const multi = readFileSync(new URL("../server/multi.ts", import.meta.url), "utf8");
  assert.match(multi, /addScheduledBeachHighlights\(pl\.highlights, it, l\.place\.name\)/);
  assert.match(multi, /farBeachDriveNotes\(it, l\.place\.name, pl\.highlights\)/);
});
