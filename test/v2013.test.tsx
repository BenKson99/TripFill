import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { typedInterestTerms, removeTypedInterest, suggestActivities, detectActivities } from "../shared/activities.js";
import { ActivityPicker } from "../src/Activities.js";
import { packingEncouragement, startHereItems, simpleMustPackGroups, SIMPLE_MUST_PACK_LIMIT } from "../shared/packing.js";
import { tidyBlurb } from "../shared/dayPolish.js";

const HONOLULU = "volcano, turtles, surfing lessons, luau, beach";

test("v1.20.13: typed interests that no chip covers show as picked chips", () => {
  assert.deepEqual(typedInterestTerms(HONOLULU), ["volcano", "turtles", "luau"]);
  assert.deepEqual(detectActivities(HONOLULU), ["beach", "surf"]);
  assert.deepEqual(suggestActivities(HONOLULU), ["hiking"], "Did you also want Hiking? still shows");
  assert.deepEqual(typedInterestTerms("Harry Potter, castles, Harry potter, and double-decker bus."), ["Harry Potter", "castles", "double-decker bus"]);
  assert.deepEqual(typedInterestTerms(""), []);
  assert.equal(removeTypedInterest(HONOLULU, "turtles"), "volcano, surfing lessons, luau, beach");
  const html = renderToStaticMarkup(<ActivityPicker value={["surf", "beach"]} interests={HONOLULU} onChange={() => {}} onInterests={() => {}} />);
  for (const t of ["volcano", "turtles", "luau"]) assert.match(html, new RegExp(`data-typed-interest="${t}"[^>]*checked`), t);
  assert.match(html, /5 selected · Beach &amp; swimming, Surfing, volcano, turtles, luau|5 selected · Surfing, Beach &amp; swimming, volcano, turtles, luau/);
  assert.match(html, /Did you also want/);
  // Packing settings picker has no free-text box, so no typed chips there.
  const settings = renderToStaticMarkup(<ActivityPicker value={["surf"]} interests={HONOLULU} onChange={() => {}} />);
  assert.doesNotMatch(settings, /data-typed-interest/);
});

test("v1.20.13: the grown-up note spans the form and sits above the plan header, not under the stats", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.form>\.grownup-note\{grid-column:1\/-1;align-self:start/);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  const head = app.indexOf('<section className="card trip-head"');
  const note = app.indexOf("<GrownUpNote show={showGrownUpNote(form, plan)} />");
  assert.ok(note > 0 && note < head, "plan note renders before the trip header card");
  assert.equal(app.split("<GrownUpNote").length - 1, 2, "one in the form, one above the plan");
});

test("v1.20.13: packing counts never mix a hidden per-person total with the rows on screen", () => {
  const p: any = JSON.parse(readFileSync(new URL("./orlando-family-saved.json", import.meta.url), "utf8"));
  const list = p.packing || p.plan?.packing;
  const start = startHereItems(list);
  const msg = packingEncouragement(list, start);
  assert.match(msg, /must-haves/);
  assert.doesNotMatch(msg, /\d+ items/, msg);
  const rows = simpleMustPackGroups(list).flatMap(g => g.entries).length;
  const src = readFileSync(new URL("../src/Packing.tsx", import.meta.url), "utf8");
  assert.match(src, /Show all \$\{thingsTotal\} things/);
  assert.ok(rows > 0 && SIMPLE_MUST_PACK_LIMIT === 25);
});

test("v1.20.13: blank day notes are hidden; kid restaurant list drops bars and moves bakeries to treats", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /function DayNotes/);
  assert.match(app, /\+ Add a note/);
  assert.match(app, /!isBarWordName\(e\?\.name\)/);
  assert.match(app, /Coffee shops\{treats\.length \? " & treats" : ""\}/);
  assert.equal(tidyBlurb("The island equivalent of Denny's, though far more popular with the locals. Plate lunches."), "A local family diner that people who live here love. Plate lunches.");
  assert.equal(tidyBlurb("Basic, decent Korean food at a budget price."), "Basic, decent Korean food at a budget price.");
});
