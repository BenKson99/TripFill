import { safeUrl } from "../shared/portable";
import { rainBackupHighlightDays } from "../shared/highlightSchedule";
import { useEffect, useRef } from "react";
type Any = any;
const plainTooltip = (text: string) => { const span = document.createElement("span"); span.textContent = text; return span; };

/** v1.20.25: a mid gray with a dark ring, so "other places" pins are easy to spot and tap once shown (was a faint #c4c7cf). */
export const QUIET_PIN_COLOR = "#8f949c";
export const QUIET_PIN_RING = "#4a4e55";
/** Circle style per pin kind. Day pins are biggest and solid; rain ideas are blue with a white ring; other places are gray with a dark ring. */
export function pinStyle(kind: "day" | "rain" | "other", color: string) {
  if (kind === "day") return { radius: 9, color: "#fff", weight: 2, fillColor: color, fillOpacity: 0.95 };
  if (kind === "rain") return { radius: 7, color: "#fff", weight: 2, fillColor: color, fillOpacity: 0.9 };
  return { radius: 7, color: QUIET_PIN_RING, weight: 2, fillColor: color, fillOpacity: 0.85 };
}
/** v1.20.24: rain-idea pins are light blue, so they don't look like "not in your days". */
export const RAIN_PIN_COLOR = "#6fa8dc";
export const CENTER_PIN_COLOR = "#222";
/** v1.20.29: the middle-of-town dot keeps its dark fill (legend color) but gets a white ring, so it stands out on top of a day pin. v1.20.31: drawn a few pixels aside only when it would sit on a place pin (see middleNudge); stored coordinates never change. */
export function centerPinStyle() { return { radius: 5, color: "#fff", weight: 2, fillColor: CENTER_PIN_COLOR, fillOpacity: 1 }; }
/** v1.20.31: how far (screen pixels) to nudge the middle-of-town dot so it doesn't sit on a place pin.
 * Returns {dx:0, dy:0} when nothing overlaps, so the dot stays at the true middle. Only the drawn spot moves; the stored coordinates never change. */
export const MIDDLE_NUDGE_GAP = 3;
export const MIDDLE_NUDGE_MAX = 48;
export function middleNudge(mid: { x: number; y: number }, pins: { x: number; y: number; r: number }[], midR = centerPinStyle().radius): { dx: number; dy: number } {
  const clearOf = (x: number, y: number) => pins.every(p => Math.hypot(p.x - x, p.y - y) >= p.r + midR + MIDDLE_NUDGE_GAP);
  if (clearOf(mid.x, mid.y)) return { dx: 0, dy: 0 };
  // Try small steps first, up-right first (away from the label-free corner), then round the circle.
  const angles = [-45, -90, 0, -135, 45, 180, 135, 90].map(a => a * Math.PI / 180);
  for (let d = 4; d <= MIDDLE_NUDGE_MAX; d += 2) for (const a of angles) {
    const dx = Math.round(d * Math.cos(a)), dy = Math.round(d * Math.sin(a));
    if (clearOf(mid.x + dx, mid.y + dy)) return { dx, dy };
  }
  // Very crowded: go the furthest allowed step in the direction with the most room.
  let best = { dx: 0, dy: 0 }, bestGap = -Infinity;
  for (const a of angles) {
    const dx = Math.round(MIDDLE_NUDGE_MAX * Math.cos(a)), dy = Math.round(MIDDLE_NUDGE_MAX * Math.sin(a));
    const gap = Math.min(...pins.map(p => Math.hypot(p.x - mid.x - dx, p.y - mid.y - dy) - p.r));
    if (gap > bestGap) { bestGap = gap; best = { dx, dy }; }
  }
  return best;
}
/** v1.20.32: place pins (day, rain-idea, or shown gray pins) that would sit on top of each other are drawn a few pixels apart,
 * in a small ring around where they really are, so each one can be hovered and clicked. Returns a screen-pixel offset per pin;
 * {dx:0, dy:0} for a pin that overlaps nothing. Only the drawn spot moves; stored coordinates never change and no pin is hidden. */
