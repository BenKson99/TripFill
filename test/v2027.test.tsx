import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { preferKidMuseums, avoidMorningOnlyRainBackups, allDayRainFallbacks, curatedIndoorBackups, explainPearlOptional, applyKidPlaceHints, PEARL_HARBOR_ALSO, PEARL_HARBOR_MORNING, rainBackupName } from "../shared/interestVenues.js";

const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome-stable";
const noChrome = !existsSync(CHROME) && "system Chrome not installed";
const honolulu = { name: "Honolulu", admin1: "Hawaii", country: "United States" } as any;
const london = { name: "London", admin1: "England", country: "United Kingdom" } as any;
const travel = (d: any) => /Arrive|Depart/.test(d.label || "");
const usable = [
  { name: "USS Missouri", type: "museum", indoor: true }, { name: "USS Bowfin", type: "museum", indoor: true },
  { name: "Pacific Aviation Museum Pearl Harbor", type: "museum", indoor: true },
  { name: "Honolulu Museum of Art", type: "museum", indoor: true }, { name: "Hawaii State Art Museum", type: "museum", indoor: true },
  { name: "ʻIolani Palace", type: "museum" }, { name: "Washington Place", type: "museum" }, { name: "Aliʻiolani Hale", type: "building" },
];
const opts = (dest: any) => [...curatedIndoorBackups(dest), ...usable];
const key = (d: any) => rainBackupName(d.rainyBackup).replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();
const backups = (days: any[]) => days.filter(d => d.rainyBackup).map(key);
const finish = (days: any[], dest = honolulu) => {
  preferKidMuseums(days, opts(dest), travel);
  avoidMorningOnlyRainBackups(days, opts(dest), travel, allDayRainFallbacks(dest));
  applyKidPlaceHints(days, opts(dest));
  explainPearlOptional(days);
  return days;
};

/** The live 1.20.26 day order: Laniakea Day 2, Diamond Head Day 3, Pearl Harbor Day 4, Bishop + ʻIolani Day 5, surf Day 6, Discovery Center Day 7. */
const liveShape = () => [
  { label: "Day 1 · Thu, Jul 1 · Arrive", morning: "Travel & check in", afternoon: "Easy walk around your neighbourhood", evening: "Dinner nearby" },
  { label: "Day 2 · Fri, Jul 2", morning: "🏖 Laniakea Beach on the North Shore", afternoon: "Hotel pool or a quiet rest at the hotel", evening: "Family luau", rainyBackup: "If it rains: Royal Hawaiian Center" },
  { label: "Day 3 · Sat, Jul 3", morning: "Diamond Head crater hike", afternoon: "Waikiki Aquarium", evening: "Early dinner", rainyBackup: "If it rains: USS Missouri" },
  { label: "Day 4 · Sun, Jul 4", morning: PEARL_HARBOR_MORNING, afternoon: "Pool time", evening: "Casual family dinner", notes: PEARL_HARBOR_ALSO, rainyBackup: "If it rains: Pacific Aviation Museum Pearl Harbor" },
  { label: "Day 5 · Mon, Jul 5", morning: "Bishop Museum", afternoon: "ʻIolani Palace", evening: "Dinner", rainyBackup: "If it rains: USS Bowfin" },
  { label: "Day 6 · Tue, Jul 6", morning: "Beginner surf lesson at Waikiki", afternoon: "Washington Place", evening: "Picnic", rainyBackup: "If it rains: Honolulu Museum of Art" },
  { label: "Day 7 · Wed, Jul 7", morning: "Hawaii Children's Discovery Center", afternoon: "Aliʻiolani Hale", evening: "Kids' choice dinner", rainyBackup: "If it rains: Hawaii State Art Museum" },
  { label: "Day 8 · Thu, Jul 8 · Depart", morning: "Pack & check out", afternoon: "Last souvenir/coffee stop, then head to the airport", evening: "Travel home" },
];

test("v1.20.27: live Honolulu day order keeps one rain backup per day (no Royal Hawaiian Center or USS Missouri twice)", () => {
  const days = finish(liveShape());
  const b = backups(days);
  assert.equal(new Set(b).size, b.length, b.join(" | "));
  // The unused galleries are used instead of repeating another day's backup.
  assert.ok(b.includes("honolulu museum of art") && b.includes("hawaii state art museum"), b.join(" | "));
  assert.equal(b.filter(x => x === "royal hawaiian center").length, 1);
  assert.equal(b.filter(x => x === "uss missouri").length, 1);
});

