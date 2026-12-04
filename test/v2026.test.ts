import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hawaiianOkina, tidyPlanPlaceNames, OKINA } from "../shared/dayPolish.js";
import { driveDefaultDistance, travelModeFormHint } from "../shared/travel.js";
import { highlightReason, DIAMOND_HEAD_TICKET_REASON, USS_ARIZONA_REASON, RAINY_DAY_REASON } from "../shared/familyPlaces.js";
import { PEARL_HARBOR_MORNING, curatedInterestVenues, kidPlaceHint } from "../shared/interestVenues.js";
import { usefulHighlightDescription } from "../shared/funHints.js";
import { VOLCANO_NOTE_TEXT } from "../shared/kidNotes.js";
import { validatePlan } from "../shared/portable.js";

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const server = readFileSync(new URL("../server/index.ts", import.meta.url), "utf8");
const marks = (s: string) => [...s].filter(c => /['‘’`\u02BB]/.test(c)).map(c => c.codePointAt(0)!.toString(16));

test("v1.20.26: Hawaiian names use one ʻokina (U+02BB) everywhere", () => {
  assert.equal(OKINA, "\u02BB");
  assert.equal(hawaiianOkina("If it rains: 'Iolani Palace (where Hawaii's kings and queens lived)"), "If it rains: \u02BBIolani Palace (where Hawaii's kings and queens lived)");
  assert.equal(hawaiianOkina("Iolani Palace"), "\u02BBIolani Palace");
  assert.equal(hawaiianOkina("‘Iolani Palace"), "\u02BBIolani Palace");
  assert.equal(hawaiianOkina("The active volcano park (Hawai'i Volcanoes)"), "The active volcano park (Hawai\u02BBi Volcanoes)");
  assert.equal(hawaiianOkina("Hawai’i Volcanoes"), "Hawai\u02BBi Volcanoes");
  assert.equal(hawaiianOkina("Aliiolani Hale"), "Ali\u02BBiolani Hale");
  assert.equal(hawaiianOkina("Aliʻiōlani Hale is a building"), "Ali\u02BBiolani Hale is a building", "no kahakō, same spelling as the card title");
  // Already right, and plain words, stay as they are (idempotent; "Hawaii's" keeps its normal apostrophe; no kahakō added).
  for (const s of ["\u02BBIolani Palace", "Hawaii's kings and queens", "Hawaii State Art Museum", "Waikiki Beach", "Hawai\u02BBi Volcanoes"]) assert.equal(hawaiianOkina(s), s);
  assert.equal(hawaiianOkina(hawaiianOkina("Hawai'i")), "Hawai\u02BBi");
  assert.deepEqual(marks(VOLCANO_NOTE_TEXT), ["2bb"]);
  assert.doesNotMatch(VOLCANO_NOTE_TEXT, /Waik[iī]k[iī]|[āēīōū]/);
});

test("v1.20.26: generated and saved plans fix the ʻokina on day lines, notes, rain lines and cards", () => {
  const plan: any = {
    itinerary: [
      { morning: "Diamond Head", afternoon: "", evening: "", notes: "The active volcano park (Hawai'i Volcanoes) is on a different island", rainyBackup: "If it rains: USS Missouri" },
      { morning: "", afternoon: "", evening: "", notes: "", rainyBackup: "If it rains: 'Iolani Palace (where Hawaii's kings and queens lived)" },
    ],
    highlights: [{ name: "ʻIolani Palace", description: "The ʻIolani Palace" }, { name: "Aliiolani Hale", description: "Aliʻiōlani Hale is a building", url: "https://en.wikipedia.org/wiki/Ali%CA%BBi%C5%8Dlani_Hale" }],
    activityNotes: ["Hawai'i Volcanoes is far"],
    eats: { restaurants: [{ name: "Bangkok Chef Nuuana" }], cafes: [] },
  };
  tidyPlanPlaceNames(plan);
  assert.match(plan.itinerary[0].notes, /\(Hawai\u02BBi Volcanoes\)/);
  assert.equal(plan.itinerary[1].rainyBackup, "If it rains: \u02BBIolani Palace (where Hawaii's kings and queens lived)");
  assert.equal(plan.highlights[1].name, "Ali\u02BBiolani Hale");
  assert.equal(plan.highlights[1].url, "https://en.wikipedia.org/wiki/Ali%CA%BBi%C5%8Dlani_Hale", "links are not touched");
  assert.equal(plan.activityNotes[0], "Hawai\u02BBi Volcanoes is far");
  assert.equal(plan.eats.restaurants[0].name, "Bangkok Chef Nuuanu");
  // The rain line and its card now read the same.
  const rainName = plan.itinerary[1].rainyBackup.replace(/^If it rains: /, "").replace(/\s*\(.*$/, "");
  assert.equal(rainName, plan.highlights[0].name);
  // The server runs the fix on single- and multi-stop generate results; saved/shared plans get it in validatePlan.
  assert.equal((server.match(/res\.json\(tidyPlanPlaceNames\(/g) || []).length, 2);
  assert.match(readFileSync(new URL("../shared/portable.ts", import.meta.url), "utf8"), /tidyPlanPlaceNames\(p\)/);
  assert.equal(typeof validatePlan, "function");
  // Card text and hints still find the place with the new spelling.
  assert.match(highlightReason({ name: "Ali\u02BBiolani Hale", type: "building" }, true), /King Kamehameha statue/);
  assert.match(usefulHighlightDescription({ name: "Ali\u02BBiolani Hale", description: "x" }, { kids: true }), /photo spot/);
});

test("v1.20.26: form drive-or-fly hint uses miles on a miles plan and km on a metric one", () => {
  assert.equal(driveDefaultDistance("mi"), "about 190 miles");
  assert.equal(driveDefaultDistance("km"), "about 300 km");
  assert.match(travelModeFormHint("mi"), /Driving if the trip is under about 190 miles, otherwise Flying\.$/);
  assert.doesNotMatch(travelModeFormHint("mi"), /\bkm\b/);
  assert.match(travelModeFormHint("km"), /under about 300 km, otherwise Flying\.$/);
  assert.doesNotMatch(app, /about 300 km/);
  assert.match(app, /travelModeFormHint\(formDistanceUnit\)/);
});

test("v1.20.26: shorter booking notes in day lines, and the cards say the same thing", () => {
  assert.equal(PEARL_HARBOR_MORNING, "Pearl Harbor — USS Arizona Memorial boat ride (a grown-up books free tickets for a set time)");
  const dh = curatedInterestVenues("volcano", "Honolulu").find(v => /Diamond Head/.test(v.name))!;
  assert.equal(dh.name, "Diamond Head crater hike (a grown-up books a ticket for a set time)");
  assert.equal(DIAMOND_HEAD_TICKET_REASON, "A grown-up books a ticket for a set time");
  assert.equal(USS_ARIZONA_REASON, "Boat ride to the memorial. A grown-up books free tickets for a set time");
  const dhCard = highlightReason({ name: "Diamond Head", type: "volcanic cone, state monument", setting: "outdoor" }, true);
  assert.match(dhCard, /A grown-up books a ticket for a set time$/);
  assert.match(highlightReason({ name: "USS Arizona Memorial", type: "memorial" }, true), /free tickets for a set time/);
  assert.match(kidPlaceHint("USS Arizona Memorial") || "", /a grown-up books free tickets for a set time/);
  // Booking hints are kept, just shorter; luau and surf lesson were already short and keep the same words.
  const luau = curatedInterestVenues("luau", "Honolulu").find(v => /luau/i.test(v.name))!;
  assert.equal(luau.name, "Family luau (a grown-up books ahead)");
  const surf = curatedInterestVenues("surfing lessons", "Honolulu").find(v => /surf/i.test(v.name))!;
  assert.equal(surf.name, "Beginner surf lesson at Waikiki (a grown-up books a family lesson)");
  for (const n of [PEARL_HARBOR_MORNING, dh.name]) {
    assert.ok((n.match(/\(([^)]*)\)/)?.[1] || "").length <= 45, n);
    assert.doesNotMatch(n, /books (?:them|it) ahead|the hike needs/);
  }
});

test("v1.20.26: Hawaii State Art Museum tag doesn't repeat its blurb", () => {
  const h = { name: "Hawaii State Art Museum", type: "art museum", description: "building in Honolulu, Hawaii, United States", setting: "indoor", indoor: true };
  const tag = highlightReason(h, true);
  const blurb = usefulHighlightDescription(h, { kids: true });
  assert.match(blurb, /^Art made by Hawaii artists/);
  assert.equal(tag, RAINY_DAY_REASON);
  assert.doesNotMatch(tag, /art made by Hawaii artists/i);
  // Other cards keep their fun tags.
  assert.match(highlightReason({ name: "Honolulu Museum of Art", type: "art museum", setting: "indoor", indoor: true }, true), /^Art from all over the world/);
  assert.match(highlightReason({ name: "\u02BBIolani Palace", type: "palace" }, true), /kings and queens/);
});
