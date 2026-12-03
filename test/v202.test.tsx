import test from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { itinerary } from "../server/plan.js";
import { polishBeachDays, varyRestAfternoons, dedupeShortAddOns, placeBeachSafetyNote, ensureYoungChildRest, KIDS_POOL_REST, KIDS_CITY_REST, isBeachSlot } from "../shared/family.js";
import { withKidHint, preferKidMuseums, curatedIndoorBackups } from "../shared/interestVenues.js";
import { filterDinnerList, isPubVenue } from "../shared/junkVenues.js";
import { CASUAL_DINNER_FALLBACK, FAMILY_GENERIC_DINNERS } from "../shared/familyEats.js";
import { BEACH_SAFETY_NOTE } from "../shared/travelAdvice.js";
import { localizeEn } from "../shared/enLocale.js";
import { honoluluLiveInput, londonLiveInput } from "./liveInputs.js";

const namedDinner = (e: string) => (e.match(/(?:Early )?[Dd]inner(?: nearby)?: ([^(]+)/) || [])[1]?.trim();

test("v1.20.2: a named dinner never repeats; generic lines vary and the casual line shows at most once", () => {
  const food = [{ name: "Zippy's", tag: "restaurant" }, { name: "Zippy's Makiki", tag: "restaurant" }, { name: "Helena's Hawaiian Food", tag: "restaurant" }];
  const days = itinerary(honoluluLiveInput() as any, {
    days: Array.from({ length: 8 }, (_, i) => ({ date: `2027-07-0${i + 1}`, tmax: 31, tmin: 24, precipProb: 20, precipMm: 1.2, precipHours: 1, typical: true, summary: "Usually sunny" })),
    source: "typical", stats: { avgHigh: 31, avgLow: 24, rainyDays: 0, snowDays: 0 },
  } as any, [], food as any, [], { domestic: true, travelMode: "flying", destName: "Honolulu", countryCode: "US" });
  const eve = days.map(d => d.evening || "").filter(e => !/plane|Travel home/i.test(e));
  const named = eve.map(namedDinner).filter(Boolean) as string[];
  assert.equal(new Set(named.map(n => n.replace(/ Makiki$/, ""))).size, named.length, eve.join(" | "));
  assert.ok(eve.filter(e => e.includes(CASUAL_DINNER_FALLBACK)).length <= 1, eve.join(" | "));
  const generic = eve.filter(e => FAMILY_GENERIC_DINNERS.includes(e));
  assert.equal(new Set(generic).size, generic.length, eve.join(" | "));
});

test("v1.20.2: pubs are skipped for kids unless described as family-friendly", () => {
  assert.ok(isPubVenue({ name: "The Moon Under Water - JD Wetherspoon" }));
  assert.ok(isPubVenue({ name: "The Red Lion", tag: "pub" }));
  assert.ok(!isPubVenue({ name: "The Red Lion", tag: "pub", description: "Family-friendly pub with a garden" }));
  assert.ok(!isPubVenue({ name: "Koshari Street" }));
  const list = [{ name: "The Moon Under Water - JD Wetherspoon" }, { name: "Koshari Street" }, { name: "The Kings Arms" }];
  assert.deepEqual(filterDinnerList(list as any, { kids: true } as any).map(e => e.name), ["Koshari Street"]);
  assert.equal(filterDinnerList(list as any, {} as any).length, 3);
});

test("v1.20.2: museums get a hint that says what's inside, never '(indoor exhibits)'", () => {
  assert.equal(withKidHint("Tower of London", { type: "castle", description: "Historic castle and museum" }), "Tower of London");
  assert.equal(withKidHint("Mission Houses Museum", { type: "museum" }), "Mission Houses Museum");
  assert.equal(withKidHint("Natural History Museum"), "Natural History Museum (dinosaurs and animals)");
  assert.equal(withKidHint("Pacific Aviation Museum Pearl Harbor"), "Pacific Aviation Museum Pearl Harbor (real planes up close)");
  assert.equal(withKidHint("London Transport Museum"), "London Transport Museum (old buses and trains)");
  assert.doesNotMatch(withKidHint("Hawaii State Art Museum", { type: "museum" }), /indoor exhibits/);
});

test("v1.20.2: one beach per day — a second beach moves to a beach-free day", () => {
  const days = [
    { label: "Day 1 · Arrive", morning: "Travel & check in", afternoon: "Easy walk" },
    { label: "Day 2", morning: "🏄 Kailua Beach", afternoon: "🏖 Waikiki Beach" },
    { label: "Day 3", morning: "Diamond Head hike / crater (a grown-up books ahead)", afternoon: KIDS_POOL_REST },
    { label: "Day 4 · Depart", morning: "Pack & check out", afternoon: "Airport" },
  ];
  polishBeachDays(days, "Honolulu", d => /Arrive|Depart/.test(d.label));
  for (const d of days) assert.ok([d.morning, d.afternoon].filter(isBeachSlot).length <= 1, JSON.stringify(days));
  assert.match(days[2].afternoon, /Waikiki/);
  assert.doesNotMatch(days[1].afternoon, /Waikiki/);
});

test("v1.20.2: rest afternoons vary, and cool cities never get the pool", () => {
  const warm = Array.from({ length: 4 }, () => ({ afternoon: KIDS_POOL_REST }));
  varyRestAfternoons(warm, "Honolulu");
  assert.equal(new Set(warm.map(d => d.afternoon)).size, 4);
  const cool = Array.from({ length: 4 }, () => ({ afternoon: KIDS_CITY_REST }));
  varyRestAfternoons(cool, "London");
  assert.equal(new Set(cool.map(d => d.afternoon)).size, 4);
  assert.ok(!cool.some(d => /pool/i.test(d.afternoon)), JSON.stringify(cool));
  const park = [{ morning: "Magic Kingdom", afternoon: KIDS_POOL_REST }, { morning: "EPCOT", afternoon: KIDS_POOL_REST }, { morning: "Free morning", afternoon: KIDS_POOL_REST }];
  varyRestAfternoons(park, "Orlando");
  assert.ok(park.slice(0, 2).every(d => /pool/i.test(d.afternoon)), JSON.stringify(park));
  const lunch = [{ afternoon: "Long lunch" }];
  varyRestAfternoons(lunch, "Honolulu");
  assert.equal(lunch[0].afternoon, "Long lunch");
});

test("v1.20.2: a short add-on is scheduled once per trip", () => {
  const bus = "Short add-on: Ride the top deck of a red double-decker bus past Big Ben";
  const days = [{ morning: "Tower of London", notes: `with kids · ${bus}` }, { morning: "London Eye", notes: bus }, { morning: "Ride the top deck of a red double-decker bus past Big Ben", notes: "" }];
  dedupeShortAddOns(days);
  const all = days.map(d => d.notes).join(" | ");
  assert.equal((all.match(/double-decker/g) || []).length, 0, all);
  const two = [{ morning: "Tower of London", notes: bus }, { morning: "London Eye", notes: bus }];
  dedupeShortAddOns(two);
  assert.equal((two.map(d => d.notes).join(" | ").match(/double-decker/g) || []).length, 1);
});

test("v1.20.2: the beach-safety line sits on the first beach day, once", () => {
  const days = [
    { label: "Day 2", morning: "Pearl Harbor — USS Arizona Memorial", afternoon: KIDS_POOL_REST, notes: `${BEACH_SAFETY_NOTE} · with kids` },
    { label: "Day 3", morning: "🏄 Kailua Beach", afternoon: "Pool time", notes: "" },
    { label: "Day 4", morning: "🏖 Waikiki Beach", afternoon: "Pool time", notes: BEACH_SAFETY_NOTE },
  ];
  placeBeachSafetyNote(days, BEACH_SAFETY_NOTE);
  assert.doesNotMatch(days[0].notes, /lifeguards/);
  assert.match(days[1].notes, /^Swim only where lifeguards are/);
  assert.equal(days.map(d => d.notes).join(" · ").split(BEACH_SAFETY_NOTE).length - 1, 1);
});

test("v1.20.2: with kids, adult galleries give way to kid museums (London curated list)", () => {
  const names = curatedIndoorBackups("London").map(s => s.name);
  for (const n of ["Natural History Museum", "Science Museum", "SEA LIFE London Aquarium", "London Transport Museum", "Young V&A"]) assert.ok(names.includes(n), n);
  assert.equal(curatedIndoorBackups("London, Ontario, Canada").length, 0);
  const days = [
    { morning: "Victoria and Albert Museum", afternoon: KIDS_CITY_REST, rainyBackup: "If it rains: Tate Modern" },
    { morning: "Tower of London", afternoon: KIDS_CITY_REST, rainyBackup: "If it rains: National Gallery" },
  ];
  preferKidMuseums(days, curatedIndoorBackups("London"));
  const text = JSON.stringify(days);
  assert.doesNotMatch(text, /Tate|National Gallery|Victoria and Albert/);
  assert.match(days[1].morning, /Tower of London/);
  const used = days.flatMap(d => [d.morning, d.rainyBackup]);
  assert.equal(new Set(used).size, used.length);
});

test("v1.20.2: the under-8 rest rule moves a sight to a free morning instead of losing it", () => {
  const days = [
    { label: "Day 2", morning: "Free morning — wander a new neighbourhood", afternoon: "Science Museum", evening: "", notes: "" },
    { label: "Day 3", morning: "Tower of London", afternoon: "London Eye", evening: "", notes: "" },
    { label: "Day 4", morning: "Free morning — wander a new neighbourhood", afternoon: KIDS_CITY_REST, evening: "", notes: "" },
  ];
  ensureYoungChildRest(days, { destination: "London", members: [{ id: "k", name: "Kid", profile: "girl", child: true, age: 5 }] });
  assert.equal(days[0].morning, "Science Museum");
  assert.equal(days[2].morning, "London Eye");
  assert.ok(days.every(d => !/Science Museum|London Eye/.test(d.afternoon)), JSON.stringify(days));
});

test("v1.20.2: Simple-mode packing text is plain and goes through T()", async () => {
  const src = await readFile("src/Packing.tsx", "utf8");
  assert.doesNotMatch(src, /Essentials are first|must-pack items first|Show the must-pack/);
  assert.match(src, /T\("Show fewer"\)/);
  // Kid-wording audit find: the bag-label line showed UK "organising" to US homes (not in the static DOM test's render).
  assert.match(src, /\{T\(travelMode === "driving" \? "Bag labels are just for organising/);
  assert.match(localizeEn("Bag labels are just for organising.", "us"), /organizing/);
  // Render audit find: a lone "1 ×" read like a stray token; quantities show only when more than 1 (as in Start here).
  assert.ok(!/<span className="simple-qty">\{i\.quantity\} ×<\/span><span className="simple-name">/.test(src.replace(/\{i\.quantity > 1 && <span className="simple-qty">\{i\.quantity\} ×<\/span>\}/g, "")));
  assert.match(src, /T\("Check off each thing as it goes in the bag\. The most important things are at the top\."\)/);
});

test("v1.20.2: Generate progress never writes the DOM directly and shows outside the form", async () => {
  const progress = await readFile("src/GenerateProgress.tsx", "utf8");
  assert.doesNotMatch(progress, /textContent|querySelector/);
  const app = await readFile("src/App.tsx", "utf8");
  assert.match(app, /<\/form>\}\n\s*<GenerateProgress \/>/);
  assert.match(app, /setErr\(""\); setHomeErr\(""\); setMatches\(null\);\n\s*beginGenerateProgress\(\);/);
});

test("v1.20.2: ending Generate twice does not notify the store again (no sync re-render during the plan transition)", async () => {
  const { subscribeGenerate, beginGenerateProgress, endGenerateProgress, getGenerateSnapshot } = await import("../src/GenerateProgress.js");
  let calls = 0;
  const off = subscribeGenerate(() => { calls++; });
  endGenerateProgress();
  assert.equal(calls, 0, "idle end must not emit");
  beginGenerateProgress();
  const busy = calls;
  assert.ok(busy >= 1);
  endGenerateProgress();
  const after = calls;
  const snap = getGenerateSnapshot();
  endGenerateProgress();
  assert.equal(calls, after);
  assert.equal(getGenerateSnapshot(), snap);
  off();
});

test("v1.20.2: new UK-canonical wording renders US spelling", () => {
  for (const s of [...FAMILY_GENERIC_DINNERS, "Nap and a slow afternoon at the hotel", "A quiet sit-down in a nearby park"]) {
    assert.doesNotMatch(localizeEn(s, "us"), /favourite|neighbour|colour|centre\b/i, s);
  }
});

function delay(ms: number) { return new Promise(r => setTimeout(r, ms)); }
async function freePort() {
  const s = createServer();
  await new Promise<void>(r => s.listen(0, "127.0.0.1", r));
  const port = (s.address() as any).port;
  await new Promise<void>(r => s.close(() => r()));
  return port;
}
async function generateLive(input: object, label: string) {
  const root = await mkdtemp(join(tmpdir(), `tf-v202-${label}-`));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let child: ChildProcess | undefined;
  let logs = "";
  try {
    child = spawn(process.execPath, ["--import", "tsx", "server/index.ts"], {
      env: { ...process.env, NODE_ENV: "production", PORT: String(port), HOST: "127.0.0.1", TRIPFILL_CACHE_DIR: join(root, "cache"), TRIPFILL_SHARE_DIR: join(root, "shares"), TRIPFILL_DISABLE_AI: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    child.stdout?.on("data", b => { logs += b; });
    child.stderr?.on("data", b => { logs += b; });
    let up = false;
    for (let i = 0; i < 100; i++) {
      if (child.exitCode != null) throw new Error("server exited: " + logs);
      try { if ((await fetch(`${base}/healthz`)).ok) { up = true; break; } } catch {}
      await delay(50);
    }
    if (!up) throw new Error("server did not start: " + logs);
    const r = await fetch(`${base}/api/generate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
    const raw = await r.text();
    assert.equal(r.status, 200, raw.slice(0, 2000));
    return JSON.parse(raw);
  } finally {
    if (child && child.exitCode == null) {
      const done = new Promise<void>(r => child!.once("exit", () => r()));
      child.kill("SIGTERM");
      await Promise.race([done, delay(3000)]);
    }
    await rm(root, { recursive: true, force: true });
  }
}

test("v1.20.2: cold-cache Honolulu — no repeated dinners, one beach a day, varied rest, no '(indoor exhibits)'", { timeout: 240000 }, async () => {
  const plan = await generateLive(honoluluLiveInput(), "honolulu");
  const mid = (plan.itinerary || []).filter((d: any) => !/Arrive|Depart/i.test(d.label || ""));
  const text = JSON.stringify(plan.itinerary);
  const named = mid.map((d: any) => namedDinner(d.evening || "")).filter(Boolean);
  assert.equal(new Set(named).size, named.length, named.join(" | "));
  for (const d of mid) assert.ok([d.morning, ...String(d.afternoon || "").split(/;\s*then\s*|\s*;\s*/)].filter(isBeachSlot).length <= 1, `${d.label}: ${d.morning} / ${d.afternoon}`);
  const rests = mid.map((d: any) => d.afternoon).filter((a: string) => /pool|rest|picnic|nap|sandcastle/i.test(a || ""));
  assert.ok(new Set(rests).size >= Math.min(3, rests.length), rests.join(" | "));
  assert.doesNotMatch(text, /indoor exhibits/);
  const safety = (plan.itinerary || []).filter((d: any) => (d.notes || "").includes(BEACH_SAFETY_NOTE));
  assert.ok(safety.length <= 1);
  if (safety[0]) assert.ok(isBeachSlot(safety[0].morning) || isBeachSlot(safety[0].afternoon), JSON.stringify(safety[0]));
});

test("v1.20.2: cold-cache London — bus once, kid museums, no pub chains, no '(indoor exhibits)'", { timeout: 240000 }, async () => {
  const plan = await generateLive(londonLiveInput(), "london");
  const days = plan.itinerary || [];
  const text = days.map((d: any) => `${d.morning} / ${d.afternoon} / ${d.evening} | ${d.notes || ""} | ${d.rainyBackup || ""}`).join("\n");
  assert.ok((text.match(/double-decker bus past Big Ben/g) || []).length <= 1, text);
  assert.match(text, /Natural History Museum|Science Museum|SEA LIFE|Transport Museum|Young V&A/);
  assert.doesNotMatch(text, /Wetherspoon/);
  assert.doesNotMatch(text, /indoor exhibits/);
  const named = days.map((d: any) => namedDinner(d.evening || "")).filter(Boolean);
  assert.equal(new Set(named).size, named.length, named.join(" | "));
});
