import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { fixture } from "./fixtures.js";
import { syncActivityInput } from "../shared/activities.js";
import { packingItems, packingProgress, suggestPacking, simpleThingsCount, simpleMustPackGroups, fullListCountNote } from "../shared/packing.js";
import { PackingWorkspace } from "../src/Packing.js";
import { highlightDescRows } from "../shared/dayPolish.js";
import { groupBranches } from "../shared/familyPlaces.js";
import { daysWithoutPins, pinsFor } from "../src/MapView.js";

const family = [
  { id: "traveler-1", name: "Mom", profile: "woman" as const },
  { id: "traveler-2", name: "Dad", profile: "man" as const },
  { id: "traveler-3", name: "Girl", profile: "girl" as const, child: true, age: 10 },
  { id: "traveler-4", name: "Boy", profile: "boy" as const, child: true, age: 8 },
  { id: "traveler-5", name: "Grandma", profile: "grandparent" as const },
];
const beachSurf = () => {
  const p: any = fixture();
  p.input = syncActivityInput({ ...p.input, travelers: 5, interests: "volcano, turtles, surfing lessons, luau, beach", activities: ["beach", "surf"] });
  p.packing = suggestPacking(p, { laundryEvery: null, luggage: "all", members: family } as any);
  return p;
};

test("v1.20.14: a beach + surfing trip lists swimwear once per person", () => {
  const p = beachSurf();
  const items = packingItems(p.packing);
  for (const m of family) {
    const swim = items.filter(i => i.owner === m.id && /swimwear/i.test(i.item) && !/water park|spa|hot spring/i.test(i.item));
    assert.equal(swim.length, 1, `${m.name}: ${swim.map(i => i.item).join(" | ")}`);
    assert.equal(swim[0].item, "Swimwear & rash guard");
    assert.equal(swim[0].quantity, 2);
  }
  // Beach only still packs plain swimwear.
  const q: any = fixture();
  q.input = syncActivityInput({ ...q.input, travelers: 5, activities: ["beach"] });
  q.packing = suggestPacking(q, { laundryEvery: null, luggage: "all", members: family } as any);
  assert.ok(packingItems(q.packing).some(i => i.item === "Swimwear" && i.owner === "traveler-1"));
});

test("v1.20.14: the full packing list explains its per-person total next to Simple mode's count", () => {
  const p = beachSurf();
  const total = packingProgress(packingItems(p.packing)).total, things = simpleThingsCount(p.packing);
  assert.equal(things, simpleMustPackGroups(p.packing).flatMap(g => g.entries).length);
  assert.ok(total > things, `${total} vs ${things}`);
  const html = renderToStaticMarkup(<PackingWorkspace plan={p} readOnly={false} simple={false} onChange={() => {}} T={s => s} />);
  assert.match(html, new RegExp(`data-testid="full-packed-count">0 of ${total} packed`));
  assert.match(html, new RegExp(`data-testid="full-count-note">This full list counts each person&#x27;s things one by one \\(5 toothbrushes count as 5\\)\\. Simple mode puts the same things together, so it shows ${things} things\\.`));
  assert.equal(fullListCountNote(10, 10), "", "one traveler: nothing to explain");
  assert.equal(fullListCountNote(0, 0), "");
});

test("v1.20.14: Who gets its own full-width row in the form; Where and When share the first row", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const tail = css.slice(css.indexOf("/* v1.20.14: Where and When"));
  assert.match(tail, /\.form>\.form-step\[data-testid=step-where\],\.form>\.form-step\[data-testid=step-when\]\{grid-column:span 2\}/);
  assert.match(tail, /\.form>\.form-step\.who-step\{grid-column:1\/-1\}/);
});

test("v1.20.14: highlight blurbs fit their text, with a hint instead of a blank box", () => {
  assert.equal(highlightDescRows("A teacher helps you stand up on a surfboard."), 1);
  assert.equal(highlightDescRows(""), 1);
  assert.equal(highlightDescRows("x".repeat(130)), 3);
  assert.equal(highlightDescRows("x".repeat(2000)), 6);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /rows=\{highlightDescRows\(value\)\}/);
  assert.match(app, /Tap to write about this place/);
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.match(css, /field-sizing:content/);
});

test("v1.20.14: chain branches show as one restaurant card with a branch count", () => {
  const list = [{ name: "Zippy's" }, { name: "Bangkok Chef Nuuana" }, { name: "Zippy's Nimitz" }, { name: "Zippy's Makiki" }, { name: "Eastern Paradise Restaurant" }, { name: "Zippy's Dillingham" }, { name: "Helena's Hawaiian Food" }];
  const g = groupBranches(list);
  assert.deepEqual(g.list.map(e => e.name), ["Zippy's", "Bangkok Chef Nuuana", "Eastern Paradise Restaurant", "Helena's Hawaiian Food"]);
  assert.equal(g.branches.get(list[0]), 4);
  assert.equal(g.branches.get(list[1]), undefined);
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  // v1.20.23: kid-plain wording ("There are a few places with this name. Go to the one closest to you.").
  assert.match(app, /sameNamePlacesLine\(branchesOf\(f\)\)/);
});

test("v1.20.14: map pins match days like the highlight cards, and says which days have no pin", () => {
  const itin = [
    { label: "Day 1 · Thu, Jul 1 · Arrive", morning: "Travel & check in" },
    { label: "Day 2 · Fri, Jul 2", morning: "Pearl Harbor — USS Arizona Memorial boat ride" },
    { label: "Day 3 · Sat, Jul 3", morning: "🏖 Kailua Beach" },
    { label: "Day 4 · Sun, Jul 4", morning: "Hanauma Bay Nature Preserve snorkel" },
    { label: "Day 5 · Mon, Jul 5 · Depart", morning: "Pack & check out" },
  ];
  const pins = pinsFor([
    { name: "USS Arizona Memorial", lat: 21.36, lon: -157.95 },
    { name: "Hanauma Bay Nature Preserve (calm snorkeling — a grown-up books ahead)", lat: 21.27, lon: -157.69 },
    { name: "Kailua Beach" },
  ], itin);
  assert.deepEqual(pins.map(p => p.day), [1, 3], "a card name with a (…) note still pins its day; no coords, no pin");
  assert.deepEqual(daysWithoutPins(pins, itin), ["Day 3"]);
  assert.deepEqual(daysWithoutPins([], [{ label: "Day 1 · Sat, Jul 10 · Fly" }, { label: "Day 2 · Sun, Jul 11 · Arrive" }, { label: "Day 3 · Mon, Jul 12" }]), ["Day 3"], "flight days are not listed");
});
