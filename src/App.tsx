import { PackingWorkspace } from "./Packing";
import { packingProgress } from "../shared/packing";
import { ChecklistCheckbox, ChecklistText, useFitToWrappedLines } from "./Checklist";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, MapPin, Link2, Printer, Download, CalendarPlus, Upload, Plane, Sun, Thermometer, Users, Wallet } from "lucide-react";
import { SettingsMenu } from "./SettingsMenu";
import { ConfirmDialog, CLEAR_TRIP_TEXT } from "./ConfirmDialog";
import { TravelerFields, travelerRows, editTraveler, setAllTypes, withMembers, syncFormMembers } from "./Travelers";
import { TravelModeField } from "./TravelMode";
import { resolveTravelMode, type TravelMode } from "../shared/travel";
import { applyTravelMode } from "../shared/applyTravel";
import { resolveActivities, syncActivityInput, tidyInterestText, type ActivityId } from "../shared/activities";
import { applyActivities } from "../shared/applyActivities";
import { ActivityPicker, formatActivities } from "./Activities";
import { PackTab } from "./packingMode";
import { LayoutBar, SectionList, useLayout } from "./Sections";
import { InstallButton, useOnline } from "./Pwa";
import { downloadIcs } from "./ics";
import { DAY_COLORS, MapView, daysWithoutPins, pinsFor, mapMissingDaysLine } from "./MapView";
import { eatTagLabel, kidSourceLabel, kidSourceText, sameNamePlacesLine, MORE_ABOUT_PLACE, kidSourceLinks, mapPinsToShow, hiddenMapPinCount } from "../shared/kidLabels";
import { exportPlan, parsePlan, readSaved, savePlan, normalizePreferences, MAX_PLAN_BYTES, safeUrl, weatherLabel } from "../shared/portable";
import { formatDayWeather, renderTempTokens, precipKind, backupSlotLabel, wetDaysSummary, daysWord, dayHeadingWeather, passingShowersLine, rainSwitchHint, kidWeatherNote, tuckRainBackup, RAIN_TUCK_SUMMARY } from "../shared/precip";
import { defaultDistanceUnit, isDistanceUnit, formatPlaceDistance, placeDistanceUnit, type DistanceUnit } from "../shared/distance";
import { clearShareFromUrl, makeShareLink, readSharedPlan } from "./Share";
import { HomeCityField, Snapshot, useHomeCity, placeLabel, WrongPlace } from "./Home";
import { GenerateButton, GenerateProgress, beginGenerateProgress, endGenerateProgress, yieldToPaint } from "./GenerateProgress";
import { scheduledHighlightDay, rainBackupHighlightDays, rainChipsWithoutCards, dropRainReason } from "../shared/highlightSchedule";
import { homeGenerateFields } from "../shared/homeCity";
import { blocksImplicitSubmit, isGenerateSubmit } from "./formKeys";
import { isSettlementPlace } from "../shared/placeQuery";
import { englishVariant, localizeEn } from "../shared/enLocale";
import { placeKindLabel } from "../shared/placeQuery";
import { friendlyError } from "../shared/friendlyError";
import { dateWarnings } from "../shared/dateWarnings";
import { defaultPrep, mergePrepForMode } from "./Prep";
import { GrownUpBadge, GrownUpNote, showGrownUpNote } from "./GrownUp";
import { MoreInfo } from "./MoreInfo";
import { whatToWear } from "../shared/wear";
import { beachCardIcon, highlightDescRows, tidyBlurb, wrapTextRows } from "../shared/dayPolish";
import { planTipText } from "../shared/travelAdvice";
import { farRainBackupHint } from "../shared/beachDays";
import { groupBranches, highlightReason, settingLabel, sortForFamily } from "../shared/familyPlaces";
import { eatCuisineLabel } from "../shared/familyEats";
import { isDullBuildingForKids, usefulHighlightDescription, isRedundantHighlightCard, isEmptyCardForKids, kidHikeTip, limitedEatsLine, dropSamePlaceTwins, mergeTwinsForMap } from "../shared/funHints";
import { isJunkEat, isSportsBar, isParkOrPlazaDinner, isBarWordName, isPubVenue, isBakeryOrTreat, isUnsolicitedReligiousAttraction, isInfrastructureSight, isIndustrialOrAirportBeach, isKnownClosedSight } from "../shared/junkVenues";
import { hasChildUnder, tripHasKids, jetLagNote } from "../shared/family";
import { groupPrepTasks, prepOwnerHint } from "../shared/prepTiming";
import { dedupePrepAgainstTimeline } from "../shared/activityPrep";
import { CurrencyPicker, RateLine, crossRate, money, useFx, useHomeCurrency } from "./Money";

// Plans saved before 1.4.0 had `food` dish arrays; they simply show the regenerate hint
const eatsOf = (plan: Any) => ({ restaurants: Array.isArray(plan?.eats?.restaurants) ? plan.eats.restaurants : [], cafes: Array.isArray(plan?.eats?.cafes) ? plan.eats.cafes : [] });
/** Plain pace words: the stored value stays Slow / Mix / Packed. */
const PACE_CHOICE: Record<string, string> = { Slow: "Easy — lots of rest", Mix: "Some busy days, some easy days", Packed: "Busy — see lots" };
const PACE_SUMMARY: Record<string, string> = { Slow: "Easy days with lots of rest", Mix: "Some busy days, some easy days", Packed: "Busy days" };
// v1.20.20: Day by day comes right after Weather, above Local highlights, Map and Restaurants, so a kid sees the days first.
const TITLES: Record<string, string> = { weather: "Weather", itinerary: "Day by day", highlights: "Local highlights", map: "Map", food: "Restaurants & coffee", packing: "Packing list", prep: "Before you leave", timeline: "Pre-trip timeline", budget: "Budget (estimate)" };
const TABS = [{ id: "plan", label: "Plan", icon: "🗺", secs: ["weather", "itinerary", "highlights", "map", "food"] }, { id: "pack", label: "Packing & Prep", icon: "🧳", secs: ["packing", "prep", "timeline"] }, { id: "money", label: "Budget", icon: "💰", secs: ["budget"] }] as const;
type TabId = typeof TABS[number]["id"];
const TAB_KEY = "tripfill:tab";
function WxIcon({ s, muted }: { s: string; muted?: boolean }) {
  const t = (s || "").toLowerCase();
  const [I, c] = /thunder|storm/.test(t) ? [CloudLightning, "rain"] : /snow|sleet/.test(t) ? [CloudSnow, "cloud"] : /rain|shower|drizzle|wet/.test(t) ? [CloudRain, "rain"] : /fog|mist/.test(t) ? [CloudFog, "cloud"] : /overcast|cloud/.test(t) ? (/part|some|mostly clear/.test(t) ? [CloudSun, ""] : [Cloud, "cloud"]) : [Sun, ""];
  return <I size={26} className={"wxi " + c + (muted ? " wxi-muted" : "")} aria-hidden />;
}
const HeroArt = () => <svg className="hero-art" viewBox="0 0 400 260" aria-hidden><defs>
    <linearGradient id="hg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".95" /><stop offset=".55" stopColor="var(--rose)" stopOpacity=".7" /><stop offset="1" stopColor="var(--sun)" stopOpacity=".85" /></linearGradient>
    <linearGradient id="dune" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--teal)" stopOpacity=".22" /><stop offset="1" stopColor="var(--teal)" stopOpacity=".08" /></linearGradient>
  </defs>
  <circle cx="298" cy="88" r="62" fill="url(#hg)" opacity=".88" />
  <circle cx="298" cy="88" r="78" fill="none" stroke="var(--sun)" strokeOpacity=".25" strokeWidth="1.5" strokeDasharray="3 8" />
  <path d="M0 198 C80 155 140 185 200 168 S310 130 400 155 L400 260 L0 260Z" fill="url(#dune)" />
  <path d="M0 228 C95 200 155 218 240 200 S345 185 400 195 L400 260 L0 260Z" fill="var(--teal)" opacity=".26" />
  <path d="M48 128 Q155 38 255 78" fill="none" stroke="var(--ink)" strokeOpacity=".28" strokeWidth="1.8" strokeDasharray="2 9" strokeLinecap="round" />
  <g transform="translate(258 70) rotate(16)" fill="var(--ink)" opacity=".65"><path d="M0 0 L-13 -4.5 L-11 0 L-13 4.5Z" /><rect x="-8" y="-1.1" width="13" height="2.2" rx="1.1" /></g>
  <ellipse cx="72" cy="168" rx="7" ry="11" fill="var(--teal)" opacity=".35" transform="rotate(-18 72 168)" />
  <ellipse cx="88" cy="175" rx="5" ry="9" fill="var(--rose)" opacity=".4" transform="rotate(12 88 175)" />
  <circle cx="48" cy="128" r="5.5" fill="var(--accent)" /></svg>;

