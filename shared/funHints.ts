/** Short "why it's fun" hints a 10-year-old can follow, for places whose name doesn't say it. No network. */

const NAME_HINTS: { re: RegExp; hint: string }[] = [
  { re: /bishop museum/i, hint: "walk-through volcano, lava show and planetarium" },
  { re: /children'?s discovery cent(?:re|er)/i, hint: "hands-on play for kids — open mornings" },
  { re: /royal hawaiian cent(?:re|er)/i, hint: "covered shops and free hula or lei lessons on some days" },
  { re: /(?:^|[\sʻ'‘])iolani palace/i, hint: "where Hawaii's kings and queens lived" },
  { re: /ali[ʻ'‘]?i[ʻ'‘]?[oō]lani hale/i, hint: "the gold King Kamehameha statue stands out front" },
  { re: /hawai[ʻ'‘]?i state art museum/i, hint: "free art made by Hawaii artists" },
  { re: /honolulu museum of art/i, hint: "art from all over the world, plus quiet courtyards" },
  { re: /washington place/i, hint: "home of Hawaii's last queen" },
  { re: /punchbowl crater/i, hint: "an old volcano crater with big city views" },
  { re: /^diamond head$/i, hint: "hike up an old volcano crater for big views" },
  { re: /^ford island$/i, hint: "the island in Pearl Harbor with the battleship and plane museum" },
];

const TYPE_HINTS: { re: RegExp; hint: string }[] = [
  { re: /\bcastle\b/i, hint: "a real castle to explore" },
  { re: /\bpalace\b/i, hint: "see how kings and queens lived" },
  { re: /volcan|tuff cone|\bcrater\b/i, hint: "a volcano you can see up close" },
  { re: /\bart museum\b/i, hint: "paintings and art to look at" },
];

/** Hint from the place's own name (curated, true facts). */
export function funPlaceHint(name?: string): string | undefined {
  const n = (name || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (!n) return undefined;
  return NAME_HINTS.find(h => h.re.test(n))?.hint;
}

/** Name hint first, then a plain hint from the place type (palace, castle, volcano, art museum). */
export function funHighlightHint(h: { name?: string; type?: string }): string | undefined {
  return funPlaceHint(h.name) || TYPE_HINTS.find(t => t.re.test(h.type || ""))?.hint;
}

const OFFICE_TYPE = /\b(skyscraper|tower block|office building|high-rise|bank building|courthouse|commercial building)\b/i;
const OFFICE_NAME = /\b(bank|financial cent(?:re|er)|trade cent(?:re|er)|office tower|corporate)\b/i;
const VIEW_DECK = /observation|observatory|viewing (?:deck|platform|gallery)|sky ?deck|lookout|empire state|burj khalifa|the shard|willis tower|one world|taipei 101|petronas|marina bay sands|rockefeller|top of the rock|sky ?tower|space needle|cn tower|skytree|tokyo tower|eiffel|chrysler/i;

/** Office towers, banks and courthouses with nothing for a kid to do (unless there's a viewing deck or a fun hint). */
export function isDullBuildingForKids(h: { name?: string; type?: string; description?: string }): boolean {
  if (funPlaceHint(h.name)) return false;
  const blob = `${h.name || ""} ${h.type || ""} ${h.description || ""}`;
  if (VIEW_DECK.test(blob)) return false;
  return OFFICE_TYPE.test(h.type || "") || OFFICE_NAME.test(h.name || "");
}
