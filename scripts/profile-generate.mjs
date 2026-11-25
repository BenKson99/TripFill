/** Profile Generate click: 4x CPU throttle, long tasks, and progress labels every 100 ms. */
import { chromium } from "playwright-core";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";

// PROFILE_ROOT points at another checkout (e.g. a git worktree of the previous release) for a before/after run.
const root = process.env.PROFILE_ROOT || fileURLToPath(new URL("..", import.meta.url));
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome-stable";
const BASE = process.env.PROFILE_URL || "";
const CPU = Number(process.env.CPU_THROTTLE || 4);
const SAMPLE_MS = 100;
const DONE_TIMEOUT_MS = Number(process.env.PROFILE_TIMEOUT_MS || 150000);
const STEP_RE = /Checking the weather|Finding fun places|Packing your bags/i;
const HONOLULU = {
  destination: "Honolulu",
  homeCity: "Seattle",
  start: "2027-07-01",
  end: "2027-07-08",
  travelers: "5",
  purpose: "Family",
  interests: "volcano, turtles, surfing lessons, luau, beach",
  members: [
    { name: "Mom", type: "woman" },
    { name: "Dad", type: "man" },
    { name: "Girl", type: "girl", age: "10" },
    { name: "Boy", type: "boy", age: "8" },
    { name: "Grandparent", type: "grandparent" },
  ],
};

async function freePort() {
  const s = createServer();
  await new Promise(r => s.listen(0, "127.0.0.1", r));
  const port = s.address().port;
  await new Promise(r => s.close(() => r()));
  return port;
}

async function startServer() {
  if (BASE) return { url: BASE, child: null };
  const port = await freePort();
  const cacheDir = process.env.TRIPFILL_CACHE_DIR || await mkdtemp(path.join(tmpdir(), "tf-profile-cache-"));
  const child = spawn(process.execPath, ["dist/server.js"], {
    cwd: root,
    detached: true,
    env: { ...process.env, NODE_ENV: "production", PORT: String(port), HOST: "127.0.0.1", TRIPFILL_DISABLE_AI: "1", TRIPFILL_CACHE_DIR: cacheDir },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("server start timeout: " + logs)), 20000);
    const on = c => { logs += c; if (logs.includes("TripFill listening")) { clearTimeout(t); resolve(); } };
    child.stdout?.on("data", on);
    child.stderr?.on("data", on);
    child.on("exit", code => { clearTimeout(t); reject(new Error("server exited " + code + " " + logs)); });
  });
  return { url: `http://127.0.0.1:${port}`, child };
}

async function fillForm(page) {
  await page.locator('label:has-text("Destination") input').fill(HONOLULU.destination);
  await page.locator('[data-testid="home-city"]').fill(HONOLULU.homeCity);
  await page.locator('label:has-text("Start") input[type="date"]').fill(HONOLULU.start);
  await page.locator('label:has-text("End") input[type="date"]').fill(HONOLULU.end);
  const travelers = page.locator('label:has-text("Travelers") input[type="number"]');
  await travelers.fill("");
  await travelers.fill(HONOLULU.travelers);
  await page.locator('label:has-text("Purpose") select').selectOption(HONOLULU.purpose);
  for (let i = 0; i < HONOLULU.members.length; i++) {
    const m = HONOLULU.members[i];
    const row = page.locator(`[data-testid="form-traveler-traveler-${i + 1}"]`);
    const name = row.getByLabel("Name for traveler");
    await name.fill("");
    await name.fill(m.name);
    await name.blur();
    await row.getByLabel(`Traveler type for traveler ${i + 1}`).selectOption(m.type);
    if (m.age) await row.getByLabel(`Age for traveler ${i + 1}`).fill(m.age);
  }
  const interests = page.locator('label:has-text("Interests") input');
  await interests.fill(HONOLULU.interests);
}

