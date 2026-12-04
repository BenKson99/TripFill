import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { refreshKidPaceNotes, capDayNotes, TWO_OUTINGS_PACE_NOTE, KIDS_POOL_REST, WARM_REST_LINES, PARK_DAY_REST_LINES } from "../shared/family.js";
import { explainPearlOptional, PEARL_HARBOR_ALSO } from "../shared/interestVenues.js";
import { noBeachIconOnRest, polishDayWording } from "../shared/dayPolish.js";
import { commitInterestOnEnter, tidyInterestText, typedInterestTerms } from "../shared/activities.js";
import { blocksImplicitSubmit } from "../src/formKeys.js";
import { ActivityPicker } from "../src/Activities.js";
import { SENIOR_PACE_NOTE, SENIOR_PACE_HIKE_NOTE } from "../shared/travelAdvice.js";

const VOLCANO = "Diamond Head is an old volcano crater. The active volcano park (Hawaiʻi Volcanoes) is on the Big Island, a short flight away";
const DRIVE = "The North Shore is a long drive — about an hour each way from Waikiki. Leave early and bring water and snacks for the car.";
const honolulu = () => [
  { label: "Day 2", morning: "Pearl Harbor — USS Arizona Memorial boat ride (free tickets for a set time — a grown-up books them ahead)", afternoon: KIDS_POOL_REST, notes: `${PEARL_HARBOR_ALSO} · ${SENIOR_PACE_NOTE} · with kids — one sight in the morning, then rest` },
  { label: "Day 3", morning: "🏖 Kailua Beach", afternoon: "Pool time", notes: "Swim only where lifeguards are; check the beach flag colors; hold little hands in the waves" },
  { label: "Day 4", morning: "🏖 Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)", afternoon: "Nap and pool break", notes: DRIVE },
  { label: "Day 5", morning: "Diamond Head crater hike (the hike needs a ticket for a set time — a grown-up books it ahead)", afternoon: "Waikiki Aquarium (see sea animals indoors)", notes: `${VOLCANO} · ${SENIOR_PACE_HIKE_NOTE} · with kids — a busy day with two stops, so take a snack and rest break in between` },
  { label: "Day 6", morning: "🏖 Ala Moana Beach", afternoon: "Shady picnic in a park near your stay — pick up sandwiches and fruit on the way and sit under a tree", notes: "" },
  { label: "Day 7", morning: "Beginner surf lesson at Waikiki (a grown-up books a family lesson)", afternoon: "Bishop Museum (walk-through volcano, lava show and planetarium)", notes: "" },
];

test("v1.20.19: every two-stop day gets the snack/rest-break note (Day 5 hike + aquarium and Day 7 surf + Bishop)", () => {
  const days = refreshKidPaceNotes(honolulu());
  const capped = days.map(d => capDayNotes(d.notes, 3));
  assert.ok(capped[3].includes(TWO_OUTINGS_PACE_NOTE));
  assert.ok(capped[5].includes(TWO_OUTINGS_PACE_NOTE), capped[5]);
  // Other notes survive; the full easy-pace note stays on one day only.
  assert.ok(capped[3].includes(VOLCANO) && capped[3].includes(SENIOR_PACE_HIKE_NOTE));
  assert.ok(capped[2].includes(DRIVE));
  assert.match(capped[0], /^Optional:/);
  assert.equal(capped.filter(n => n.includes(SENIOR_PACE_NOTE)).length, 1);
  assert.ok(capped.every(n => n.split(" · ").filter(Boolean).length <= 3));
  // Rest days don't get it; non-two-stop kid lines still show once per trip.
  assert.ok(!capped[1].includes(TWO_OUTINGS_PACE_NOTE) && !capped[4].includes(TWO_OUTINGS_PACE_NOTE));
  const twice = refreshKidPaceNotes([
    { morning: "Bishop Museum", afternoon: KIDS_POOL_REST, notes: "with kids — one sight in the morning, then rest" },
    { morning: "Iolani Palace", afternoon: KIDS_POOL_REST, notes: "with kids — one sight in the morning, then rest" },
  ]);
  assert.equal(twice.filter(d => /one sight in the morning/.test(d.notes || "")).length, 1);
});

test("v1.20.19: when a day runs past 3 notes, the cap keeps the easy-pace and two-stop lines over generic ones", () => {
  const n = capDayNotes(`${VOLCANO} · Take a hat · ${SENIOR_PACE_HIKE_NOTE} · ${TWO_OUTINGS_PACE_NOTE}`, 3);
  assert.ok(n.includes(VOLCANO) && n.includes(TWO_OUTINGS_PACE_NOTE));
  const p = capDayNotes(`Optional: the USS Missouri. · Take a hat · Bring snacks · ${SENIOR_PACE_NOTE}`, 3);
  assert.ok(p.includes(SENIOR_PACE_NOTE) && /^Optional:/.test(p));
  // Under the cap, order is unchanged.
  assert.equal(capDayNotes(`${VOLCANO} · ${SENIOR_PACE_HIKE_NOTE} · ${TWO_OUTINGS_PACE_NOTE}`, 3), `${VOLCANO} · ${SENIOR_PACE_HIKE_NOTE} · ${TWO_OUTINGS_PACE_NOTE}`);
});

