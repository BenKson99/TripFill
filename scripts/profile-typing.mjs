/** Profile typing into the Destination field on the Edit form after a saved plan (4x CPU throttle).
 * Reports Event Timing durations for each keystroke (input delay + handler + next paint) and long tasks. */
import { chromium } from "playwright-core";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import path from "node:path";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";

const root = process.env.PROFILE_ROOT || fileURLToPath(new URL("..", import.meta.url));
const here = fileURLToPath(new URL("..", import.meta.url));
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome-stable";
const CPU = Number(process.env.CPU_THROTTLE || 4);
const TEXT = process.env.TYPE_TEXT || "Honolulu";
const FIELD = process.env.FIELD || "Destination";
const saved = JSON.parse(readFileSync(process.env.SAVED || path.join(here, "test/orlando-family-saved.json"), "utf8"));

async function freePort() { const s = createServer(); await new Promise(r => s.listen(0, "127.0.0.1", r)); const p = s.address().port; await new Promise(r => s.close(() => r())); return p; }
async function startServer() {
  const port = await freePort();
  const cacheDir = await mkdtemp(path.join(tmpdir(), "tf-type-cache-"));
  const child = spawn(process.execPath, ["dist/server.js"], { cwd: root, detached: true, env: { ...process.env, NODE_ENV: "production", PORT: String(port), HOST: "127.0.0.1", TRIPFILL_DISABLE_AI: "1", TRIPFILL_CACHE_DIR: cacheDir }, stdio: ["ignore", "pipe", "pipe"] });
  let logs = "";
  await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("timeout " + logs)), 20000); const on = c => { logs += c; if (logs.includes("TripFill listening")) { clearTimeout(t); res(); } }; child.stdout.on("data", on); child.stderr.on("data", on); child.on("exit", c => { clearTimeout(t); rej(new Error("exit " + c + logs)); }); });
  return { url: `http://127.0.0.1:${port}`, child };
}

const { url, child } = process.env.PROFILE_URL ? { url: process.env.PROFILE_URL, child: null } : await startServer();
const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(([s, TAB]) => {
    if (!localStorage.getItem("tripfill:v1")) { localStorage.setItem("tripfill:v1", s); }
    window.__events = []; window.__long = []; window.__saves = 0;
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === "tripfill:v1") { window.__saves++; window.__saveBytes = v.length; } return orig.call(this, k, v); };
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__events.push({ name: e.name, start: e.startTime, duration: e.duration, proc: e.processingEnd - e.processingStart, delay: e.processingStart - e.startTime }); }).observe({ type: "event", durationThreshold: 16, buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long.push({ start: e.startTime, duration: e.duration }); }).observe({ type: "longtask", buffered: true });
  }, [JSON.stringify(saved), process.env.TAB || ""]);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByTestId("edit-trip").click();
  const input = page.locator(`label:has-text("${FIELD}") input`).first();
  await input.waitFor();
  await page.waitForTimeout(1000);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  await input.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Backspace");
  await page.evaluate(() => { window.__events = []; window.__long = []; window.__saves = 0; window.__t0 = performance.now(); });
  const t0 = Date.now();
  await page.keyboard.type(TEXT, { delay: Number(process.env.KEY_DELAY || 60) });
  const typedMs = Date.now() - t0;
  // How long until the DOM shows the full text?
  const s = Date.now();
  await page.waitForFunction(([f, t]) => [...document.querySelectorAll("label")].find(l => l.textContent?.startsWith(f))?.querySelector("input")?.value === t, [FIELD, TEXT], { timeout: 60000 });
  const settleMs = Date.now() - s;
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => ({ events: window.__events, long: window.__long, saves: window.__saves, bytes: window.__saveBytes }));
  const keys = r.events.filter(e => ["keydown", "keypress", "input", "keyup", "beforeinput"].includes(e.name));
  const byStart = new Map(); for (const e of keys) byStart.set(Math.round(e.start), Math.max(byStart.get(Math.round(e.start)) || 0, e.duration));
  const durs = [...byStart.values()].sort((a, b) => a - b);
  const out = { root, cpu: CPU, text: TEXT, typedMs, settleAfterLastKeyMs: settleMs, keyInteractionsOver16: durs.length, worstKeyMs: Math.round(durs.at(-1) || 0), p50KeyMs: Math.round(durs[Math.floor(durs.length / 2)] || 0), maxProcMs: Math.round(Math.max(0, ...keys.map(e => e.proc))), longTasks: r.long.length, longestTaskMs: Math.round(Math.max(0, ...r.long.map(l => l.duration))), totalLongMs: Math.round(r.long.reduce((a, l) => a + l.duration, 0)), storageSaves: r.saves, saveBytes: r.bytes };
  console.log(JSON.stringify(out));
} finally { await browser.close(); try { if (child) process.kill(-child.pid); } catch {} }