function analyze(samples, longTasks, clickTs, responseAt) {
  const firstByLabel = new Map();
  let last = "";
  const spans = [];
  for (const s of samples) {
    const label = (s.label || "").replace(/…$/, "").trim();
    if (!label) continue;
    if (!firstByLabel.has(label)) firstByLabel.set(label, s.t);
    if (label !== last) {
      spans.push({ label, start: s.t, end: s.t });
      last = label;
    } else {
      spans[spans.length - 1].end = s.t;
    }
  }
  const visible = [...spans].map(s => ({ ...s, visibleMs: s.end - s.start }));
  const firstPaint = samples.find(s => STEP_RE.test(s.label || ""))?.t;
  const over = longTasks.filter(t => t.duration > 200);
  return {
    firstLabelMs: firstPaint,
    firstByLabel: Object.fromEntries(firstByLabel),
    visible,
    longTaskCount: longTasks.length,
    longTasksOver200: over.length,
    longTasks: longTasks.map(t => ({
      start: Math.round(t.startTime),
      duration: Math.round(t.duration),
      afterClick: Math.round(t.startTime - (clickTs || 0)),
      name: t.name,
      attribution: (t.attribution || []).map(a => a.name || a.containerType || a.containerName).filter(Boolean),
    })),
    longestMs: longTasks.reduce((m, t) => Math.max(m, t.duration || 0), 0),
    // While steps show = from the click until the response arrives (steps hide after that).
    over200WhileSteps: over.filter(t => t.startTime >= clickTs && (responseAt == null || t.startTime < responseAt)).length,
    longestAfterResponseMs: Math.round(longTasks.filter(t => responseAt != null && t.startTime >= responseAt).reduce((m, t) => Math.max(m, t.duration || 0), 0)),
    blockedAfterResponseMs: Math.round(longTasks.filter(t => responseAt != null && t.startTime >= responseAt).reduce((n, t) => n + t.duration, 0)),
  };
}

function topFunctions(profile, fromUs, toUs, n = 12) {
  // Self time per function from CDP CPU profile samples, restricted to a window (µs on the profile clock).
  const byId = new Map(profile.nodes.map(nd => [nd.id, nd]));
  const self = new Map();
  let t = profile.startTime;
  for (let i = 0; i < profile.samples.length; i++) {
    t += profile.timeDeltas[i] || 0;
    if (t < fromUs || t > toUs) continue;
    const nd = byId.get(profile.samples[i]);
    if (!nd) continue;
    const cf = nd.callFrame;
    if (/^\((idle|program|garbage collector)\)$/.test(cf.functionName)) {
      const k = cf.functionName;
      self.set(k, (self.get(k) || 0) + (profile.timeDeltas[i] || 0));
      continue;
    }
    const file = (cf.url || "").split("/").pop() || "native";
    const k = `${cf.functionName || "(anonymous)"} @ ${file}:${cf.lineNumber + 1}`;
    self.set(k, (self.get(k) || 0) + (profile.timeDeltas[i] || 0));
  }
  return [...self].filter(([k]) => k !== "(idle)").sort((a, b) => b[1] - a[1]).slice(0, n).map(([fn, us]) => ({ fn, ms: Math.round(us / 1000) }));
}