type Any = any;
const KEY = "tripfill:v1";
// Local calendar date (not UTC) so late evening in Detroit is still "today"
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = (k: number) => { const d = new Date(); d.setDate(d.getDate() + k); return iso(d); };
const WALKING_LABEL: Record<string, string> = { low: "A little", standard: "Some", high: "Lots" };
function compactTripRange(start: string, end: string) {
  const a = new Date(start + "T12:00"), b = new Date(end + "T12:00");
  const mon = (d: Date) => d.toLocaleDateString("en-US", { month: "short" });
  return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()
    ? `${mon(a)} ${a.getDate()}–${b.getDate()}`
    : `${mon(a)} ${a.getDate()}–${mon(b)} ${b.getDate()}`;
}
function tripEditBar(plan: Any) {
  const dest = plan.legs?.length > 1 ? plan.title || placeLabel(plan.place) : placeLabel(plan.place);
  const n = Number(plan.input?.travelers) || 0;
  const people = n === 1 ? "1 person" : `${n} people`;
  return `Your trip: ${dest} · ${compactTripRange(plan.input.start, plan.input.end)} · ${people}`;
}


/** Day notes: hidden when blank, with a small "Add a note" button so a kid never sees an empty box. */
function DayNotes({ value, onChange, readOnly }: { value: string; onChange: (v: string) => void; readOnly: boolean }) {
  const [open, setOpen] = useState(false);
  if (!value.trim() && !open) return readOnly ? null : <button type="button" className="linkish add-note noprint" data-testid="add-note" onClick={() => setOpen(true)}>+ Add a note</button>;
  // v1.20.17: each note on its own line (stored joined with " · "), so a long day note isn't one run-on sentence.
  const lines = value.split(" · ").map(n => n ? n[0].toUpperCase() + n.slice(1) : n).join("\n");
  return <div className="slot" data-testid="day-notes"><span>notes</span><Editable wrap fit value={lines} onChange={v => onChange(v.split("\n").join(" · "))} /></div>;
}


/** v1.20.18: day notes measure their real wrapped lines (one batched pass, shared ResizeObserver), so a wide screen
 * shows no empty rows under the text. `rows` is only the first-paint / no-JS guess. */
function WrapText({ value, onChange, testid = "notes-text" }: { value: string; onChange: (v: string) => void; testid?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useFitToWrappedLines(ref, value);
  return <textarea ref={ref} className="ed wrap fit-lines" data-testid={testid} value={value} rows={wrapTextRows(value)} onChange={e => onChange(e.target.value)} />;
}

function Editable({ value, onChange, multiline, wrap, fit, placeholder, testid }: { value: string; onChange: (v: string) => void; multiline?: boolean; wrap?: boolean; fit?: boolean; placeholder?: string; testid?: string }) {
  // v1.20.14: highlight descriptions size to their text (no blank lines under a one-line blurb); no per-row measuring.
  if (multiline) return <textarea className="ed wrap fit-text" data-testid="fit-text" value={value} rows={highlightDescRows(value)} placeholder={placeholder} onChange={e => onChange(e.target.value)} />;
  if (wrap && fit) return <WrapText value={value} onChange={onChange} testid={testid} />;
  if (wrap) {
    const rows = Math.min(8, Math.max(2, (value || "").split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 42)), 0)));
    return <textarea className="ed wrap" value={value} rows={rows} onChange={e => onChange(e.target.value)} />;
  }
  return <input className="ed" value={value} onChange={e => onChange(e.target.value)} />;
}

const defaultUnit = (): "C" | "F" => /-(US|LR|MM)$/i.test(navigator.language || "") || /^en$/i.test(navigator.language) && Intl.DateTimeFormat().resolvedOptions().timeZone?.startsWith("America/") ? "F" : "C";


function DeferredMapView(props: any) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const ric = typeof requestIdleCallback === "function" ? requestIdleCallback : (cb: IdleRequestCallback) => window.setTimeout(() => cb({ didTimeout: false, timeRemaining: () => 0 }), 0) as unknown as number;
    const cic = typeof cancelIdleCallback === "function" ? cancelIdleCallback : (id: number) => clearTimeout(id);
    const id = ric(() => setReady(true));
    return () => cic(id as number);
  }, []);
  if (!ready) return <p className="muted small noprint" data-testid="map-pending">Loading the map…</p>;
  return <MapView {...props} />;
}

