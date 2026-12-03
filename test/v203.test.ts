import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dateWarnings, isCompleteDate } from "../shared/dateWarnings.js";

const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome-stable";
const noChrome = !existsSync(CHROME) && "system Chrome not installed";

test("v1.20.3: the end-before-start hint waits for two complete dates and for End to lose focus", () => {
  const today = "2026-11-17";
  assert.match(dateWarnings("2027-07-10", "2027-07-05", today).order!, /before the start date/);
  // Mid-edit values a native date input can hold: early-year segments, 5+ digit years, impossible days.
  for (const end of ["0002-07-17", "0202-07-17", "202707-07-10", "2027-02-31", "", "2027-07"]) {
    assert.equal(dateWarnings("2027-07-10", end, today).order, undefined, end);
    assert.equal(dateWarnings("2027-07-10", end, today).long, undefined, end);
  }
  assert.equal(dateWarnings("2027-07-10", "2027-07-05", today, { endEditing: true }).order, undefined);
  // The past-date hint is unchanged for a complete start, and ignores a half-typed one.
  assert.match(dateWarnings("2020-01-01", "2020-01-08", today).past!, /in the past/);
  assert.equal(dateWarnings("0002-01-01", "2020-01-08", today).past, undefined);
  assert.ok(isCompleteDate("2027-07-10"));
  assert.ok(!isCompleteDate("202707-07-10") && !isCompleteDate("2027-13-01") && !isCompleteDate("1899-12-31"));
});

async function withApp(fn: (page: any) => Promise<void>, viewport: { width: number; height: number }) {
  const { createServer } = await import("vite");
  const { chromium } = await import("playwright-core");
  const server = await createServer({ root: process.cwd(), logLevel: "silent", server: { port: 0, host: "127.0.0.1", strictPort: false, hmr: false } });
  await server.listen();
  const url = server.resolvedUrls!.local[0];
  const browser = await chromium.launch({ executablePath: CHROME });
  try {
    const page = await browser.newPage({ viewport, locale: "en-US" });
    await page.goto(url, { waitUntil: "load" });
    await page.waitForSelector("[data-testid=who-traveling]", { timeout: 30000 });
    await fn(page);
  } finally {
    await browser.close();
    await server.close();
  }
}

for (const width of [1280, 760]) {
  test(`v1.20.3: Who's traveling is usable for 5 travelers at ${width}px`, { skip: noChrome, timeout: 90000 }, async () => {
    await withApp(async page => {
      await page.getByTestId("step-who").getByLabel("Travelers", { exact: true }).fill("5");
      await page.waitForFunction(() => document.querySelectorAll("[data-testid=who-traveling] .packing-member").length === 5);
      // A plain string, so the test compiler's helpers (e.g. __name) never reach the page.
      const m = await page.evaluate(`(() => {
        const box = el => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
        const fs = document.querySelector("[data-testid=who-traveling]");
        return {
          fieldset: box(fs),
          cards: [...fs.querySelectorAll(".packing-member")].map(c => {
            const labels = [...c.querySelectorAll(":scope > label")];
            return {
              card: box(c),
              name: box(labels[0].querySelector("input")),
              controls: labels.map(l => box(l.querySelector("input,select"))),
              // The label's own words (up to its control), to catch overflow and overlap.
              texts: labels.map(l => { const rg = document.createRange(); rg.setStart(l, 0); rg.setEndBefore(l.querySelector("input,select")); return box(rg); }),
            };
          }),
        };
      })()`) as any;
      const overlap = (a: any, b: any) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
      assert.equal(m.cards.length, 5);
      m.cards.forEach((c: any, i: number) => {
        assert.ok(c.name.w >= 120, `traveler ${i + 1} name input is ${Math.round(c.name.w)}px wide at ${width}px`);
        assert.ok(c.card.r <= m.fieldset.r + 1 && c.card.l >= m.fieldset.l - 1, `traveler ${i + 1} card overflows the fieldset`);
        // Name, type and age stay inside their own card.
        for (const ctl of c.controls) assert.ok(ctl.l >= c.card.l - 1 && ctl.r <= c.card.r + 1 && ctl.t >= c.card.t - 1 && ctl.b <= c.card.b + 1, `traveler ${i + 1} control leaves its card`);
        for (const t of c.texts) {
          assert.ok(t.r <= c.card.r + 1, `traveler ${i + 1} label overflows its card`);
          for (const ctl of c.controls) assert.ok(!overlap(t, ctl), `traveler ${i + 1} label overlaps a field`);
        }
        for (let a = 0; a < c.texts.length; a++) for (let b = a + 1; b < c.texts.length; b++) assert.ok(!overlap(c.texts[a], c.texts[b]), `traveler ${i + 1} labels overlap`);
      });
      for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) assert.ok(!overlap(m.cards[a].card, m.cards[b].card), `traveler cards ${a + 1} and ${b + 1} overlap`);
    }, { width, height: 900 });
  });
}

test("v1.20.3: typing an End date shows the order hint only after the date is complete and the field is left", { skip: noChrome, timeout: 90000 }, async () => {
  await withApp(async page => {
    const start = page.getByTestId("step-when").getByLabel("Start", { exact: true });
    await start.fill("2027-07-10");
    const end = page.getByTestId("end-date");
    await end.click();
    await page.keyboard.press("Home");
    await page.keyboard.type("0705", { delay: 20 });
    await page.keyboard.type("20", { delay: 20 }); // half-typed year
    assert.equal(await page.getByTestId("end-before-start").count(), 0, "no hint mid-edit");
    await page.keyboard.type("2707", { delay: 20 }); // extra digits must not grow the year past 4
    const v = await end.inputValue();
    assert.ok(v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), `End value stays a 4-digit-year date: ${v}`);
    assert.equal(await page.getByTestId("end-before-start").count(), 0, "no hint while End has focus");
    await end.fill("2027-07-05");
    await page.getByTestId("step-who").getByLabel("Travelers", { exact: true }).focus();
    await page.getByTestId("end-before-start").waitFor({ timeout: 5000 });
    await end.fill("2027-07-17");
    await page.getByTestId("step-who").getByLabel("Travelers", { exact: true }).focus();
    assert.equal(await page.getByTestId("end-before-start").count(), 0);
  }, { width: 1280, height: 900 });
});