export const PIN_SPREAD_GAP = 2;
export function spreadPins(pins: { x: number; y: number; r: number }[], gap = PIN_SPREAD_GAP): { dx: number; dy: number }[] {
  const n = pins.length; const out = pins.map(() => ({ dx: 0, dy: 0 }));
  if (n < 2) return out;
  const group = pins.map((_, i) => i);
  const find = (i: number): number => group[i] === i ? i : (group[i] = find(group[i]));
  const join = (a: number, b: number) => { const ra = find(a), rb = find(b); if (ra !== rb) group[Math.max(ra, rb)] = Math.min(ra, rb); };
  const hits = (i: number, j: number) => Math.hypot(pins[i].x + out[i].dx - pins[j].x - out[j].dx, pins[i].y + out[i].dy - pins[j].y - out[j].dy) < pins[i].r + pins[j].r + gap - 0.01;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (hits(i, j)) join(i, j);
  // Lay each overlapping group out in a ring; if a ring now touches another pin, merge and lay out again (groups only grow, so this ends).
  for (let round = 0; round < 12; round++) {
    const groups = new Map<number, number[]>();
    for (let i = 0; i < n; i++) { const g = find(i); if (!groups.has(g)) groups.set(g, []); groups.get(g)!.push(i); }
    for (const ids of groups.values()) {
      if (ids.length < 2) { out[ids[0]] = { dx: 0, dy: 0 }; continue; }
      const cx = ids.reduce((a, i) => a + pins[i].x, 0) / ids.length, cy = ids.reduce((a, i) => a + pins[i].y, 0) / ids.length;
      const rMax = Math.max(...ids.map(i => pins[i].r));
      const ringR = (2 * rMax + gap) / (2 * Math.sin(Math.PI / ids.length)) + 0.5;
      // Keep the pins' real order around the group (by angle; same spot -> list order), so the layout still looks like the map.
      const ang = (i: number) => { const ax = pins[i].x - cx, ay = pins[i].y - cy; return Math.hypot(ax, ay) < 0.5 ? null : Math.atan2(ay, ax); };
      const order = [...ids].sort((a, b) => { const A = ang(a), B = ang(b); return A == null || B == null ? (A == null ? 1 : 0) - (B == null ? 1 : 0) || a - b : A - B || a - b; });
      const start = ang(order[0]) ?? -Math.PI / 2;
      order.forEach((i, k) => { const a = start + (2 * Math.PI * k) / ids.length;
        out[i] = { dx: Math.round((cx + ringR * Math.cos(a) - pins[i].x) * 10) / 10, dy: Math.round((cy + ringR * Math.sin(a) - pins[i].y) * 10) / 10 }; });
    }
    let merged = false;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (find(i) !== find(j) && hits(i, j)) { join(i, j); merged = true; }
    if (!merged) break;
  }
  return out;
}
export function middleTooltip(name?: string): string { return name ? `Middle of ${name}` : "Middle of town"; }
/** Click text for the middle-of-town dot: what it is, in kid words. */
export function middlePopup(name?: string): HTMLElement {
  const div = document.createElement("div"); const b = document.createElement("b"); b.textContent = middleTooltip(name);
  div.append(b, document.createElement("br"), MIDDLE_POPUP_LINE); return div;
}
export const MIDDLE_POPUP_LINE = "Not a place to visit. It just shows the middle of town.";
export const RAIN_LEGEND = "Rain ideas (only if it rains)";
export const OTHER_LEGEND = "Other places (not in your days)";
/** The popup line under a pin's name, in kid words. */
export function pinPopupLine(p: Pin): string {
  if (p.day != null) return `${p.dayLabel} · ${p.slot}`;
  if (p.rainDays?.length) return `Rain idea for ${listDays(p.rainDays)} (only if it rains)`;
  return "Not in your days";
}
/** v1.20.25: hover text. Gray pins say "not in your days" right away, so a kid knows what they are before clicking. */
export function pinTooltip(p: Pin): string { return p.day == null && !p.rainDays?.length ? `${p.name} · not in your days` : p.name; }
function listDays(days: string[]): string { return days.length < 2 ? days[0] : `${days.slice(0, -1).join(", ")} and ${days[days.length - 1]}`; }
/** Legend rows after the day colors: rain ideas, other places and the dark "middle of town" dot, only when they show. */
export function mapExtraLegend(shown: Pin[], multiCity = false): { label: string; color: string }[] {
  const out: { label: string; color: string }[] = [];
  if (shown.some(p => p.day == null && p.rainDays?.length)) out.push({ label: RAIN_LEGEND, color: RAIN_PIN_COLOR });
  if (shown.some(p => p.day == null && !p.rainDays?.length)) out.push({ label: OTHER_LEGEND, color: QUIET_PIN_COLOR });
  out.push({ label: multiCity ? "Middle of each town" : "Middle of town", color: CENTER_PIN_COLOR });
  return out;
}
export const DAY_COLORS = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#42d4f4", "#f032e6", "#9a6324", "#469990", "#800000", "#808000", "#000075", "#e6beff", "#aaffc3"];
export interface Pin { name: string; lat: number; lon: number; day: number | null; dayLabel?: string; slot?: string; url?: string; type?: string; rainDays?: string[] }

