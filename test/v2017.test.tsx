import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rainChipsWithoutCards, dropRainReason } from "../shared/highlightSchedule.js";
import { curatedInterestVenues, explainPearlOptional, PEARL_HARBOR_ALSO } from "../shared/interestVenues.js";
import { highlightReason } from "../shared/familyPlaces.js";

const days = [
  { label: "Day 1 · Arrive", rainyBackup: "" },
  { label: "Day 2", rainyBackup: "If it rains: Hawaii Children's Discovery Center (hands-on play for kids — open mornings)" },
  { label: "Day 3", rainyBackup: "If it rains: Royal Hawaiian Center (covered shops and free hula or lei lessons on some days)" },
  { label: "Day 4", rainyBackup: "If it rains: Pacific Aviation Museum Pearl Harbor (real planes up close)" },
  { label: "Day 5", rainyBackup: "If it rains: USS Missouri (battleship you can walk through)" },
];

test("v1.20.17: every rain chip without a highlight card gets a Rainy-day ideas card", () => {
  const extra = rainChipsWithoutCards(days, ["Pacific Aviation Museum Pearl Harbor", "USS Missouri"]);
  assert.deepEqual(extra.map(e => e.name), ["Hawaii Children's Discovery Center", "Royal Hawaiian Center"]);
  assert.deepEqual(extra[0].days, ["Day 2"]);
  assert.equal(extra[0].hint, "hands-on play for kids — open mornings");
  assert.equal(rainChipsWithoutCards(days, ["Hawaii Children's Discovery Center", "Royal Hawaiian Center", "Pacific Aviation Museum Pearl Harbor", "USS Missouri"]).length, 0);
  const twice = rainChipsWithoutCards([...days, { label: "Day 6", rainyBackup: "If it rains: Royal Hawaiian Center" }], []);
  assert.deepEqual(twice.find(e => e.name === "Royal Hawaiian Center")!.days, ["Day 3", "Day 6"]);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /rainChipsWithoutCards\(plan\.itinerary \|\| \[\], \[\.\.\.scheduled, \.\.\.rainy\]/);
  assert.match(app, /data-testid="hl-rain-extra"/);
});

test("v1.20.17: a card with a rain tag drops the duplicate 'good if it rains' line", () => {
  assert.equal(dropRainReason("Indoor — good if it rains"), "");
  assert.equal(dropRainReason("Real planes up close · Indoor — good if it rains"), "Real planes up close");
  assert.equal(dropRainReason("Battleship you can walk through"), "Battleship you can walk through");
  assert.match(highlightReason({ name: "Some Museum", indoor: true }), /A good pick on a rainy day/);
});

test("v1.20.17: the Pearl Harbor note is short sentences — see them today or save them for rain", () => {
  const ds = [
    { label: "Day 2", notes: `${PEARL_HARBOR_ALSO} · with kids — one sight in the morning, then rest` },
    { label: "Day 5", rainyBackup: "If it rains: USS Missouri" }, { label: "Day 6", rainyBackup: "If it rains: USS Bowfin" },
  ];
  const n = explainPearlOptional(ds)[0].notes!.split(" · ")[0];
  for (const s of n.split(/[.—]/)) assert.ok(s.trim().split(/\s+/).length <= 11, s);
  assert.match(n, /see them today/i); // v1.20.22: "See them today, or …"
  assert.match(n, /save them for rain/); // v1.20.25 wording
});

test("v1.20.17: day notes show one note per line and save back joined", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /value\.split\(" · "\)/);
  assert.match(app, /onChange\(v\.split\("\\n"\)\.join\(" · "\)\)/);
});

test("v1.20.17: Diamond Head says the hike itself needs a booked time", () => {
  const d = curatedInterestVenues("volcano", "Honolulu").find(s => /Diamond Head/.test(s.name))!;
  assert.ok(d);
  assert.match(d.name, /^Diamond Head crater hike \(the hike needs a ticket for a set time — a grown-up books it ahead\)$/);
});

test("v1.20.17: the What-you-like grid has no max width, so it spans the card", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /\.like-selects\{[^}]*max-width:52rem/);
  assert.match(css, /\.like-selects\{[^}]*max-width:none;width:100%/);
});
