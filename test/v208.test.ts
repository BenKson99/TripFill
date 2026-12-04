import test from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { honoluluLiveInput } from "./liveInputs.js";
import { formatDayWeather, wetDaysSummary, backupSlotLabel, dayHeadingWeather, passingShowersLine, rainSwitchHint } from "../shared/precip.js";

const shower = (date: string) => ({ date, tmax: 28.7, tmin: 22.5, precipMm: 1.2, precipHours: 1, precipProb: 45, typical: true, passingShowers: true, summary: "Usually sunny", code: null });
const rainy = (date: string) => ({ date, tmax: 18, tmin: 11, precipMm: 9, precipHours: 6, precipProb: 75, typical: true, summary: "", code: null });

test("v1.20.8: zero rainy days — day lines, header tile and showers line agree", () => {
  const days = ["2027-07-01", "2027-07-02", "2027-07-03"].map(shower);
  for (const d of days) {
    assert.doesNotMatch(formatDayWeather(d), /shower|rain/i, formatDayWeather(d));
    assert.match(formatDayWeather(d), /^Usually sunny/);
  }
  assert.equal(wetDaysSummary(days).label, "No rainy days expected");
  assert.match(passingShowersLine(days), /quick shower passes, then it's sunny again — no need to change plans/);
  assert.equal(passingShowersLine([rainy("2027-07-01"), ...days]), "", "no 'no need to change plans' line when a day is really rainy");
  assert.equal(passingShowersLine([{ tmax: 30, tmin: 22, precipMm: 0, precipProb: 0, typical: true }]), "");
  // Plans saved by ≤1.20.7 still carry the old phrase in the day heading.
  const old = "Weather guess from past years (real forecast shows ~2 weeks before) · Usually sunny · {tr:22:28.6} · quick showers are common but short";
  // v1.20.24: Day 1 says the short "Weather guess" too (the Weather section explains it in full).
  assert.equal(dayHeadingWeather(old, true), "Weather guess · Usually sunny · {tr:22:28.6}");
  assert.equal(dayHeadingWeather(old, false), "Weather guess · Usually sunny · {tr:22:28.6}");
});

test("v1.20.8: rain backups on a no-rain trip are labelled 'just in case'; rainy trips keep '☔ backup'", () => {
  assert.equal(backupSlotLabel("none", true), "☂️ just in case");
  assert.equal(backupSlotLabel("none", false), "☔ backup");
  assert.equal(backupSlotLabel("rain", false), "☔ backup");
  assert.equal(backupSlotLabel("snow", true), "❄️ snow");
  assert.match(rainSwitchHint("If it rains: Bishop Museum", true), /Only if it's raining/);
});

test("v1.20.8: no rain poncho or umbrella on a warm trip with only passing showers; a really rainy warm trip keeps the poncho", async () => {
  const { fixture } = await import("./fixtures.js");
  const { packingItems, suggestPacking } = await import("../shared/packing.js");
  const { stats } = await import("../server/weather.js");
  const mk = (days: any[]) => {
    const p: any = fixture();
    p.input = { ...p.input, destination: "Honolulu", start: days[0].date, end: days[days.length - 1].date };
    p.place = { name: "Honolulu", country: "United States", countryCode: "US", lat: 21.3, lon: -157.85 };
    p.weather = { source: "typical", note: "", days, stats: stats(days as any) };
    return packingItems(suggestPacking(p)).map((i: any) => i.item).join("\n");
  };
  const dry = ["2027-07-01", "2027-07-02", "2027-07-03", "2027-07-04"].map(shower).map(d => ({ ...d, tmax: 29.5 }));
  const items = mk(dry);
  assert.doesNotMatch(items, /poncho|umbrella|waterproof shell/i, items);
  const wet = dry.map((d, i) => i === 1 ? { ...d, passingShowers: false, precipMm: 12, precipHours: 8, precipProb: 70 } : d);
  assert.match(mk(wet), /Light rain poncho/);
});

test("v1.20.8: Honolulu highlights say why they're fun; office towers and closed museums are hidden for kids", async () => {
  const { highlightReason } = await import("../shared/familyPlaces.js");
  const { isDullBuildingForKids, funHighlightHint } = await import("../shared/funHints.js");
  const { isKnownClosedSight } = await import("../shared/junkVenues.js");
  const { kidPlaceHint } = await import("../shared/interestVenues.js");
  assert.match(highlightReason({ name: "Aliiolani Hale", type: "palace", description: "Aliʻiōlani Hale is a building located in downtown Honolulu" }, true), /King Kamehameha statue/);
  // v1.20.26: the card's blurb already says "Art made by Hawaii artists", so the card tag no longer repeats it; the hint stays for rain lines.
  assert.match(funHighlightHint({ name: "Hawaii State Art Museum", type: "art museum" }) || "", /free art made by Hawaii artists/i);
  assert.doesNotMatch(highlightReason({ name: "Hawaii State Art Museum", type: "art museum", description: "building in Honolulu, Hawaii, United States" }, true), /art made by Hawaii artists/i);
  assert.match(highlightReason({ name: "ʻIolani Palace", type: "palace" }, true), /kings and queens/);
  assert.match(highlightReason({ name: "Honolulu Museum of Art", type: "art museum, nonprofit organization" }, true), /art from all over the world/i);
  assert.equal(funHighlightHint({ name: "Some Castle", type: "castle" }), "a real castle to explore");
  assert.ok(isDullBuildingForKids({ name: "First Hawaiian Center", type: "tower block, skyscraper", description: "First Hawaiian Center is the third-tallest building in the U.S. state of Hawaii" }));
  assert.ok(!isDullBuildingForKids({ name: "Empire State Building", type: "skyscraper, office building" }), "towers with a viewing deck stay");
  assert.ok(!isDullBuildingForKids({ name: "Aliiolani Hale", type: "palace" }));
  assert.ok(!isDullBuildingForKids({ name: "Waikiki Aquarium", type: "aquarium" }));
  assert.ok(isKnownClosedSight("The Contemporary Museum, Honolulu"));
  assert.ok(!isKnownClosedSight("Honolulu Museum of Art"));
  assert.equal(kidPlaceHint("ʻIolani Palace"), "where Hawaii's kings and queens lived");
  assert.equal(kidPlaceHint("Aliiolani Hale"), "the gold King Kamehameha statue stands out front");
});

test("v1.20.8: kid trips swap a library, art museum or closed museum rain backup for a place kids want", async () => {
  const { preferKidMuseums, curatedIndoorBackups, isIndoorishBackup } = await import("../shared/interestVenues.js");
  const curated = curatedIndoorBackups("Honolulu, Hawaii, United States");
  assert.deepEqual(curated.map(c => c.name), ["Bishop Museum", "Waikiki Aquarium", "Hawaii Children's Discovery Center", "Royal Hawaiian Center"]);
  assert.ok(!isIndoorishBackup({ name: "The Contemporary Museum, Honolulu", type: "art museum", indoor: true }));
  const days = [
    { morning: "Kailua Beach", afternoon: "Pool time", rainyBackup: "If it rains: Hawaii State Art Museum" },
    { morning: "Ala Moana Beach", afternoon: "Nap", rainyBackup: "If it rains: Mission Houses Museum" },
    { morning: "Laniakea Beach", afternoon: "Picnic", rainyBackup: "If it rains: Hawaii State Library" },
    { morning: "Diamond Head", afternoon: "Honolulu Museum of Art", rainyBackup: "If it rains: The Contemporary Museum, Honolulu" },
    { morning: "Surf lesson", afternoon: "Pool", rainyBackup: "If it rains: John Young Museum of Art" },
  ];
  preferKidMuseums(days, [...curated, { name: "ʻIolani Palace", type: "palace" }, { name: "Hawaii State Library", type: "library" }]);
  const text = JSON.stringify(days);
  assert.doesNotMatch(text, /State Library|Contemporary Museum|Mission Houses|State Art Museum/, text);
  assert.equal(days[3].afternoon, "Bishop Museum", "a real kid museum replaces the art museum in a day slot first");
  for (const d of days) assert.match(d.rainyBackup!, /^If it rains: /);
  for (let i = 1; i < days.length; i++) assert.notEqual(days[i].rainyBackup, days[i - 1].rainyBackup, "no same backup two days running");
  // v1.20.27: once every kid place is used, a unique art museum stays instead of repeating another day's backup.
  assert.equal(new Set(days.map(d => d.rainyBackup)).size, days.length, text);
  assert.equal(days[4].rainyBackup, "If it rains: John Young Museum of Art");
});

test("v1.20.8: pace reads in plain words in the form and the plan summary (no 'Mix pace')", async () => {
  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /How busy should days be\?/);
  assert.match(app, /Mix: "Some busy days, some easy days"/);
  assert.doesNotMatch(app, /plan\.input\.style\}? pace/);
  assert.match(app, /passingShowersLine\(plan\.weather\.days\)/);
  assert.match(app, /dayHeadingWeather\(d\.weather, i === 0[,)]/);
});