/** Which itinerary day (0-based) and slot mention each highlight. */
export function pinsFor(highlights: Any[], itinerary: Any[]): Pin[] {
  return highlights.filter(h => typeof h.lat === "number" && typeof h.lon === "number").map(h => {
    let day: number | null = null, slot: string | undefined, dayLabel: string | undefined;
    itinerary.forEach((d: Any, i: number) => {
      if (day != null) return;
      // v1.20.14: match like the highlight cards do — "Diamond Head hike (a grown-up books ahead)" still pins its day.
      const stem = (h.name || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
      for (const s of ["morning", "afternoon", "evening"]) { const t = d[s] || ""; if (t.includes(h.name) || (stem.length >= 5 && t.includes(stem))) { day = i; slot = s; dayLabel = d.label; return; } }
    });
    const rainDays = day == null ? rainBackupHighlightDays(h.name, itinerary) : [];
    return { name: h.name, lat: h.lat, lon: h.lon, day, slot, dayLabel, url: h.url, type: h.type, ...(rainDays.length ? { rainDays } : {}) };
  });
}

/** v1.20.21: the map footnote in short words a 10-year-old can read. The OpenStreetMap credit stays (the map needs it). */
export const MAP_FOOTNOTE = "Pins show about where each place is, not the exact door. Map from OpenStreetMap (© OpenStreetMap contributors).";
/** v1.20.21: why some days have no pin, in kid words. Arrive, depart and fly days are never listed.
 * v1.20.30: names each day's main stop ("Day 3 (Kailua Beach)") and says the day is still in the plan. */
export type MissingDay = string | { day: string; stop?: string };
export const MISSING_DAYS_NAME_CAP = 5;
export function mapMissingDaysLine(days: MissingDay[]): string {
  if (!days.length) return "";
  const named = days.length <= MISSING_DAYS_NAME_CAP;
  const parts = days.map(d => typeof d === "string" ? d : named && d.stop ? `${d.day} (${d.stop})` : d.day);
  const list = listDays(parts);
  return days.length === 1
    ? `${list} has no pin. That day is still in your plan. We just don't have a map spot for it yet.`
    : `${list} have no pin. Those days are still in your plan. We just don't have a map spot for them yet.`;
}
const REST_SLOT = /\b(pool|rest|nap|naps|free time|hotel|dinner|lunch|breakfast|sleep|check[- ]?in|check[- ]?out|airport|flight|souvenir|unpack|settle)\b/i;
const STOP_KINDS: [RegExp, string][] = [[/\bluau\b/i, "luau"], [/\bsurf/i, "surf lesson"], [/\bsnorkel/i, "snorkeling"], [/\bpicnic\b/i, "picnic"], [/\bbeach\b/i, "beach time"], [/\bhike\b/i, "hike"], [/\b(park|garden|playground)\b/i, "park time"]];
/** v1.20.30: a short name for a day's main stop, from its slot text — the place name, or the kind of stop (luau, picnic). Rest, pool and dinner slots are skipped. */
export function shortStopName(slot: string): string | undefined {
  let t = (slot || "").replace(/^\s*(Optional|Short add-on|Morning|Afternoon|Evening):\s*/i, "");
  t = t.replace(/^[^\p{L}\p{N}]+/u, "").replace(/\s*\([^)]*\)/g, "").split(/\s+[—–-]\s+|,\s|\s+then\s+|;\s|\s+on the\s+|\s+near\s+/i)[0].trim();
  if (!t || REST_SLOT.test(t)) return undefined;
  t = t.replace(/^(Beginner|Family|Easy|Short|Shady|Quick|Gentle)\s+(?=[a-z])/, "");
  if (t.length <= 32) return t;
  for (const [re, kind] of STOP_KINDS) if (re.test(t)) return kind;
  return undefined;
}
/** v1.20.30: the no-pin days with each day's main stop, for the map line. Same days as daysWithoutPins. */
export function missingDayStops(pins: Pin[], itinerary: Any[]): { day: string; stop?: string }[] {
  const days = daysWithoutPins(pins, itinerary);
  const pinned = new Set(pins.filter(p => p.day != null).map(p => p.day));
  const rows = (itinerary || []).map((d: Any, i: number) => ({ d, i })).filter(({ d, i }) => !pinned.has(i) && !/\b(arrive|depart|fly)\b/i.test(d?.label || ""));
  return days.map((day, k) => {
    const d = rows[k]?.d || {};
    const stop = ["morning", "afternoon", "evening"].map(s => shortStopName(d[s] || "")).find(Boolean);
    return stop ? { day, stop } : { day };
  });
}

