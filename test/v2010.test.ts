import test from "node:test";
import assert from "node:assert/strict";
import { polishDayWording, noDoublePicnic, surfIconOnlyOnLesson, oneWaikikiSpelling, beachIconOnBeaches } from "../shared/dayPolish.js";
import { usefulHighlightDescription, isThinDescription, isEmptyCardForKids, funHighlightHint } from "../shared/funHints.js";
import { curatedInterestVenues, unplacedInterestNotes } from "../shared/interestVenues.js";

test("v1.20.10: a day never plans two picnics", () => {
  const days: any[] = [
    { morning: "Ala Moana Beach", afternoon: "Shady picnic in a park", evening: "Takeaway dinner and a picnic back at your stay" },
    { morning: "Diamond Head hike / crater (a grown-up books ahead)", afternoon: "Pool time", evening: "Food trucks or a food court near your stay" },
  ];
  noDoublePicnic(days);
  assert.equal(days[0].afternoon, "Shady picnic in a park");
  assert.doesNotMatch(days[0].evening, /picnic/i);
  assert.notEqual(days[0].evening, days[1].evening, "the new dinner is not a repeat");
  // A named dinner stays; the picnic afternoon gives way instead.
  const named: any[] = [{ afternoon: "Shady picnic in a park", evening: "Picnic Point Grill (burgers)" }];
  noDoublePicnic(named);
  assert.equal(named[0].evening, "Picnic Point Grill (burgers)");
  assert.doesNotMatch(named[0].afternoon, /picnic/i);
});

test("v1.20.10: the surfer icon is only on the surf lesson when one is planned", () => {
  const days: any[] = [
    { morning: "🏄 Kailua Beach", afternoon: "Pool time" },
    { morning: "Beginner surf lesson at Waikiki (a grown-up books a family lesson)", afternoon: "Bishop Museum" },
  ];
  surfIconOnlyOnLesson(days);
  assert.equal(days[0].morning, "🏖 Kailua Beach");
  assert.match(days[1].morning, /surf lesson/);
  // No lesson on the plan: the surf beach keeps its surfer icon.
  const solo: any[] = [{ morning: "🏄 Kailua Beach" }];
  surfIconOnlyOnLesson(solo);
  assert.equal(solo[0].morning, "🏄 Kailua Beach");
});

test("v1.20.10: Waikiki is spelled one way in TripFill's own text", () => {
  assert.equal(oneWaikikiSpelling("Beginner surf lesson at Waikīkī"), "Beginner surf lesson at Waikiki");
  const days: any[] = [{ morning: "Beginner surf lesson at Waikīkī (a grown-up books a family lesson)", afternoon: "Waikiki Aquarium", rainyBackup: "If it rains: Royal Hawaiian Center (covered shops in Waikīkī)" }];
  polishDayWording(days);
  assert.ok(!JSON.stringify(days).includes("Waikīkī"));
  for (const v of curatedInterestVenues("surfing lessons, beach, luau, turtles", "Honolulu")) assert.ok(!v.name.includes("Waikīkī"), v.name);
  const notes = unplacedInterestNotes("surfing lessons", [], { name: "Honolulu" } as any);
  assert.ok(!notes.join(" ").includes("Waikīkī"), notes.join(" "));
});

test("v1.20.10: thin or grown-up highlight text becomes kid-sized or goes away", () => {
  assert.ok(isThinDescription("building in Honolulu, Hawaii, United States"));
  assert.ok(isThinDescription("aviation museum in Hawaii, United States"));
  assert.ok(!isThinDescription("open daily 9-5, closed Mondays"));
  assert.ok(!isThinDescription("The Honolulu Museum of Art is an art museum in Honolulu, Hawaiʻi."));
  const dh = usefulHighlightDescription({ name: "Diamond Head", description: "Diamond Head is a volcanic tuff cone on the Hawaiian island of Oʻahu, known to Hawaiians as Lēʻahi." }, { kids: true });
  assert.doesNotMatch(dh, /tuff|Lē/);
  assert.match(dh, /volcano/);
  // Grown-up trips keep the encyclopedia text.
  assert.match(usefulHighlightDescription({ name: "Diamond Head", description: "Diamond Head is a volcanic tuff cone." }), /tuff/);
  assert.equal(usefulHighlightDescription({ name: "First Hawaiian Center", description: "building in Honolulu, Hawaii, United States" }), "");
  // v1.20.25: Hawaii State Art Museum now uses its own Wikivoyage listing text instead of the bare tag.
  assert.match(usefulHighlightDescription({ name: "Hawaii State Art Museum", description: "building in Honolulu, Hawaii, United States" }), /^Art made by Hawaii artists/);
  assert.match(usefulHighlightDescription({ name: "Pacific Aviation Museum Pearl Harbor", description: "aviation museum in Hawaii, United States" }, { kids: true }), /planes/);
  assert.match(funHighlightHint({ name: "Pacific Aviation Museum Pearl Harbor", type: "aviation museum" }) || "", /planes/);
  // An edit the family typed always wins.
  assert.equal(usefulHighlightDescription({ name: "Diamond Head", description: "Our big hike!", descEdited: true } as any, { kids: true }), "Our big hike!");
  // A card with nothing to say is hidden on kids' trips, unless it's on a day.
  assert.ok(isEmptyCardForKids({ name: "Some Tower", description: "building in Honolulu, Hawaii, United States" }));
  assert.ok(!isEmptyCardForKids({ name: "Some Tower", description: "building in Honolulu, Hawaii, United States" }, true));
  assert.ok(!isEmptyCardForKids({ name: "Hawaii State Art Museum", description: "building in Honolulu, Hawaii, United States" }));
});

test("v1.20.10: a beach slot shows the beach icon, not the family icon", () => {
  const days: any[] = [{ morning: "👨‍👩‍👧 Ala Moana Beach", afternoon: "👨‍👩‍👧 Honolulu Zoo" }];
  beachIconOnBeaches(days);
  assert.equal(days[0].morning, "🏖 Ala Moana Beach");
  assert.equal(days[0].afternoon, "👨‍👩‍👧 Honolulu Zoo");
});

test("v1.20.10: Honolulu history cards get kid text, no encyclopedia words", () => {
  for (const [name, desc] of [["Punchbowl Crater", "Punchbowl Crater is an extinct volcanic tuff cone"], ["ʻIolani Palace", "The ʻIolani Palace was the royal residence of the rulers of the Kingdom of Hawaiʻi"], ["Ford Island", "Ford Island is an islet in the center of Pearl Harbor"], ["Aliiolani Hale", "Aliʻiōlani Hale is a building located in downtown Honolulu"]]) {
    const t = usefulHighlightDescription({ name, description: desc }, { kids: true });
    assert.notEqual(t, desc, name);
    assert.doesNotMatch(t, /tuff|islet|residence|located/i, name);
    assert.doesNotMatch(t, /colour|centre|neighbour|favourite/i);
  }
});
