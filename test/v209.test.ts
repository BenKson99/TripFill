import test from "node:test";
import assert from "node:assert/strict";
import { applyKidPaceNotes, refreshKidPaceNotes, TWO_OUTINGS_PACE_NOTE } from "../shared/family.js";
import { curatedVenueDescription, usefulHighlightDescription, isRedundantHighlightCard, GENERIC_VENUE_DESCRIPTION } from "../shared/funHints.js";
import { preferKidMuseums, curatedIndoorBackups, curatedInterestVenues } from "../shared/interestVenues.js";
import { honoluluLiveInput } from "./liveInputs.js";

test("v1.20.9: a hike morning plus an aquarium afternoon is not called a light day", () => {
  const days: any[] = [
    { label: "Day 5", morning: "Diamond Head hike / crater (a grown-up books ahead)", afternoon: "Waikiki Aquarium (see sea animals indoors)", notes: "Diamond Head is an old volcano crater. The active volcano park (Hawaiʻi Volcanoes) is on the Big Island, a short flight away · with kids — keep the day light" },
    { label: "Day 6", morning: "Ala Moana Beach", afternoon: "Pool time", notes: "with kids — keep the day light" },
  ];
  applyKidPaceNotes(days, honoluluLiveInput());
  refreshKidPaceNotes(days);
  assert.ok(!/keep the day light/.test(days[0].notes), days[0].notes);
  assert.match(days[0].notes, new RegExp(TWO_OUTINGS_PACE_NOTE));
  assert.match(days[0].notes, /Big Island/);
  assert.match(days[1].notes, /then rest/);
});

test("v1.20.9: every curated interest venue gets a real why-it's-fun line, never the placeholder", () => {
  for (const dest of ["Honolulu", "London", "Orlando", "Cancún", "Paris", "New York", "Grand Canyon Village"]) {
    const v = curatedInterestVenues("volcano, turtles, surfing lessons, luau, beach, snorkel, Harry Potter, castles, double-decker bus, museums, Disney, ruins, ice cream, stargazing, wildlife, dinosaurs", dest);
    for (const s of v) {
      const d = curatedVenueDescription(s.name);
      assert.ok(d, `${dest}: ${s.name} has no hint`);
      assert.ok(!/well-known place/i.test(d));
      assert.doesNotMatch(d, /colour|centre|theatre|favourite|neighbour/i);
    }
  }
  assert.equal(curatedVenueDescription("Family luau (a grown-up books ahead)"), "Hawaiian food, music and hula dancing.");
  assert.match(curatedVenueDescription("Beginner surf lesson at Waikīkī (a grown-up books a family lesson)"), /surfboard/);
  // Saved plans from before 1.20.9 still carry the placeholder; the card shows the hint instead.
  assert.equal(usefulHighlightDescription({ name: "Kailua Beach", description: GENERIC_VENUE_DESCRIPTION }), "Swim and play in the sand."); // v1.20.36
  assert.equal(usefulHighlightDescription({ name: "Lanikuhonua Beach", description: "beach (Wikidata)" }), "Swim and play in the sand."); // v1.20.36
  assert.equal(usefulHighlightDescription({ name: "Mystery spot", description: GENERIC_VENUE_DESCRIPTION }), "");
});

test("v1.20.9: highlight cards that say nothing useful, or repeat a real card, are hidden", () => {
  const real = { name: "Diamond Head", source: "Wikipedia/Wikidata", description: "Diamond Head is a volcanic tuff cone." };
  const curated = { name: "Diamond Head hike / crater (a grown-up books ahead)", source: "TripFill", description: GENERIC_VENUE_DESCRIPTION };
  const empty = { name: "Mystery spot", source: "TripFill", description: GENERIC_VENUE_DESCRIPTION };
  const luau = { name: "Family luau (a grown-up books ahead)", source: "TripFill", description: GENERIC_VENUE_DESCRIPTION };
  const all = [real, curated, empty, luau];
  assert.equal(isRedundantHighlightCard(curated, all, true), true);
  assert.equal(isRedundantHighlightCard(real, all, true), false);
  assert.equal(isRedundantHighlightCard(empty, all, false), true);
  assert.equal(isRedundantHighlightCard(empty, all, true), false);
  assert.equal(isRedundantHighlightCard(luau, all, false), false);
});

test("v1.20.9: Bishop Museum is not the rain backup on two days; an adult art-museum afternoon borrows it instead", () => {
  const opts = [...curatedIndoorBackups("Honolulu"),
    { name: "USS Missouri", type: "museum ship", description: "battleship" },
    { name: "USS Bowfin", type: "submarine", description: "submarine" },
    { name: "Pacific Aviation Museum Pearl Harbor", type: "aviation museum" },
    { name: "ʻIolani Palace", type: "palace" }];
  const days: any[] = [
    { label: "Day 2", morning: "Pearl Harbor — USS Arizona Memorial boat ride", afternoon: "Hotel pool", rainyBackup: "If it rains: Hawaii Children's Discovery Center" },
    { label: "Day 3", morning: "Kailua Beach", afternoon: "Pool time", rainyBackup: "If it rains: Bishop Museum" },
    { label: "Day 4", morning: "Ala Moana Beach", afternoon: "Nap and pool break", rainyBackup: "If it rains: Pacific Aviation Museum Pearl Harbor" },
    { label: "Day 5", morning: "Laniakea Beach", afternoon: "Shady picnic in a park", rainyBackup: "If it rains: Royal Hawaiian Center" },
    { label: "Day 6", morning: "Diamond Head hike / crater (a grown-up books ahead)", afternoon: "Waikiki Aquarium", rainyBackup: "If it rains: ʻIolani Palace" },
    { label: "Day 7", morning: "Beginner surf lesson at Waikīkī", afternoon: "Honolulu Museum of Art", rainyBackup: "If it rains: Bishop Museum" },
  ];
  preferKidMuseums(days, opts);
  const backups = days.map(d => (d.rainyBackup || "").replace(/^If it rains:\s*/, "").toLowerCase());
  assert.equal(new Set(backups).size, backups.length, backups.join(" | "));
  assert.ok(!backups.some(b => b.includes("bishop")), backups.join(" | "));
  assert.equal(days[5].afternoon, "Bishop Museum");
  for (const d of days) assert.ok(!`${d.morning} ${d.afternoon}`.toLowerCase().includes((d.rainyBackup || "").replace(/^If it rains:\s*/, "").toLowerCase()), d.label);
});

test("v1.20.9: a repeat backup stays only when no other kid place is left", () => {
  const days: any[] = [
    { label: "Day 2", morning: "Beach", afternoon: "Pool time", rainyBackup: "If it rains: Bishop Museum" },
    { label: "Day 3", morning: "Beach", afternoon: "Pool time", rainyBackup: "If it rains: Bishop Museum" },
  ];
  preferKidMuseums(days, [{ name: "Bishop Museum" }]);
  assert.equal(days[1].rainyBackup, "If it rains: Bishop Museum");
});
