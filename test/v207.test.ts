import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { blocksImplicitSubmit, isGenerateSubmit } from "../src/formKeys.js";

const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome-stable";
const noChrome = !existsSync(CHROME) && "system Chrome not installed";

test("v1.20.7: Enter in a text, number, date or select field never submits the trip form", () => {
  for (const t of [{ tagName: "INPUT", type: "text" }, { tagName: "INPUT", type: "number" }, { tagName: "INPUT", type: "date" }, { tagName: "INPUT", type: "search" }, { tagName: "INPUT" }, { tagName: "SELECT" }])
    assert.ok(blocksImplicitSubmit("Enter", t), JSON.stringify(t));
  for (const t of [{ tagName: "BUTTON", type: "submit" }, { tagName: "INPUT", type: "submit" }, { tagName: "TEXTAREA" }, { tagName: "INPUT", type: "checkbox" }])
    assert.ok(!blocksImplicitSubmit("Enter", t), JSON.stringify(t));
  assert.ok(!blocksImplicitSubmit("a", { tagName: "INPUT", type: "text" }));
  assert.ok(!blocksImplicitSubmit("Tab", { tagName: "SELECT" }));
  const btn = (c: string) => ({ classList: { contains: (x: string) => x === c } });
  assert.ok(isGenerateSubmit(btn("generate-btn")));
  assert.ok(!isGenerateSubmit(btn("x")));
  assert.ok(!isGenerateSubmit(null));
  assert.ok(isGenerateSubmit(undefined), "old browsers without submitter still work");
});

test("v1.20.7: pressing Enter in traveler type/name, Destination and dates does not Generate; the button still does", { skip: noChrome, timeout: 120000 }, async () => {
  const { createServer } = await import("vite");
  const { chromium } = await import("playwright-core");
  const server = await createServer({ root: process.cwd(), logLevel: "silent", server: { port: 0, host: "127.0.0.1", strictPort: false, hmr: false } });
  await server.listen();
  const url = server.resolvedUrls!.local[0];
  const browser = await chromium.launch({ executablePath: CHROME });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: "en-US" });
    let generates = 0;
    await page.route("**/api/generate", route => { generates++; return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "test stub" }) }); });
    await page.goto(url, { waitUntil: "load" });
    await page.waitForSelector("[data-testid=who-traveling]", { timeout: 30000 });
    // A complete, valid form, so only the Enter guard can stop a submit.
    await page.getByTestId("step-where").getByLabel("Destination", { exact: true }).fill("Honolulu");
    await page.getByTestId("step-when").getByLabel("Start", { exact: true }).fill("2027-07-10");
    await page.getByTestId("end-date").fill("2027-07-17");
    await page.getByTestId("step-who").getByLabel("Travelers", { exact: true }).fill("5");
    await page.waitForFunction(() => document.querySelectorAll("[data-testid=who-traveling] .packing-member").length === 5);

    const type1 = page.getByTestId("who-traveling").getByLabel("Traveler type for traveler 1");
    await type1.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await type1.selectOption({ index: 2 });
    await type1.press("Enter");
    const name2 = page.getByTestId("who-traveling").getByLabel("Name for traveler 2");
    await name2.fill("");
    await name2.click();
    await page.keyboard.type("Kai");
    await page.keyboard.press("Enter");
    await page.getByTestId("who-traveling").getByLabel("Age for traveler 2").press("Enter");
    await page.getByTestId("step-where").getByLabel("Destination", { exact: true }).press("Enter");
    await page.getByTestId("end-date").press("Enter");
    await page.getByTestId("step-who").getByLabel("Travelers", { exact: true }).press("Enter");
    await page.waitForTimeout(400);
    assert.equal(generates, 0, "Enter in a form field must not start Generate");
    assert.equal(await name2.inputValue(), "Kai", "the name typed before Enter is kept");
    assert.equal(await page.locator("[data-testid=trip-form]").count(), 1, "form still open");

    // Keyboard access to the button itself still works, and so does a click.
    await page.locator(".generate-btn").focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => !document.querySelector(".generate-btn")?.hasAttribute("disabled"), undefined, { timeout: 10000 });
    assert.equal(generates, 1, "Enter on the focused Generate button generates");
    await page.locator(".generate-btn").click();
    await page.waitForTimeout(400);
    assert.equal(generates, 2, "clicking Generate generates");
  } finally {
    await browser.close();
    await server.close();
  }
});
