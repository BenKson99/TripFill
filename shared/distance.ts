/** Distance display unit. Defaults to miles for the US and UK, kilometres elsewhere. */
export const DISTANCE_UNITS = ["km", "mi"] as const;
export type DistanceUnit = typeof DISTANCE_UNITS[number];
export const isDistanceUnit = (v: unknown): v is DistanceUnit => v === "km" || v === "mi";

const MILE_COUNTRIES = new Set(["US", "GB", "UK", "LR", "MM"]);

export function defaultDistanceUnit(countryCode?: string, locale?: string): DistanceUnit {
  const cc = (countryCode || "").toUpperCase();
  if (cc) return MILE_COUNTRIES.has(cc) ? "mi" : "km";
  const loc = locale || (typeof navigator !== "undefined" ? navigator.language : "");
  if (MILE_COUNTRIES.has(loc.split("-")[1]?.toUpperCase() || "")) return "mi";
  if (/^en-GB\b|^en-US\b/i.test(loc)) return "mi";
  return "km";
}

export const KM_PER_MILE = 1.609344;
export function kmToMiles(km: number) { return km / KM_PER_MILE; }

export function formatDistance(km: number, unit: DistanceUnit): string {
  if (unit === "mi") {
    const mi = Math.round(kmToMiles(km));
    return `${mi.toLocaleString("en-US")} mile${mi === 1 ? "" : "s"}`;
  }
  return `${Math.round(km).toLocaleString("en-US")} km`;
}

export function formatHoursMinutes(min: number): string {
  const m = Math.max(0, Math.round(min / 5) * 5);
  const H = Math.floor(m / 60), M = m % 60;
  if (H && M) return `${H} hour${H === 1 ? "" : "s"} ${M} minutes`;
  if (H) return `${H} hour${H === 1 ? "" : "s"}`;
  return `${M || 5} minutes`;
}

/** Shorter "~2h 15m" form used inside itinerary lines. */
export function formatShortDuration(min: number): string {
  const m = Math.max(0, Math.round(min / 5) * 5);
  const H = Math.floor(m / 60), M = m % 60;
  if (H && M) return `${H}h ${M}m`;
  if (H) return `${H}h`;
  return `${M || 5}m`;
}

/** v1.20.23: US places (and US territories) measure short distances in miles and feet. Everywhere else the
 * venue lines stay metric, the local norm (London, Paris, Cancún…). This is about the place you visit, not home. */
const US_PLACES = new Set(["US", "PR", "GU", "VI", "AS", "MP", "UM"]);
export function placeDistanceUnit(destCountryCode?: string): DistanceUnit {
  return US_PLACES.has((destCountryCode || "").toUpperCase()) ? "mi" : "km";
}

/** v1.20.23: a short "how far" for a venue line. Metric keeps "900 m" / "1.2 km". Miles read the way a kid would
 * say it ("about 500 feet", "about half a mile", "about 5 miles") and never claim more precision than we have. */
export function formatPlaceDistance(km: number, unit: DistanceUnit): string {
  if (!Number.isFinite(km) || km < 0) return "";
  if (unit === "km") return km < 1 ? `${Math.round(km * 1000)} m` : `${Math.round(km * 10) / 10} km`;
  const mi = kmToMiles(km);
  if (mi < 0.2) return `about ${Math.max(100, Math.round(mi * 5280 / 100) * 100).toLocaleString("en-US")} feet`;
  if (mi < 0.35) return "about a quarter mile";
  if (mi < 0.65) return "about half a mile";
  if (mi < 0.875) return "about three quarters of a mile";
  if (mi < 1.25) return "about 1 mile";
  if (mi < 10) { const r = Math.round(mi * 2) / 2; return `about ${r} miles`; }
  return `about ${Math.round(mi).toLocaleString("en-US")} miles`;
}
