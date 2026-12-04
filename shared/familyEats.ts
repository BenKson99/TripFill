/** Prefer casual, family-friendly restaurants when kids are on the trip. */

const FINE = /michelin|fine[_\s-]?dining|haute cuisine|high-?end|tasting menu|gordon ramsay|le gavroche|the dorchester|claridge'?s|the savoy|savoy grill|the ritz\b|le bristol|hôtel plaza|four seasons|mandarin oriental|the connaught|the langham|the peninsula|the berkeley|sketch\b|alain ducasse|helene darroze|core by|dinner by|restaurant gordon|bob bob ricard|the wolseley|the ivy\b|le caprice|hibiscus\b|dinner by heston|alain ducasse|cut at 45|the ledbury|maison fran[cç]ois|wild honey|pollen street|sadi?ler'?s wells restaurant|chop\s*houses?|\bau vin\b|\ble coq\b|white[- ]tablecloth|prix[- ]fixe|steak\s*house|chophouse|dress code|posh diners|jacket (?:and|or) tie/i;
const CASUAL = /fast[_\s-]?food|pizza|burger|diner|cafe|café|coffee|family|fish and chips|fish & chips|ice cream|gelato|pub|pizz|noodle|dumpling|street food|food court|bakery|sandwich|taco|bbq|barbecue/i;
const HOTEL = /\b(hotel|hilton|marriott|hyatt|sheraton|westin|intercontinental|waldorf|raffles|st\.?\s*regis)\b/i;

