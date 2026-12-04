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
/** v1.20.33: a short place name for the small label next to a rain-idea or "not in your days" pin, so a kid can tell which place it is without clicking.
 * Drops a trailing "(…)" note and cuts long names at a word, ending in "…". */
export const PIN_LABEL_MAX = 22;
export function pinShortName(name: string): string {
  const full = (name || "").replace(/\s+/g, " ").trim();
  const t = full.replace(/\s*\([^)]*\)\s*$/, "").trim() || full;
  if (t.length <= PIN_LABEL_MAX) return t;
  const cut = t.slice(0, PIN_LABEL_MAX - 1); const sp = cut.lastIndexOf(" ");
  return (sp >= 10 ? cut.slice(0, sp) : cut).replace(/[\s,;:·–—-]+$/, "") + "…";
}
/** Label box size in screen pixels (11px text, small padding). An estimate, so the label also has max-width + ellipsis in CSS. */
export const PIN_LABEL_CHAR_W = 6.4, PIN_LABEL_PAD = 8, PIN_LABEL_H = 16, PIN_LABEL_GAP = 2;
export function pinLabelSize(text: string): { w: number; h: number } { return { w: Math.ceil(text.length * PIN_LABEL_CHAR_W + PIN_LABEL_PAD), h: PIN_LABEL_H }; }
export type LabelSide = "right" | "left" | "top" | "bottom" | "top-right" | "top-left" | "bottom-right" | "bottom-left";
const LABEL_SIDES: LabelSide[] = ["right", "left", "top", "bottom", "top-right", "top-left", "bottom-right", "bottom-left"];
const SIDE_DIR: Record<LabelSide, [number, number]> = { right: [1, 0], left: [-1, 0], top: [0, -1], bottom: [0, 1], "top-right": [0.7, -0.7], "top-left": [-0.7, -0.7], "bottom-right": [0.7, 0.7], "bottom-left": [-0.7, 0.7] };
/** Where a label box sits for a pin drawn at (x, y) with radius r: just outside the pin on that side (corners touch the pin's diagonal). */
export function pinLabelBox(l: { x: number; y: number; r: number; w: number; h: number }, side: LabelSide): { x: number; y: number; w: number; h: number } {
  const g = l.r + PIN_LABEL_GAP, c = Math.round(g * 0.75);
  switch (side) {
    case "right": return { x: l.x + g, y: l.y - l.h / 2, w: l.w, h: l.h };
    case "left": return { x: l.x - g - l.w, y: l.y - l.h / 2, w: l.w, h: l.h };
    case "top": return { x: l.x - l.w / 2, y: l.y - g - l.h, w: l.w, h: l.h };
    case "bottom": return { x: l.x - l.w / 2, y: l.y + g, w: l.w, h: l.h };
    case "top-right": return { x: l.x + c, y: l.y - c - l.h, w: l.w, h: l.h };
    case "top-left": return { x: l.x - c - l.w, y: l.y - c - l.h, w: l.w, h: l.h };
    case "bottom-right": return { x: l.x + c, y: l.y + c, w: l.w, h: l.h };
    default: return { x: l.x - c - l.w, y: l.y + c, w: l.w, h: l.h };
  }
}
/** Leaflet icon anchor for a label on that side (the box's top-left, measured from the pin's drawn middle). */
export function pinLabelAnchor(l: { r: number; w: number; h: number }, side: LabelSide): [number, number] {
  const b = pinLabelBox({ x: 0, y: 0, ...l }, side); return [-b.x, -b.y];
}
/** v1.20.33: pick a side for each pin label so it covers no pin, no middle dot and no other label, and stays inside the map.
 * A pin that was spread out of a cluster (away = its drawn offset) tries the side facing away from the cluster first.
 * A label with no free side is left off (null); its pin still has the hover name and the name list under the map.
 * Earlier labels win, so pass rain ideas first. Pins never move for a label. */