test("v1.20.19: the Pearl Harbor optional note ends with a period and keeps the matching backup days", () => {
  const days = [
    { label: "Day 2", notes: `${PEARL_HARBOR_ALSO} · with kids — one sight in the morning, then rest` },
    { label: "Day 5", rainyBackup: "If it rains: USS Missouri (battleship you can walk through)" },
    { label: "Day 6", rainyBackup: "If it rains: USS Bowfin (submarine you can walk through)" },
  ];
  const first = (explainPearlOptional(days)[0].notes || "").split(" · ")[0];
  assert.equal(first, "Optional: the USS Missouri and USS Bowfin ships are here too. See them today, or save them for rain — they are the rain ideas on Day 5 and Day 6."); // v1.20.25 wording
  const one = explainPearlOptional([{ label: "Day 2", notes: PEARL_HARBOR_ALSO }, { label: "Day 5", rainyBackup: "If it rains: USS Missouri" }]);
  assert.match(one[0].notes || "", /save it for rain\.$/);
});

test("v1.20.19: hotel pool rest lines carry no beach, wave or swimmer icon; named beaches keep 🏖", () => {
  for (const l of [...WARM_REST_LINES, ...PARK_DAY_REST_LINES]) assert.doesNotMatch(l, /🏖|🌊|🏄|🏊/u, l);
  assert.equal(KIDS_POOL_REST, "Hotel pool or a quiet rest at the hotel");
  const days = polishDayWording([
    { morning: "🏖 Kailua Beach", afternoon: "🏖 Hotel pool or a quiet rest at the hotel" },
    { morning: "Ala Moana Beach", afternoon: "🏊 Pool time" },
    { morning: "🏄 Beginner surf lesson at Waikiki", afternoon: "🌊 Nap and pool break" },
    { morning: "🏖 Waikiki Beach", afternoon: "🏖 Beach day and pool time at Ko Olina Beach" },
  ]);
  assert.equal(days[0].afternoon, "Hotel pool or a quiet rest at the hotel");
  assert.equal(days[0].morning, "🏖 Kailua Beach — swim and play in the sand"); // v1.20.34 clause
  assert.equal(days[1].afternoon, "Pool time");
  assert.equal(days[1].morning, "🏖 Ala Moana Beach — splash and build a sandcastle");
  assert.equal(days[2].afternoon, "Nap and pool break");
  assert.equal(days[3].afternoon, "🏖 Beach day and pool time at Ko Olina Beach");
  assert.equal(noBeachIconOnRest([{ afternoon: "Hotel pool or a quiet rest at the hotel" }])[0].afternoon, "Hotel pool or a quiet rest at the hotel");
});

test("v1.20.19: morning/afternoon/evening/rain slot boxes size to their wrapped text like day notes", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /<span>\{k\}<\/span><Editable wrap fit testid="slot-text" value=\{T\(d\[k\]\)\}/);
  assert.match(app, /<Editable wrap fit testid="slot-text" value=\{T\(d\.rainyBackup\)\}/);
  assert.match(app, /<Editable wrap fit value=\{lines\} onChange=\{v => onChange\(v\.split\("\\n"\)\.join\(" · "\)\)\} \/>/, "notes box unchanged");
  assert.match(app, /className="ed wrap fit-lines" data-testid=\{testid\}/);
  assert.match(app, /testid = "notes-text"/);
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.slot \.ed,\.slot \.ed\.wrap\{[^}]*resize:vertical/, "grey resize handles stay");
  // The phone layout's page-container padding (.wrap) must not land on "ed wrap" textareas (it added ~48px of empty rows).
  assert.match(css, /\.wrap:not\(\.ed\)\{padding:var\(--s3\) var\(--s3\) var\(--s7\)\}/);
  assert.doesNotMatch(css, /\n\s*\.wrap\{padding:var\(--s3\)/);
});

test("v1.20.19: Enter in Interests adds a chip like a comma, and never submits the form", () => {
  let text = "";
  for (const word of ["volcano", "turtles", "surfing lessons", "luau"]) text = commitInterestOnEnter(text + word);
  assert.equal(text, "volcano, turtles, surfing lessons, luau, ");
  assert.deepEqual(typedInterestTerms(text).map(t => t.toLowerCase()), typedInterestTerms("volcano, turtles, surfing lessons, luau").map(t => t.toLowerCase()));
  assert.ok(typedInterestTerms(text).includes("volcano") && typedInterestTerms(text).includes("turtles"));
  assert.equal(commitInterestOnEnter(""), "");
  assert.equal(commitInterestOnEnter("volcano, "), "volcano, ");
  assert.equal(tidyInterestText("volcano, turtles, "), "volcano, turtles");
  assert.equal(blocksImplicitSubmit("Enter", { tagName: "INPUT", type: "text" } as any), true);
  const src = readFileSync(new URL("../src/Activities.tsx", import.meta.url), "utf8");
  assert.match(src, /onKeyDown=\{e => \{ if \(e\.key !== "Enter" \|\| e\.nativeEvent\.isComposing\) return; e\.preventDefault\(\); interestDetect\(commitInterestOnEnter\(e\.currentTarget\.value\)\); \}\}/);
  const html = renderToStaticMarkup(<ActivityPicker value={[]} interests="volcano, turtles, " onChange={() => {}} onInterests={() => {}} />);
  assert.match(html, /data-typed-interest="volcano"/);
  assert.match(html, /data-typed-interest="turtles"/);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /interests: tidyInterestText\(form\.interests \|\| ""\)/);
});