export function isFineDining(e: { name?: string; tag?: string; description?: string; cuisineEvidence?: string } | string): boolean {
  const blob = typeof e === "string" ? e : `${e.name || ""} ${e.tag || ""} ${e.description || ""} ${e.cuisineEvidence || ""}`;
  if (FINE.test(blob)) return true;
  // Famous formal London dining rooms whose names alone don't say "fine dining".
  if (/^(rules|criterion(?: restaurant)?|the criterion|simpson'?s[- ]in[- ]the[- ]strand)$/i.test((typeof e === "string" ? e : e.name || "").trim())) return true;
  const tag = typeof e === "string" ? "" : (e.tag || "");
  if (/^(fine[_\s-]?dining|high-?end|michelin)$/i.test(tag)) return true;
  // Luxury-hotel restaurants often lack a cuisine tag.
  if (HOTEL.test(blob) && /restaurant/i.test(blob) && !CASUAL.test(blob)) return true;
  return false;
}

export function isCasualFamilyEat(e: { name?: string; tag?: string; kind?: string; description?: string } | string): boolean {
  const blob = typeof e === "string" ? e : `${e.name || ""} ${e.tag || ""} ${e.kind || ""} ${e.description || ""}`;
  if (typeof e !== "string" && e.kind === "cafe") return true;
  return CASUAL.test(blob);
}

export function familyEatScore(e: { name?: string; tag?: string; kind?: string; description?: string; cuisineEvidence?: string }): number {
  if (isFineDining(e)) return -8;
  if (isCasualFamilyEat(e)) return 4;
  return 0;
}

export function preferFamilyEats<T extends { name?: string; tag?: string; kind?: string; description?: string }>(list: T[] | undefined | null): T[] {
  if (!list?.length) return list || [];
  return [...list].sort((a, b) => familyEatScore(b) - familyEatScore(a));
}

/** Family itinerary dinners: drop fine dining when any casual option exists; otherwise use a generic line. */
/** Brand key for dinner uniqueness: OSM/Wikidata brand, or the possessive / stem before a location suffix. */
export function eatBrandKey(e: { name?: string; brand?: string } | string): string {
  const name = typeof e === "string" ? e : (e.name || "");
  const brand = typeof e === "string" ? "" : (e.brand || "");
  const norm = (s: string) => s.toLowerCase().replace(/['’]/g, "'").replace(/[^a-z0-9'&+]+/g, " ").trim();
  if (brand) return norm(brand);
  const poss = name.match(/^(.+?['’]s)/i);
  if (poss) return norm(poss[1]);
  const stem = name.split(/\s+[-–—]\s+|\s+\(/)[0] || name;
  const tokens = stem.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2 && /^(at|in|on)$/i.test(tokens[1])) return norm(tokens[0]);
  // Don't collapse "The Pig and the Lady" and "The Surfjack" to "the".
  const PREFIX = /^(the|a|an|le|la|el|il|lo|los|las|les|de|da|du|des|cafe|café|restaurant|bar|diner|bistro)$/i;
  if (tokens.length >= 2 && PREFIX.test(tokens[0])) return norm(tokens.join(" "));
  return norm(tokens[0] || name);
}

export function familyDinnerList<T extends { name?: string; tag?: string; kind?: string; description?: string }>(list: T[] | undefined, kids: boolean): T[] {
  if (!list?.length) return [];
  if (!kids) return list;
  const ranked = preferFamilyEats(list);
  const casual = ranked.filter(e => !isFineDining(e) && !isAdultScene(e));
  return casual.length ? casual : [];
}

/** Only used when kids are on the trip, so no pubs here. */
export const CASUAL_DINNER_FALLBACK = "Casual family dinner near your stay (pizza, pasta or a cafe)";
/** Varied generic dinners, each used at most once per trip, after named places run out. */
export const FAMILY_GENERIC_DINNERS = [
  CASUAL_DINNER_FALLBACK,
  "Food court dinner at a nearby shopping mall — everyone picks their own plate",
  "Takeaway dinner and a picnic back at your stay",
  "Kids' choice dinner — pick noodles, tacos or pizza, and a grown-up finds a spot nearby",
  "Try a local dish at a food market",
  "Easy dinner at your hotel or rental",
];
export const ADULT_GENERIC_DINNERS = [
  "Dinner somewhere local",
  "Try a busy local spot near your stay",
  "Dinner at a food hall or market",
  "Ask your host for their favourite dinner place",
  "Takeaway and an early night",
];
export const GENERIC_DINNER_LAST = "Dinner near your stay — your pick";

/** Places described as a grown-up scene (singles crowd, cocktail lounge, adults only) — not a kids' dinner. */
/** With kids under 8: a grown-up "dining experience" (gallery rooftop rooms, "spectacular food") with no kid food on the listing. */
export function isUpscaleForLittleKids(e: { name?: string; tag?: string; kind?: string; description?: string; cuisine?: string; cuisineEvidence?: string } | string): boolean {
  if (isFineDining(e)) return true;
  if (typeof e === "string") return false;
  const blob = `${e.name || ""} ${e.description || ""}`;
  if (/kids'? menu|children'?s menu|family[- ]friendly/i.test(blob)) return false;
  const grownUp = /dining experience|spectacular (?:food|views|cuisine)|elegant|refined|sophisticated|champagne|wine list|sommelier|rooftop (?:restaurant|dining)|\b\d+(?:st|nd|rd|th) floor of (?:the )?[\w' ]*(?:gallery|museum)|(?:gallery|museum)'?s? (?:restaurant|dining room)/i.test(blob);
  if (!grownUp) return false;
  return !isCasualFamilyEat(e) && !dinnerFoodHint(e);
}

export function isAdultScene(e: { name?: string; description?: string } | string): boolean {
  const blob = typeof e === "string" ? e : `${e.name || ""} ${e.description || ""}`;
  return /\b(?:single|singles)\)? clientele|\(often single\)|cocktail (?:lounge|bar)|adults[- ]only|no children|over[- ]18s?\b|21\+|nightclub|hen (?:and|&) stag|strip club/i.test(blob);
}

/** Well-known local chains whose name alone doesn't say what the food is. */
const KNOWN_FOOD: [RegExp, string][] = [
  [/^zippy'?s\b/i, "local diner — plate lunches, chili and noodles"],
  [/^l&l\b|l & l hawaiian/i, "Hawaiian plate lunches"],
  [/^rainbow drive-?in/i, "Hawaiian plate lunches"],
  [/^leonard'?s bakery/i, "malasadas (sugary doughnuts)"],
  [/^nando'?s\b/i, "peri-peri chicken"],
  [/^wagamama/i, "noodles and rice bowls"],
  [/^pizza express|^pizzaexpress/i, "pizza"],
  [/^honest burgers?/i, "burgers"],
  [/^dishoom/i, "Indian food"],
];
/** Food words a kid knows, read from the listing's tag, cuisine or blurb. First match wins. */
const FOOD_WORDS: [RegExp, string][] = [
  [/plate lunch/i, "plate lunches"],
  [/\bdenny'?s\b|\bdiner\b/i, "diner food"],
  [/fish (?:and|&) chips/i, "fish & chips"],
  [/sandwich/i, "sandwiches"],
  [/pizz/i, "pizza"],
  [/burger/i, "burgers"],
  [/noodle|ramen|\bpho\b|lamian/i, "noodles"],
  [/dumpling|dim sum/i, "dumplings"],
  [/sushi/i, "sushi"],
  [/korean/i, "Korean food"],
  [/\bthai\b/i, "Thai food"],
  [/chinese|cantonese|sichuan|szechuan/i, "Chinese food"],
  [/japanese/i, "Japanese food"],
  [/vietnamese/i, "Vietnamese food"],
  [/indian|curry/i, "Indian food"],
  [/italian|pasta|trattoria/i, "Italian food"],
  [/mexican|\btacos?\b|burrito/i, "Mexican food"],
  [/egyptian|koshari/i, "Egyptian food"],
  [/lebanese|middle eastern|falafel|kebab|turkish/i, "Middle Eastern food"],
  [/greek/i, "Greek food"],
  [/peruvian/i, "Peruvian food"],
  [/spanish|tapas/i, "Spanish food"],
  [/french|bistro|brasserie/i, "French food"],
  [/hawaiian|\bpoke\b/i, "Hawaiian food"],
  [/british|pie and mash|sunday roast/i, "British food"],
  [/american/i, "American food"],
  [/bbq|barbecue/i, "barbecue"],
  [/seafood|oyster|lobster/i, "seafood"],
  [/steak/i, "steak"],
  [/vegetarian|vegan/i, "veggie food"],
  [/pancake|waffle/i, "pancakes and waffles"],
];

/** A short "what kind of food" hint for a named dinner, e.g. "Chequers (sandwiches)", or "" when the name already says it. */
export function dinnerFoodHint(e: { name?: string; tag?: string; cuisine?: string; description?: string }): string {
  const name = e.name || "";
  for (const [re, hint] of KNOWN_FOOD) if (re.test(name)) return hint;
  const tag = e.tag && !/^(restaurant|cafe|café)$/i.test(e.tag) ? e.tag : "";
  const blob = `${tag} ${e.cuisine || ""} ${e.description || ""}`;
  for (const [re, hint] of FOOD_WORDS) {
    if (!re.test(blob)) continue;
    const key = hint.replace(/ food$/, "").replace(/(?:es|s)$/, "").toLowerCase();
    if (name.toLowerCase().includes(key)) return "";
    return hint;
  }
  return "";
}

/** v1.20.23: the cuisine tag for a Restaurants card, from the same food words the dinner lines use
 * ("Eastern Paradise Restaurant (Korean food)" → tag "Korean"). Normal case; "" when the listing doesn't say,
 * when the name already says it, or for brand hints like Zippy's (its dinner line explains it). */
export function eatCuisineLabel(e: { name?: string; tag?: string; cuisine?: string; description?: string }): string {
  const name = e.name || "";
  if (KNOWN_FOOD.some(([re]) => re.test(name))) return "";
  const hint = dinnerFoodHint(e);
  if (!hint) return "";
  const t = hint.replace(/ food$/, "");
  return t[0].toUpperCase() + t.slice(1);
}