async function freePort() {
  const s = createServer();
  await new Promise<void>(r => s.listen(0, "127.0.0.1", r));
  const port = (s.address() as any).port;
  await new Promise<void>(r => s.close(() => r()));
  return port;
}
async function generateLive(input: object, label: string) {
  const root = await mkdtemp(join(tmpdir(), `tf-v208-${label}-`));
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


test("v1.20.8: cold-cache Honolulu — no 'quick showers' day lines, no rain gear, kid rain backups", { timeout: 240000 }, async () => {
  const plan = await generateLive(honoluluLiveInput(), "honolulu");
  assert.equal(plan.weather.stats.rainyDays, 0);
  const days = plan.itinerary || [];
  for (const d of days) assert.doesNotMatch(d.weather || "", /quick showers/i, d.label);
  const backups = days.map((d: any) => d.rainyBackup || "").join("\n");
  assert.doesNotMatch(backups, /State Library|Contemporary Museum|John Young/i, backups);
  assert.match(backups, /Bishop Museum|Waikiki Aquarium|Children's Discovery|Aviation Museum/);
  const items = JSON.stringify(plan.packing);
  assert.doesNotMatch(items, /Light rain poncho|Compact umbrella/);
  assert.doesNotMatch(JSON.stringify(days), /Contemporary Museum/);
});