test("v1.20.27: Pearl Harbor note days match the only days with the Missouri and Bowfin as rain ideas", () => {
  for (const days of [finish(liveShape()), finish(liveShape().reverse().map((d, i, a) => ({ ...d })).reverse())]) {
    const note = days.find(d => (d.notes || "").startsWith("Optional:"))!.notes!;
    const dayOf = (re: RegExp) => days.filter(d => re.test(d.rainyBackup || "")).map(d => `Day ${d.label.match(/Day (\d+)/)![1]}`);
    const mo = dayOf(/USS Missouri/), bo = dayOf(/USS Bowfin/);
    assert.equal(mo.length, 1); assert.equal(bo.length, 1);
    assert.match(note, new RegExp(`rain ideas on ${mo[0]} and ${bo[0]}\\.`), note);
  }
});

test("v1.20.27: uniqueness holds for other day orders too (Pearl Harbor first, galleries early)", () => {
  const base = liveShape();
  const mid = base.slice(1, 7);
  // Rotate the middle days (and their backups) so the galleries land early and the kid places late.
  const orders = [[3, 4, 5, 0, 1, 2], [5, 4, 3, 2, 1, 0], [2, 0, 5, 1, 4, 3]];
  for (const order of orders) {
    const days = [base[0], ...order.map((k, i) => ({ ...mid[k], label: `Day ${i + 2}` })), base[7]].map(d => ({ ...d }));
    finish(days);
    const b = backups(days);
    assert.equal(new Set(b).size, b.length, `${order}: ${b.join(" | ")}`);
  }
});

test("v1.20.27: a repeat with no kid place left takes an unused indoor place, never another day's", () => {
  const days: any[] = [
    { label: "Day 2", morning: "Bishop Museum", afternoon: "Pool", rainyBackup: "If it rains: USS Missouri" },
    { label: "Day 3", morning: "Beach", afternoon: "Pool", rainyBackup: "If it rains: USS Missouri" },
  ];
  preferKidMuseums(days, [{ name: "USS Missouri", indoor: true }, { name: "Honolulu Museum of Art", type: "museum", indoor: true }], travel);
  assert.deepEqual(backups(days), ["uss missouri", "honolulu museum of art"]);
});

test("v1.20.27: morning-only rain ideas still move off a morning-outing day (1.20.24)", () => {
  const days: any[] = [
    { label: "Day 2", morning: PEARL_HARBOR_MORNING, afternoon: "Pool time", rainyBackup: "If it rains: Hawaii Children's Discovery Center" },
    { label: "Day 3", morning: "Beach", afternoon: "Pool", rainyBackup: "If it rains: USS Missouri" },
  ];
  finish(days);
  assert.ok(!/Discovery Center/.test(days[0].rainyBackup), days[0].rainyBackup);
  const b = backups(days);
  assert.equal(new Set(b).size, b.length);
});

test("v1.20.27: London kid museum backups are unchanged", () => {
  const days: any[] = [
    { label: "Day 3", morning: "Warner Bros. Studio Tour London", afternoon: "Quiet rest", rainyBackup: "If it rains: London Transport Museum" },
    { label: "Day 4", morning: "Tower of London", afternoon: "Park", rainyBackup: "If it rains: Natural History Museum" },
    { label: "Day 5", morning: "Windsor Castle", afternoon: "Nap", rainyBackup: "If it rains: Science Museum" },
    { label: "Day 6", morning: "London Museum", afternoon: "Indoor rest", rainyBackup: "Rain likely — try Young V&A" },
    { label: "Day 7", morning: "London Eye", afternoon: "Quiet rest", rainyBackup: "If it rains: SEA LIFE London Aquarium" },
  ];
  preferKidMuseums(days, curatedIndoorBackups(london), travel);
  assert.deepEqual(backups(days), ["london transport museum", "natural history museum", "science museum", "young v&a", "sea life london aquarium"]);
  // A gallery still gives way to a free kid museum.
  const g: any[] = [{ label: "Day 3", morning: "Tower of London", afternoon: "Park", rainyBackup: "If it rains: National Gallery" }];
  preferKidMuseums(g, curatedIndoorBackups(london), travel);
  assert.equal(key(g[0]), "natural history museum");
});

test("v1.20.27: the picker only unticks chips that the Interests text ticked", () => {
  const src = readFileSync(new URL("../src/Activities.tsx", import.meta.url), "utf8");
  assert.match(src, /detectedRef/);
  assert.ok(!/selected\.filter\(id => manualRef\.current\.has\(id\) \|\| detected\.includes\(id\)\)/.test(src), "old drop-everything-not-typed rule is gone");
});

