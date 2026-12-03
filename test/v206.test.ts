import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CLEAR_TRIP_TEXT } from "../src/ConfirmDialog.js";
import { localizeEn } from "../shared/enLocale.js";

const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome-stable";
const noChrome = !existsSync(CHROME) && "system Chrome not installed";
const saved = readFileSync(new URL("./orlando-family-saved.json", import.meta.url), "utf8");
const manchester = JSON.stringify({ id: 2643123, name: "Manchester", admin1: "England", country: "United Kingdom", countryCode: "GB", latitude: 53.48, longitude: -2.24, timezone: "Europe/London" });

test("v1.20.6: Clear never calls a native confirm(); it opens the in-app dialog", () => {
  const app = readFileSync("src/App.tsx", "utf8");
  const btn = app.match(/<button[^>]*data-testid="clear-trip"[^]*?>Clear<\/button>/)?.[0] || "";
  assert.ok(btn, "Clear button found");
  assert.ok(!/confirm\(/.test(btn), btn);
  assert.match(btn, /setAskClear\(true\)/);
  assert.match(app, /<ConfirmDialog open=\{askClear\}[^\n]*onConfirm=\{clearTrip\}/);
  assert.ok(!/confirm\("Clear/.test(app));
});

test("v1.20.6: Clear prompt wording is kid-plain and spelled for the reader's home", () => {
  assert.equal(CLEAR_TRIP_TEXT.title, "Start a new trip?");
  assert.match(CLEAR_TRIP_TEXT.body, /home city and settings stay/);
  assert.match(localizeEn(CLEAR_TRIP_TEXT.body, "us"), /your travelers/);
  assert.match(localizeEn(CLEAR_TRIP_TEXT.body, "uk"), /your travellers/);
  for (const s of Object.values(CLEAR_TRIP_TEXT)) {
    // Short sentences, no grown-up/app jargon.
    for (const sentence of s.split(/(?<=[.?!])\s+/)) assert.ok(sentence.split(" ").length <= 18, sentence);
    assert.ok(!/snapshot|reset|state|form|data/i.test(s), s);
  }
});

async function withSavedApp(fn: (page: any) => Promise<void>, opts: { home?: boolean } = {}) {
  const { createServer } = await import("vite");
  const { chromium } = await import("playwright-core");
  const server = await createServer({ root: process.cwd(), logLevel: "silent", server: { port: 0, host: "127.0.0.1", strictPort: false, hmr: false } });
  await server.listen();
  const url = server.resolvedUrls!.local[0];
  const browser = await chromium.launch({ executablePath: CHROME });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "en-US" });
    await ctx.addInitScript(`(() => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("tripfill:v1", ${JSON.stringify(saved)}); ${opts.home ? `localStorage.setItem("tripfill:homeCity", ${JSON.stringify(manchester)});` : ""} sessionStorage.setItem("seeded", "1"); } })()`);
    const page = await ctx.newPage();
    // Any native dialog is a failure: dismiss it (so the test can't hang) and remember it.
    const native: string[] = [];
    page.on("dialog", (d: any) => { native.push(d.message()); void d.dismiss(); });
    await page.goto(url, { waitUntil: "load" });
    await page.waitForSelector("[data-testid=clear-trip]", { timeout: 30000 });
    await fn(page);
    assert.deepEqual(native, [], "no native alert/confirm/prompt");
  } finally {
    await browser.close();
    await server.close();
  }
}

test("v1.20.6: Cancel / Escape / backdrop keep the plan; the dialog is visible and focus-trapped", { skip: noChrome, timeout: 120000 }, async () => {
  await withSavedApp(async page => {
    const clear = page.getByTestId("clear-trip");
    await clear.click();
    const dlg = page.getByRole("alertdialog", { name: "Start a new trip?" });
    await dlg.waitFor({ state: "visible" });
    assert.ok(await dlg.isVisible());
    const box = await dlg.boundingBox();
    assert.ok(box && box.width > 200 && box.y >= 0 && box.y + box.height <= 900, JSON.stringify(box));
    // Cancel has focus first, so a stray Enter keeps the plan.
    assert.equal(await page.evaluate(`document.activeElement?.dataset?.testid`), "clear-confirm-cancel");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(`document.activeElement?.dataset?.testid`), "clear-confirm-confirm");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(`document.activeElement?.dataset?.testid`), "clear-confirm-cancel");
    await page.getByTestId("clear-confirm-cancel").click();
    assert.equal(await page.getByTestId("clear-confirm").count(), 0);
    assert.equal(await page.getByTestId("ics").count(), 1, "plan still there after Cancel");
    assert.equal(await page.evaluate(`document.activeElement?.dataset?.testid`), "clear-trip", "focus back on Clear");
    await clear.click();
    await page.keyboard.press("Escape");
    assert.equal(await page.getByTestId("clear-confirm").count(), 0);
    await clear.click();
    await page.getByTestId("clear-confirm-backdrop").click({ position: { x: 5, y: 5 } });
    assert.equal(await page.getByTestId("clear-confirm").count(), 0);
    assert.equal(await page.getByTestId("ics").count(), 1, "plan still there after Escape/backdrop");
    assert.ok(await page.evaluate(`!!JSON.parse(localStorage.getItem("tripfill:v1")||"null")?.plan`), "saved plan untouched");
  });
});

test("v1.20.6: 'Yes, start a new trip' resets the trip and keeps home city", { skip: noChrome, timeout: 120000 }, async () => {
  await withSavedApp(async page => {
    await page.getByTestId("clear-trip").click();
    const dlg = page.getByRole("alertdialog");
    // The saved Orlando plan has a US home, so the prompt reads US spelling.
    assert.match(await dlg.innerText(), /your travelers/);
    await page.getByRole("button", { name: "Yes, start a new trip" }).click();
    await page.waitForFunction(`!document.querySelector("[data-testid=ics]")`);
    assert.equal(await page.getByTestId("clear-confirm").count(), 0);
    const dest = await page.locator('label:has-text("Destination") input').first().inputValue();
    assert.equal(dest, "");
    const interests = await page.evaluate(`[...document.querySelectorAll("form label.chip.on")].length`);
    assert.equal(interests, 0, "no interests left picked");
    assert.equal(await page.evaluate(`JSON.parse(localStorage.getItem("tripfill:homeCity")||"null")?.name`), "Manchester");
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("form.form", { timeout: 30000 });
    assert.equal(await page.getByTestId("ics").count(), 0, "plan stays cleared after reload");
    assert.equal(await page.locator('label:has-text("Destination") input').first().inputValue(), "");
  }, { home: true });
});
