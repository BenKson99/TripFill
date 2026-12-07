import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { restoreLaniakeaName, tidyPlanPlaceNames, LANIAKEA_TURTLE_LINE } from "../shared/dayPolish.js";
import { curatedInterestVenues } from "../shared/interestVenues.js";
import { curatedVenueDescription, usefulHighlightDescription } from "../shared/funHints.js";
import { farBeachDriveNotes } from "../shared/beachDays.js";

const WRONG = "🏖 Lanikai Beach on the North Shore — view sea turtles from a respectful distance (10 ft)";
const RIGHT = "🏖 Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)";

test("v1.20.37: the curated Honolulu turtle outing is Laniakea, never Lanikai", () => {
  const names = curatedInterestVenues("volcano, turtles, surfing lessons, luau, beach", "Honolulu").map(s => s.name);
  assert.ok(names.includes(LANIAKEA_TURTLE_LINE), names.join(" | "));
  assert.ok(!names.some(n => /lanikai/i.test(n)));
  for (const f of ["../shared/interestVenues.ts", "../server/activityItinerary.ts", "../shared/family.ts"]) {
    assert.doesNotMatch(readFileSync(new URL(f, import.meta.url), "utf8"), /lanikai/i, f);
  }
});

test("v1.20.37: Lanikai with North Shore or turtle wording becomes Laniakea; plain Lanikai stays", () => {
  assert.equal(restoreLaniakeaName(WRONG), RIGHT);
  assert.equal(restoreLaniakeaName("Lanikai Beach — watch sea turtles"), "Laniakea Beach — watch sea turtles");
  assert.equal(restoreLaniakeaName("🏖 Lanikai Beach — swim and play in the sand"), "🏖 Lanikai Beach — swim and play in the sand");
  assert.equal(restoreLaniakeaName("Lanikai Beach"), "Lanikai Beach");
  assert.equal(restoreLaniakeaName(RIGHT), RIGHT);
  // No fuzzy "Lan…" pattern: Lanikuhonua is another beach and is never touched.
  assert.equal(restoreLaniakeaName("Lanikuhonua Beach on the North Shore"), "Lanikuhonua Beach on the North Shore");
});

test("v1.20.37: generated, saved and shared plans get the fix on day lines and cards", () => {
  const plan: any = {
    itinerary: [{ label: "Day 4", morning: WRONG, afternoon: "Nap and pool break", notes: "The North Shore is a long drive — about an hour each way from Waikiki. Leave early and bring water and snacks for the car." }],
    highlights: [
      { name: "Lanikai Beach on the North Shore — view sea turtles from a respectful distance (10 ft)", description: "Watch real sea turtles resting on the sand." },
      { name: "Lanikai Beach", description: "Watch real sea turtles resting on the sand." },
      { name: "Lanikai Beach", description: "beach (Wikidata)" },
    ],
  };
  tidyPlanPlaceNames(plan);
  assert.equal(plan.itinerary[0].morning, RIGHT);
  assert.match(plan.itinerary[0].notes, /^The North Shore is a long drive/, "North Shore far-drive note unchanged");
  assert.equal(plan.highlights[0].name, "Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)");
  assert.equal(plan.highlights[1].name, "Laniakea Beach");
  assert.equal(plan.highlights[2].name, "Lanikai Beach", "plain Lanikai card left alone");
  assert.match(readFileSync(new URL("../shared/portable.ts", import.meta.url), "utf8"), /tidyPlanPlaceNames\(p\)/, "saved/shared plans run the same tidy");
});

test("v1.20.37: Lanikai never gets the turtle card text", () => {
  assert.equal(curatedVenueDescription("Lanikai Beach"), "Swim and play in the sand.");
  assert.equal(usefulHighlightDescription({ name: "Lanikai Beach", description: "beach (Wikidata)" }, { kids: true }), "Swim and play in the sand.");
  assert.equal(curatedVenueDescription("Laniakea Beach"), "Watch real sea turtles resting on the sand.");
});

test("v1.20.37: North Shore far-drive note still on the Laniakea day; 1.20.36 card line and cache keys unchanged", () => {
  const days = [{ morning: RIGHT, afternoon: "Nap and pool break", notes: "" }];
  farBeachDriveNotes(days, "Honolulu");
  assert.match(days[0].notes, /^The North Shore is a long drive — about an hour each way from Waikiki\./);
  assert.equal(usefulHighlightDescription({ name: "Kailua Beach", description: "Sand and waves — swim where lifeguards are." }, { kids: true }), "Swim and play in the sand.");
  assert.match(readFileSync(new URL("../server/eats.ts", import.meta.url), "utf8"), /eats\|v13\|/);
  assert.match(readFileSync(new URL("../server/places.ts", import.meta.url), "utf8"), /places\|v25\|/);
});

test("v1.20.37: version is 1.20.37 everywhere", () => {
  const v = "1.20.37";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.37/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.37/);
  assert.match(readFileSync("test/http.test.ts", "utf8"), /health\.version, "1\.20\.37"/);
  assert.match(readFileSync("scripts/packing-qa.ts", "utf8"), /health\.version, "1\.20\.37"/);
});