export default function App() {
  const [saved] = useState(() => { try { return readSaved(localStorage); } catch (e: Any) { return { form: null, plan: null, error: friendlyError(e.message) + " Your original browser data has not been overwritten." }; } });
  const recoveryPending = useRef(!!(saved && "error" in saved));
  const startForm = (savedForm: Any, savedPlan: Any) => {
    const f = withMembers(savedForm || { ...normalizePreferences(), destination: "", start: plus(10), end: plus(16), travelers: 2, purpose: "Leisure", style: "Mix", interests: "" }, savedPlan);
    const travelMode = f.travelMode || resolveTravelMode(savedPlan?.input, savedPlan?.trip?.distanceKm);
    return syncActivityInput({ ...f, travelMode });
  };
  const [form, setForm] = useState<Any>(() => startForm(saved?.form, saved?.plan));
  const [plan, setPlan] = useState<Any>(saved?.plan || null);
  const [matches, setMatches] = useState<Any[] | null>(null);
  const [mapAll, setMapAll] = useState(false);
  const [unit, setUnit] = useState<"C" | "F">(() => (localStorage.getItem(KEY + ":unit") as "C" | "F") || defaultUnit());
  useEffect(() => { localStorage.setItem(KEY + ":unit", unit); }, [unit]);
  const deg = (c: number) => unit === "F" ? `${Math.round(c * 9 / 5 + 32)}°F` : `${Math.round(c)}°C`;
  const [layout, setLayout] = useLayout(Object.keys(TITLES));
  const [homeCity, setHomeCity] = useHomeCity();
  const en = englishVariant(plan?.trip?.home || homeCity);
  const T = useCallback((s: string) => localizeEn(renderTempTokens(s || "", unit), en), [unit, en]);
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>(() => {
    const savedU = localStorage.getItem(KEY + ":distance");
    if (isDistanceUnit(savedU)) return savedU;
    return defaultDistanceUnit(undefined, typeof navigator !== "undefined" ? navigator.language : undefined);
  });
  useEffect(() => { localStorage.setItem(KEY + ":distance", distanceUnit); }, [distanceUnit]);
  // When the user has never chosen a unit, follow the home country's default (US/UK → miles).
  useEffect(() => {
    if (localStorage.getItem(KEY + ":distance-chosen") === "1") return;
    const next = defaultDistanceUnit(homeCity?.countryCode || plan?.trip?.home?.countryCode, typeof navigator !== "undefined" ? navigator.language : undefined);
    setDistanceUnit(next);
  }, [homeCity?.countryCode, plan?.trip?.home?.countryCode]);
  const chooseDistance = (u: DistanceUnit) => { localStorage.setItem(KEY + ":distance-chosen", "1"); setDistanceUnit(u); };
  const [homeText, setHomeText] = useState(() => homeCity ? placeLabel(homeCity) : "");
  const [homeErr, setHomeErr] = useState("");
  const [home, setHome, homeExplicit] = useHomeCurrency(homeCity?.countryCode || plan?.trip?.home?.countryCode);
  const { fx, busy: fxBusy, refresh: fxRefresh } = useFx();
  const online = useOnline() && !(fx as Any)?.offline;
  const [tab, setTabRaw] = useState<TabId>(() => (TABS.find(t => t.id === localStorage.getItem(TAB_KEY))?.id) || "plan");
  const [seenTabs, setSeenTabs] = useState<Partial<Record<TabId, true>>>(() => ({ [(TABS.find(t => t.id === localStorage.getItem(TAB_KEY))?.id) || "plan"]: true }));
  const setTab = (t: TabId) => { setTabRaw(t); localStorage.setItem(TAB_KEY, t); setSeenTabs(s => s[t] ? s : { ...s, [t]: true }); };
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const en = TABS.filter(t => plan || t.id === "plan"); const cur = en.findIndex(t => t.id === TABS[i].id);
    const j = e.key === "ArrowRight" ? (cur + 1) % en.length : e.key === "ArrowLeft" ? (cur - 1 + en.length) % en.length : e.key === "Home" ? 0 : e.key === "End" ? en.length - 1 : -1;
    if (j < 0) return; e.preventDefault(); setTab(en[j].id); tabRefs.current[en[j].id]?.focus();
  };
  useEffect(() => { const t = plan ? tab : "plan"; setSeenTabs(s => s[t] ? s : { ...s, [t]: true }); }, [tab, plan]);
  useEffect(() => {
    const all = () => setSeenTabs({ plan: true, pack: true, money: true });
    window.addEventListener("beforeprint", all);
    return () => window.removeEventListener("beforeprint", all);
  }, []);
  const [editTrip, setEditTrip] = useState(() => !saved?.plan);
  const [askClear, setAskClear] = useState(false);
  const cancelClear = useCallback(() => setAskClear(false), []);
  /** Clear: reset destination, dates, travelers and interests and reopen the form. Home city and settings stay. */
  const clearTrip = () => { setAskClear(false); setPlan(null); setForm(startForm(null, null)); setMatches(null); setErr(""); setShareMsg(""); setShareUrl(""); setEditTrip(true); setTab("plan"); window.scrollTo?.(0, 0); };
  const scrollPlan = useRef(false);
  const [err, setErr] = useState(saved && "error" in saved ? saved.error || "" : "");

  const [settingsOpen, setSettingsOpen] = useState(false), [settingsSlot, setSettingsSlot] = useState<HTMLDivElement | null>(null);
  const [readOnly, setReadOnly] = useState<string | null>(null); // "link" | "server" when viewing a shared plan
  // Settings → Packing edits to the active (own) plan's travelers flow back into the questionnaire; extra rows are kept.
  const planMembersKey = JSON.stringify(plan?.packing?.settings?.members || null);
  useEffect(() => { if (readOnly || !plan?.packing?.settings?.members) return; setForm((f: Any) => syncFormMembers(f, plan.packing.settings.members)); }, [planMembersKey, readOnly]); // eslint-disable-line react-hooks/exhaustive-deps
  const [shareMsg, setShareMsg] = useState("");
  useEffect(() => {
    const load = () => readSharedPlan().then(r => { if (!r) return; if ("error" in r) setErr(r.error); else { setErr(""); setPlan(r.plan); setReadOnly(r.via); } });
    load(); addEventListener("hashchange", load); return () => removeEventListener("hashchange", load);
  }, []);
  useEffect(() => { if (readOnly || (recoveryPending.current && !plan)) return; const id = setTimeout(() => { try { savePlan(localStorage, form, plan); } catch { setErr("Browser storage is full or unavailable. Export JSON now to keep your edits."); } }, 0); return () => clearTimeout(id); }, [form, plan, readOnly]);
  const closeShared = () => { try { const own = readSaved(localStorage); clearShareFromUrl(); setReadOnly(null); setPlan(own?.plan || null); if (own?.form) setForm(withMembers(own.form, own.plan)); } catch (e: Any) { setErr(e.message); } };
  const importShared = () => { if (localStorage.getItem(KEY) && !confirm("Replace your saved plan with this shared snapshot? To back up your own plan first, choose Cancel, close the shared view, and Export JSON.")) return; recoveryPending.current = false; clearShareFromUrl(); setForm({ ...plan.input, ...normalizePreferences(plan.input) }); setReadOnly(null); setTab("plan"); };
  async function share() {
    setShareMsg("…");
    try {
      const { url } = await makeShareLink(plan);
      let copied = false; try { await navigator.clipboard.writeText(url); copied = true; } catch { /* show selectable field below */ }
      setShareMsg(`${copied ? "Link copied" : "Copy the link below"} — portable snapshot (${url.length.toLocaleString()} characters), no server storage. Long links can be truncated by messaging apps; use JSON export as a backup.`);
      (window as Any).__lastShare = url;
      setTimeout(() => (document.getElementById("share-url") as HTMLInputElement | null)?.select(), 0);
      setShareUrl(url);
    } catch (e: Any) { setShareMsg("Share failed: " + e.message); }
  }
  const [shareUrl, setShareUrl] = useState("");

  async function generate(place?: Any, legsOverride?: Any[]) {
    const legs = (legsOverride || form.legs || []).filter((l: Any) => l.destination?.trim());
    setErr(""); setHomeErr(""); setMatches(null);
    beginGenerateProgress();
    await yieldToPaint();
    try {
      const homeFields = homeGenerateFields(homeText, homeCity);
      const r = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, interests: tidyInterestText(form.interests || ""), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, today: plus(0), allowPast: form.start < plus(0) || undefined, legs: legs.length ? legs : undefined, place, ...homeFields, fxForce: new URLSearchParams(location.search).get("fxForce") || undefined }) });
      const j = await r.json();
      if (!r.ok) {
        if (/home city/i.test(j.error || "")) setHomeErr(friendlyError(j.error));
        throw new Error(friendlyError(j.error || "Failed"));
      }
      endGenerateProgress();
      await yieldToPaint();
      setErr(""); setHomeErr(""); setMatches(null);
      if (j.trip?.home) { setHomeCity(j.trip.home); setHomeText(placeLabel(j.trip.home)); }
      if (j.needsChoice) setMatches(j.matches); else {
        recoveryPending.current = false;
        scrollPlan.current = true;
        // Two commits, not one: collapse the form first, then mount the plan a frame later, so no single
        // post-response task carries both (it measured ~400 ms at 4x CPU as one commit).
        startTransition(() => { setEditTrip(false); setShareMsg(""); setShareUrl(""); });
        await yieldToPaint();
        startTransition(() => { setPlan(j); });
        await yieldToPaint();
      }
    } catch (e: Any) { endGenerateProgress(); setErr(friendlyError(e)); } finally { endGenerateProgress(); }
  }
  useEffect(() => {
    if (!scrollPlan.current || !plan) return;
    scrollPlan.current = false;
    const go = () => document.getElementById("trip-summary")?.scrollIntoView({ behavior: "smooth", block: "start" });
    requestAnimationFrame(() => requestAnimationFrame(go));
  }, [plan?.generatedAt]);
  const activeTab: TabId = plan ? tab : "plan";
  const upd = (fn: (p: Any) => void) => readOnly ? undefined : setPlan((p: Any) => { const c = structuredClone(p); fn(c); return c; });
  const changeTravelMode = (m: TravelMode) => {
    if (readOnly) return;
    setPlan((p: Any) => { const next = applyTravelMode(p, m); next.prep = mergePrepForMode(next); return next; });
    setForm((f: Any) => ({ ...f, travelMode: m }));
  };
  const download = () => { try { const a = document.createElement("a"); const url = URL.createObjectURL(new Blob([exportPlan(plan)], { type: "application/json" })); a.href = url; a.download = `tripfill-${plan.place.name}-${plan.input.start}.json`.replace(/[^a-zA-Z0-9_.-]/g, "_"); a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); } catch (e: Any) { setErr(e.message); } };
  const importJson = async (f: File) => { try {
    if (f.size > MAX_PLAN_BYTES) throw new Error("File exceeds 750 KB. Choose a smaller TripFill JSON export.");
    const next = parsePlan(await f.text());
    if ((plan || (saved && "error" in saved)) && !confirm("Importing replaces your saved plan in this browser. Export your current plan first if you need a backup. Continue?")) return;
    recoveryPending.current = false; clearShareFromUrl(); setReadOnly(null); setPlan(next); setForm(withMembers({ ...next.input, ...normalizePreferences(next.input) }, next, true)); setErr(""); setShareMsg(""); setShareUrl(""); setTab("plan");
  } catch (e: Any) { setErr(friendlyError(e)); } };
  const fmtRange = (a: string, b: string) => { const o: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" }; const f = (x: string) => new Date(x + "T12:00").toLocaleDateString(undefined, o); return `${f(a)} – ${f(b)}, ${b.slice(0, 4)}`; };
  // placeLabel is imported — do not redeclare it here (a local const would crash useState on reload when a home city is already stored).

  const packItems = plan ? plan.packing.groups.flatMap((g: Any) => g.items) : [];
  const pins = plan ? pinsFor(mergeTwinsForMap(sortForFamily(plan.highlights || [], tripHasKids(plan.input, plan.packing?.settings?.members)), (h: Any) => !!scheduledHighlightDay(h.name, plan.itinerary || []) || rainBackupHighlightDays(h.name, plan.itinerary || []).length > 0), plan.itinerary || []) : [];
  const summaries: Record<string, string> = plan ? {
    map: (() => { const n = mapPinsToShow(pins, mapAll).length, d = new Set(pins.filter(p => p.day != null).map(p => p.day)).size; return `${n} ${n === 1 ? "pin" : "pins"} on the map · ${d} ${d === 1 ? "day has" : "days have"} a pin`; })(),
    weather: `${plan.weather.source === "forecast" ? "Forecast" : plan.weather.source === "mixed" ? "Forecast + typical" : "Typical"} · highs ~${deg(plan.weather.stats.avgHigh)}, lows ~${deg(plan.weather.stats.avgLow)} · ${plan.weather.stats.snowDays ? daysWord(plan.weather.stats.snowDays, "snowy") + " · " : ""}${wetDaysSummary(plan.weather.days).label}`,
    highlights: `${plan.highlights.length} sights · ${plan.highlights.slice(0, 3).map((h: Any) => h.name).join(", ")}…`,
    food: (() => { const E = eatsOf(plan); return `${E.restaurants.length} restaurants · ${E.cafes.length} coffee shops${E.restaurants.length ? " · " + E.restaurants.slice(0, 2).map((f: Any) => f.name).join(", ") + "…" : ""}`; })(),
    packing: `${packingProgress(packItems).packed}/${packingProgress(packItems).total} active items packed`,
    itinerary: `${plan.itinerary.length} days · ${(PACE_SUMMARY[plan.input.style] || "Some busy days, some easy days").toLowerCase()}`,
    prep: (() => { const pr = dedupePrepAgainstTimeline(plan.prep || defaultPrep(plan), plan.timeline); return `${pr.length} tasks, ${pr.filter((t: Any) => t.done).length} done`; })(),
    timeline: `${plan.timeline.length} tasks, ${plan.timeline.filter((t: Any) => t.done).length} done · next: ${(plan.timeline.find((t: Any) => !t.done) || {}).task || "all done"}`,
    budget: plan.legs?.length > 1 ? (() => { const parts = plan.legs.map((lg: Any) => { const L = lg.budget.currency; const t = lg.budget.lines.reduce((s: number, l: Any) => s + (Number(l.total) || 0), 0); const x = crossRate(fx, home, L); return { s: money(t, L), h: L === home ? t : x ? t / x : null }; }); const all = parts.every((p: Any) => p.h != null); return `${parts.map((p: Any) => '~' + p.s).join(' + ')}${all ? ` ≈ ${money(parts.reduce((a: number, p: Any) => a + p.h, 0), home)} total` : ''} estimate`; })() : (() => { const L = plan.budget.currency; const tot = plan.budget.lines.reduce((s: number, l: Any) => s + (Number(l.total) || 0), 0); const x = crossRate(fx, home, L); return `~${money(tot, L)}${x && home !== L ? ` ≈ ${money(tot / x, home)}` : ""} estimate`; })(),
  } : {};
  const budgetTable = (B: Any, G: (p: Any) => Any, tid = "") => <>
          <p className="muted small">Model ranges are not live quotes; your figures remain editable. Missing source/freshness details in older snapshots are unknown.</p>
          <p className="warn">{B.note}</p>
          <p className="muted small">{B.fxNote}</p>
          <p><RateLine fx={fx} home={home} local={B.currency} busy={fxBusy} onRefresh={fxRefresh} /></p>
          {(() => { const L = B.currency; const x = crossRate(fx, home, L); const conv = !!x && home !== L; const H = (n: number) => conv ? money(n / x!, home) : ""; const n = Math.max(1, Number(plan.input.travelers) || 1); const tot = B.lines.reduce((s: number, l: Any) => s + (Number(l.total) || 0), 0); const lo = B.lines.reduce((s: number, l: Any) => s + l.low, 0), hi = B.lines.reduce((s: number, l: Any) => s + l.high, 0);
          const setTotal = (v: number) => upd(p => { const cur = G(p).lines.reduce((s: number, l: Any) => s + (Number(l.total) || 0), 0); G(p).lines.forEach((l: Any) => { l.total = Math.round(cur ? (Number(l.total) || 0) * v / cur : v / G(p).lines.length); });
            // per-line rounding can leave the sum ±1–2 off what was typed (5000 → 4999); put the remainder on the biggest line
            const ls = G(p).lines, diff = Math.round(v) - ls.reduce((s: number, l: Any) => s + (Number(l.total) || 0), 0);
            if (diff && ls.length) { const big = ls.reduce((a: Any, b: Any) => (Number(b.total) || 0) > (Number(a.total) || 0) ? b : a); big.total = (Number(big.total) || 0) + diff; } });
          const Dual = ({ v, set, testid }: { v: number; set: (n: number) => void; testid?: string }) => <div className="dual"><input data-testid={testid ? testid + "-local" : undefined} aria-label={`Amount in ${L}`} type="number" className="ed num" style={{ width: `calc(${Math.max(4, String(Math.round(v)).length + 1)}ch + 2.6em)` }} value={Math.round(v)} onChange={e => set(Number(e.target.value))} /><small>{L}</small>{conv && <><input data-testid={testid ? testid + "-home" : undefined} aria-label={`Amount in ${home}`} type="number" className="ed num" style={{ width: `calc(${Math.max(4, String(Math.round(v / x!)).length + 1)}ch + 2.6em)` }} value={Math.round(v / x!)} onChange={e => set(Number(e.target.value) * x!)} /><small>{home}</small></>}</div>;
          const mx = Math.max(1, ...B.lines.map((l: Any) => Number(l.total) || 0));
          return <><div className="bars" aria-hidden data-testid={tid + "bars"}>{B.lines.map((l: Any) => <div key={l.category} className="bar"><span>{l.category}</span><div className="track"><div className="fill" style={{ width: `${Math.round((Number(l.total) || 0) / mx * 100)}%` }} /></div><b>{money(Number(l.total) || 0, L)}</b></div>)}</div><table><thead><tr><th>Category</th><th>Basis</th><th>Estimated range</th><th>Your figure ({L}{conv ? ` / ${home}` : ""})</th></tr></thead><tbody>
            {B.lines.map((l: Any, i: number) => <tr key={l.category}><td>{l.category}</td><td className="muted small">{l.basis}</td><td className="small">{l.high ? <>{money(l.low, L)}–{money(l.high, L)}{conv && <><br /><span className="muted">≈ {H(l.low)}–{H(l.high)}</span></>}</> : "—"}</td><td>{Dual({ v: Number(l.total) || 0, set: v => upd(p => { G(p).lines[i].total = Math.round(v); }) })}</td></tr>)}
            <tr><td><b>Total</b></td><td className="muted small">range {money(lo, L)}–{money(hi, L)}{conv ? ` (≈ ${H(lo)}–${H(hi)})` : ""}</td><td /><td>{Dual({ testid: tid + "total", v: tot, set: setTotal })}<small className="muted" data-testid={tid + "total-summary"}><b>{money(tot, L)}</b>{conv ? ` ≈ ${H(tot)}` : ""} · {money(tot / n, L)}{conv ? ` ≈ ${H(tot / n)}` : ""} / person</small></td></tr>
          </tbody></table></>; })()}
  </>;
  const bodies: Record<string, JSX.Element> = plan ? {
    weather: <>
          <p className={plan.weather.source !== "forecast" ? "warn" : "muted"}>{plan.weather.source === "typical" ? "📊 " : "📡 "}{T(kidWeatherNote(plan.weather.source, plan.weather.note))}</p>
          <p className="wxstat"><span><Thermometer size={15} /> Daytime high <b>{deg(plan.weather.stats.avgHigh)}</b> · night low <b>{deg(plan.weather.stats.avgLow)}</b></span><span><Droplets size={15} /> {plan.weather.stats.snowDays ? <>{daysWord(plan.weather.stats.snowDays, "snowy")}{plan.weather.stats.rainyDays ? " · " : ""}</> : null}{plan.weather.stats.rainyDays || !plan.weather.stats.snowDays ? <>{daysWord(plan.weather.stats.rainyDays, "rainy")}</> : null}</span></p>
          {(() => { const line = passingShowersLine(plan.weather.days); return line ? <p className="muted small" data-testid="passing-showers">{T(line)}</p> : null; })()}
          {plan.weather.legs?.length > 1 && <ul className="small wx-legs" data-testid="leg-weather">{plan.weather.legs.map((l: Any) => <li key={l.name}><b>{l.name}</b>: daytime high {deg(l.stats.avgHigh)} · night low {deg(l.stats.avgLow)} · {l.stats.snowDays ? daysWord(l.stats.snowDays, "snowy").toLowerCase() : ""}{l.stats.snowDays && l.stats.rainyDays ? " · " : ""}{l.stats.rainyDays || !l.stats.snowDays ? daysWord(l.stats.rainyDays, "rainy").toLowerCase() : ""}</li>)}</ul>}
          <div className="wx">{plan.weather.days.map((d: Any, i: number) => <div key={d.date} className={"wxd" + (d.typical ? " typical" : "")}>{plan.legs?.length > 1 && <small className="legtag">{d.leg}</small>}{d.typical && <small className="wx-typical">Guess from past years</small>}<b>{new Date(d.date + "T12:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}</b><WxIcon s={d.summary} muted={!!d.typical} /><span className="temp">{deg(d.tmax)} <small>/ {deg(d.tmin)}</small></span><small>{d.typical ? T(formatDayWeather(d)) : <>{weatherLabel(d, plan.weather.source)} · {T(formatDayWeather(d))}</>}</small>{d.receivedAt && <small className="muted">Data received {new Date(d.receivedAt).toLocaleString()}</small>}{(() => { const line = T(whatToWear(d)); return line ? <small className="wx-wear" data-testid="what-to-wear">What to wear: {line}</small> : null; })()}</div>)}</div>
    </>,
    highlights: <>
          {(() => { const kids = tripHasKids(plan.input, plan.packing?.settings?.members); const raw = (plan.highlights || []).filter((h: Any) => !isInfrastructureSight(h) && !isIndustrialOrAirportBeach(h) && !(kids && isUnsolicitedReligiousAttraction(h, plan.input?.interests || "")) && !(kids && isDullBuildingForKids(h)) && !isKnownClosedSight(h) && !isRedundantHighlightCard(h, plan.highlights || [], !!scheduledHighlightDay(h.name, plan.itinerary || [])) && !(kids && isEmptyCardForKids(h, !!scheduledHighlightDay(h.name, plan.itinerary || [])))); const list = dropSamePlaceTwins(sortForFamily(raw, kids), (h: Any) => !!scheduledHighlightDay(h.name, plan.itinerary || []) || rainBackupHighlightDays(h.name, plan.itinerary || []).length > 0); const row = (h: Any, idx: number, group: Any[]) => { const i = plan.highlights.indexOf(h); const prev = group[idx - 1] as Any | undefined; const day = scheduledHighlightDay(h.name, plan.itinerary || []); const rd = day ? [] : rainBackupHighlightDays(h.name, plan.itinerary || []); const reason0 = highlightReason(h, kids, { smallChild: hasChildUnder(8, plan.input, plan.packing?.settings?.members) }); const reason = rd.length || day ? dropRainReason(reason0) : reason0; return <li key={i}>{plan.legs?.length > 1 && h.leg !== prev?.leg && <h3 className="leghead">📍 {h.leg}</h3>}
            {beachCardIcon(h.name) ? <span className="hl-title"><span className="hl-icon" aria-hidden="true" data-testid="hl-beach-icon">{beachCardIcon(h.name)}</span><Editable value={h.name} onChange={v => upd(p => { p.highlights[i].name = v; })} /></span> : <Editable value={h.name} onChange={v => upd(p => { p.highlights[i].name = v; })} />}{day && <span className="tag hl-day" data-testid="hl-day">{day.dayN}</span>}{rd.length > 0 && <span className="tag hl-day hl-rain-day" data-testid="hl-rain-day">🌧 {rd.join(" & ")} if it rains</span>}<span className={"tag where " + (h.setting || (h.indoor ? "indoor" : "outdoor"))} data-testid="hl-where">{settingLabel(h.setting || (h.indoor ? "indoor" : "outdoor"))}</span>{reason && <small className="muted hl-reason"> {reason}</small>}
            {(() => { const desc = usefulHighlightDescription(h, { kids }); return desc || h.descEdited ? <Editable multiline value={desc} placeholder={T("Tap to write about this place")} onChange={v => upd(p => { p.highlights[i].description = v; p.highlights[i].descEdited = true; })} /> : null; })()}
            {(() => { const tip = kids ? kidHikeTip(h) : undefined; return tip ? <small className="hl-hike-tip" data-testid="hl-hike-tip">🥾 {T(tip)}</small> : null; })()}
            <small className="muted hl-source" data-testid="hl-source">{(() => { const lab = kidSourceLabel(h.source, h.name); const link = h.url ? <a href={safeUrl(h.url)} target="_blank" rel="noopener noreferrer">{lab}</a> : lab; return lab === MORE_ABOUT_PLACE ? (h.url ? <>{link} · check official site for hours & prices</> : "Check official site for hours & prices") : <>Source: {link} · check official site for hours & prices</>; })()}</small>
          </li>; }; const scheduled = list.filter((h: Any) => scheduledHighlightDay(h.name, plan.itinerary || [])); const unplanned = list.filter((h: Any) => !scheduledHighlightDay(h.name, plan.itinerary || [])); const rainy = unplanned.filter((h: Any) => rainBackupHighlightDays(h.name, plan.itinerary || []).length > 0); const more = unplanned.filter((h: Any) => !rainy.includes(h)); const extraRain = rainChipsWithoutCards(plan.itinerary || [], [...scheduled, ...rainy].map((h: Any) => h.name)); const firstDay = (ds: string[]) => Math.min(...ds.map(x => Number(x.replace(/\D+/g, "")) || 99)); const rainRows = [...rainy.map((h: Any) => ({ key: firstDay(rainBackupHighlightDays(h.name, plan.itinerary || [])), h })), ...extraRain.map(c => ({ key: firstDay(c.days), c }))].sort((a, b) => a.key - b.key); return <>
            {scheduled.length > 0 && <><h3 className="hl-sub" data-testid="hl-in-days">In your days</h3><ol className="hl">{scheduled.map((h: Any, idx: number) => row(h, idx, scheduled))}</ol></>}
            {rainRows.length > 0 && <><h3 className="hl-sub" data-testid="hl-rainy-ideas">Rainy-day ideas (only if it rains)</h3><ol className="hl">{rainRows.map((r: Any, idx: number) => r.h ? row(r.h, idx, rainy) : <li key={"rain-" + r.c.name} data-testid="hl-rain-extra"><span className="hl-title hl-plain-name">{T(r.c.name)}</span><span className="tag hl-day hl-rain-day" data-testid="hl-rain-day">🌧 {r.c.days.join(" & ")} if it rains</span><span className="tag where indoor" data-testid="hl-where">{settingLabel("indoor")}</span>{r.c.hint && <p className="hl-rain-hint">{T(r.c.hint[0].toUpperCase() + r.c.hint.slice(1))}</p>}<small className="muted hl-source" data-testid="hl-source">{T("Check the official site for hours & prices")}</small></li>)}</ol></>}
            {more.length > 0 && <><h3 className="hl-sub" data-testid="hl-more-ideas">More ideas (not in your days)</h3><ol className="hl">{more.map((h: Any, idx: number) => row(h, idx, more))}</ol></>}
          </>; })()}
    </>,
    food: <>
          {(() => { const E0 = eatsOf(plan); const kids = tripHasKids(plan.input, plan.packing?.settings?.members); const drop = (list: Any[]) => (list || []).filter((e: Any) => !isJunkEat(e) && !isSportsBar(e) && !isParkOrPlazaDinner(e) && !isBarWordName(e?.name) && !isPubVenue(e)); const kidRestaurants = kids ? drop(E0.restaurants) : E0.restaurants; const treats = kids ? kidRestaurants.filter((e: Any) => isBakeryOrTreat(e)) : []; const gR = groupBranches<Any>(sortForFamily(kids ? kidRestaurants.filter((e: Any) => !treats.includes(e)) : E0.restaurants, kids)), gC = groupBranches<Any>(sortForFamily(kids ? [...drop(E0.cafes), ...treats] : E0.cafes, kids)); const E = { restaurants: gR.list, cafes: gC.list }; const branchesOf = (f: Any) => gR.branches.get(f) || gC.branches.get(f) || 1; const list = (k: "restaurants" | "cafes") => E[k].length ? <ul className="hl eats">{E[k].map((f: Any, i: number) => { const src: "restaurants" | "cafes" = E0[k].includes(f) ? k : (k === "cafes" ? "restaurants" : "cafes"); const orig = E0[src].indexOf(f); const prev = E[k][i - 1] as Any | undefined; return <li key={orig >= 0 ? `${src}:${orig}` : i}>{plan.legs?.length > 1 && f.leg && f.leg !== prev?.leg && <h3 className="leghead">📍 {f.leg}</h3>}<Editable value={f.name} onChange={v => upd(p => { if (orig >= 0) p.eats[src][orig].name = v; })} />{(() => { const lab = eatTagLabel(f.tag, k, treats.includes(f)) || (k === "restaurants" && !treats.includes(f) ? eatCuisineLabel(f) : ""); return lab ? <span className="tag eat" data-testid="eat-tag">{lab}</span> : null; })()}{(f.km != null || f.area) && <small className="muted"> {[f.area, f.km != null ? `${formatPlaceDistance(f.km, placeDistanceUnit((plan.legs?.length > 1 && plan.legs.find((l: Any) => l.place?.name === f.leg)?.place?.countryCode) || plan.place?.countryCode))} from the ${T("centre")}` : ""].filter(Boolean).join(" · ")}</small>}{f.description && <div className="gloss">{tidyBlurb(f.description)}</div>}{branchesOf(f) > 1 && <p className="muted small" data-testid="eat-branches">{sameNamePlacesLine(branchesOf(f))}</p>}<p className="muted small">Check hours &amp; menus before you go.</p><small className="muted"> {(() => { const text = kidSourceText(f.source); return safeUrl(f.sourceUrl) ? <a href={safeUrl(f.sourceUrl)} target="_blank" rel="noopener noreferrer" data-testid="eat-source">{text}</a> : <span data-testid="eat-source">{text}</span>; })()}{safeUrl(f.url) && f.url !== f.sourceUrl && <> · <a href={safeUrl(f.url)} target="_blank" rel="noopener noreferrer">Website / details</a></>}{f.lat != null && <> · <a href={`https://www.openstreetmap.org/?mlat=${f.lat}&mlon=${f.lon}#map=18/${f.lat}/${f.lon}`} target="_blank" rel="noopener noreferrer">map</a></>}</small></li>; })}</ul> : <p className="muted small">{plan.eats ? `No ${k === "cafes" ? "coffee shops" : "restaurants"} found nearby right now — try regenerating in a minute.` : "This plan was saved before TripFill 1.4 — regenerate it to see local restaurants and coffee shops."}</p>;
            return <><p className="muted small">Check hours &amp; menus before you go. Always check allergies with the restaurant — ask a grown-up.</p><MoreInfo><p className="muted small">These are source listings, not ratings or guaranteed recommendations. Local-cuisine ordering uses incomplete metadata; it is not a verified authenticity ranking.</p></MoreInfo>{(E.restaurants.length < 5 || E.cafes.length < 3) && <p className="warn" data-testid="limited-eats">{limitedEatsLine(E.restaurants.length, E.cafes.length)} For more, a grown-up can {safeUrl(plan.guideUrl) ? <a href={safeUrl(plan.guideUrl)} target="_blank" rel="noopener noreferrer">check the city guide</a> : "ask the local tourist office"}.</p>}<h3>🍽 Restaurants</h3>{list("restaurants")}<h3>☕ Coffee shops{treats.length ? " & treats" : ""}</h3>{list("cafes")}</>; })()}
          <p className="muted small" data-testid="food-sources">{(() => { const links = kidSourceLinks(plan.sources); return <>{links.length > 1 ? "Sources" : "Source"}: {links.map((l, j) => <span key={l.label}>{j ? " · " : ""}{safeUrl(l.url) ? <a href={safeUrl(l.url)} target="_blank" rel="noopener noreferrer">{l.label}</a> : l.label}</span>)}</>; })()}{plan.aiPolished ? " · some words lightly reworded by AI" : ""}</p>
    </>,
    packing: <PackingWorkspace key={`${plan.generatedAt}:${plan.place.name}:${plan.input.start}:${readOnly || "own"}`} plan={plan} readOnly={!!readOnly} settingsSlot={settingsSlot} openSettings={() => setSettingsOpen(true)} onTravelMode={changeTravelMode} onActivities={ids => { setForm((f: Any) => syncActivityInput({ ...f }, ids)); setPlan((p: Any) => { const c = structuredClone(p); c.input = syncActivityInput(c.input || {}, ids); return c; }); }} onRefreshPlan={() => setPlan((p: Any) => applyActivities(p, resolveActivities(p.input)))} onChange={packing => upd(p => { p.packing = packing; })} T={T} />,
    itinerary: <>
          {plan.itinerary.map((d: Any, i: number) => <div key={d.date} className="day"><h3>{d.label}{plan.legs?.length > 1 && d.leg && <span className="legtag"> 📍 {d.leg}</span>} <small className="muted">{T(dayHeadingWeather(d.weather, i === 0))}{!/(forecast|seasonal estimate)/i.test(d.weather) && ` · ${weatherLabel(plan.weather.days.find((w: Any) => w.date === d.date), plan.weather.source)}`}</small></h3>
            {(["morning", "afternoon", "evening"] as const).map(k => <div key={k} className="slot"><span>{k}</span><Editable wrap fit testid="slot-text" value={T(d[k])} onChange={v => upd(p => { p.itinerary[i][k] = v; })} /></div>)}
            {(() => { const w = plan.weather?.days?.find((x: Any) => x.date === d.date); if (!w) return null; const line = T(whatToWear(w)); return line ? <p className="wx-wear" data-testid="what-to-wear">What to wear: {line}</p> : null; })()}
            {d.rainyBackup && (() => { const kind = precipKind(plan.weather.days.find((w: Any) => w.date === d.date) || {}); const dryTrip = !plan.weather?.stats?.rainyDays && !plan.weather?.stats?.snowDays; const hint = rainSwitchHint(d.rainyBackup, true); const far = farRainBackupHint(d, plan.highlights || [], plan.place); const box = <div className="slot"><span>{backupSlotLabel(kind, dryTrip)}</span><Editable wrap fit testid="slot-text" value={T(d.rainyBackup)} onChange={v => upd(p => { p.itinerary[i].rainyBackup = v; })} />{hint ? <small className="muted rain-switch" data-testid="rain-switch">{hint}</small> : null}{far ? <small className="muted rain-far" data-testid="rain-far">🚗 {T(far)}</small> : null}</div>; return tuckRainBackup(kind, dryTrip) ? <details className="rain-tuck noprint" data-testid="rain-tuck"><summary>{RAIN_TUCK_SUMMARY}</summary>{box}</details> : box; })()}
            <DayNotes value={T(d.notes || "")} readOnly={!!readOnly} onChange={v => upd(p => { p.itinerary[i].notes = v; })} />
          </div>)}
    </>,
    prep: <>
          <p className="muted small">Tick these off in the days before you go — saved with this plan.</p>
          {groupPrepTasks(dedupePrepAgainstTimeline(plan.prep || defaultPrep(plan), plan.timeline)).map(g => <div key={g.when} className="prep-group" data-testid={`prep-group-${g.when}`}>
            <h3>{g.label}</h3>
            {g.items.map((t: Any) => <div key={t.id} className="pk" data-testid="prep-item"><ChecklistCheckbox aria-label={T(t.task)} checked={t.done} onChange={e => upd(p => { p.prep = p.prep || defaultPrep(p); const row = p.prep.find((x: Any) => x.id === t.id); if (row) row.done = e.target.checked; })} /><ChecklistText value={T(t.task)} onChange={v => upd(p => { p.prep = p.prep || defaultPrep(p); const row = p.prep.find((x: Any) => x.id === t.id); if (row) row.task = v; })} />{t.why && <small className="why">{T(t.why)}</small>}{prepOwnerHint(t.task, t.grownUp) && <small className="prep-owner muted">{prepOwnerHint(t.task, t.grownUp)}</small>}<GrownUpBadge name={t.task} flagged={t.grownUp} /><button className="x noprint" aria-label="Remove task" onClick={() => upd(p => { p.prep = p.prep || defaultPrep(p); p.prep = p.prep.filter((x: Any) => x.id !== t.id); })}>×</button></div>)}
          </div>)}
          <button className="add noprint" onClick={() => upd(p => { p.prep = p.prep || defaultPrep(p); p.prep.push({ id: crypto.randomUUID(), task: "New task", done: false }); })}>+ add</button>
    </>,
    timeline: <>
          {plan.timeline.map((t: Any, i: number) => <div key={t.id} className="pk"><ChecklistCheckbox aria-label={T(t.task)} checked={t.done} onChange={e => upd(p => { p.timeline[i].done = e.target.checked; })} /><input type="date" className="ed date" value={t.due} onChange={e => upd(p => { p.timeline[i].due = e.target.value; })} /><ChecklistText value={T(t.task)} onChange={v => upd(p => { p.timeline[i].task = v; })} /><GrownUpBadge name={t.task} /></div>)}
    </>,
    map: <><DeferredMapView pins={mapPinsToShow(pins, mapAll)} center={(plan.legs?.length > 1 ? plan.legs.map((l: Any) => l.place) : [plan.place]).map((q: Any) => ({ lat: q.lat, lon: q.lon, name: q.name }))} route={plan.legs?.length > 1}
      legend={[...plan.itinerary.map((d: Any, i: number) => ({ label: `Day ${i + 1}`, color: DAY_COLORS[i % DAY_COLORS.length] })).filter((_: Any, i: number) => pins.some(p => p.day === i)), ...(mapPinsToShow(pins, mapAll).some(p => p.day == null) ? [{ label: "Other places (not in your days)", color: "#c4c7cf" }] : [])]} />
      {hiddenMapPinCount(pins, mapAll) > 0 || (mapAll && pins.some(p => p.day == null) && pins.some(p => p.day != null)) ? <button type="button" className="linkish noprint" data-testid="map-show-all" aria-pressed={mapAll} onClick={() => setMapAll(v => !v)}>{mapAll ? "Show only places in your days" : `Show ${hiddenMapPinCount(pins, false)} other ${hiddenMapPinCount(pins, false) === 1 ? "place" : "places"} on the map`}</button> : null}
      {(() => { const miss = daysWithoutPins(pins, plan.itinerary || []); return miss.length && miss.length < (plan.itinerary || []).length ? <p className="muted small" data-testid="map-missing-days">{mapMissingDaysLine(miss)}</p> : null; })()}</>,
    budget: plan.legs?.length > 1 ? <>
          {plan.legs.map((lg: Any, k: number) => <div key={k} className="legblock" data-testid={`leg${k}-budget`}><h3>📍 Leg {k + 1}: {lg.place.name} <small className="muted">{lg.start} → {lg.end} · {lg.nights} night(s)</small></h3>{budgetTable(lg.budget, (p: Any) => p.legs[k].budget, `leg${k}-`)}</div>)}
          {(() => { const n = Math.max(1, Number(plan.input.travelers) || 1); const toHome = (amt: number, cur: string) => { const x = crossRate(fx, home, cur); return x ? amt / x : null; };
            const parts = plan.legs.map((lg: Any) => { const t = lg.budget.lines.reduce((s: number, l: Any) => s + (Number(l.total) || 0), 0); return { t, cur: lg.budget.currency, h: toHome(t, lg.budget.currency) }; });
            const ok = parts.every((x: Any) => x.h != null); const sum = parts.reduce((s: number, x: Any) => s + (x.h || 0), 0);
            return <p className="grand" data-testid="grand-total"><b>Trip total:</b> {parts.map((x: Any) => money(x.t, x.cur)).join(" + ")}{ok ? <> = <b>{money(sum, home)}</b> · {money(sum / n, home)} / person</> : <span className="muted"> (no exchange rate to add them up in {home})</span>}</p>; })()}
        </> : budgetTable(plan.budget, (p: Any) => p.budget),
  } : {};

  const roBodies = readOnly ? Object.fromEntries(Object.entries(bodies).map(([k, v]) => [k, k === "packing" ? v : <fieldset key={k} className="ro" disabled>{v}</fieldset>])) : bodies;
  const tabBodies = (t: TabId) => Object.fromEntries((TABS.find(x => x.id === t)!.secs as readonly string[]).filter(k => roBodies[k]).map(k => [k, roBodies[k]]));
  const [endEditing, setEndEditing] = useState(false);
  const dates = dateWarnings(form.start, form.end, plus(0), { endEditing });
  return (
    <div className={"wrap" + (plan ? " compact" : "")}>
      <div className="topbar noprint"><div className="brand"><span className="logo"><Plane size={18} /></span>TripFill</div><SettingsMenu open={settingsOpen} setOpen={setSettingsOpen} unit={unit} setUnit={setUnit} distanceUnit={distanceUnit} setDistanceUnit={chooseDistance} slotRef={setSettingsSlot}>
          {!plan && <section aria-label="Travelers" data-testid="settings-travelers"><h3>Travelers</h3>
            <TravelerFields T={T} idPrefix="settings-form-traveler" members={travelerRows(form.members, form.travelers)} onEdit={(id, patch) => setForm((f: Any) => ({ ...f, members: editTraveler(f.members, f.travelers, id, patch) }))} onEditAll={type => setForm((f: Any) => ({ ...f, members: setAllTypes(f.members, f.travelers, type) }))} />
          </section>}
        </SettingsMenu></div>
      <header className="hero noprint"><HeroArt /><span className="eyebrow"><MapPin size={14} />Free · no sign-up · works offline</span><h1>Your next adventure, <em>beautifully planned.</em></h1><p>Destination and dates in — weather, highlights, local restaurants & coffee, packing list and a day-by-day plan out. Everything stays editable and saved in this browser.</p></header>

      {recoveryPending.current && <button className="ghost noprint" onClick={() => { const a = document.createElement("a"); const u = URL.createObjectURL(new Blob([localStorage.getItem(KEY) || ""], { type: "application/json" })); a.href = u; a.download = "tripfill-browser-recovery.json"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }}>Download original browser data for recovery</button>}
      {err && <div className="card error" role="alert">{err}</div>}
      {plan && <>
        {readOnly && <div className="card shared noprint" data-testid="shared-banner"><b>👀 Shared plan (read-only)</b> — {readOnly === "server" ? "loaded from this TripFill server" : "decoded from the link itself"}. Your own saved plan is untouched.
          <div className="chips"><button onClick={importShared}><Download size={16} />Import as my plan</button><button className="ghost" onClick={closeShared}>Close</button></div></div>}
      </>}
      <div className="tabs noprint" role="tablist" aria-label="TripFill sections">{TABS.map((t, i) => { const dis = !plan && t.id !== "plan"; return <button key={t.id} role="tab" id={`tab-${t.id}`} ref={el => { tabRefs.current[t.id] = el; }} aria-selected={activeTab === t.id} aria-controls={`panel-${t.id}`} aria-disabled={dis || undefined} tabIndex={activeTab === t.id ? 0 : -1} disabled={dis} title={dis ? "Generate a plan first" : undefined} className={activeTab === t.id ? "on" : ""} onClick={() => setTab(t.id)} onKeyDown={e => onTabKey(e, i)}><span aria-hidden>{t.icon}</span> {t.label}</button>; })}</div>
      {!plan && <p className="muted small tabs-hint noprint">Packing & Prep and Budget unlock once you generate a plan.</p>}
      <div role="tabpanel" id="panel-plan" aria-labelledby="tab-plan" hidden={activeTab !== "plan"}>
      {seenTabs.plan && (<>
      {!online && <div className="card warn noprint" data-testid="offline">📴 You're offline — showing your last saved plan. Editing works and is saved in this browser; generating a new plan, the map tiles and live rates need a connection.</div>}
      {!readOnly && plan && !editTrip && <div className="card trip-edit-bar noprint" data-testid="trip-edit-bar">{tripEditBar(plan)} — <button type="button" className="linkish" data-testid="edit-trip" onClick={() => setEditTrip(true)}>Edit</button></div>}
      {!readOnly && (editTrip || !plan) && <form className="card form noprint" data-testid="trip-form" onKeyDown={e => { if (blocksImplicitSubmit(e.key, e.target as HTMLInputElement)) e.preventDefault(); }} onSubmit={e => { e.preventDefault(); if (!isGenerateSubmit((e.nativeEvent as SubmitEvent).submitter)) return; if (dates.order || dateWarnings(form.start, form.end, plus(0)).order) { setEndEditing(false); return; } if (dates.past && !window.confirm("That day is in the past. Plan it anyway? Weather will be typical for the season, not a forecast.")) return; generate(); }}>
        <fieldset className="form-step" data-testid="step-where"><legend>1 Where</legend>
          <p className="step-help muted small">Type the city you're visiting, and home if you know it.</p>
          <label className="wide">Destination<input required placeholder="e.g. Lisbon" value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value })} /></label>
          <HomeCityField value={homeCity} onChange={setHomeCity} text={homeText} onText={t => { setHomeText(t); setHomeErr(""); }} error={homeErr} />
        </fieldset>
        <fieldset className="form-step" data-testid="step-when"><legend>2 When</legend>
          <p className="step-help muted small">Pick the first and last day of the trip.</p>
          <label>Start<input type="date" required min="1900-01-01" max="2999-12-31" value={form.start} onChange={e => setForm({ ...form, start: e.target.value })} />{dates.past && <small className="warn" data-testid="past-warning" role="alert">{dates.past}</small>}</label>
          <label>End<input type="date" required min="1900-01-01" max="2999-12-31" data-testid="end-date" value={form.end} onFocus={() => setEndEditing(true)} onBlur={() => setEndEditing(false)} onChange={e => setForm({ ...form, end: e.target.value })} />{dates.order && <small className="warn" data-testid="end-before-start" role="alert">{dates.order}</small>}</label>
          {dates.long && <p className="warn small wide" data-testid="trip-too-long" role="alert">{dates.long}</p>}
          {(form.legs || []).length > 0 && <div className="wide legs" data-testid="legs">
            <small className="muted">Leg 1: <b>{form.destination || "first city"}</b> from {form.start}. Each next city starts on its travel day; the trip ends {form.end}.</small>
            {form.legs.map((l: Any, k: number) => <div key={k} className="legrow" data-testid={`leg-row-${k}`}>
              <label>Then city {k + 2}<input required placeholder="e.g. Porto" value={l.destination} onChange={e => setForm({ ...form, legs: form.legs.map((x: Any, j: number) => j === k ? { destination: e.target.value, start: x.start } : x) })} /></label>
              <label>Travel day<input type="date" required value={l.start} min={(form.legs[k - 1]?.start) || form.start} max={form.end} onChange={e => setForm({ ...form, legs: form.legs.map((x: Any, j: number) => j === k ? { ...x, start: e.target.value } : x) })} /></label>
              <button type="button" className="x" aria-label="Remove city" onClick={() => setForm({ ...form, legs: form.legs.filter((_: Any, j: number) => j !== k) })}>×</button>
            </div>)}
          </div>}
          <button type="button" className="ghost wide addleg" data-testid="add-leg" onClick={() => { const prev = (form.legs || []).at(-1)?.start || form.start; const a = new Date(prev + "T12:00").getTime(), b = new Date(form.end + "T12:00").getTime(); const mid = new Date(a + Math.max(86400000, Math.round((b - a) / 2 / 86400000) * 86400000)).toISOString().slice(0, 10); setForm({ ...form, legs: [...(form.legs || []), { destination: "", start: mid > form.end ? form.end : mid }] }); }}>+ Add another city</button>
        </fieldset>
        <fieldset className="form-step who-step" data-testid="step-who"><legend>3 Who</legend>
          <p className="step-help muted small">How many people are coming? You can add names and ages if you like.</p>
          <label>Travelers<input type="number" min={1} max={20} value={form.travelers} onChange={e => setForm({ ...form, travelers: e.target.value })} /></label>
          <fieldset className="wide travelers-q" data-testid="who-traveling"><legend>{T("Who’s travelling?")}</legend>
            <p className="muted small">Add a name and type for each traveler so every person gets their own packing list from the start. Both are optional, and you can change them later in ⚙ Settings → Packing. Changes here apply when you press Generate.</p>
            <TravelerFields T={T} idPrefix="form-traveler" members={travelerRows(form.members, form.travelers)} onEdit={(id, patch) => setForm((f: Any) => ({ ...f, members: editTraveler(f.members, f.travelers, id, patch) }))} onEditAll={type => setForm((f: Any) => ({ ...f, members: setAllTypes(f.members, f.travelers, type) }))} />
          </fieldset>
        </fieldset>
        <fieldset className="form-step" data-testid="step-how"><legend>4 How you'll get there</legend>
          <p className="step-help muted small">Flying or driving? We'll use that for travel time and packing.</p>
          <TravelModeField value={form.travelMode === "driving" ? "driving" : "flying"} onChange={m => setForm({ ...form, travelMode: m })} hint={plan ? "Applies when you press Generate — it does not change the plan already on the page. To update this plan without a new weather fetch, use the travel card or ⚙ Settings → Packing." : "Drive times use a typical road route when one is available (traffic is not included). Old trips without a saved choice default to Driving under about 300 km, otherwise Flying."} />
        </fieldset>
        <fieldset className="form-step" data-testid="step-like"><legend>5 What you like</legend>
          <p className="step-help muted small">Tell us the kind of trip you want, and anything you really hope to do.</p>
          <div className="like-selects" data-testid="like-selects">
            <label>Purpose<select value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })}>{["Leisure", "Business", "Family", "Celebration", "Adventure", "Other"].map(x => <option key={x}>{x}</option>)}</select></label>
          <label>How busy should days be?<select value={form.style} onChange={e => setForm({ ...form, style: e.target.value })} aria-label="How busy should days be?">{(["Slow", "Mix", "Packed"] as const).map(x => <option key={x} value={x}>{PACE_CHOICE[x]}</option>)}</select></label>
          <label>How much walking?<select value={form.walkingTolerance || "standard"} onChange={e => setForm({ ...form, walkingTolerance: e.target.value })} aria-label="How much walking?"><option value="low">A little</option><option value="standard">Some</option><option value="high">Lots</option></select></label>
          <label>Dietary preference<select value={form.dietaryNeeds || "none"} onChange={e => setForm({ ...form, dietaryNeeds: e.target.value })}>{[["none", "No preference"], ["vegetarian", "Vegetarian"], ["vegan", "Vegan"], ["gluten_free", "Gluten-free"], ["halal", "Halal"]].map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select></label>
          </div>
          <p className="muted small wide">A little walking means shorter outings; we have not checked step-free access. Always check allergies with the restaurant — ask a grown-up.</p>
          <MoreInfo><p className="muted small">A little walking takes priority over hiking, skiing and walking-tour presets. Dietary tags are incomplete: source-tagged matches are preferred, name hints stay unverified, unknown venues stay visible and known conflicts are left out. Confirm ingredients and cross-contact directly — this is not an allergy-safety guarantee.</p></MoreInfo>
          <ActivityPicker value={resolveActivities(form)} interests={form.interests} destination={form.destination} disabled={!!readOnly} onChange={(ids: ActivityId[]) => setForm((f: Any) => syncActivityInput({ ...f }, ids))} onInterests={text => setForm((f: Any) => ({ ...f, interests: text }))} />
        </fieldset>
        <GrownUpNote show={showGrownUpNote(form)} />
        <GenerateButton online={online} invalid={!!dates.order} />
      </form>}
      <GenerateProgress />
      {matches && !readOnly && <div className="card noprint"><b>Which one did you mean?</b><p className="muted small">We&apos;ll use the first one unless you pick another.</p><div className="chips">{matches.slice(0, 4).map((m: Any, i: number) => <button key={m.id} className={i === 0 ? "on" : ""} onClick={() => generate(m)}>{placeLabel(m)}<small className="muted"> — {placeKindLabel(m)}</small></button>)}</div></div>}

      {plan && <>
        {!(editTrip && !readOnly) && <GrownUpNote show={showGrownUpNote(form, plan)} />}
        <section className="card trip-head" id="trip-summary">
          <div className="kicker"><MapPin size={14} />{plan.legs?.length > 1 ? `${plan.legs.length}-city trip` : plan.trip?.domestic === false ? "Trip to another country" : plan.trip?.domestic ? "Trip in your own country" : "Your trip"}</div>
          <h2>{plan.legs?.length > 1 ? plan.title : placeLabel(plan.place)}</h2>
          <p className="dates">{fmtRange(plan.input.start, plan.input.end)}</p>
          <p className="muted">{plan.input.travelers} {Number(plan.input.travelers) === 1 ? "person" : "people"} · {resolveTravelMode(plan.input, plan.trip?.distanceKm) === "driving" ? "Driving" : "Flying"} · {plan.input.purpose} · {PACE_SUMMARY[plan.input.style] || "Some busy days, some easy days"} · {WALKING_LABEL[plan.input.walkingTolerance || "standard"] || "Some"} walking{plan.input.dietaryNeeds && plan.input.dietaryNeeds !== "none" ? ` · ${String(plan.input.dietaryNeeds).replace(/_/g, " ")} food` : ""}{plan.input.interests ? ` · ${plan.input.interests}` : ""}{resolveActivities(plan.input).length ? ` · ${formatActivities(resolveActivities(plan.input))}` : ""}</p>
          {plan.matches?.length > 1 && <WrongPlace alts={plan.matches.filter((m: Any) => m.id !== plan.place.id).slice(0, 4)} onPick={m => generate(m)} resolved={isSettlementPlace(plan.place)} />}
          <div className="stats" data-testid="stats">
            <div className="stat"><CalendarDays size={18} /><div><b>{plan.itinerary.length} days</b><small>{plan.input.start} → {plan.input.end}</small></div></div>
            <div className="stat"><Users size={18} /><div><b>{plan.input.travelers}</b><small>{Number(plan.input.travelers) === 1 ? "person" : "people"}</small></div></div>
            <div className="stat"><WxIcon s={plan.weather.days[0]?.summary || ""} /><div><b>{deg(plan.weather.stats.avgHigh)} / {deg(plan.weather.stats.avgLow)}</b><small>day high / night low · {plan.weather.stats.snowDays ? daysWord(plan.weather.stats.snowDays, "snowy") : ""}{plan.weather.stats.snowDays ? " · " : ""}{wetDaysSummary(plan.weather.days).label}</small></div></div>
            <div className="stat"><Wallet size={18} /><div><b>{(summaries.budget || "").replace(/ estimate$/, "").split(" ≈ ").pop()}</b><small>budget estimate</small></div></div>
          </div>
          {plan.legs?.length > 1 && <div className="route" data-testid="route">{plan.legs.map((lg: Any, k: number) => <span key={k}>{k > 0 && <span className="hop">→ {lg.fromPrev?.flightLabel || "travel"} →</span>}<b>📍 {lg.place.name}</b> <small className="muted">{lg.place.country} · {lg.start.slice(5)}–{lg.end.slice(5)} · {lg.nights} night(s)</small>{lg.alternatives?.length > 0 && !readOnly && <WrongPlace label="Not the right place? Pick another" alts={lg.alternatives.slice(0, 3)} onPick={a => { const L = plan.input.legs.map((x: Any, j: number) => j === k - 1 ? { ...x, place: a } : x); setForm({ ...form, legs: L.map(({ destination, start }: Any) => ({ destination, start })) }); generate(plan.place, L); }} resolved />}</span>)}</div>}
          <Snapshot trip={plan.trip} dest={plan.place} mode={resolveTravelMode(plan.input, plan.trip?.distanceKm)} onMode={changeTravelMode} readOnly={!!readOnly} distanceUnit={distanceUnit} />
          {jetLagNote(plan.place?.name, plan.trip?.tzDiffHours) && <p className="muted" data-testid="jet-lag">{jetLagNote(plan.place?.name, plan.trip?.tzDiffHours)}</p>}
          <a href="#day-by-day" className="jump-itin noprint" data-testid="jump-itinerary" onClick={e => { e.preventDefault(); setTab("plan"); setLayout(l => ({ ...l, hidden: l.hidden.filter(x => x !== "itinerary"), collapsed: l.collapsed.filter(x => x !== "itinerary") })); const go = () => document.getElementById("day-by-day")?.scrollIntoView({ behavior: "smooth", block: "start" }); requestAnimationFrame(() => requestAnimationFrame(go)); }}>Day by day ↓</a>
          {plan.activityNotes?.length > 0 && <div className="muted small" data-testid="activity-notes">{plan.activityNotes.map((n: string, i: number) => <p key={i}>{T(planTipText(n))}</p>)}</div>}
          {plan.capped && <p className="warn">Trips longer than 14 days: weather & itinerary cover the first 14 days.</p>}
        </section>

        <LayoutBar layout={layout} setLayout={setLayout} titles={TITLES} />
        <SectionList layout={layout} setLayout={setLayout} titles={TITLES} summaries={summaries} bodies={tabBodies("plan")} />
        <p className="muted small">Weather: Open-Meteo · Places: Wikivoyage / Wikipedia (CC BY-SA) · OpenStreetMap. Generated {new Date(plan.generatedAt).toLocaleString()}.</p>
      </>}
      </>)}
      </div>
      {plan && <>
        <div role="tabpanel" id="panel-pack" aria-labelledby="tab-pack" hidden={activeTab !== "pack"}>
          {seenTabs.pack && <PackTab layout={layout} setLayout={setLayout} titles={TITLES} summaries={summaries} packing={roBodies.packing} prep={roBodies.prep} timeline={roBodies.timeline} />}
        </div>
        <div role="tabpanel" id="panel-money" aria-labelledby="tab-money" hidden={activeTab !== "money"}>
          {seenTabs.money && <>
          <section className="card">
            <div className="moneycard" data-testid="money-card"><b>Money</b>{(plan.legs?.length > 1 ? [...new Set(plan.legs.map((l: Any) => l.budget.currency))] as string[] : [plan.budget?.localCurrency || plan.budget?.currency || home]).map((c: string, i: number) => <RateLine key={c} compact fx={fx} home={home} local={c} shownIn={i === 0 && !(plan.legs?.length > 1) ? plan.budget?.currency : c} busy={fxBusy} onRefresh={fxRefresh} />)}<span className="noprint"><CurrencyPicker value={home} onChange={setHome} hint={homeExplicit ? "your choice" : homeCity ? `from ${homeCity.country}` : "from browser locale"} /></span></div>
          </section>
          <SectionList layout={layout} setLayout={setLayout} titles={TITLES} summaries={summaries} bodies={tabBodies("money")} />
          </>}
        </div>
      </>}
      <footer className="page-actions noprint" data-testid="page-actions" aria-label="Trip actions">
        <div className="toolbar">
          <label className="btn"><Upload size={16} />Import trip JSON<input type="file" accept=".json,application/json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) void importJson(f); e.target.value = ""; }} /></label>
          {plan && <>
            {!readOnly && <button data-testid="share" onClick={share}><Link2 size={16} />Copy share link</button>}
            <button onClick={() => window.print()}><Printer size={16} />Print / PDF</button>
            <button onClick={download}><Download size={16} />Export JSON</button>
            <InstallButton />
            <button data-testid="ics" onClick={() => downloadIcs(plan, T)} title="All-day events for each itinerary day + open checklist items. Imports into Google Calendar (Settings → Import), Apple Calendar and Outlook."><CalendarPlus size={16} />Calendar (.ics)</button>
            {!readOnly && <button className="ghost" data-testid="clear-trip" aria-haspopup="dialog" onClick={() => setAskClear(true)}>Clear</button>}
          </>}
        </div>
          {plan && shareMsg && !readOnly && <div className="card noprint small" data-testid="share-msg">{shareMsg}{shareUrl && <input id="share-url" readOnly value={shareUrl} onFocus={e => e.target.select()} />}<span className="muted"> Anyone with the full link can read this snapshot, including custom notes. Avoid sensitive details. Edits are not synced.</span></div>}
      </footer>
      <ConfirmDialog open={askClear} testId="clear-confirm" title={T(CLEAR_TRIP_TEXT.title)} cancelLabel={T(CLEAR_TRIP_TEXT.cancel)} confirmLabel={T(CLEAR_TRIP_TEXT.confirm)} onCancel={cancelClear} onConfirm={clearTrip}>{T(CLEAR_TRIP_TEXT.body)}</ConfirmDialog>
    </div>
  );
}