export function placePinLabels(labels: { x: number; y: number; r: number; w: number; h: number; away?: { dx: number; dy: number } }[], obstacles: { x: number; y: number; r: number }[], view?: { w: number; h: number }): (LabelSide | null)[] {
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const hitsCircle = (b: { x: number; y: number; w: number; h: number }, c: { x: number; y: number; r: number }) => {
    const nx = Math.max(b.x, Math.min(c.x, b.x + b.w)), ny = Math.max(b.y, Math.min(c.y, b.y + b.h));
    return Math.hypot(c.x - nx, c.y - ny) < c.r + 1;
  };
  const hitsBox = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w + 1 && b.x < a.x + a.w + 1 && a.y < b.y + b.h + 1 && b.y < a.y + a.h + 1;
  return labels.map(l => {
    const a = l.away && Math.hypot(l.away.dx, l.away.dy) > 0.5 ? l.away : null;
    const sides = a ? [...LABEL_SIDES].sort((s, t) => (SIDE_DIR[t][0] * a.dx + SIDE_DIR[t][1] * a.dy) - (SIDE_DIR[s][0] * a.dx + SIDE_DIR[s][1] * a.dy)) : LABEL_SIDES;
    for (const side of sides) {
      const b = pinLabelBox(l, side);
      if (view && (b.x < 2 || b.y < 2 || b.x + b.w > view.w - 2 || b.y + b.h > view.h - 2)) continue;
      if (obstacles.some(c => hitsCircle(b, c)) || placed.some(p => hitsBox(b, p))) continue;
      placed.push(b); return side;
    }
    return null;
  });
}
/** v1.20.33: the name list under the map legend, so every rain-idea and "not in your days" pin is named in words (also on a phone, with no hover). */
export const RAIN_NAMES_LEAD = "Rain-idea pins:";
export const OTHER_NAMES_LEAD = "Pins not in your days:";
export function mapPinNameRows(shown: Pin[]): { kind: "rain" | "other"; lead: string; names: string[]; color: string }[] {
  const uniq = (ps: Pin[]) => [...new Set(ps.map(p => (p.name || "").trim()).filter(Boolean))];
  const rain = uniq(shown.filter(p => p.day == null && p.rainDays?.length));
  const other = uniq(shown.filter(p => p.day == null && !p.rainDays?.length));
  const out: { kind: "rain" | "other"; lead: string; names: string[]; color: string }[] = [];
  if (rain.length) out.push({ kind: "rain", lead: RAIN_NAMES_LEAD, names: rain, color: RAIN_PIN_COLOR });
  if (other.length) out.push({ kind: "other", lead: OTHER_NAMES_LEAD, names: other, color: QUIET_PIN_COLOR });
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

export function MapView({ pins, center, legend, route, t = (x: string) => x }: { pins: Pin[]; center: { lat: number; lon: number; name?: string }[]; route?: boolean; legend: { label: string; color: string }[]; t?: (s: string) => string }) {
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
    const middles: Any[] = []; const placeMarks: { mk: Any; r: number }[] = []; const labelMarks: { mk: Any; lab: Any; text: string; w: number; h: number; rain: boolean }[] = [];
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
      // v1.20.33: rain-idea and "not in your days" pins get a small name label next to them (no click needed). Placed after each zoom/pan; see placeLabels.
      if (quiet) { const text = pinShortName(p.name); const { w, h } = pinLabelSize(text);
        labelMarks.push({ mk, lab: L.marker([p.lat, p.lon], { interactive: false, keyboard: false }), text, w, h, rain }); }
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
    // v1.20.33: name labels for rain-idea and gray pins go on a free side of the drawn pin (never on a pin, the middle dot or another label).
    // Rain ideas first. A label with no room is left off; the pin keeps its hover name and the list under the map names it.
    const placeLabels = () => {
      if (dead || !labelMarks.length) return;
      const size = m.getSize();
      const obstacles = [...placeMarks.map(({ mk, r }) => ({ mk, r })), ...middles.map(mk => ({ mk, r: centerPinStyle().radius + centerPinStyle().weight / 2 }))]
        .map(({ mk, r }) => { const pt = m.latLngToContainerPoint(mk.getLatLng()); return { x: pt.x, y: pt.y, r }; });
      const order = labelMarks.map((l, i) => i).sort((a, b) => Number(labelMarks[b].rain) - Number(labelMarks[a].rain) || a - b);
      const sides = placePinLabels(order.map(i => { const l = labelMarks[i]; const pt = m.latLngToContainerPoint(l.mk.getLatLng()), tp = m.latLngToContainerPoint(l.mk._tfTrue);
        return { x: pt.x, y: pt.y, r: l.mk.options.radius + l.mk.options.weight / 2, w: l.w, h: l.h, away: { dx: pt.x - tp.x, dy: pt.y - tp.y } }; }), obstacles, { w: size.x, h: size.y });
      order.forEach((i, k) => { const l = labelMarks[i], side = sides[k];
        if (!side) { l.lab.remove(); return; }
        const anchor = pinLabelAnchor({ r: l.mk.options.radius + l.mk.options.weight / 2, w: l.w, h: l.h }, side);
        const span = document.createElement("span"); span.textContent = l.text; span.setAttribute("aria-hidden", "true");
        l.lab.setIcon(L.divIcon({ className: `tf-pin-label tf-pin-label-${side}${l.rain ? " tf-pin-label-rain" : ""}`, html: span, iconSize: [l.w, l.h], iconAnchor: anchor }));
        l.lab.setLatLng(l.mk.getLatLng()); if (!m.hasLayer(l.lab)) l.lab.addTo(m); });
    };
    nudgeMiddles(); placeLabels(); m.on("zoomend viewreset", nudgeMiddles); m.on("zoomend viewreset moveend resize", placeLabels);
    ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(node);
    })().catch(() => {});
    return () => { dead = true; ro?.disconnect(); map.current?.remove(); map.current = null; };
  }, [JSON.stringify(pins), JSON.stringify(center), route]);
  return (
    <div>
      <div ref={el} className="map" data-testid="map" />
      <div className="legend">{legend.map(l => <span key={l.label}><i style={{ background: l.color }} />{l.label}</span>)}</div>
      {mapPinNameRows(pins).map(row => <p key={row.kind} className="muted small tf-pin-names" data-testid={`map-pin-names-${row.kind}`}><i style={{ background: row.color }} />{t(row.lead)} {row.names.join(", ")}</p>)}
      <p className="muted small" data-testid="map-footnote">{MAP_FOOTNOTE}</p>
    </div>
  );
}
