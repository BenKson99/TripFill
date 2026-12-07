import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { usefulHighlightDescription, curatedVenueDescription, GENERIC_BEACH_CARD, isEmptyCardForKids } from "../shared/funHints.js";
import { addScheduledBeachHighlights } from "../shared/beachDays.js";
import { polishDayWording } from "../shared/dayPolish.js";
import { localizeEn } from "../shared/enLocale.js";

const OLD = "Sand and waves — swim where lifeguards are.";
const LANI = "Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)";

test("v1.20.36: new beach cards get the kid-plain line, not the old lifeguard line", () => {
  const hl: any[] = [{ name: LANI, description: "Watch real sea turtles resting on the sand.", source: "TripFill" }];
  const days = [
    { label: "Day 3", morning: "🏖 Kailua Beach — swim and play in the sand", afternoon: "Swim in the hotel pool, then a quiet rest" },
    { label: "Day 4", morning: `🏖 ${LANI}`, afternoon: "Nap and pool break" },
    { label: "Day 6", morning: "🏖 Ala Moana Beach — splash and build a sandcastle", afternoon: "Shady picnic" },
  ];
  addScheduledBeachHighlights(hl, days, "Honolulu");
  const k = hl.find(h => h.name === "Kailua Beach"), a = hl.find(h => h.name === "Ala Moana Beach");
  assert.equal(k.description, "Swim and play in the sand.");
  assert.equal(a.description, "Swim and play in the sand.");
  assert.equal(hl.filter(h => /Laniakea/.test(h.name)).length, 1);
  assert.equal(hl[0].description, "Watch real sea turtles resting on the sand.", "place-specific Laniakea card kept");
  assert.doesNotMatch(readFileSync(new URL("../shared/beachDays.ts", import.meta.url), "utf8"), /Sand and waves/);
});

test("v1.20.36: older saved or shared plans that stored the old line show the new line (client-side, no cache bump)", () => {
  for (const name of ["Kailua Beach", "Ala Moana Beach", "Waikiki Beach", "Kailua Beach Park"]) {
    assert.equal(usefulHighlightDescription({ name, description: OLD }, { kids: true }), "Swim and play in the sand.", name);
    assert.equal(usefulHighlightDescription({ name, description: OLD }), "Swim and play in the sand.", `${name} (no kids)`);
  }
  // Bare Wikidata beach tags and the old placeholder still become a real line — now the new one.
  assert.equal(usefulHighlightDescription({ name: "Ewa Plantation Beach", description: "beach (Wikidata)" }, { kids: true }), "Swim and play in the sand.");
  assert.equal(curatedVenueDescription("Playa Langosta"), "Swim and play in the sand.");
  assert.equal(GENERIC_BEACH_CARD, "Swim and play in the sand.");
});

test("v1.20.36: place-specific cards and a kid's own edited text are left alone", () => {
  assert.equal(usefulHighlightDescription({ name: LANI, description: "Watch real sea turtles resting on the sand." }, { kids: true }), "Watch real sea turtles resting on the sand.");
  assert.equal(curatedVenueDescription("Laniakea Beach"), "Watch real sea turtles resting on the sand.");
  assert.match(usefulHighlightDescription({ name: "Hanauma Bay Nature Preserve (calm snorkeling — a grown-up books ahead)", description: "x" }, { kids: true }), /first snorkel/);
  assert.equal(usefulHighlightDescription({ name: "Kailua Beach", description: OLD, descEdited: true }, { kids: true }), OLD);
  assert.equal(usefulHighlightDescription({ name: "Kailua Bay", description: "A wide sandy bay on the windward coast." }, { kids: true }), "A wide sandy bay on the windward coast.");
  // A beach card is not hidden as empty.
  assert.equal(isEmptyCardForKids({ name: "Kailua Beach", description: OLD }, true), false);
});

test("v1.20.36: no same-day lifeguard repeat; no facilities, hours or spelling variants in the new line", () => {
  const line = usefulHighlightDescription({ name: "Kailua Beach", description: OLD }, { kids: true });
  assert.doesNotMatch(line, /lifeguard|flag|facilities|restroom|shower|hour|open|closed|\d/i);
  assert.equal(localizeEn(line, "us"), line);
  assert.equal(localizeEn(line, "uk"), line);
});

test("v1.20.36: 1.20.34 day lines, beach-safety note and cache keys unchanged", () => {
  const days = polishDayWording([
    { morning: "🏖 Kailua Beach" }, { morning: "🏖 Ala Moana Beach" },
    { morning: `🏖 ${LANI}` },
  ]);
  assert.equal(days[0].morning, "🏖 Kailua Beach — swim and play in the sand");
  assert.equal(days[1].morning, "🏖 Ala Moana Beach — splash and build a sandcastle");
  assert.equal(days[2].morning, `🏖 ${LANI}`);
  assert.match(readFileSync(new URL("../server/eats.ts", import.meta.url), "utf8"), /eats\|v13\|/);
  assert.match(readFileSync(new URL("../server/places.ts", import.meta.url), "utf8"), /places\|v25\|/);
});

test("v1.20.36: version is 1.20.36 everywhere", () => {
  const v = "1.20.36";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.36/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.36/);
  assert.match(readFileSync("test/http.test.ts", "utf8"), /health\.version, "1\.20\.36"/);
  assert.match(readFileSync("scripts/packing-qa.ts", "utf8"), /health\.version, "1\.20\.36"/);
});