test("v1.20.27: version is 1.20.27 everywhere", () => {
  const v = "1.20.27";
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, v);
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(lock.version, v); assert.equal(lock.packages[""].version, v);
  assert.match(readFileSync("public/sw.js", "utf8"), /tripfill-v1\.20\.27/);
  assert.match(readFileSync("server/fetchy.ts", "utf8"), /TripFill\/1\.20\.27/);
});

// ---- Browser: fill the five persona interests, Generate (mocked), reload twice, check the plan and Edit ----
test("v1.20.27: Beach & swimming and the other four interests survive Generate, two reloads, the Packing tab and Edit", { skip: noChrome, timeout: 180000 }, async () => {
  const saved = JSON.parse(readFileSync(new URL("./orlando-family-saved.json", import.meta.url), "utf8"));
  const { createServer } = await import("vite");
  const { chromium } = await import("playwright-core");
  const server = await createServer({ root: process.cwd(), logLevel: "silent", server: { port: 0, host: "127.0.0.1", strictPort: false, hmr: false } });
  await server.listen();
  const url = server.resolvedUrls!.local[0];
  const browser = await chromium.launch({ executablePath: CHROME });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "en-US" });
    await ctx.addInitScript(`(() => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("tripfill:v1", ${JSON.stringify(JSON.stringify(saved))}); sessionStorage.setItem("seeded", "1"); } })()`);
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e: any) => errors.push(String(e)));
    page.on("dialog", (d: any) => void d.dismiss());
    let posted: any = null;
    await page.route("**/api/generate", async (route: any) => {
      posted = JSON.parse(route.request().postData() || "{}");
      const plan = structuredClone(saved.plan);
      plan.input = { ...plan.input, ...posted };
      plan.generatedAt = new Date().toISOString();
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(plan) });
    });
    await page.goto(url, { waitUntil: "load" });
    await page.getByTestId("edit-trip").click();
    const picker = page.getByTestId("activity-picker");
    // Start clean: untick every chip, clear the text.
    for (const box of await picker.locator("input[data-activity]:checked").all()) await box.uncheck();
    await picker.locator('input[data-activity="beach"]').check();
    await page.getByTestId("activity-interests").fill("volcano, turtles, surfing lessons, luau, ");
    const want = "5 selected · Beach & swimming, Surfing, volcano, turtles, luau";
    assert.equal((await page.getByTestId("activity-selected").innerText()).trim(), want);
    await page.locator("form button[type=submit]").first().click();
    await page.waitForFunction(() => /Beach & swimming/.test(document.getElementById("trip-summary")?.innerText || ""), null, { timeout: 30000 });
    assert.deepEqual([...posted.activities].sort(), ["beach", "surf"]);
    const subtitle = async () => (await page.locator("#trip-summary").innerText());
    assert.match(await subtitle(), /volcano, turtles, surfing lessons, luau · 🏖 Beach & swimming · 🏄 Surfing/);
    for (let i = 0; i < 2; i++) {
      await page.waitForTimeout(800); // let the deferred save land
      await page.reload({ waitUntil: "load" });
      await page.waitForSelector("#trip-summary", { timeout: 30000 });
      // Visiting Packing mounts the Settings activity picker, which used to drop hand-picked chips.
      await page.locator("#tab-pack").click();
      await page.waitForTimeout(500);
      await page.locator("#tab-plan").click();
      await page.waitForTimeout(300);
      assert.match(await subtitle(), /luau · 🏖 Beach & swimming · 🏄 Surfing/, `reload ${i + 1}`);
    }
    await page.getByTestId("edit-trip").click();
    assert.equal((await page.getByTestId("activity-selected").innerText()).trim(), want);
    assert.ok(await picker.locator('input[data-activity="beach"]').isChecked());
    assert.ok(await picker.locator('input[data-activity="surf"]').isChecked());
    // Typed chips still follow the text: removing "surfing lessons" unticks Surfing, Beach stays (picked by hand).
    await page.getByTestId("activity-interests").fill("volcano, turtles, luau, ");
    assert.equal((await page.getByTestId("activity-selected").innerText()).trim(), "4 selected · Beach & swimming, volcano, turtles, luau");
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("tripfill:v1") || "{}"));
    assert.ok(stored.plan.input.activities.includes("beach"), JSON.stringify(stored.plan.input.activities));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await server.close();
  }
});