/** v1.20.14: middle days (not arrive/depart) that have no pin, so the map can say why instead of looking broken. */
export function daysWithoutPins(pins: Pin[], itinerary: Any[]): string[] {
  const pinned = new Set(pins.filter(p => p.day != null).map(p => p.day));
  return (itinerary || []).map((d: Any, i: number) => ({ d, i }))
    .filter(({ d, i }) => !pinned.has(i) && !/\b(arrive|depart|fly)\b/i.test(d?.label || ""))
    .map(({ d, i }) => (d?.label || "").match(/Day\s+\d+/i)?.[0] || `Day ${i + 1}`);
}

export function MapView({ pins, center, legend, route }: { pins: Pin[]; center: { lat: number; lon: number; name?: string }[]; route?: boolean; legend: { label: string; color: string }[] }) {
  const el = useRef<HTMLDivElement>(null); const map = useRef<{ remove: () => void } | null>(null);
  useEffect(() => {
    if (!el.current) return;
    let dead = false, ro: ResizeObserver | undefined;
    const node = el.current;
    (async () => {
    const mod = await import("leaflet");
    await import("leaflet/dist/leaflet.css");
    const L = (mod as any).default || mod;
    if (dead || !el.current) return;
    const m = L.map(el.current, { scrollWheelZoom: false });
    map.current = m;
    // OSM tile usage policy: visible attribution, standard tile URL, no bulk/prefetch; the browser sends its own UA + Referer.
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
    const pts: L.LatLngExpression[] = [];
    // v1.20.29: the middle-of-town dot is drawn after the place pins (and brought to the front), so a day pin on top of it can't hide it.
    const middles: Any[] = []; const placeMarks: { mk: Any; r: number }[] = [];
    for (const c of center) { const mk = L.circleMarker([c.lat, c.lon], centerPinStyle()).bindTooltip(plainTooltip(middleTooltip(c.name))).bindPopup(middlePopup(c.name)); (mk as Any)._tfName = middleTooltip(c.name); (mk as Any)._tfTrue = L.latLng(c.lat, c.lon); middles.push(mk); pts.push([c.lat, c.lon]); }
    if (route && center.length > 1) L.polyline(center.map(c => [c.lat, c.lon] as [number, number]), { color: "#222", weight: 2, dashArray: "6 6", opacity: 0.7 }).addTo(m).bindTooltip("Route between cities");
    for (const p of [...pins].sort((a, b) => (a.day == null ? 0 : 1) - (b.day == null ? 0 : 1))) {
      // v1.20.22: places not in your days are smaller than day pins. v1.20.25: gray with a dark ring so they are easy to see once shown.
      // v1.20.24: rain ideas are light blue (not grey "not in your days").
      const quiet = p.day == null; const rain = quiet && !!p.rainDays?.length;
      const color = rain ? RAIN_PIN_COLOR : quiet ? QUIET_PIN_COLOR : DAY_COLORS[p.day! % DAY_COLORS.length];
      const style = pinStyle(rain ? "rain" : quiet ? "other" : "day", color);
      const mk = L.circleMarker([p.lat, p.lon], style).addTo(m); (mk as Any)._tfTrue = L.latLng(p.lat, p.lon); placeMarks.push({ mk, r: style.radius + style.weight / 2 });
      const div = document.createElement("div");
      const b = document.createElement("b"); b.textContent = p.name; div.append(b, document.createElement("br"));
      div.append(pinPopupLine(p));
      if (safeUrl(p.url)) { const a = document.createElement("a"); a.href = safeUrl(p.url)!; a.target = "_blank"; a.rel = "noopener"; a.textContent = " Wikipedia ↗"; div.append(document.createElement("br"), a); }
      mk.bindPopup(div); mk.bindTooltip(plainTooltip(pinTooltip(p))); (mk as Any)._tfName = p.name;
      pts.push([p.lat, p.lon]);
    }
    for (const mk of middles) mk.addTo(m);
    if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 15 }); else if (pts.length) m.setView(pts[0], 12);
    // Layers only draw once the map has a view, so bring the middle dot to the front after fitBounds.
    for (const mk of middles) mk.bringToFront();
    // v1.20.31: if the dot sits on a day, rain-idea or other-place pin, draw it a few pixels to the side so both can be hovered and clicked.
    // Redone after every zoom (pixel spacing changes); with nothing under it, it goes back to the true middle.
    // v1.20.32: place pins on top of each other are drawn a few pixels apart (a small ring around their real spot), so each can be hovered and clicked.
    // Worked out from the true spots after every zoom; a pin that overlaps nothing stays exactly where it is.
    const spreadPlaces = () => {
      const at = placeMarks.map(({ mk, r }) => { const pt = m.latLngToLayerPoint(mk._tfTrue); return { x: pt.x, y: pt.y, r }; });
      spreadPins(at).forEach(({ dx, dy }, i) => { const mk = placeMarks[i].mk;
        mk.setLatLng(dx || dy ? m.layerPointToLatLng(L.point(at[i].x + dx, at[i].y + dy)) : mk._tfTrue);
        mk.getElement?.()?.classList.toggle("tf-pin-spread", !!(dx || dy)); });
    };
    const nudgeMiddles = () => {
      if (dead) return;
      spreadPlaces();
      const ring = centerPinStyle(); const midR = ring.radius + ring.weight / 2;
      const placed = placeMarks.map(({ mk, r }) => { const pt = m.latLngToLayerPoint(mk.getLatLng()); return { x: pt.x, y: pt.y, r }; });
      for (const mk of middles) {
        const at = m.latLngToLayerPoint(mk._tfTrue); const { dx, dy } = middleNudge(at, placed, midR);
        mk.setLatLng(dx || dy ? m.layerPointToLatLng(L.point(at.x + dx, at.y + dy)) : mk._tfTrue);
        mk.getElement?.()?.classList.toggle("tf-mid-nudged", !!(dx || dy));
      }
    };
    nudgeMiddles(); m.on("zoomend viewreset", nudgeMiddles);
    ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(node);
    })().catch(() => {});
    return () => { dead = true; ro?.disconnect(); map.current?.remove(); map.current = null; };
  }, [JSON.stringify(pins), JSON.stringify(center), route]);
  return (
    <div>
      <div ref={el} className="map" data-testid="map" />
      <div className="legend">{legend.map(l => <span key={l.label}><i style={{ background: l.color }} />{l.label}</span>)}</div>
      <p className="muted small" data-testid="map-footnote">{MAP_FOOTNOTE}</p>
    </div>
  );
}
