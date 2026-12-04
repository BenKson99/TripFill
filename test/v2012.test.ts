import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RAIN_TUCK_SUMMARY } from "../shared/precip.js";
import { SENIOR_PACE_NOTE, SENIOR_PACE_TIP, planTipText, tripAdviceNotes } from "../shared/travelAdvice.js";
import { beachCardIcon, tidyBlurb } from "../shared/dayPolish.js";
import { luauIsDinner } from "../shared/family.js";
import { FAMILY_GENERIC_DINNERS, CASUAL_DINNER_FALLBACK } from "../shared/familyEats.js";

test("v1.20.12: Local highlights beach cards get the same 🏖 as the day lines", () => {
  for (const n of ["Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)", "Waikiki Beach", "Ewa Plantation Beach", "Fort Kamehameha Beach", "Hickam Harbor Beach", "Ala Moana Beach Park", "Playa Langosta"]) {
    assert.equal(beachCardIcon(n), "🏖", n);
  }
  for (const n of ["🏖 Kailua Beach", "Hanauma Bay Nature Preserve", "Beginner surf lesson at Waikiki (a grown-up books a family lesson)", "Diamond Head", "Long Beach Museum", "Bishop Museum"]) {
    assert.equal(beachCardIcon(n), "", n);
  }
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /beachCardIcon\(h\.name\) \? <span className="hl-title"><span className="hl-icon"/);
});

test("v1.20.12: the closed rainy-day line is plain and easy to spot", () => {
  assert.match(RAIN_TUCK_SUMMARY, /only if it rains/i);
  assert.doesNotMatch(RAIN_TUCK_SUMMARY, /\(tap to see\)/);
  assert.match(RAIN_TUCK_SUMMARY, /tap here for an indoor idea/);
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const rule = css.match(/\.rain-tuck > summary\{([^}]*)\}/)?.[1] || "";
  assert.match(rule, /color:var\(--ink\)/, "not muted grey");
  assert.match(rule, /font-size:\.95rem/);
  assert.match(rule, /font-weight:600/);
  assert.match(rule, /background:var\(--sun-soft\)/);
});

test("v1.20.12: the plan-level pace tip doesn't say 'today' with no day; day notes still do", () => {
  assert.doesNotMatch(SENIOR_PACE_TIP, /today/i);
  assert.match(SENIOR_PACE_NOTE, /today/);
  assert.equal(planTipText(SENIOR_PACE_NOTE), `${SENIOR_PACE_TIP}.`, "old saved plans are fixed on screen (v1.20.21: tips end with a period)");
  assert.equal(planTipText("Bring your usual medicines (grown-up reminder)"), "Bring your usual medicines (grown-up reminder).");
  const notes = tripAdviceNotes({ input: { members: [{ profile: "senior", age: 70 }, { profile: "child", age: 8 }] }, place: { name: "Honolulu", countryCode: "US" }, homeCC: "US" });
  assert.ok(notes.includes(SENIOR_PACE_TIP), notes.join(" | "));
  assert.ok(!notes.some(n => /easy pace today/.test(n)));
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /T\(planTipText\(n\)\)/);
});

test("v1.20.12: highlight 'Source:' sits on its own line, so '…good if it rains' never runs into it", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  // v1.20.23: the line is built in a small helper ("Source: …" or "More about this place"), still its own block.
  assert.match(app, /className="muted hl-source"[^>]*>(?:Source:|\{\(\(\) => \{ const lab = kidSourceLabel)/);
  assert.match(app, /<>Source: \{link\}/);
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.hl-source\{display:block/);
});

test("v1.20.12: 'among Honolulu resident's' reads 'among Honolulu residents'", () => {
  const raw = "A very well known Mediterranean and Greek food spot among Honolulu resident's, this is a charming place, with most of its tables outside a small lanai. It is…";
  assert.equal(tidyBlurb(raw), "A very well known Mediterranean and Greek food spot among Honolulu residents, this is a charming place, with most of its tables outside a small lanai. It is…");
  assert.equal(tidyBlurb("The chef's favourite; Ben's Diner"), "The chef's favourite; Ben's Diner", "real possessives stay");
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /tidyBlurb\(f\.description\)/);
});

test("v1.20.12: a named dinner pushed out by the luau moves to a later vague dinner night", () => {
  const days = [
    { evening: "Dinner nearby: Zippy's (local diner — plate lunches, chili and noodles)" },
    { evening: "Family luau (a grown-up books ahead); Early dinner: Bangkok Chef Nuuana (Thai food)" },
    { evening: CASUAL_DINNER_FALLBACK },
    { evening: FAMILY_GENERIC_DINNERS[1] },
    { evening: "Travel home" },
  ];
  luauIsDinner(days);
  assert.equal(days[1].evening, "Family luau (a grown-up books ahead) — dinner and a show");
  assert.equal(days[2].evening, CASUAL_DINNER_FALLBACK, "the one allowed casual line stays");
  assert.equal(days[3].evening, "Early dinner: Bangkok Chef Nuuana (Thai food)");
  assert.equal(days[4].evening, "Travel home");
});

test("v1.20.12: generic dinner lines say what to eat and who picks", () => {
  assert.ok(!FAMILY_GENERIC_DINNERS.includes("Food trucks or a food court near your stay"));
  assert.ok(!FAMILY_GENERIC_DINNERS.includes("Dinner at the local market or food hall"));
  assert.ok(FAMILY_GENERIC_DINNERS.includes("Kids' choice dinner — pick noodles, tacos or pizza, and a grown-up finds a spot nearby"));
  assert.equal(new Set(FAMILY_GENERIC_DINNERS).size, FAMILY_GENERIC_DINNERS.length);
});