async function main() {
  const { url, child } = await startServer();
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const client = await page.context().newCDPSession(page);
    await client.send("Emulation.setCPUThrottlingRate", { rate: CPU });
    await page.addInitScript(() => {
      // Timestamp the /api/generate response on the page clock so long tasks can be split before/after it.
      const orig = window.fetch.bind(window);
      window.fetch = async (...args) => {
        const r = await orig(...args);
        const u = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
        if (/\/api\/generate/.test(u)) window.__genResponseAt = performance.now();
        return r;
      };
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => { try { localStorage.clear(); } catch {} });
    await page.reload({ waitUntil: "networkidle" });
    await fillForm(page);

    await page.evaluate(() => {
      window.__genProfile = { samples: [], longTasks: [], click: 0 };
      window.__genObs = new PerformanceObserver(list => {
        for (const e of list.getEntries()) window.__genProfile.longTasks.push({ name: e.name, startTime: e.startTime, duration: e.duration, attribution: [] });
      });
      try { window.__genObs.observe({ type: "longtask", buffered: false }); } catch {}
    });

    await client.send("Profiler.enable");
    await client.send("Profiler.setSamplingInterval", { interval: 500 });
    await client.send("Profiler.start");
    const clickAt = await page.evaluate(() => {
      const p = window.__genProfile;
      p.click = performance.now();
      const labelOf = () => {
        const prog = document.querySelector("[data-testid=generate-progress]");
        const btn = document.querySelector("button.generate-btn");
        const t = (prog && !prog.hidden && prog.textContent) || (btn && btn.textContent) || "";
        return t.replace(/\s+/g, " ").trim();
      };
      const tick = () => p.samples.push({ t: performance.now() - p.click, label: labelOf() });
      // rAF-driven sampling only records when a frame actually runs, so a frozen page shows as a gap.
      const loop = () => { tick(); p._raf = requestAnimationFrame(loop); };
      // Exact timing (100 ms sampling is too coarse for a 100 ms target, and Playwright's click adds its own delay):
      // the real click is the event's timeStamp; the label "paints" at the first frame after it appears in the DOM.
      document.addEventListener("click", e => { if (!p.realClick && e.target?.closest?.("button.generate-btn")) p.realClick = e.timeStamp; }, true);
      p._mo = new MutationObserver(() => {
        if (p.labelSeen || !/Checking the weather|Finding fun places|Packing your bags/i.test(labelOf())) return;
        p.labelSeen = performance.now();
        requestAnimationFrame(() => { p.labelPaint = performance.now(); });
      });
      p._mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["hidden"] });
      tick();
      p._id = setInterval(tick, 100);
      p._raf = requestAnimationFrame(loop);
      return p.click;
    });
    await page.locator("button.generate-btn").click({ noWaitAfter: true });

    // Done = the plan summary is on screen (a successful Generate collapses the form, so the button disappears).
    const done = await page.waitForFunction(() => !!document.getElementById("trip-summary"), null, { timeout: DONE_TIMEOUT_MS }).then(() => true).catch(() => false);
    await page.waitForTimeout(1500); // catch the post-render tail (map mount, save, scroll)
    const { profile } = await client.send("Profiler.stop");

    const raw = await page.evaluate(() => {
      const p = window.__genProfile;
      clearInterval(p._id); cancelAnimationFrame(p._raf); p._mo?.disconnect();
      return { realClick: p.realClick ?? null, labelSeen: p.labelSeen ?? null, labelPaint: p.labelPaint ?? null, click: p.click, samples: p.samples, longTasks: p.longTasks, responseAt: window.__genResponseAt ?? null, summaryShown: !!document.getElementById("trip-summary") };
    });
    // Page performance.now() and CDP profile time share a monotonic base only loosely; align by the click.
    const profileClickUs = profile.startTime;
    const respRelUs = raw.responseAt != null ? (raw.responseAt - raw.click) * 1000 : null;
    const report = analyze(raw.samples.map(s => ({ ...s })), raw.longTasks, raw.click, raw.responseAt);
    // Largest frame gap after the response = how long the page could not paint at all.
    const after = raw.responseAt != null ? raw.samples.filter(s => s.t >= raw.responseAt - raw.click).map(s => s.t) : [];
    let maxGap = 0;
    for (let i = 1; i < after.length; i++) maxGap = Math.max(maxGap, after[i] - after[i - 1]);
    const steps = report.visible.filter(v => STEP_RE.test(v.label));
    const out = {
      url,
      cpuThrottle: CPU,
      done,
      responseMs: raw.responseAt != null ? Math.round(raw.responseAt - raw.click) : null,
      firstProgressLabelMs: raw.realClick != null && raw.labelPaint != null ? Math.round(raw.labelPaint - raw.realClick) : null,
      firstLabelWithin100ms: raw.realClick != null && raw.labelPaint != null && raw.labelPaint - raw.realClick <= 100,
      firstLabelInDomMs: raw.realClick != null && raw.labelSeen != null ? Math.round(raw.labelSeen - raw.realClick) : null,
      firstLabelSampledMs: report.firstLabelMs != null ? Math.round(report.firstLabelMs) : null, // old 100 ms-sampled value, includes tool click delay
      steps: steps.map(v => ({ label: v.label, visibleMs: Math.round(v.visibleMs) })),
      stepsShown: steps.length,
      allShownStepsVisible600ms: steps.length > 0 && steps.every(v => v.visibleMs >= 600),
      longTasksOver200WhileSteps: report.over200WhileSteps,
      longTaskCount: report.longTaskCount,
      longestTaskMs: Math.round(report.longestMs),
      longestAfterResponseMs: report.longestAfterResponseMs,
      blockedAfterResponseMs: report.blockedAfterResponseMs,
      maxFrameGapAfterResponseMs: Math.round(maxGap),
      longTasks: report.longTasks.map(t => ({ afterClick: t.afterClick, duration: t.duration })),
      topFunctionsAfterResponse: respRelUs != null ? topFunctions(profile, profileClickUs + respRelUs, profile.endTime) : [],
      topFunctionsWhole: topFunctions(profile, profile.startTime, profile.endTime, 8),
    };
    console.log(JSON.stringify(out, null, 2));
  } finally {
    await browser.close().catch(() => {});
    if (child?.pid) {
      try { process.kill(-child.pid, "SIGTERM"); } catch {}
      await new Promise(r => { const t = setTimeout(() => { try { process.kill(-child.pid, "SIGKILL"); } catch {} r(); }, 3000); child.once("exit", () => { clearTimeout(t); r(); }); });
    }
  }
}

main().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
