import { scheduledHighlightDay, rainBackupHighlightDays } from "./highlightSchedule";
import { isDullBuildingForKids, isRedundantHighlightCard, isEmptyCardForKids, mergeTwinsForMap } from "./funHints";
import { isUnsolicitedReligiousAttraction, isInfrastructureSight, isIndustrialOrAirportBeach, isKnownClosedSight } from "./junkVenues";
import { tripHasKids } from "./family";
import { sortForFamily } from "./familyPlaces";
type Any = any;

/** v1.20.24: one rule for which highlights get a card. The map uses it too, so no pin points at a place with no card
 * (a "First Hawaiian Center" office tower pin used to show with nothing to read). */
export function showsHighlightCard(h: Any, plan: Any, kids: boolean): boolean {
  const used = !!scheduledHighlightDay(h.name, plan.itinerary || []);
  return !isInfrastructureSight(h) && !isIndustrialOrAirportBeach(h) && !(kids && isUnsolicitedReligiousAttraction(h, plan.input?.interests || "")) && !(kids && isDullBuildingForKids(h)) && !isKnownClosedSight(h) && !isRedundantHighlightCard(h, plan.highlights || [], used) && !(kids && isEmptyCardForKids(h, used));
}
/** Map pins: places with a card, plus any place that is on a day or is a day's rain idea. */
export function mapHighlights(plan: Any): Any[] {
  const kids = tripHasKids(plan.input, plan.packing?.settings?.members); const it = plan.itinerary || [];
  const role = (h: Any) => !!scheduledHighlightDay(h.name, it) || rainBackupHighlightDays(h.name, it).length > 0;
  return mergeTwinsForMap(sortForFamily((plan.highlights || []).filter((h: Any) => role(h) || showsHighlightCard(h, plan, kids)), kids), role);
}
