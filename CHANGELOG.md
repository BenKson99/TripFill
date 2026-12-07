# Changelog

## 1.20.37 — Laniakea stays the North Shore turtle beach

From the live 1.20.36 Honolulu persona QA, which reported Day 4 morning as “Lanikai Beach on the North Shore — view sea turtles from a respectful distance (10 ft)”.

- **Checked:** the live API answer for the same Honolulu family input (right after the QA run) and a local generate both have “🏖 Laniakea Beach on the North Shore — view sea turtles from a respectful distance (10 ft)”, with the Laniakea turtle card. No code writes “Lanikai” into a plan: the only “Lanikai” in the code is a list of well-known family beaches that keeps industrial-beach filtering from hiding Lanikai. No fuzzy or prefix name matching links Lanikai and Laniakea. The stored places data is not the cause, so no cache key was bumped.
- **Guard:** if a plan (new, saved or shared) ever has “Lanikai” in the same line or card as North Shore or turtle wording, it is put back to “Laniakea”. A plain “Lanikai Beach” with no such wording is left alone. Lanikuhonua and other beaches are not touched.
- 1.20.34 day lines, 1.20.35 wear lines, 1.20.36 beach card line, the North Shore far-drive note, booking lines, rain chips, map, Budget and packing totals untouched.

## 1.20.36 — Beach highlight cards say what you'll do

From the live 1.20.35 Honolulu persona QA (ranked kid-confusion leftover #3: the Kailua and Ala Moana highlight cards said the generic “Sand and waves — swim where lifeguards are.”, which repeated the Day 3 swim-safety note).

- **Beach cards say what you do:** a beach card with nothing place-specific to say now reads “Swim and play in the sand.” (the same words as the 1.20.34 bare beach day line) instead of “Sand and waves — swim where lifeguards are.” New plans store the new line, and older saved or shared plans that stored the old line show the new one on screen (the card text is rewritten when it is shown; the stored plan is not changed).
- Place-specific cards are unchanged (Laniakea: “Watch real sea turtles resting on the sand.”; Hanauma Bay snorkel blurb). A card a grown-up or kid edited by hand keeps its own words. No facilities, hours or map spots are added.
- 1.20.34 day lines, 1.20.35 everyday wear lines, booking lines, rain chips, map pins/labels/legend, Budget and packing totals untouched. No server cache key bump (places|v25, eats|v13); the service-worker app-shell cache name follows the version as in every release.

## 1.20.35 — "What to wear" under every day again

From the live 1.20.34 Honolulu persona QA (no FAILs; ranked leftover #2).

- **What to wear on every day:** under each day, “What to wear: …” shows that day's own advice again (e.g. “What to wear: Shorts & t-shirt” on Days 1, 2 and 4–8, and “Shorts & t-shirt, plus a sun hat and sunscreen” on a hotter day), so a kid reading one day alone still gets a clothes hint. This undoes only the 1.20.34 “said once, then again when it changes” rule. A day with no weather data still shows no line. The weather strip at the top is unchanged.
- No new wording; the lines still go through T()/localizeEn (UK “jumper”/“trousers” stay UK-canonical).
- 1.20.34 beach and pool clauses, booking lines, rain chips, Pearl Harbor optional note, map labels/legend/spread/nudge, Budget and packing totals untouched. No cache key bump (places|v25, eats|v13).

## 1.20.34 — Beach and pool lines say what you'll do

From the live 1.20.33 Honolulu persona QA (no FAILs; ranked leftover #6).

- **Beach lines say what you do:** a beach slot that was only a name (“🏖 Kailua Beach”, “🏖 Ala Moana Beach”) now adds a short kid clause: “🏖 Kailua Beach — swim and play in the sand”, “🏖 Ala Moana Beach — splash and build a sandcastle” (the two clauses take turns). No facilities, hours, map spots or pins are added. Lines that already say something are left alone (Laniakea turtles, “Beach time at a nearby beach”, surf lesson, snorkel, add-ons, brackets). The beach-safety note stays once, in the day notes, not on the line.
- **Pool rest says what you do:** the bare warm-place rest “Pool time” is now “Swim in the hotel pool, then a quiet rest”, in the same shape as “Hotel pool or a quiet rest at the hotel”. Rest lines still take turns, so two days don't read the same. Theme-park rest lines and cool-city rests unchanged.
- **What to wear said once:** under the days, “What to wear: …” shows on the first day and again only when the advice changes (e.g. “Shorts & t-shirt, plus a sun hat and sunscreen” on a hotter day). The weather strip at the top still shows each day's own line.
- Booking lines, rain chips, Pearl Harbor optional note, map labels/legend/spread/nudge, Budget and packing totals untouched. No cache key bump (places|v25, eats|v13).

## 1.20.33 — Names next to rain-idea and gray pins

From the live 1.20.32 Honolulu persona QA (no FAILs; ranked leftover #2).

- **Names without a click:** after tapping Show, light-blue rain-idea pins and gray “not in your days” pins only said which place they were on hover or click. Now each one has a small name label next to it (short name, a trailing “(…)” note dropped, long names cut with “…”). Labels go on a free side of the drawn pin — the side facing away from a spread cluster first — and never cover a pin, the middle dot or another label, and stay inside the map. If there is no room (a tight downtown cluster), that label is left off. Worked out again after every zoom or pan. Labels can't be clicked, so the pins under them still can.
- **Name list under the legend:** “Rain-idea pins: Bishop Museum, Honolulu Museum of Art” and “Pins not in your days: Aliʻiolani Hale, …”, each with the pin color dot, so every one is named in words (also on a phone, where there is no hover). Lead words go through T().
- Day pins, hover names, popups, pin spread (1.20.32), middle-dot nudge (1.20.31), the no-pin line (1.20.30) and the 1.20.28 show/hide link are unchanged. No pin moves for a label; stored coordinates unchanged. No cache key bump (places|v25, eats|v13).
- Edit form travel hint left as is: the Edit form has shown its own “Applies when you press Generate …” line on purpose since 1.12.0, so the fresh-form drive/fly hint is not missing by mistake.

## 1.20.32 — Stacked place pins drawn apart

From the live 1.20.31 Honolulu persona QA (no FAILs; one map leftover).

- **Every pin reachable:** downtown Honolulu pins sat on top of one another. The Day 6 Hawaii State Art Museum pin was only about a third clickable (less with other places shown) because Washington Place and Aliʻiolani Hale sat over it. Now, when two or more place pins (day pins, light-blue rain ideas, or gray other places that are showing) would overlap, they are drawn a few pixels apart in a small ring around where they really are, so each one can be hovered and clicked. Their left/right order stays the same, and the layout is worked out again after every zoom.
- A pin that overlaps nothing stays exactly where it is. Only the drawn spot moves; stored coordinates are never changed, no pin is hidden and no new pins are added. Day colors, light-blue rain pins, gray pins, popups and legend are unchanged.
- The “Middle of town” dot still steps aside from the (now spread) pins and stays at the true middle when nothing is under it; same tooltip, popup, ring and size.
- The 1.20.28 show/hide link and the 1.20.30 no-pin line are unchanged. No cache key bump (places|v25, eats|v13 unchanged). Budget, packing totals, Simple mode untouched.

## 1.20.31 — Middle-of-town dot steps aside

From the live 1.20.30 Honolulu persona QA (no FAILs; one map leftover).

- **Both pins reachable:** the “Middle of town” dot sat on the same spot as the Day 5, 6 and 7 downtown Honolulu pins. Since 1.20.29 draws the dot on top, the day pins under it were hard to hover. Now, when the dot would sit on a day pin (or a rain-idea or gray pin that is showing), it is drawn a few pixels to the side, just clear of the pins, so both the dot and each pin can be hovered and clicked. The nudge is worked out again after every zoom; when nothing is under it, the dot stays at the true middle.
- Only the drawn spot moves. Stored coordinates are never changed, and the dot is never hidden. Same tooltip (“Middle of Honolulu”), legend (“Middle of town”), click popup, thin white ring and smaller size as 1.20.29. No new pins.
- The 1.20.28 show/hide link and the 1.20.30 no-pin line are unchanged. No cache key bump (places|v25, eats|v13 unchanged). Budget, packing totals, Simple mode untouched.

## 1.20.30 — Map names the days with no pin

From the live 1.20.29 Honolulu persona QA (no FAILs; top kid leftover: the map looks mostly empty).

- **No-pin line names the stops:** “Day 3, Day 4, Day 6 and Day 7 have no pin. We don't have an exact map spot for those places yet.” now reads “Day 3 (Kailua Beach), Day 4 (Laniakea Beach), Day 6 (Ala Moana Beach) and Day 7 (surf lesson at Waikiki) have no pin. Those days are still in your plan. We just don't have a map spot for them yet.” One day: “Day 3 (Kailua Beach) has no pin. That day is still in your plan. We just don't have a map spot for it yet.”
- Each day's main stop comes from its slots (morning first). Pool, rest, nap, hotel and dinner slots are skipped; notes in brackets and after “—” are dropped; a long slot (over 32 letters) becomes the kind of stop (luau, picnic, surf lesson, beach time). A day with no clear stop is listed by day only. With more than 5 no-pin days the names are left out so the line stays short.
- Arrive, depart and fly days are still never listed. No coordinates invented; same pins, rain-idea and gray pins, 1.20.28 show/hide link and 1.20.29 middle-of-town dot.
- No cache key bump (places|v25, eats|v13 unchanged). Budget, packing totals, Simple mode untouched.

## 1.20.29 — Middle-of-town dot stays on top

From the live 1.20.28 Honolulu persona QA (no FAILs; one map nit).

- **Middle of town on top:** the black “Middle of town” dot sat under the Day 6 and Day 7 pins in downtown Honolulu, so hovering it showed “ʻIolani Palace” instead of “Middle of Honolulu”. The dot is now drawn after the place pins and brought to the front, so hover and click reach it even when a day pin covers the same spot. It also gets a thin white ring (still dark, same as the legend) so it stands out on top of a colored pin. Same coordinates, no offset, never hidden.
- **Click the dot:** tapping it opens a small popup: “Middle of Honolulu — Not a place to visit. It just shows the middle of town.” Tooltip and legend are unchanged (“Middle of Honolulu”, “Middle of town”).
- Day pins stay biggest (the day pin's colored edge still shows around the smaller dot and is still clickable); rain-idea pins stay light blue and gray pins stay gray. The 1.20.28 show/hide link wording is unchanged. No new pins.
- No cache key bump (places|v25, eats|v13 unchanged). Budget, packing totals, Simple mode untouched.

## 1.20.28 — Map link says the places are not in your days

From the live 1.20.27 Honolulu persona QA (no FAILs; one wording nit).

- **Kid-plain map link:** “Show 13 other places on the map” could sound like 13 more stops on the plan. It now says “Show 13 places on the map that are not in your days (6 are rain ideas)”. With no rain ideas in the set it drops the brackets; when every hidden pin is a rain idea it says “Show 6 rain ideas on the map (only if it rains)”. Singular reads “Show 1 place on the map that is not in your days”.
- **Matching hide link:** once shown, the link reads “Hide places that are not in your days” (was “Show only places in your days”).
- Same behavior: unused pins stay hidden until the link is used; rain-idea pins stay light blue (“Rain idea for Day N”); gray pins, “Not in your days” popups and the legend, and the “Middle of town” dot are unchanged. No new pins or coordinates.
- No cache key bump (places|v25, eats|v13 unchanged). Budget, packing totals, Simple mode, the 1.20.27 Beach-chip and unique rain-idea behavior untouched.

## 1.20.27 — Beach & swimming stays after reload, one rain idea per day

From the live 1.20.26 Honolulu persona QA (two FAILs).

- **Picked chips stay picked:** a chip you tick by hand (like 🏖 Beach & swimming) no longer disappears after a reload or when Edit opens. Before, the activity picker (on the form and in ⚙ Settings → Packing, which mounts when you open Packing & Prep) dropped every chip the Interests text didn't spell out, so “volcano, turtles, surfing lessons, luau” + Beach & swimming came back as “4 selected · Surfing, …”. Now the text can only untick chips the text itself ticked (delete “surfing lessons” and Surfing goes; Beach stays). Other preset chips work the same way.
- **One rain idea per day:** with kids, once every kid-friendly indoor place is used, a day whose rain idea is an art museum keeps it (Honolulu Museum of Art, Hawaii State Art Museum) instead of copying another day's idea. On the live day order this was Royal Hawaiian Center on Day 2 and Day 6 and USS Missouri on Day 3 and Day 7. A repeat with no kid place left takes any unused indoor place first. Libraries and house tours still never stay as a kid's rain idea. Works for any day order.
- **Pearl Harbor note:** because the Missouri and Bowfin are now each one day's rain idea, the “they are the rain ideas on Day N and Day N” note always names the right days.
- Morning-only rain ideas still move off a morning-outing day (1.20.24). London's kid-museum rain ideas are unchanged (no London rain-backup rewrite).
- No cache key bump (places|v25, eats|v13 unchanged). Budget, packing totals, Simple mode and the 1.20.26 wording untouched.

## 1.20.26 — One ʻokina in Hawaiian names, miles in the drive-or-fly hint, shorter booking notes, no repeated art-museum tag

From the live 1.20.25 Honolulu persona QA (no FAILs; ʻokina rendering not confirmed; leftover nits).

- **One ʻokina:** Hawaiian names on day lines, notes, rain lines, cards and trip tips all use the ʻokina letter (U+02BB): “Hawaiʻi Volcanoes” (Big Island note), “ʻIolani Palace” (Day 7 rain line and its card) and “Aliʻiolani Hale” (was “Aliiolani Hale” in More ideas). A straight or curly apostrophe from a source listing is changed to the ʻokina; a kahakō from a listing (“Aliʻiōlani”) is dropped so the card and its text match, and none is added. Plain “Hawaii” (Hawaii's kings, Hawaii State Art Museum) and “Waikiki” are unchanged. Runs on new plans (server) and on saved/shared plans when they load. The Big Island note stays where it was.
- **Miles in the form:** the travel choice hint now says “Old trips without a saved choice use Driving if the trip is under about 190 miles, otherwise Flying” when the plan uses miles (same rule as the trip snapshot: ⚙ Settings choice, else home country). Metric keeps “about 300 km”. The 300 km rule itself is unchanged.
- **Shorter booking notes:** Pearl Harbor “(a grown-up books free tickets for a set time)” and Diamond Head “(a grown-up books a ticket for a set time)”. The matching cards say the same: Diamond Head “… · A grown-up books a ticket for a set time”, USS Arizona “Boat ride to the memorial. A grown-up books free tickets for a set time”. Luau “(a grown-up books ahead)” and surf “(a grown-up books a family lesson)” were already short and stay.
- **Art-museum tag:** the Hawaii State Art Museum card tag no longer repeats “art made by Hawaii artists” above its blurb; it just says “A good pick on a rainy day” (or nothing when it's on a day). Rain lines that use the place still get the short hint.
- No cache key bump (places|v25, eats|v13 unchanged). Budget, packing totals (118 / 31 / 25), Simple mode and the Pearl Harbor note untouched.

## 1.20.25 — One official-site line, plain weather tag, art-museum blurb, easier-to-see gray pins

From the live 1.20.24 Honolulu persona QA (no FAILs; leftover nits).

- **One official-site line:** rain-idea cards, app-added cards and sourced cards all say “Check the official site for hours & prices” (after a source link: “Source: Wikipedia · check the official site for hours & prices”). Before, rain ideas said “the official site” and the rest said “official site”. “More about this place” (Wikidata-only cards) and the Wikipedia / Wikivoyage / OpenStreetMap labels are unchanged; no “Source: TripFill”, “Wikidata” or “provenance unavailable”.
- **Plain weather tag:** the small tag on each weather tile now reads “Weather guess” in normal letters instead of all-caps “GUESS FROM PAST YEARS”. The top weather summary, the passing-shower line and the short day headings are unchanged.
- **Hawaii State Art Museum blurb:** its Wikidata line is only “building in Honolulu…”, so the card now uses its own Wikivoyage listing, in kid words: “Art made by Hawaii artists, in three galleries upstairs in a fixed-up old building downtown.” Nothing added that the listing doesn't say.
- **Easier gray pins:** after “Show N other places”, “Other places” pins are bigger (same size as rain pins), mid-gray with a dark ring, and their hover text says “… · not in your days”; the popup still says “Not in your days”. Rain pins stay light blue with a white ring, day pins stay bigger and colored. Still hidden until shown; no coordinates added, no orphan or Punchbowl pins.
- **Pearl Harbor note:** “save them for a rainy day” → “save them for rain”. Day numbers still match the Missouri/Bowfin rain ideas.
- No cache key bump (places|v25, eats|v13 unchanged). Budget, packing totals (118 / 31 / 25) and Simple mode untouched.

## 1.20.24 — Rain-idea map pins, no orphan pins, no “Source: TripFill”, shorter day headings, no morning-only rain clash

From the live 1.20.23 Honolulu persona QA (no FAILs; leftover nits).

- **Rain ideas on the map:** after “Show N other places on the map”, a place that is a day's rain backup (USS Missouri, USS Bowfin, Pacific Aviation Museum, ʻIolani Palace) is a light-blue pin whose popup says “Rain idea for Day 5 (only if it rains)” instead of “Not in your days”. The legend adds “Rain ideas (only if it rains)”; “Other places (not in your days)” only shows when a plain unused place is on the map. Day pins and the hidden-by-default rule are unchanged.
- **No orphan pins:** the map uses the same card rule as Local highlights, so a place with no card (the “First Hawaiian Center” office tower) gets no pin unless it is on a day or is a rain idea. The dark dot is the middle of the city: its tooltip says “Middle of Honolulu” and the legend says “Middle of town”. No coordinates were added or made up.
- **No “Source: TripFill”:** cards the trip adds itself (Bishop Museum, the luau, the surf lesson, plan beaches) just say “Check official site for hours & prices”. Wikipedia / Wikivoyage / OpenStreetMap labels and “More about this place” (Wikidata-only cards) are unchanged; still no “Wikidata” or “provenance unavailable”.
- **Shorter day headings:** Day 1 reads “Weather guess · Usually sunny · 72–84°F” and later days just “Usually sunny · 73–85°F” (the Weather section already explains the guess). Mixed forecast + guess trips keep a short “Weather guess” on guess days. The top weather summary and the passing-shower line are unchanged.
- **No morning-only rain clash:** a rain idea that is only open in the morning (Hawaii Children's Discovery Center, “open mornings”) moves off a day whose main outing is already in the morning (Pearl Harbor, Day 2). It takes an unused kid indoor place, or else a real all-day place — Honolulu: “Ala Moana Center (big mall with covered walkways and a food court, open all day)”. Rain ideas stay unique per day; Missouri/Bowfin and the Pearl Harbor note's day numbers are unchanged. A free-morning day keeps a morning-only idea.
- North Shore rain idea: no closer real indoor place in the data than Pacific Aviation Museum, so it stays (the far-drive hint still explains it).
- No cache key bump (places|v25, eats|v13 unchanged). Budget, packing totals (118 / 31 / 25) and Simple mode untouched.

## 1.20.23 — Miles on US plans, kid-plain look-alike line, no leftover Punchbowl pin, “More about this place”, cuisine tags

From the live 1.20.22 Honolulu persona QA (no FAILs; leftover nits).

- **Miles on US plans:** restaurant and coffee-shop distances on a US plan (including US territories) now read in miles and feet the way a kid would say them — “about half a mile from the center”, “about 1.5 miles”, “about 5 miles”, “about 500 feet” — instead of “900 m” / “8.3 km”. Rounded to quarter/half miles; no made-up precision. Plans elsewhere keep metric, the local norm (London still says “900 m” / “1.2 km”). The flight/drive distance in the trip snapshot still follows the Settings unit, unchanged.
- **Kid-plain look-alike line:** “4 places with this name around town — go to the closest one.” is now “There are a few places with this name. Go to the one closest to you.” (“two” for 2, “lots of” for 6 or more).
- **No leftover Punchbowl pin:** the map uses the same one-place-two-names merge as the cards, so “Punchbowl Crater” no longer shows as an extra grey pin next to the National Memorial Cemetery of the Pacific card. Same for the other known pairs (Statue of Liberty / Liberty Island, Palace of Westminster / Houses of Parliament, Big Ben / Elizabeth Tower, Hotel Zone / Zona Hotelera). If only the dropped twin has a real map spot, the card that stays uses that spot; no coordinates are made up.
- **“More about this place”:** Wikidata-only cards (Ewa Plantation Beach, Hickam Harbor Beach) link with “More about this place · check official site for hours & prices” instead of “Source: Ewa Plantation Beach”. No “Wikidata” or “provenance unavailable”.
- **No rainy-day tag on a place already in your days:** Bishop Museum (Day 7 afternoon) no longer says “A good pick on a rainy day” (rain-backup cards already left it off). Rain-backup placement unchanged.
- **Cuisine tags on restaurant cards:** when the dinner line already knows the food (“Korean food”, “Thai food”), the Restaurants card shows it as a normal-case tag (“Korean”, “Thai”). No tag when unknown or when the name already says it; still no CAFÉ and no generic “restaurant” tag.
- Beach pins left alone: the plan's beach cards still have no real coordinates in the fetched data, so no pins were added.
- No cache key bump (places|v25, eats|v13 unchanged): all changes are display-side. Budget, packing totals (118 / 31 / 25) and Simple mode untouched.

## 1.20.22 — Same rain hint on every day, kid-plain sources, Cafe tag, quieter map

From the live 1.20.21 Honolulu persona QA (no FAILs; leftover nits).

- **Rain box hint on every day:** “Only if it's raining when you head out. If it's dry, keep the plan above.” now shows in every day’s rain box (it used to show on the first one only, Day 2). The North Shore far-drive hint (“🚗 This indoor idea is far from the North Shore…”) still shows only on that day. Rain backups stay unique per day, and on a dry trip the rain box still starts folded.
- **Kid-plain sources:** the end of Restaurants & coffee now reads “Sources: Wikivoyage · Wikipedia · OpenStreetMap” with normal links (the Wikivoyage link still goes to the city page) instead of a raw `https://en.wikivoyage.org/…` URL and “Wikidata + Wikipedia (nearby, ranked by notability)”. Card links say “Wikipedia”, “Source: Wikivoyage”, “Source: OpenStreetMap”, or the place name — never “Wikidata”. The page footer reads “Places: Wikivoyage / Wikipedia (CC BY-SA) · OpenStreetMap” (Wikidata facts are CC0, so no credit is required). “provenance unavailable in this saved plan” is gone.
- **Cafe, not CAFÉ:** eat-card tags are normal case like the Inside / Outside tags (“Bakery”, “Treat”, “Korean”, “Local cuisine”). A cafe in the Coffee shops list has no tag (the list already says it), and a plain “restaurant” tag in the Restaurants list is dropped too. A cafe in the Restaurants list says “Cafe”.
- **Quieter map:** once any day has a pin, places that are not in your days stay off the map so the day pins stand out. A small “Show N other places on the map” link brings them back as small, faded pins (popup “Not in your days”; legend “Other places (not in your days)”). No coordinates are invented; the footnote and the “Day 3, Day 4, Day 6 and Day 7 have no pin…” line are unchanged (arrive/depart/fly days still left out). The Map summary reads “N pins on the map · N days have a pin”.
- **Swim note in sentences:** “Swim only where lifeguards are. Check the beach flag colors. Hold little hands in the waves.” on the beach day and in the trip tips (stored note unchanged, so the once-per-trip and safety-first rules still match).
- **Shorter Pearl Harbor note:** “Optional: the USS Missouri and USS Bowfin ships are here too. See them today, or save them for a rainy day — they are the rain ideas on Day 5 and Day 6.” Backup day numbers still match.
- No cache key bump (places|v25, eats|v13 unchanged): all changes are display-side or note text. Budget, packing totals (118 / 31 / 25) and Simple mode untouched.

## 1.20.21 — One card for Punchbowl, Nuuanu spelling, kid-plain map footnote, far rain-backup hint, light-day note on every light day, tip periods

From the live 1.20.20 Honolulu persona QA (1 minor FAIL).

- **No twin cards (FAIL fix):** “Punchbowl Crater” and “National Memorial Cemetery of the Pacific” are the same place, so Local highlights now shows one card: the cemetery name (its blurb already says it is inside Punchbowl Crater). A card that is in the days or is a rain backup is never the one dropped. The same check covers other “two names for one place” cases: a short known list (Big Ben / Elizabeth Tower, Palace of Westminster / Houses of Parliament, Statue of Liberty / Liberty Island, Hotel Zone / Zona Hotelera), the same name with a park/monument ending (“Diamond Head” / “Diamond Head State Monument”), and two pins within 200 m where one card’s text names the other. Runs on screen, so saved plans are fixed too. No new venues; nothing moves between sections.
- **Nuuanu spelling:** “Bangkok Chef Nuuana” now reads “Bangkok Chef Nuuanu” (it is at 1627 Nuuanu Ave), on the restaurant card and the dinner line. Fixed after the cache and when a saved plan loads, so no cache key bump was needed (eats|v13 and places|v25 unchanged).
- **Kid-plain map footnote:** “Pins show about where each place is, not the exact door. Map from OpenStreetMap (© OpenStreetMap contributors).” The no-pin line reads “Day 3, Day 4, Day 6 and Day 7 have no pin. We don't have an exact map spot for those places yet.” Arrive/depart/fly days are still left out. No coordinates are made up.
- **Far rain backup hint:** when a day’s indoor rain idea is a long drive from that day’s outing, the rain chip adds “🚗 This indoor idea is far from the North Shore, about 45 minutes to an hour by car. If it's raining, pick it before you go.” (OSRM: Laniakea → Pacific Aviation Museum 48 min.) Other cities get “…a long drive from today's outing…” when the backup is more than 25 km from the day’s pinned place. Nearby backups get nothing. It sits on the chip, not in the day notes, so the 3-note cap and the North Shore drive, Pearl Harbor optional and Big Island notes are untouched; rain backups stay unique per day.
- **Light-day note on every light day:** a day that is one outing then rest (beach morning + pool/nap afternoon) now also gets “One outing this morning, then rest this afternoon.” when it has room under the 3-note cap, so no swim-safety or drive note is pushed out. The full “Go at an easy pace today…” note is still on one day only.
- **Plan tips end with a period:** “Same plugs as home — no adapter needed.” and the other overview tips. The day-level easy-pace note keeps “today”.
- Budget untouched. Packing totals unchanged (118 / 31 / 25). Tests: `test/v2021.test.ts` (the v1.20.12 plan-tip test pins the period).

## 1.20.20 — Days come first, kid-plain day notes, Big Island note says not this trip, Diamond Head ticket on the card, Inside/Outside tags

From the live 1.20.19 Honolulu persona QA (which passed with no FAILs).

- **Day by day comes first:** on the Plan tab the order is now Weather, Day by day, Local highlights, Map, Restaurants & coffee, so a kid sees the real days near the top. Nothing is hidden or dropped. A saved layout that still has the old untouched order moves the days up once; a layout someone reordered by hand is kept. “Reset layout” uses the new order. The “Day by day ↓” jump, print, share links and the Packing/Budget tabs are unchanged.
- **Day notes are plain sentences that end with a period:** the cryptic “With kids — one sight in the morning, then rest” now reads “One outing this morning, then rest this afternoon.” The two-stop note reads “A busy day with two stops, so take a snack and rest break in between.” (still on every two-stop day). Other once-per-trip pace lines lose the “With kids —” voice too (for example “Keep today short and relaxed.”). Every note starts with a capital and ends with a period. The rewrite runs as the last step on the server and when a saved, shared or imported plan loads (never while typing); the pace and 3-note-cap logic still uses the old internal tokens, so note choice and order are unchanged. The calendar (.ics) file gets the same text.
- **Big Island note:** stays on the Diamond Head day with the ʻokina, and now says “…The active volcano park (Hawaiʻi Volcanoes) is on a different island, the Big Island. It is a short flight away, so it is not part of this trip.”
- **Diamond Head card mentions the ticket:** the Local highlights card adds “The hike needs a ticket for a set time — a grown-up books it ahead”, matching the day line. The kids hike tip (steep and hot, go early, water, rest stops) stays.
- **Kid-plain place tags:** INDOOR / OUTDOOR / MIXED tags now read “Inside”, “Outside” and “Inside and outside” (normal case). The “Indoor — good if it rains” line is now “A good pick on a rainy day”, and rain-tagged cards still drop it. Rain-backup placement and “Day N if it rains” tags are unchanged.
- Budget untouched. No cache key changes. Packing totals unchanged (118 / 31 / 25). Tests: `test/v2020.test.tsx`; v1.16, v1.16.1, v1.20.11 and v1.20.17 tests pin the new rain-line wording.

## 1.20.19 — Snack/rest note on every two-stop day, Pearl Harbor note period, no beach icon on pool rest, slot boxes fit, Enter adds an interest chip

From the live 1.20.18 Honolulu persona QA (which passed with no FAILs).

- **Every two-stop day gets the rest-break note:** “With kids — a busy day with two stops, so take a snack and rest break in between” is day advice, so it is no longer said only once per trip. Any day with two named morning + afternoon stops gets it (Honolulu Day 7 surf lesson + Bishop Museum now has it, like Day 5 Diamond Head + aquarium). Other “with kids” pace lines are still said once. When a day runs past 3 notes, the cap keeps safety, volcano, Optional and the one-time “Go at an easy pace today…” note first, then the two-stop note; under the cap the order is unchanged.
- **Pearl Harbor note ends with a period:** “…they are the rainy-day ideas on Day 5 and Day 6.” One-ship versions end “…or save it for rain.”
- **No beach icon on a pool rest:** “Hotel pool or a quiet rest at the hotel” lost its 🏊 (it reads as waves/beach). A last pass also strips a beach, wave or swimmer icon from “Pool time”, “Nap and pool break” and hotel-rest lines unless the slot names a beach. Named beaches keep 🏖.
- **Slot boxes fit their text:** morning, afternoon, evening and rain boxes use the same batched wrapped-line sizing as day notes (shared ResizeObserver, one layout pass), so a one-line slot has no empty row under it. Grey resize handles stay; the saved note format is unchanged. On phones, the page container's `.wrap` padding was also landing on every “ed wrap” box (about 48 px of empty space under the text, notes and highlight blurbs too); it now skips textareas.
- **Enter adds an interest chip:** pressing Enter in the Interests box finishes the word like a comma (“volcano” → “volcano, ”), so it becomes a chip, and never submits the form. The trailing comma is dropped when the plan is made.
- Budget untouched. No cache key changes. Tests: `test/v2019.test.tsx` (v1.20.16 Pearl Harbor and v1.20.18 notes-box tests pin the new forms).

## 1.20.18 — Every beach day gets a highlight card, notes boxes fit their text, North Shore drive note

From the live 1.20.17 Honolulu persona QA (which passed with no FAILs).

- **Beach cards for beach days:** any named beach scheduled in a day's morning or afternoon now gets a Local highlights card under “In your days” with its “Day N” tag, the same way Waikiki Aquarium does. In Honolulu, Kailua Beach (Day 3) and Ala Moana Beach (Day 6) were missing. Beaches not on the plan stay under “More ideas (not in your days)”; rain backups and evenings never add a card. A “Kailua Beach Park” style card also matches a day line that says “Kailua Beach”, so no twin card is made.
- **Notes boxes fit their text:** day notes boxes measure their real wrapped lines (one batched pass, shared ResizeObserver) instead of guessing 42 characters per line, so a wide screen shows no empty rows under the notes. Saved the same way, so old plans and share links still work and a typed new line still saves.
- **North Shore drive note:** a day at Laniakea (or another North Shore beach) from a Waikiki/Honolulu stay gets “The North Shore is a long drive — about an hour each way from Waikiki. Leave early and bring water and snacks for the car.” Drive time checked: OSRM 62 min / 36 mi; laniakeabeach.com “approximately 1 hour”; hawaii-guide.com “45 minutes with no traffic, closer to 1 hour 10 minutes typically”. Other cities: a beach card with a real routed drive of 50+ minutes gets “This beach is a long drive from your stay…” (no number). Nearby beaches (Kailua, Ala Moana) get nothing.
- Budget untouched. No cache key changes. Tests: `test/v2018.test.tsx`.

## 1.20.17 — What you like fills the card, every rain chip has a card, short Pearl Harbor note, Diamond Head ticket made clear

From the live 1.20.16 Honolulu persona QA (which passed with one PARTIAL).

- **What you like fills its card:** the two-across Purpose / How busy / How much walking / Dietary grid had a 52rem cap, so a ~90 px empty strip sat on the right. It now spans the whole card. “How you'll get there” stays a stacked full-width row. Phones: one column.
- **Every rain chip has a card:** rain backups that had no highlight card (Hawaii Children's Discovery Center on Day 2, Royal Hawaiian Center on Day 3 in Honolulu) now get a small card in “Rainy-day ideas (only if it rains)” with a “🌧 Day N if it rains” tag, an indoor tag and the chip's short hint. Rainy-day cards are listed in day order. Rain backups still never appear under “More ideas (not in your days)”.
- **No double rain line:** a card with a “Day N if it rains” tag no longer also says “Indoor — good if it rains” (Pacific Aviation Museum).
- **Day notes one per line:** day notes show each note on its own line, starting with a capital letter, instead of one long line joined with “ · ” (saved the same way, so old plans and share links still work).
- **Short Pearl Harbor note:** “Optional: the USS Missouri and USS Bowfin ships are here too. You can see them today. Or save them for a rainy day — they are the rainy-day ideas on Day 5 and Day 6.” One-ship versions read “… See it today, or save it for rain.”
- **Diamond Head booking is clear:** “Diamond Head hike / crater (a grown-up books ahead)” now reads “Diamond Head crater hike (the hike needs a ticket for a set time — a grown-up books it ahead)”. The Big Island volcano note still attaches to that day, and older plans with the old name still match.
- Budget untouched. No cache key changes. Tests: `test/v2017.test.tsx` (v1.20.0/v1.20.1/v1.20.16 Pearl Harbor tests accept the new wording).

## 1.20.16 — Rainy-day ideas get their own list, the Pearl Harbor note explains the ships, one entertainment item per child

From the live 1.20.15 Honolulu persona QA (which passed with no FAILs).

- **Rainy-day ideas aren't "unused":** places that are only a day's rain backup (USS Missouri, USS Bowfin, Pacific Aviation Museum, ʻIolani Palace in Honolulu) moved out of “More ideas (not in your days)” into a new “Rainy-day ideas (only if it rains)” list. Each card has a tag like “🌧 Day 5 if it rains”.
- **Pearl Harbor note matches the rain plan:** when the USS Missouri or USS Bowfin is also another day's rainy-day idea, the Day 2 note now reads “Optional: the USS Missouri and USS Bowfin are here too. They are also the rainy-day ideas on Day 5 and Day 6, so see them now or save them for rain” (or names just the one ship that is a backup). With no ship backups it stays “Optional: also tour the USS Missouri or USS Bowfin”.
- **One entertainment item per child:** a flying family no longer packs a shared “Kids' entertainment for the flight” (or the Family-kit “Children's entertainment / comfort item”) on top of each child's own “Entertainment / comfort item for transit”. On flying trips the child's item says “For the flight and quiet time — books, downloaded shows or a small game; ask a grown-up about screen rules”. Trips with no child travelers set keep the shared row.
- **Kids' choice dinner:** “Kids pick dinner tonight: noodles, tacos or pizza” now reads “Kids' choice dinner — pick noodles, tacos or pizza, and a grown-up finds a spot nearby”, so it doesn't sound like a second casual family dinner. No restaurant invented.
- **Easy-pace line said once:** with a grandparent on the trip, the full “Go at an easy pace today — find shady spots and benches…” note is on the first full day only; a later hike day gets the short “Take the climb slowly and rest in the shade”.
- **What you like fills its card:** the Purpose, How busy, How much walking and Dietary dropdowns sit two across, filling the card instead of one narrow column on the left. Phones: one column.
- Budget untouched. No cache key changes. Tests: `test/v2016.test.tsx` (v1.20.0/v1.20.1 Pearl Harbor and v1.17 flight-entertainment tests accept the new wording).

## 1.20.15 — No empty gap beside “How you'll get there”, picnic and food court say where, a kid tip on hike cards

From the live 1.20.14 Honolulu persona QA (which passed with no FAILs).

- **No empty gap in Edit:** “4 How you'll get there” (short) and “5 What you like” (tall) shared one grid row, so a tall empty space sat under How you'll get there. Each now has its own full-width row. The dropdowns in What you like stay a readable width. Phones: one column as before.
- **Picnic and food court say where:** “Shady picnic in a park” now reads “Shady picnic in a park near your stay — pick up sandwiches and fruit on the way and sit under a tree”, and the food court dinner reads “Food court dinner at a nearby shopping mall — everyone picks their own plate”. We don't have a named park or food court in the free data, so we didn't make one up. Rainy days still swap the picnic for an indoor rest, and a day still never gets two picnics.
- **Kid tip on hike cards:** with kids on the trip, the Diamond Head highlight card (and other hike or trail cards) shows “🥾 Hike tip for kids: steep and hot with little shade — go early, bring lots of water and take rest stops on the way up” (plain trails get a shorter version). Museums, beaches and Punchbowl Crater don't get it.
- **Waikiki Aquarium card:** a TripFill indoor place that ends up in a day (Waikiki Aquarium on Day 5) now also gets a Local highlights card tagged with its day. Places only used as rain backups don't.
- **Short restaurant list warning in plain words:** “Limited source coverage: 3 restaurant(s)… No results added to pad the lists” now reads “We only found 3 restaurants and 1 coffee shop for this place, so these lists are short. We didn't add made-up places to fill them. For more, a grown-up can check the city guide.”
- Budget untouched. No cache key changes. Tests: `test/v2015.test.tsx`.

## 1.20.14 — Packing totals explained, swimwear once, no empty gap beside “Who's traveling?”

From the live 1.20.13 Honolulu persona QA (which passed with no FAILs).

- **Packing totals explained:** with Simple mode off, the big “0 of 121 packed” is the full list, where each person's things are their own row. A line under it now says: “This full list counts each person's things one by one (5 toothbrushes count as 5). Simple mode puts the same things together, so it shows 34 things.” — the same number as Simple mode's “Show all 34 things”. Nothing is hidden; the line only shows when the two numbers differ.
- **Swimwear once:** a beach + surfing trip no longer lists both “Swimwear & rash guard” and “Swimwear — 2 each”. Each person gets one “Swimwear & rash guard” row with 2 sets (“Beach days and surfing — 2 sets so one can dry…”). Beach-only trips still pack plain Swimwear.
- **No empty gap in the form:** 1 Where and 2 When now sit side by side on the first row (Where got wider, so “Seattle, Washington…” fits), and 3 Who has its own full-width row below with traveler cards three across. The tall traveler list no longer leaves a big empty cream space beside it. The Travelers number box is a sensible width. Phones: one column as before.
- **Highlight cards without blank boxes:** the editable description now fits its text (one line for a one-line blurb) instead of a 3-row box with empty space and a resize handle. You can still tap it to edit; an empty one says “Tap to write about this place”.
- **Restaurant branches grouped:** Zippy's, Zippy's Nimitz, Zippy's Makiki and Zippy's Dillingham show as one Zippy's card with “4 places with this name around town — go to the closest one.” (same chain key the dinner picker already uses).
- **Map:** highlight pins now match their day the same way the highlight cards do (a card name with a “(a grown-up books ahead)” note still pins its day). Places with no coordinates still get no pin; a line under the map now names the middle days with no pin (“No pin for Day 3, Day 4, Day 5 and Day 7 — we don't have exact map spots for those places yet.”). Fly/arrive/depart days are not listed.
- Budget untouched. No cache key changes. Tests: `test/v2014.test.tsx`.

## 1.20.13 — No empty tan box on the form, typed interests show as picked, honest packing counts

From the live 1.20.12 Honolulu persona QA (which passed with no FAILs).

- **No empty tan box:** the “Planning for the family? Show this plan to a grown-up…” note was its own cell in the form grid, so it stretched into a tall empty tan box beside “What you like” with “Got it” floating at the bottom. It now runs as one slim line across the whole form, above Generate. “5 What you like” gets three columns, so the interests chips have room (phones: full width).
- **Plan header:** after Generate the same note sits as a slim line above the trip card, not squeezed between the travel card and “Day by day”. While the Edit form is open it only shows once (in the form).
- **Typed interests show as picked:** typing “volcano, turtles, surfing lessons, luau, beach” ticks Surfing and Beach & swimming as before, and now also shows ✍️ volcano, ✍️ turtles and ✍️ luau as picked chips (“5 selected”). Untick one to remove it from the box. “Did you also want 🥾 Hiking?” still appears for volcano. The help line now says “Type anything else below, like “volcano” or “turtles” — it shows up here as a picked chip.”
- **Honest packing counts:** Start here no longer says “all 124 items” (a per-person total the screen never shows). It now reads “Start with the 7 must-haves below. You don't have to pack everything at once — the rest of the list comes after.” My stuff counts the rows you can see (“0/25 packed”), and the button says how many rows Show all will show (e.g. “Show all 41 things”), not the per-person total. Nothing is hidden.
- **Blank day notes hidden:** days with no note show a small “+ Add a note” link instead of an empty box (shared/read-only plans show nothing).
- **Kid restaurant list:** on trips with kids, places with “Bar” in the name (Tiki's Grill & Bar) and pubs are left out, and bakeries (Leonard's Bakery) move to “☕ Coffee shops & treats” with a “treat” tag. Zippy's “The island equivalent of Denny's…” blurb now reads “A local family diner that people who live here love.” Budget untouched.
- Tests: `test/v2013.test.tsx`.

## 1.20.12 — Beach icons on highlight cards, an easy-to-spot rainy-day line, tidier tips and dinners

From the live 1.20.11 Honolulu persona QA (which otherwise passed).

- **Beach icon on Local highlights:** beach cards (Laniakea, Waikiki, Ewa Plantation, Fort Kamehameha, Hickam Harbor…) now start with 🏖, the same as the day lines. The icon sits beside the title and is not saved into the name; museums like “Long Beach Museum” and the surf lesson / snorkel cards don't get it.
- **Rainy-day line is easy to spot:** the closed line now reads “☂️ Only if it rains: tap here for an indoor idea” in bigger, bold, dark text on a soft sand-coloured chip (was small grey “Rainy-day idea — only if it rains (tap to see)”).
- **No “today” without a day:** the plan-level tip is “Go at an easy pace — find shady spots and benches for rest breaks”. Day notes keep “Go at an easy pace today …”. Saved plans are fixed on screen.
- **“Source:” on its own line:** on highlight cards with no description (Hawaii State Art Museum), “…Indoor — good if it rains” no longer runs into “Source: …”.
- **Typo:** “among Honolulu resident's,” in the Olive Tree Cafe listing now reads “among Honolulu residents,” (also fixed on screen for saved plans).
- **Fewer vague dinners:** a named restaurant that the luau pushed out (Bangkok Chef Nuuana in Honolulu) moves to a later vague dinner night instead of being lost. Generic lines now say what to eat and who picks: “Food court dinner — everyone picks their own plate”, “Kids pick dinner tonight: noodles, tacos or pizza”, “Try a local dish at a food market”. The single “Casual family dinner…” line still appears at most once.
- Budget untouched. Cache key bumped `eats|v13` (listing blurbs are tidied when fetched); `places|v25` unchanged.
- Tests: `test/v2012.test.ts`.

## 1.20.11 — Rain backups tucked away on sunny trips, “a grown-up books”, packing tidy-up, traveler types stay put

From the live 1.20.10 Honolulu persona QA (which otherwise passed).

- **One plan on a sunny trip:** when the forecast says “No rainy days expected”, each day's rain backup is tucked behind a closed “☂️ Rainy-day idea — only if it rains (tap to see)” line, so a kid sees one plan, not two. Tap it to see (and edit) the indoor place. Trips with rainy or snowy days keep the backup box open as before. Print skips the tucked lines.
- **Who books:** booking hints now say a grown-up does it — “Family luau (a grown-up books ahead)”, “Beginner surf lesson at Waikiki (a grown-up books a family lesson)”, “Pearl Harbor — USS Arizona Memorial boat ride (free tickets for a set time — a grown-up books them ahead)”, Diamond Head, Hanauma Bay, Molokini, Puerto Morelos, Studio Tour, LEGOLAND, Statue of Liberty, Disneyland Paris and the holiday note. The USS Arizona card says “Tickets are free, but a grown-up books them ahead”.
- **Plain pace note:** “Take the day at a comfortable pace — plan shade and a place to sit” is now “Go at an easy pace today — find shady spots and benches for rest breaks”.
- **No surfboard on a flight:** flying trips no longer list “Surfboard (only if driving) or rental booking” (same for bikes, golf clubs and fishing rods). Driving trips still get them.
- **Sunscreen once:** when “Reef-safe sunscreen” is on the list, “Sunscreen & sunglasses” becomes just “Sunglasses”.
- **Traveler types stay put:** raising the Travelers count no longer copies a type (e.g. “Woman”) onto the new rows — they start “Not set (general)”. “Set everyone to” now needs a **Use for everyone** button press, so moving through the list with the keyboard can't overwrite every row.
- **Beach icon on every named beach:** “Ala Moana Beach”, “Laniakea Beach…” and “Playa Langosta” now start with 🏖 like Kailua.
- **No filler on outdoor cards:** Local highlights no longer add “Outdoor — check the weather” next to the OUTDOOR badge.
- Budget untouched. Cache keys unchanged (`places|v25`, `eats|v12`): plan-time and display-time changes only.
- Tests: `test/v2011.test.ts`.

## 1.20.10 — One picnic a day, surfer icon on the surf lesson, one Waikiki spelling, kid-sized highlight cards

From the live 1.20.9 Honolulu persona QA (which otherwise passed every check).

- **No double picnic:** a day with a “Shady picnic in a park” afternoon no longer also gets “Takeaway dinner and a picnic back at your stay”. The dinner becomes another unused generic dinner (e.g. “Dinner at the local market or food hall”). If the evening is a named place with “picnic” in it, the afternoon becomes a quiet rest instead.
- **Surfer icon only on surfing:** when the plan has a surf lesson, a plain beach morning reads “🏖 Kailua Beach” instead of “🏄 Kailua Beach”. Trips with a surf interest but no lesson keep the surfer icon on their surf beach.
- **One Waikiki spelling:** TripFill's own text now always says “Waikiki” (surf lesson, Royal Hawaiian Center hint, “We couldn't fit” tips, and any day line), matching Waikiki Beach and Waikiki Aquarium. Wikipedia/Wikivoyage blurbs are left as written.
- **Beach icon on beaches:** a named beach slot that had the family icon (“👨‍👩‍👧 Ala Moana Beach”) now shows 🏖.
- **Kid-sized highlight cards:** on trips with kids, Diamond Head, USS Arizona Memorial, USS Bowfin, USS Missouri, Pacific Aviation Museum, Ford Island, ʻIolani Palace, Aliiolani Hale, Washington Place, Punchbowl Crater, the National Memorial Cemetery, Honolulu Museum of Art and Hanauma Bay show short kid text instead of the encyclopedia blurb (“An old volcano crater next to Waikiki. A trail with stairs and a tunnel climbs to the top…”). Bare type tags like “building in Honolulu, Hawaii, United States” are hidden; the card keeps its why-it's-fun line (Hawaii State Art Museum: “Free art made by Hawaii artists”; Pacific Aviation Museum: “Real planes up close”). On kids' trips an unscheduled card with no description and no hint is hidden. A description the family typed always wins. Grown-up trips keep the encyclopedia text.
- Budget untouched. Cache keys unchanged (`places|v25`, `eats|v12`): all changes are plan-time or display-time.
- Tests: `test/v2010.test.ts`.

## 1.20.9 — Busy days say so, real highlight hints, no repeat rain backups

From the live 1.20.8 Honolulu persona QA (which otherwise passed).

- **Pace line matches the day:** a day with two real outings (Diamond Head hike in the morning, Waikiki Aquarium in the afternoon) now says “with kids — a busy day with two stops, so take a snack and rest break in between” instead of “keep the day light”. The line is still worked out from the final day and shown once per trip. The Diamond Head / Big Island volcano note is unchanged.
- **Highlight cards say why they're fun:** the placeholder “A well-known place that matches your interests.” is gone. Curated interest places get a short plain line (luau: “Hawaiian food, music and hula dancing.”; surf lesson: “A teacher helps you stand up on a surfboard.”; Laniakea: “Watch real sea turtles resting on the sand.”; snorkel spots, castles, the Studio Tour, Platform 9¾, the double-decker bus, Disney parks, Mayan ruins and more). Bare “beach (Wikidata)” lines get “Sand and waves — swim where lifeguards are.” Plans saved before 1.20.9 show the new line too. A curated card that repeats a real one (“Diamond Head hike / crater” next to “Diamond Head”) is hidden, and so is any unscheduled curated card with nothing useful to say.
- **Rain backups don't repeat:** with kids, a place is the rain backup on only one day when another kid place is left (USS Missouri, USS Bowfin and other Pearl Harbor museums now count as kid backups). If an art-museum afternoon has no unused kid museum, it borrows one that was only a backup (Honolulu Day 7: surf lesson, then Bishop Museum with its walk-through volcano), and that day's backup moves on to another place.
- Budget untouched. Cache keys unchanged (`places|v25`, `eats|v12`): all changes are plan-time.
- Tests: `test/v209.test.ts`.

## 1.20.8 — No-rain trips say so everywhere, kid rain backups, fun hints

From the live 1.20.7 Honolulu persona QA.

- **Weather agrees with itself:** a short warm shower is no longer called out on each day. Day headings and the header tile now read like “Usually sunny · 72–84°F” and “No rainy days expected”; the Weather card adds one line: “Sometimes a quick shower passes, then it's sunny again — no need to change plans.” Plans saved before 1.20.8 drop the old “quick showers are common but short” phrase when shown.
- **Packing:** warm trips with only passing showers (no rainy day in the data) no longer pack a rain poncho, umbrella or waterproof shell. Trips with a real rainy day keep them.
- **Rain backups on a no-rain trip** are labelled “☂️ just in case” instead of “☔ backup”, so they don't contradict “No rainy days expected”. Rainy trips are unchanged.
- **Kid rain backups:** with kids, libraries, art galleries, historic house museums and closed museums are swapped for places kids want. Honolulu gets Bishop Museum (walk-through volcano, lava show and planetarium), Waikiki Aquarium, Hawaii Children's Discovery Center (open mornings), Royal Hawaiian Center (free hula or lei lessons on some days) and ʻIolani Palace. Day slots get the kid museum first; when the list runs out a backup can repeat a place that is only another day's backup (never two days running). The Contemporary Museum, Honolulu (closed) is never suggested.
- **Fun hints:** highlights and day slots say why a place is fun — Aliiolani Hale (gold King Kamehameha statue out front), Hawaii State Art Museum (free art made by Hawaii artists), ʻIolani Palace (where Hawaii's kings and queens lived), Honolulu Museum of Art, Washington Place, Punchbowl Crater, Ford Island; plus plain hints for any castle, palace, volcano or art museum. Office towers, banks and courthouses with nothing for kids (e.g. First Hawaiian Center) are hidden from kid trips; towers with a viewing deck stay.
- **Pace in plain words:** the form asks “How busy should days be?” (Easy — lots of rest / Some busy days, some easy days / Busy — see lots); the plan summary says “Some busy days, some easy days” instead of “Mix pace”. Saved values are unchanged.
- Budget untouched. Cache keys unchanged (`places|v25`, `eats|v12`): all changes are plan-time.
- Tests: `test/v208.test.ts`, including a cold-cache Honolulu generate with the live-form inputs.

## 1.20.7 — Enter no longer starts Generate by accident

From the live 1.20.6 Honolulu QA: pressing Enter to close a traveler-type dropdown submitted the whole trip form, so a plan was built with unnamed travelers and no interests, and a Generate run was used up.

- Pressing **Enter** in any trip-form field (destination, dates, Travelers, a traveler's name, type or age, home city, interests) no longer submits the form. Enter still does that field's own job: it saves a typed traveler name and looks up the home city.
- Only the **Make my trip plan ✨** button starts Generate — by click, tap, or Enter/Space when the button itself has focus. Keyboard Tab order is unchanged.
- No new on-screen words. Budget untouched.
- Tests (`test/v207.test.ts`) drive the real app in Chrome: Enter in traveler type, name, age, Destination, End date and Travelers sends no `/api/generate` request and keeps the typed name; Enter on the focused button and a click each send one.

## 1.20.6 — Clear asks in the app, not in a browser pop-up

From the live 1.20.5 London QA: clicking Clear showed no box and did nothing in browsers that block pop-ups (box and automated browsers suppress `window.confirm`, which then answers “no”).

- **Clear** now opens an in-app card: “Start a new trip?” / “This clears your plan, where you're going, your dates, your travellers and what you like to do. Your home city and settings stay.” with “No, keep my plan” and “Yes, start a new trip”. US homes see “travelers”.
- “No, keep my plan” is focused first, so a stray Enter keeps the plan; Escape or clicking outside also keeps it. Tab stays inside the card, and focus goes back to Clear when it closes. Screen readers hear it as an alert dialog with its title and message.
- “Yes, start a new trip” keeps the 1.20.5 reset: destination, dates, travelers and interests are cleared, the form reopens on the Plan tab at the top, share and error messages go away, and home city and settings stay.
- Boho card styling (warm backdrop, rounded surface fading to the accent tint); buttons stack full-width on narrow phones; hidden when printing.
- Tests (`test/v206.test.ts`) drive the real app in Chrome with no native dialog handler — any `alert`/`confirm`/`prompt` fails the test — covering Cancel, Escape, backdrop, focus trap, confirm reset and reload.
- Budget untouched.

## 1.20.5 — No "About 0", Clear starts fresh, kid-safe dinners, clearer flight day

From the live 1.20.4 London and Honolulu persona QA.

- **Weather words:** zero rainy days reads “No rainy days expected” (was “About 0 rainy days”); same for snowy days.
- **Clear:** the Clear button now asks “Clear this plan and start a new trip?” and resets the whole form (destination, dates, travelers, interests) and reopens it, not just the plan. Home city and settings stay. The reset survives a reload.
- **Dinners with kids under 8:** grown-up “dining experience” rooms with no kid food on the listing (e.g. The Portrait Restaurant, “spectacular food … 5th floor of the National Portrait Gallery. A must-do dining experience.”) are skipped. Places with a kids' menu or a food hint stay.
- **Overnight flight Day 1** now reads in order: “Pack and get ready at home — you fly tonight” / “Go to the airport (overnight flights usually leave in the late afternoon or evening)” / “On the plane — try to sleep. You land in London tomorrow morning, London time”.
- **Grandparent pace note:** “Take the day at a comfortable pace — plan shade and a place to sit” shows once (first full day with room for notes) and again only on hike or climb days, instead of every day.
- **Luau:** a luau evening is the dinner (“Family luau (book ahead) — dinner and a show”); it no longer stacks a second named dinner on the same line.
- **Family dinner line:** “Casual family dinner near your stay (pizza, pasta or a cafe)” — no pub when kids are along.
- **Dev:** `scripts/profile-typing.mjs` (Event Timing profile of typing into the Edit form; showed the 1.20.4 Destination lag was the QA computer, not the app).
- **Tests:** 300 (7 new in `test/v205.test.ts`; older tests updated for the new wording). Clear checked in a production build with Playwright (Orlando saved plan → Clear → blank Destination, 2 default travelers, no plan; still blank after reload).
- Budget is unchanged. Cache keys are unchanged (`places|v25`, `eats|v12`): the dinner change is a plan-time filter.

## 1.20.4 — Plain weather words, clear flight days, rain-aware afternoons, food hints

From the live 1.20.3 London persona QA.

- **Weather words:** the header says “day high / night low · About 1 rainy day” (was “avg high / low · Wet days ~1”); the Weather card says “Daytime high … · night low …” and “About N rainy/snowy days”. Typical-weather day cards carry one “Guess from past years” tag instead of “Typical weather (not a forecast yet)” plus the long guess line. The source note is kid words (“Weather guess: what these dates were usually like in past years. The real forecast shows up about 2 weeks before you go.”) instead of the Open-Meteo archive/“Not a forecast” text. In Day by day, the long “Weather guess from past years (real forecast shows ~2 weeks before)” shows on Day 1 only; later days say “Weather guess”.
- **Overnight flight (eastbound long-haul):** Day 1 reads “Travel day — fly overnight” / “Head to the airport (overnight flights usually leave in the late afternoon or evening)” / “Sleep on the plane — you land in London tomorrow morning, London time”. Day 2 morning: “You land this morning — get outside in daylight, early bedtime tonight”.
- **Jet lag:** “London is 6 hours ahead of home — your body will want to sleep at the wrong times for a day or two. Go to bed at London bedtime, even if you're not sleepy, and get outside in daylight in the morning.” (westbound: “Try to stay up until … bedtime”). It shows on Day 1 and in the trip overview, no longer repeated on Day 2.
- **Rain:** on a rain-likely day an outdoor rest (“Shady picnic in a park”, park sit-down, park/playground) becomes “Indoor rest at the hotel (rain is likely today)”. Rain backups now say when to switch: every rain-likely day shows “Rain is likely today. If it's raining when you head out, go here instead.”, and the first ordinary backup of the trip shows “Only if it's raining when you head out. If it's dry, keep the plan above.”
- **Half-day outings stay light:** a short add-on (Platform 9¾) no longer rides on a half- or full-day outing (Warner Bros. Studio Tour). It moves to a calmer day with a rest afternoon and no other add-on, avoiding rain-likely days when possible.
- **Pace notes:** the “with kids — …” line is recomputed from the final day (it could describe an afternoon that a later step had replaced) and each line shows once per trip, not on every day. A one-sight-then-rest day says “with kids — one sight in the morning, then rest” instead of the vague “keep the day light”; a day with an add-on says “one main sight, a short add-on, then rest”.
- **Dinners:** named dinners say what the food is when the listing tells us: “Chequers (sandwiches)”, “Zippy's (local diner — plate lunches, chili and noodles)”, “Eastern Paradise Restaurant (Korean food)”, “Lanzhou Lamian Noodle Bar (Chinese food)”. No hint when the name already says it (“… Fish & Chips”). Chequers (47 Bedford St) is listed by Wikivoyage as a budget sandwich place, not a pub, so it stays, now labelled. With kids, places described as pubs in the Wikidata blurb (“pub and dining room…”, The French House), places with a dress code or “posh diners”, the formal London rooms Rules / Simpson's-in-the-Strand / Criterion, and grown-up scenes (“hip (often single) clientele”, cocktail lounges, adults only) are skipped.
- **Packing (Simple mode):** grouped rows read “Tops — 8 each for 5 people” / “Tops — 8 each for Mom, Dad” (was “8 × Tops · 5 people”), and “Small day bag for museums — 1 each for 5 people” (was “Small bag that meets museum bag rules ×5”). The cap button says “Show all 99 things” (was “Show everything (99)”). The checkbox label no longer adds a stray “for everyone” to a row that already names people.
- **Spelling:** Traveller labels (“Traveller 1 name”, “Traveller type”, the Settings “Travellers” heading, “Who's travelling?”) go through T(), so UK homes see Traveller and US homes Traveler.
- **Tests:** 293 (7 new in `test/v204.test.ts`; older tests updated for the new wording). Profile (Honolulu, 4x throttle, cold cache, 1 run): first label 25 ms, 3 steps each ≥600 ms, 0 long tasks over 200 ms while steps show, longest task 197 ms, worst frame gap 208 ms.
- Budget is unchanged. Cache keys are unchanged (`places|v25`, `eats|v12`): the dinner changes are plan-time filters, not cached payloads.

## 1.20.3 — Who's traveling is fillable, and date typing stays calm

- **Who's traveling:** the Who step spans two form columns (the whole width at 760 px and below). Each traveler is one card: the name on its own row, then type and age side by side. Cards wrap with `auto-fit` (min 240 px) instead of a fixed 2-up grid inside a quarter-width column.
  - Before: name boxes about 36 px wide, overlapping labels, unlabeled tiny dropdowns.
  - Now, with 5 travelers, name / type / age widths are 401 / 315 / 76 px at 1280 px, 288 / 202 / 76 px at 760 px, and stacked at 390 px.
  - The Settings traveler editor shares the fix. “Set everyone to” no longer forces a 14 rem dropdown.
  - Form steps size to their own content instead of stretching to the tallest step in the row.
- **Dates:**
  - “The end date is before the start date” waits until both dates are complete (a real yyyy-mm-dd with a 4-digit year) and End has lost focus. Half-typed years like `0002-…` no longer flash it.
  - Start and End take `min`/`max` (1900–2999), so typing can't grow the year past 4 digits (`07/10/202707`).
  - Generate still refuses a reversed range, and the past-date and over-30-days hints are unchanged except that they also wait for complete dates.
- **Tests:** a browser layout test (Vite plus system Chrome, skipped without Chrome) checks 5 travelers at 1280 and 760 px: name inputs at least 120 px, no label/field overlap or overflow, no card overlap. It failed on 1.20.2 (36 px). Date tests cover mid-edit values, focus, and typing. `playwright-core` is now a dev dependency.
- No new wording. Budget is unchanged. Cache keys are unchanged (`places|v25`, `eats|v12`).

## 1.20.2 — No repeated dinners, one beach a day, kid museums, plain Simple-mode words

- **Dinners:** a named dinner is never repeated (brand dedupe, so Zippy's branches count as one). When nearby places run out, the list widens to the farther ones first, then uses varied generic lines, each used once. The “Casual family dinner…” line still shows at most once. With kids, pubs (Wetherspoon, “… Arms”, “… Inn”, pub-tagged) are skipped unless described as family-friendly.
- **Honolulu:** one beach per day; a second beach moves to a beach-free day (for example the Diamond Head afternoon) instead of being dropped. Rest afternoons vary (“Pool time”, “Nap and pool break”, “Shady picnic in a park”, “Build sandcastles near your hotel”). The beach-safety line sits on the first real beach day, once.
- **London:** the bus ride and other short add-ons are scheduled once per trip. With kids, adult galleries and libraries in day slots or rain backups give way to unused kid museums. A free curated list covers the Natural History Museum, Science Museum, SEA LIFE London Aquarium, London Transport Museum and Young V&A. Cool-city rest lines vary and never mention a pool.
- **Under-8 rest rule:** a sight moved out of an afternoon goes to a free morning instead of being lost.
- **Kid hints:** the generic “(indoor exhibits)” suffix is gone (it was also hitting the Tower of London). Museums get a hint only when it says what’s inside: “dinosaurs and animals”, “hands-on science”, “real planes up close”, “old buses and trains”, “toys and play”.
- **Simple-mode wording (via T()):** “Check off each thing as it goes in the bag. The most important things are at the top.”, “Showing the N most important things.”, the “Show fewer” link (was “Show the must-pack items first”), and “Your things in groups, with the most important ones at the top…” as the toggle help.
- **Kid-wording audit find:** “Bag labels are just for organising…” now goes through T(), so US homes see “organizing”. The US-spelling DOM test’s word list now catches organising, organised, neighbourhood, colours and favourite.
- **Generate progress:** it no longer writes button or label text straight into the DOM (that could leave the button stuck on “Packing your bags…” after an error). The progress label renders outside the form, so it shows when the form is collapsed (Not the right place? / leg regenerate), and errors clear at the start of each Generate. `scripts/profile-generate.mjs` measures a production build with 4x CPU throttle on a cold cache (see docs/PACKING-QA.md).
- **Generate, after the plan returns:** collapsing the form and mounting the plan are now two commits a frame apart, and the progress store ignores no-op updates (a repeated “end” mid-transition could force React to redo the plan tree synchronously). Measured on a production build, 4x CPU throttle, cold cache, Honolulu, 3 runs each, v1.20.1 → v1.20.2:
  - first label paint: 32–46 → 24–26 ms
  - steps visible: ≥2.7 s each, unchanged
  - long tasks over 200 ms while steps show: 0 → 0
  - longest post-response task: 168–181 → 171–183 ms
  - total blocked after the response: 449–483 → 303–379 ms
  - worst frame gap: 318–337 → 182–197 ms

  `scripts/profile-generate.mjs` now times the first label from the real click (event timestamp plus a MutationObserver) instead of 100 ms sampling, and `PROFILE_ROOT` profiles another checkout for a before/after run.
- Simple mode: a quantity of 1 no longer shows as a lone “1 ×”.
- **Spec (not built):** [docs/specs/saved-family.md](docs/specs/saved-family.md), covering a saved family, home habits and “Plan another like this”.
- Cache keys are now `places|v25` and `eats|v12`. Budget is unchanged.

## 1.20.1 — Generate progress paints, Simple-mode leftovers, and itinerary contradictions

- Generate progress flushes each timed step so “Checking the weather”, “Finding fun places”, and “Packing your bags” can actually paint. After the plan returns, the client yields a frame, defers map mount and localStorage save, and uses a transition so the main thread is not blocked on one giant commit.
- Simple mode hides the per-row Shared badge, and moves “Mark all packed” and “Grown-up task” badges behind More options. Kids may see a small “ask a grown-up” hint. The header count matches what’s on screen (`0/25 packed`) with a “Show everything (N)” link, so the helper no longer talks about the full list while 25 items show.
- Pearl Harbor keeps one Arizona-memorial morning. Optional USS Missouri or Bowfin is a note (“Optional: also tour the USS Missouri or USS Bowfin”), not a third afternoon “then”. Waikiki gets its own beach slot on another day, and a luau evening moves off a full Pearl Harbor day when a lighter day exists. Slots cap at two items; three “then” chains are removed.
- “We couldn’t fit” now treats scheduled slot text, categories (castle, museum), and dictionary venues as placed, so London no longer lists Harry Potter, castles, or museums when the Studio Tour, Windsor Castle, Tower of London or Madame Tussauds are already in the days.
- A double-decker (or other light add-on) is a short note, not glued onto a rest line. Days with kids under 8 get a rest or quiet afternoon and at most two named sights. Well-known kid-friendly London places (Science Museum, Natural History Museum, London Zoo, Kew, a Thames boat) outrank obscure leftovers such as the Museum of Richmond or Pitzhanger Manor, including as rain backups.
- Interest chips auto-tick only on an explicit match. Typing “volcano” suggests Hiking for the kid to accept, and does not tick it automatically.
- Summary wording: “Trip in your own country” / “Trip to another country” instead of “Domestic (United States)”. A diet of “none” no longer prints as “none food”. Named casual dinners are preferred; the generic “Casual family dinner near your stay…” line is used at most once per trip. Brand dedupe no longer collapses every “The …” restaurant into one key.
- Cache key `places|v24` (family sight ranking). `eats|v11` is unchanged. Budget is unchanged.

## 1.20.0 — Kid-friendly generate, packing, wording, and Honolulu leftovers

- After Generate, the questionnaire collapses to a one-line “Your trip: Honolulu · Jul 1–8 · 5 people — Edit” bar, and the page scrolls to the plan summary. While the plan is building, timed steps read “Checking the weather”, “Finding fun places”, then “Packing your bags,” instead of a bare “Building your plan…”.
- Simple mode shows My stuff with big checkboxes, grouped by category, essentials first, and a “Show everything (N)” link after about 25 must-pack items. “Whose bag?”, Shared, and “Show people” sit behind a More options link. The helper text now matches what is on screen.
- Kid wording (via T(), so US/UK spelling stays right): “Weather guess from past years (real forecast shows ~2 weeks before)”, “How much walking?” with A little / Some / Lots, “Not the right place? Pick another”, and age “ (optional)” without the 65+ pacing aside. Other questionnaire and summary jargon is softened (people instead of traveler(s)).
- When Pearl Harbor sites exist, one morning is “Pearl Harbor — USS Arizona Memorial boat ride (free timed tickets, book ahead)” with an optional “also: USS Missouri or Bowfin.” Sites are not scattered across days, even if only USS Missouri had been scheduled.
- Coffee houses and coffee stores are not dinner when (and even if) restaurants exist. Defunct or historic-only venues (Wikidata dissolved, “was a coffee house”) are dropped. Cache key `eats|v11`.
- Highlights drop industrial beaches such as Kalaeloa. Scheduled sights are tagged “Day N”; the rest sit under “More ideas (not in your days).” Cache key `places|v23`.
- Beach and rest afternoons keep a single rest line, so the hotel-pool line is not paired with a second quiet-rest phrase.
- Budget is unchanged.


## 1.19.2 — Precompiled production start for Render's 512 MB cap

- Production `npm start` runs a precompiled `dist/server.js` (esbuild at `npm run build`) instead of JIT-compiling TypeScript with `tsx` on boot. A Render-style production install of both 1.19.0 and 1.19.1 listened in about 0.5 s at ~243 MB RSS under `tsx`; two overlapping instances approach the 512 MB free-tier cap and can be killed before “TripFill listening.” The precompiled server listens in about 0.1 s at ~69 MB.
- A startup test builds the server and asserts `npm start` prints “TripFill listening” within 5 seconds on an empty cache.
- Budget is unchanged. Cache keys stay `places|v22` and `eats|v10`.


## 1.19.1 — Volcano notes, dinner brands, Pearl Harbor, and London leftovers

- Honolulu: when Diamond Head is already scheduled as a hike, the volcano dictionary note still appears: “Diamond Head is an old volcano crater. The active volcano park (Hawaiʻi Volcanoes) is on the Big Island, a short flight away.” Any matched interest with a dictionary note now shows that note (it is kept through the 3-note cap).
- Kid dinner slots drop venue names containing the word “Bar” (Tiki’s Grill & Bar), with a word-boundary check so Barbecue and Barcelona still pass.
- Dinner uniqueness is by brand (first possessive token, or a Wikidata/OSM brand tag), so Zippy’s / Zippy’s Nimitz / Zippy’s Makiki count as one chain per trip.
- “Hike continues — back by late afternoon” only stays when that morning is an actual long hike, not a surf lesson or beach.
- USS Arizona Memorial is worded “boat ride to the memorial — free timed tickets, book ahead,” not “indoor exhibits.” Pearl Harbor sites (Arizona, Missouri, Bowfin, Aviation Museum, National Memorial) cluster as 1–2 visits on one day; the others become optional stops.
- The London double-decker is a short add-on: “Ride the top deck of a red double-decker bus past Big Ben (any London bus, use a contactless card).” It is no longer wiped by a park-day rest or left only in “We couldn’t fit.”
- Family dinner fallback prefers a named nearby place when one exists (including cafes) and says “a family-friendly pub,” not “a pub.”
- Cool or non-resort cities (London) use “Quiet rest at the hotel or a nearby park/playground” instead of a hotel pool. Warm or resort places (Orlando, Cancún, Honolulu) keep the pool rest.
- Budget is unchanged. Cache keys stay `places|v22` and `eats|v10`.

## 1.19.0 — Honolulu geocoding, Hawaiʻi interests, and family venue quality

- Geocoding ranks real cities and towns ahead of parks, stadiums, venues and other POIs that merely contain the name (so “Honolulu” is the city, not Honolulu Stadium State Park). Nominatim settlement results are a fallback when Open-Meteo has none. If the top result still is not a settlement, alternatives are shown up front.
- Hawaiʻi interest dictionary: family luau (book ahead), Laniakea Beach turtles from 10 ft, a beginner surf lesson at Waikīkī, and Diamond Head on Oʻahu with a note that Hawaiʻi Volcanoes National Park is on the Big Island. Any interest that could not be placed is listed as “We couldn’t fit: X — try …”.
- Dinner slots skip bars (Bar Leather Apron) and bakeries or treat shops (Leonard’s Bakery is breakfast or a treat). The same dinner is not reused. Famous family beaches (Waikīkī, Kailua, Hanauma Bay, Ko Olina lagoons, Ala Moana) outrank airport or industrial lagoons (Keʻehi, Kalaeloa). Ships such as USS Missouri are “battleship you can walk through”, not indoor exhibits. Private-house tours are not rain backups.
- Weather uses plain kid words: “Usually sunny”, “Some rain likely”, “Rainy most days”, and “it rained on most of these days in past years”. Short tropical showers (hours or millimetres below a light threshold) are “quick showers are common but short” and are not counted as wet days that need indoor plans.
- Day notes cap at three after every note source, drop bare interest tokens such as “beach” or “Surfing”, and show the beach-safety line once per trip (Start here or the first beach day).
- US spelling: “artefacts” becomes “artifacts” through T()/localizeEn.
- “Baby needs their own passport” is attached on generate and visible in the default (uncollapsed) prep view even when the live form strips members, using packing settings or the packing row as fallback.
- Cache keys are `places|v22` and `eats|v10`. Budget is unchanged.

## 1.18.2 — Plain weather labels, named rain backups, and visible infant passport

- Weather labels no longer glue a wet-percent onto “usually dry”. Typical days read e.g. “Usually dry · 72–82°F · rained on about 1 in 3 of these days in past years”. A 0% day omits the chance phrase. Temperature ranges no longer repeat the unit on both ends.
- Bridges, roads, highways, tunnels and interchanges are dropped from activity slots and Local highlights, except famous walkable landmark bridges (Tower Bridge, Golden Gate, Brooklyn Bridge, and a short similar list).
- Rain backups name a real indoor place whenever the city has one, reusing a venue rather than falling back to “café, museum or covered market”. Cancún adds Plaza Kukulcán and Plaza Las Américas. Backups and activity slots get a short kid-friendly hint, e.g. “Interactive Aquarium Cancún (see sea animals indoors)”.
- Every major theme-park day pairs with a pool or rest afternoon, even when a later fill had left “Explore a market or local street”.
- The religious-attraction filter also applies to the Local highlights card on kid trips, unless the interests ask for it.
- An infant on an international trip shows “Baby needs their own passport” in the visible prep list, and a packing row such as “Passport · Infant needs their own”.
- Day notes cap at three, ordered safety first, then the optional trip. Far Cancún ruins merge into one line: “Optional big day trip: Chichén Itzá (~2.5 h by bus) or Tulum (~2 h) — a grown-up decides”.
- Dinner slots with an infant or children under 7 prefer casual family restaurants; names such as Le Coq Au Vin and Kres Chophouse are treated as fine dining.
- Cache keys are `places|v21` and `eats|v9`. Budget is unchanged.


## 1.18.1 — Restore Disney park days, tighter filters, and consistent wet-day wording

- Critical regression: an Orlando family trip with interests “Disney World, theme parks, princesses, rides” scheduled no Disney park. Theme-park Wikipedia blurbs that mention an on-site theatre or “Walt Disney World Resort” were being dropped as city theatres or lodging. The interest dictionary now matches both “Disney” and “Disney World” and injects Magic Kingdom, EPCOT, Hollywood Studios and Animal Kingdom (one park per day with pool rest). Religious attractions such as Holy Land Experience stay off kid family days unless the interests ask for them.
- The restaurants list on kid trips also drops sports bars (e.g. Champions Sports Bar). Dinner slots no longer use parks, plazas or squares (e.g. Parque de las Palapas).
- Prep “ask a neighbour” is routed through T()/localizeEn, including checkbox aria-labels, so a US home shows “neighbor”.
- Wet-day summary, per-day labels and notes share the 50% rainy-day threshold. A wet departure day gets a short rain note. A light rain jacket appears only on days counted as wet.
- Optional far day trips use one short reason with real times (“about 2.5 h each way by bus; a grown-up decides” for Chichén Itzá, about 2 h for Tulum) instead of repeating “(ask a grown-up)”. Cancún rain backups name real indoor places (Museo Maya de Cancún, an aquarium or a covered mall) when available.
- International trips with an infant say “Baby needs their own passport”.
- Cache keys are `places|v20` and `eats|v9`. Budget is unchanged.


## 1.18.0 — Cancún family travel, unique park days, and clearer wear & weather

- Grand Canyon leftovers: a curated walk or sunset that names Mather Point (or Yavapai Point) counts as using that place, so it is not also scheduled as a standalone hike. Rain backups no longer repeat Yavapai Geology Museum when another indoor or indoor-ish rim building (Hopi House, Kolb Studio, the visitor center) is free. Day 4 gets a named backup instead of the generic café/museum line when one exists.
- What to wear is shown on every weather day and every itinerary day.
- Interest matches: pyramids / Mayan ruins near Cancún schedule closer sites (El Rey, El Meco) when a child under 6 is on the trip, and keep Chichén Itzá as an optional big day trip (ask a grown-up) with the baby note. Snorkeling names a calm spot (Puerto Morelos reef, Isla Mujeres / Playa Norte) and packing adds reef-safe sunscreen and a snorkel set. Ice cream is a named afternoon add-on when OSM has a heladería, otherwise “Ice cream break”. The curated dictionary also covers Hawaii, Florida beaches and the Caribbean.
- Junk venues are dropped: cinemas, city theatres as day sights, bus-station stalls, sports bars as family dinners, and nameless “Food stall …” lines. Family trips abroad, and trips with an infant or a 65+ traveler, prefer sit-down restaurants.
- Family beaches prefer well-known names (Playa Langosta, Playa Tortugas, Playa Delfines), avoid odd “Name | Name” duplicates, and add a beach-safety note. Infants get swim diapers, a sun tent/shade and a rash guard. “Free morning — wander a new neighbourhood” is replaced with a named family option when one exists.
- Country-aware health notes cover tap water, mosquitoes and food safety for common destinations, plus packing for insect repellent and reef-safe sunscreen.
- Baby travel abroad: infants need their own passport; a consent-letter reminder if a child travels without both parents; flying-abroad diapers are “Pack ~2 days in your carry-on; buy the rest there” (full count only for driving or remote places); and a nap break back at the hotel.
- Money, language and plugs: a currency line (e.g. Mexican pesos), a few kid-friendly local phrases, and “Same plugs as home — no adapter needed” when types match.
- A Grandparent traveler type and optional ages on adults (up to 120) unlock gentle pacing, shade/seating notes and a medicines reminder for 65+ travelers.
- Wet-day wording is consistent: the summary uses the same rainy-day definition as “Wet days ~N”. A hot, mostly-dry trip gets a light rain poncho in the main list, not a waterproof shell in Start here.
- A flying depart day says “head to the airport”.
- Cache keys are `places|v19` and `eats|v8`. Budget is unchanged.


## 1.17.2 — Kid pacing, US packing wording, and national-park specifics

- Family days no longer stack a half-day outing with several extras. A full- or half-day attraction (Warner Bros. Studio Tour, theme parks, Windsor Castle as a day trip) is followed by rest or one light activity. With kids under 8, afternoons get at most one add-on; the double-decker and Platform 9¾ move to lighter days. Two big sights are not paired — a park, playground or other small outdoor stop is used instead. The “with kids” note matches the actual day.
- A “Rain likely” backup now names an indoor place when one is available, preferring a visitor center.
- Every packing, prep and timeline surface (including print, aria labels and undo) runs through US/UK wording at render time, so a US plan never shows “Driving licence” next to a Start here “Driver's license”.
- Lodging and campsites no longer fill activity slots. A camping trip mentions “Set up at your campsite” once on Day 1.
- National-park days and dinners stay within about 40 miles of the resolved base (or about an hour with small kids), so a South Rim plan does not mix in North Rim lodges.
- The destination name itself is never scheduled as a sight. Vague ensemble names are skipped when a specific alternative exists. A short curated list of kid-friendly stops is used for Grand Canyon, Yellowstone, Yosemite, Zion, Great Smoky Mountains, Rocky Mountain, Acadia, Olympic, Grand Teton and Glacier (e.g. “Walk the Rim Trail between Mather Point and Yavapai Point (flat, paved)”).
- When Open-Meteo elevation is above about 6,500 ft, Day 1 notes “You're up high (~7,000 ft) — drink extra water and take it slow the first day”. What to wear adds a sun-hat line above 85°F and “shorts by day, warm layer at night” when highs are warm and lows drop under about 55°F.
- Highlights that are a long drive or hike-in only carry a caveat when there is a small child, e.g. “2 h away” or “Hike-in only — not for little kids”.
- Budget is unchanged.

## 1.17.1 — Guaranteed interest days, family dinners, and Grand Canyon kid/heat safety

- Root cause of the live London mismatch: Render still served a 24-hour `places|v17` / `eats|v6` cache of pre-1.17 restaurant order and highlights, and `applyInterestVenues` only filled *generic* mornings, so a richer activity/highlight set in production left Warner Bros. Studio Tour in Suggestions only. Cache keys are now `places|v18` and `eats|v7`. Explicit interest matches (Harry Potter → Warner Bros. Studio Tour London) now take a mid-day slot even when other named sights already filled the morning. The red double-decker is a short afternoon add-on.
- Family dinner ranking is applied at itinerary time, not only as a list sort, and recognizes more luxury names (Bob Bob Ricard, The Wolseley, The Dorchester, Le Gavroche, Restaurant Gordon Ramsay, and similar). Fine dining is left off family evening slots when any casual option exists; otherwise the line is “Casual family dinner near your stay (pizza, a pub or a cafe)”. The same scoring is used in the Eats list. `purpose: Family` also counts as traveling with kids.
- A US plan no longer lists both “Driving licence & vehicle documents” and “Driver's license…”. Those rows are deduped, with US wording for US homes. The UK plug prep item no longer adds a “GB type G; home sockets are type A/B” note.
- Kid and heat hiking: with a child under 6, or highs ≥ 90°F, a full “Day hike / Hike continues” becomes a short rim or easy walk, with notes “Hot! Walk early or late, rest in shade midday, bring lots of water” and, near canyons or cliffs, “Stay behind railings and hold little hands near the edge”. Packing adds drinking water at ~1 gallon per person per day.
- Side trips are capped at about 1 hour each way when a child is under 6 (no Wupatki-at-2h05m). Rain backups prefer a nearby visitor center or museum and never a hike-in or canyon-bottom site such as Phantom Ranch.
- Dry desert Start here drops the packable waterproof shell and leads with sun hat, sunscreen or water. A bare Headlamp is dropped when a trail-map headlamp is already on the list.
- Interests: “stars” → “Stargazing after dark — bring a flashlight with red light”; “animals” → wildlife watching from a distance and a Junior Ranger program at the visitor center; “camping” → a named OSM campground, or “Your campsite (a grown-up books it)”.
- Nature-destination Day 1 uses “Sunset at [viewpoint]” instead of an easy neighbourhood walk.
- “Which one did you mean?” no longer blocks Generate: the best match (national parks, cities, big places — not airports) is preselected, at most four options are kept, and each has a short description.
- Activity chips auto-ticked from interests reset when the destination or interests change, unless the traveler ticked them by hand.
- Kid-readable grown-up wording for “Check the forecast and finish the packing list”, photo ID, travel insurance, and trail-condition / hut-reservation tasks.
- Budget is unchanged.

## 1.17.0 — Kid-friendliness batch 4

- Free-text interests map to named, famous places from a small static dictionary (Harry Potter → Warner Bros. Studio Tour London and Platform 9¾; a red double-decker on route 11 or 15; Tower of London / Windsor Castle; dinosaurs → Natural History Museum, and a handful of other kid favourites). A keyword search in Wikidata/OSM names is the fallback. A bare category such as “Theme & water parks” is never an itinerary slot; if nothing is found the line is concrete (“Pick a theme park nearby (ask a grown-up)”). Water-park swimwear is packed only when a water park is actually scheduled.
- Place lookup accepts “London, UK”, “Paris, FR”, “NYC”, “LA” and similar: country abbreviations and city aliases are expanded, then a stripped city-only query is tried.
- “Get local currency/SIM” is gone from every trip’s day text. International prep (passport validity, visa/entry rules, travel insurance, notifying the bank, roaming/eSIM, online check-in) uses kid-readable wording and the Grown-up badge, e.g. “Make sure everyone’s passport is good for 6+ months after you come home (grown-up task)”.
- Eastbound overnight long-haul flights (6h+ in the air, destination 4h or more ahead) make Day 1 “Fly overnight — you land the next morning” and Day 2 a light, rest-first arrival: “Get outside in daylight, early bedtime”. A jet-lag note appears when the time difference is 4h or more. Flying packing adds a neck pillow, headphones, and kids’ flight entertainment.
- With kids, dinners prefer casual and family spots (pizza, burgers, cafes, family-tagged) and push fine dining and luxury-hotel restaurants down the list.
- Repeated “Explore a market or local street” afternoons are replaced with unused named kid-friendly sights when they are available.
- “What to wear” is shown once per stretch of similar days, or when it changes. A mild 58–73°F / 14–23°C day (a London July) is “T-shirt plus a hoodie; pack a rain jacket”.
- Plug wording is plain: “UK plugs have 3 big prongs — bring a UK plug adapter (grown-up: check voltage)”. Prep, timeline and packing strings go through the US English dictionary (traveling, neighbor, center, moisturizer) for non-UK homes.
- Narrow screens (390–512px): the tab bar can no longer stretch the page; tabs shrink with ellipsis, tables scroll, and long words wrap. Reloading with Packing open no longer mounts the hidden Plan tab (including the map) on first paint; remaining tabs mount on first visit and before print.
- Budget is unchanged.

## 1.16.2 — Faster first Simple toggle and friendlier unknown-city errors

- The first Simple-mode toggle no longer spends seconds resizing every packing, prep and timeline label one at a time. Checklist textareas share one ResizeObserver and batch height writes into a single animation frame, so layout work is O(1) reflows instead of O(n). `T()` is memoized, US English strings are cached, and Start here is memoized.
- Unknown-city errors now keep the typed name everywhere, including the Home city field: “We couldn't find "Zzqxhome". Check the spelling or try a bigger city nearby.”
- Budget is unchanged.

## 1.16.1 — Kid-friendliness batch 3

- Reloading a saved trip no longer shows a blank page. A local `placeLabel` helper had been shadowing the import and crashed `useState` when a home city was already in this browser. Loading is also more tolerant of malformed or older saved plans.
- A recovery screen appears if rendering still fails: “Something went wrong loading your trip”, with Try again and Start a new trip (keeps a backup).
- “Day by day ↓” now scrolls to the Day by day heading (`#day-by-day`), with room for the sticky tab bar.
- Locale-aware English: US and other non-UK homes see American wording (Driver’s license, diapers, sweater, neighborhood, tires) from a central dictionary. UK homes keep UK wording. “Travel home” is unchanged.
- Gardens, parks, zoos and theme parks never get the reason “Indoor — good if it rains” (Harry P. Leu Gardens is “Outdoor — check the weather”).
- When a long drive suggests an overnight midpoint, Day 1 is “Drive day — about 10 h to Knoxville; overnight there” and Day 2 morning is “Finish the drive (~11 h) and check in”, with no major park that day. Parks shift later.
- “What to wear” still uses stored °C so a °F display does not change the advice; other new weather text goes through the unit converter. US wording such as “sweater” is applied with the locale dictionary.
- The Plan form is numbered (1 Where, 2 When, 3 Who, 4 How you’ll get there, 5 What you like) with a short helper on each step, and the button says “Make my trip plan ✨”.
- User-facing errors (unknown city, weather, network, map timeouts) are calm sentences with a next step — never raw HTTP or stack text.
- End-before-start, trips longer than 30 days, and past dates show a friendly inline message.
- Budget is unchanged.

## 1.16.0 — Kid-friendliness batch 2

- Packing opens with a short “Start here” must-have list (IDs, medicines, chargers, baby essentials, a jacket, comfortable shoes) and a friendly progress message, instead of “0 of 92 active items packed”.
- Kids get a “My stuff” view: pick a traveler to see only their items, with bigger tick targets and simpler wording. Grouped rows name the people when there are four or fewer (“8 × Tops · Mom, Dad”). “Mark all packed” asks a light confirmation when it covers more than one person.
- Before you leave groups tasks into “A week before”, “The day before” and “Morning you leave”, with grown-up tasks first and a short owner hint.
- Settings is one consistent panel on every tab: Display, Travelers, and Packing details. Advanced controls sit behind “Advanced (for grown-ups)”. Laundry uses simple choices (No laundry / Once mid-trip / Every few days / Custom). Long help text is shortened (“Adds new suggestions and keeps everything you changed.”).
- Long Plan warnings shrink to one plain sentence plus a “More info” disclosure. Allergy guidance stays: “Always check allergies with the restaurant — ask a grown-up.”
- When kids are on the trip, kid-friendly places (playgrounds, zoos, aquariums, family restaurants) rank higher and bar/nightclub venues rank lower. Identity-related venues are not treated as unsafe. Highlights show a plain reason (“Good for kids: playground”, “Indoor — good if it rains”) instead of raw OSM types. Restaurant caveats collapse to “Check hours & menus before you go.”
- Checkboxes and buttons are at least 40px tap targets on mobile. Each weather day has a “What to wear” line, e.g. “Shorts & t-shirt, light jacket at night”.
- Budget is unchanged.

## 1.15.0 — Kid-friendliness batch 1

- Drive times use an OSRM road route from home to the destination, with a plain-language card such as “About 17 hours of driving — plan stops (and maybe a night on the way)”. Borders are mentioned only on international trips. Miles are the default for US and UK trips, with a Distance unit setting.
- Long drives change Day 1: over about 6 hours it becomes a drive-and-rest day (breaks every 2 hours, no neighbourhood walk). Over about 10 hours, an overnight stop is suggested around the midpoint when a town can be named cheaply.
- Domestic trips no longer suggest getting local currency or a SIM. With kids, each mid-trip day has one major theme park or attraction, with a pool or hotel rest in the afternoon. Interests that mention Disney prefer Disney parks over competitors. Nearby parks (~30 min) are not labelled day trips.
- Jargon such as “great-circle” and “OSRM road route; no live traffic” is gone from the UI. Holiday dates (24/25/31 Dec, 1 Jan, and US Thanksgiving) get a short “check opening hours & book ahead” note.
- Diapers, wipes and baby outfits show the assumption in the name and scale with days and infants. Optional ages on Girl/Boy/Infant travelers unlock toddler items, a stroller suggestion under 5 at theme parks, and height-limit notes. Adult-only packing and prep rows carry a friendly “Grown-up task” badge, and a dismissible “show this plan to a grown-up” note appears when kids are on the trip.
- “Wrong place?” alternatives stay hidden behind a link. Typical-weather cards are labelled “Typical weather (not a forecast yet)” with muted icons, and the wet-days summary matches daily percentages (days at 30% or more). Itinerary lines wrap on narrow screens, and a “Day by day ↓” jump sits near the top of the plan.

## 1.14.5 — Named beach when one is available

- The beach afternoon no longer stays as generic “Beach time at a nearby beach” when a real beach is already on that morning (or only appears as a rain backup or leftover highlight). The beach slot claims the named venue and the weaker mention is cleared. Museum, tasting and nightlife slots get the same claim-and-release treatment.

## 1.14.4 — Faster first Simple toggle and no repeated sights

- The first Simple mode switch no longer re-renders the whole App (itinerary, map, budget, and the other tab panes). Simple mode is a local store, so only the packing lists, the Before you leave disclosure, and the pre-trip timeline update. The idle preload of those lists is kept.
- A named sight is scheduled on at most one day, including hike follow-ups (“then Lion’s Head”), rest-day options and rain backups. Generic wording, the user’s base area, and ski-sector rotation can still repeat when nothing else is available.

## 1.14.3 — Named nightlife and a snappier first Simple toggle

- Nightlife slots name a real bar, pub, nightclub or cocktail bar when one is found (Overpass `amenity=bar|pub|nightclub`, with a Wikidata fallback). Restaurants and “bar & grill” places are skipped, and the same venue is not reused that day. Generic “Nightlife & bars” is only used when nothing is found.
- Beach and venue Wikidata results are cached separately, so a failed bar query can no longer freeze a beach-only set for 24 hours. If the combined lookup still has no bars, a small dedicated nightlife query runs.
- The first Simple mode switch pre-mounts and pre-layouts the people lists during idle time, and the print copy waits until idle or print, so the first toggle no longer does that work on the click.

## 1.14.2 — Place quality and activity slot balance

- Activity venues still use one Overpass request, but each kind now has its own result cap and a 35 km beach radius, so beaches are not dropped by a global 80-element limit. Timeouts are longer, and Wikidata SPARQL fills in beaches, museums, bars and wineries when Overpass is slow or empty (Camps Bay, Clifton, Muizenberg, Zeitz MOCAA, Iziko).
- Beach is no longer pre-filled on half the mid-trip afternoons. Slots are balanced across the selected activities; tasting stays in the afternoon; nightlife names a real bar or club when one is found.
- A museum slot must be an actual museum or gallery, not a waterfront whose description happens to contain “art”. The same place is not used twice in one day. Snorkeling never uses an aquarium; if no dive site is found the line is “guided snorkel or dive trip (book an operator)”.
- Dioceses and other administrative or religious organizations are filtered from all sights. Ski rest days are not the same as that morning’s sector; they prefer museums, lakes, villages, viewpoints or a Gornergrat railway ride, and peaks appear only as “views of …”. Raw OSM names such as “Riffelalp decauville” are cleaned up.
- When Food is selected, “Book must-do tickets & any restaurant reservations” and “Reserve popular restaurants” merge into one timeline task.
- The first Simple mode switch defers mounting the lists by a frame, so the toggle can paint before grouping hundreds of rows.

## 1.14.1 — Activity scheduling and Simple mode fixes

- Unsuitable activities (for example beach in Zermatt in January) are no longer scheduled, packed or prepped; the note stays, and temperatures use the user's °C/°F setting.
- Beach slots use real OSM beaches (Camps Bay, Clifton), not waterfronts; if none are found the day says “Beach time at a nearby beach”.
- Every selected, suitable activity gets at least one slot when days allow — tasting in the afternoon, nightlife in the evening, snorkeling or diving in the morning — using Overpass places when we have them.
- Activity prep tasks appear once, on the dated timeline, instead of also repeating in the Before you leave checklist.
- Ski days rotate between found sectors, or vary the wording when only one is known. Rest days prefer museums, viewpoints, lakes and villages; serious peaks become “views of …”.
- Simple mode no longer rebuilds the hidden detailed list (memoized pane, lazy bag/owner/status selects, content-visibility). Target: under 300ms after the first paint.

## 1.14.0 — Vacation activities

- A compact **What do you want to do?** picker lists the 25 most common vacation activities (Skiing & snowboarding through Family & kid attractions). The eight most popular show first, with **Show all 25**. Free-text Interests stay, and obvious phrases such as “beginner ski lessons” or “wine” tick the matching activity.
- Each activity has a shared definition for packing, timed prep (lift passes, lessons, dive certification, tee times, tickets, permits, restaurant reservations, fishing licences, campsites) and itinerary placement, including a gentle note when the activity doesn’t fit the place or season.
- Place lookups reuse one combined OpenStreetMap query alongside the existing sources — not 25 extra calls. Day trips stay realistic: flying and car-free towns (for example Zermatt) no longer get long “~2h drive” rest-day suggestions.
- The legacy Ski (and other) trip types still work in old plans and share links. Activities are stored on the plan, in share links and in JSON import/export, and can be changed later in Packing settings without a weather refetch; Refresh suggestions keeps edits and ticks.
- Simple mode’s first toggle no longer rebuilds the hidden detailed list (memoized pane), so large groups stay snappy.

## 1.13.1 — Snow labels, umbrellas, ranges, faster Simple toggle

- Snow and mixed itinerary notes no longer sit under an ☔ backup label. They use a ❄️ snow or ❄️ mixed label; rainy days still use ☔ backup.
- When snow is expected, packing now suggests **Insulated snow boots** instead of “Waterproof boots with grip”. Refresh still follows the existing rules: unedited suggestions are renamed in place and ticks, skips and owners are kept; edited rows are left alone.
- A **Compact umbrella** is suggested again as an optional shared item for rainy, non-snow trips (for example light rain or drizzle in a city). This is not a 1.13.0 regression: the umbrella last appeared in pre-1.7 packing and was dropped when the packing studio replaced that list with a waterproof shell. Snow trips still do not get an umbrella.
- Broad region and range entities (mountain ranges, massifs, names like “Swiss Alps”, country-scale areas) are filtered out of highlights and day-trip candidates, so they no longer appear as “🚐 Day trip: Swiss Alps”. Specific peaks, museums and in-town sights are kept. The places cache key is now v13.
- Toggling Simple mode no longer tears down or rebuilds the full detailed packing list (hundreds of rows for a large group). Each view is mounted the first time you need it and then hidden, and Simple still only renders people lists when a row is expanded, so the toggle should feel instant.

## 1.13.0 — Big groups, snow vs rain, set everyone

- Simple packing mode now collapses identical personal items in a group (Adults or Kids) into one row, such as “Passport ×16”, with a compact “5/16 packed” count, an expand-to-tick-people control, and “Mark all packed”. Ticks still update each traveler’s underlying item, so detailed mode, export and share stay consistent. Shared items stay as single rows. Toggling Simple with a large group is instant. Detailed mode has a “Show only” / “My list” focus. Shared quantities such as plug adapters scale with group size (about one per three travelers).
- Weather treats freezing precipitation as snow: Open-Meteo `snowfall_sum` is read from the existing forecast and archive requests, and otherwise a temperature heuristic is used (mean at or below about 1°C, or high ≤ about 2°C, counts as snow; up to about 4°C is mixed). Summaries and icons say “Snowy” / “Snow likely” instead of “Often wet” and rain. For ski trips, snow is good news (“Fresh snow, great for skiing; dress warm”) and does not trigger the indoor rain backup. Packing suggests a waterproof shell and snow boots, not an umbrella. Warm-day rain behaviour is unchanged.
- In “Who’s traveling?” and ⚙ Settings → Packing, a compact **Set everyone to** control applies a traveler type to every visible row, keeping names. New rows added by raising the count inherit the most common type (ties go to the last chosen type) instead of “Not set”. After a plan exists, Settings still asks you to Refresh suggestions, as before.

## 1.12.1 — Home city on Generate

- Pressing Generate now uses whatever is typed in Home city, even if the lookup has not finished. The typed name is sent and resolved on the server, the same way Destination is. If the city cannot be found, an error is shown in the form and under the Home city field, instead of building a plan with no home.

## 1.12.0 — Flying or Driving

- The Plan form has a **How are you getting there?** choice: Flying or Driving. It is saved with the plan, including share links and JSON import/export. Old plans without a choice default to Driving when the home–destination distance is under about 300 km, otherwise Flying. With no home city the default is Flying, matching previous behaviour.
- Travel time, multi-city hop labels, the depart-day itinerary line, the pre-trip timeline and the Before you leave checklist all follow the choice. Driving shows an approximate unrouted drive time. Flying wording is unchanged.
- You can change the mode after generating a plan on the travel card or in ⚙ Settings → Packing, with no new weather fetch. Labels and packing suggestions update; your edits, checks, removals and custom itinerary notes are kept. Existing flying prep tasks are not deleted.
- Packing for Driving uses Day bag, Car / trunk, Cooler and Unassigned instead of airline bag names, adapts the “carry-on only” preference and the packing disclaimer, and adds road-trip items (licence and vehicle documents, phone mount/charger, snacks and water, a car emergency kit, and entertainment when children are on the trip). Infant notes no longer mention gate-check. Flying packing is unchanged.
- Budget is unchanged.

## 1.11.1 — Default traveler names

- Name boxes in “Who’s traveling?” and ⚙ Settings → Packing start filled with real, editable values: Traveler 1, Traveler 2, Traveler 3 and so on. Added rows continue the sequence. Custom names, types and IDs are kept, including when you lower the count and raise it again.
- Fix: clearing a name used to snap straight back to the default on every keystroke and, in the questionnaire, dropped that traveler’s type. You can now clear a name and type a new one naturally. A blank name is never saved; it becomes “Traveler N” when you leave the box or press Enter, and the type is kept.

## 1.11.0 — “Who’s traveling?” in the trip questionnaire

- The Plan form now has a **Who’s traveling?** section under Travelers: one row per traveler with an optional name and a Traveler type (Not set, Man, Woman, Girl, Boy, Infant). The first generated plan builds each person’s packing list from those rows, so infants get baby basics right away and no Refresh is needed. No other personal details are asked.
- Same editor and data as ⚙ Settings → Packing. Once a plan exists, its traveler settings are the source of truth. Editing them in Settings updates the questionnaire, and old, imported or shared plans prefill it from their packing settings. Questionnaire edits apply only when you press Generate; they never change the current plan before that.
- Lowering the count hides rows but keeps their names and types, so raising it again brings them back. On an existing plan, a smaller count never deletes items or checks; they move to the last remaining traveler, as before. Generating again builds a new plan, as it always has. Shared plans hide the questionnaire and stay read-only.

## 1.10.0 — Traveler types and full per-traveler lists

- Each traveler now has a **Traveler type** in ⚙ Settings → Packing: Not set (general), Man, Woman, Girl, Boy or Infant. Nothing is guessed from names. Man and Woman get the same defaults, because gender never changes the list. Girl and Boy get the core kids’ list without adult items like payment cards, phones or deodorant, plus an entertainment/comfort item. Infant gets ID, weather layers, baby outfits, sleepwear, diapers, wipes and changing basics, feeding supplies “as you feed” (no assumption about formula or breastfeeding), bibs, a carrier/stroller and a comfort item instead of an adult wardrobe. Everything stays editable.
- Girl, Boy and Infant show under Kids in Simple mode; Man, Woman and Not set show under Adults. The 1.9.0 `child` flag still works, and an explicit type takes priority. Exports, imports and share links keep the type, and invalid values are rejected.
- Fix: plans saved before 1.8 put every personal item on Traveler 1, and later travelers stayed empty until a manual Refresh. On load, any traveler with no items and no removals on record now gets their own suggested list. Shared supplies aren’t duplicated, existing rows, checks, statuses and edits are untouched, and it never runs twice.
- Changing a traveler type takes effect when you press Refresh suggestions. It adds the new items and keeps every existing item, check and edit, so remove any that no longer apply.

## 1.9.1 — Trip actions at the bottom

- Import trip JSON, Copy share link, Print / PDF, Export JSON, Install app, Calendar (.ics) and Clear moved from under the hero to a trip actions row at the bottom of the page, after the active tab’s content. The row scrolls with the page (not fixed or sticky) and wraps on mobile. With no plan yet, only Import trip JSON shows there. The share-link message now appears under that row.
- Settings, the hero, the main tabs, the shared-plan banner, read-only rules (no Copy share link or Clear in shared view), print exclusion and saved data are unchanged.

## 1.9.0 — Simple packing mode

- A Simple mode switch sits at the top of Packing & Prep. When it’s on, the tab shows just an Adults checklist and a Kids checklist (only when there are kids), with quantity, item name, a checkbox and a small owner or “Shared” label. Categories, bags, status, filters and edit controls are hidden. The pre-trip timeline is hidden, and Before you leave folds into a small disclosure.
- Kids come only from an explicit “Child” checkbox per traveler (⚙ Settings → Packing) plus the shared children’s-kit items. Ages are never guessed from names. Plans without child flags show everything under Adults, including shared essentials like keys and chargers.
- The mode is a view only. It uses the same items, so checks in Simple mode show immediately in Detailed mode. Toggling never regenerates, merges or migrates anything. Not-needed items stay visible, marked, and can’t be ticked. Simple mode always shows the whole list, ignoring the detailed search and filters. Shared read-only plans can switch the view, but their checkboxes are disabled.
- The choice is remembered in this browser only (`tripfill:packingMode`) and is never put in the trip or share links. Printing in Simple mode lists Adults and Kids with [x] / [ ] / [–] and quantities. Detailed print is unchanged.

## 1.8.3 — Settings menu keyboard fix

- Tab and Shift+Tab now stay inside the Settings menu, including the packing settings. Before, Tab from “Forget template” escaped to the page because those controls are rendered through a portal whose key events never reached the menu’s handler. The trap now uses a document-level listener and skips disabled, hidden and unrendered controls in page order. Escape still closes the menu and returns focus to the Settings button. Theme and temperature stay usable on shared plans.

## 1.8.2 — Settings menu

- Theme and temperature toggles moved from the top bar and toolbar into one Settings menu (top right), closed by default. It closes with Escape, the × button or a click outside, and returns focus to the Settings button. It scrolls on small screens and is left out of print.
- On Packing & Prep, laundry, rewear, spares, traveler names, activity kits, Refresh suggestions and personal essentials now live in a Packing section of that menu, opened from “Packing settings” above the list. Progress, list tabs, search, filters, checkboxes, add and undo stay on the page. Settings values and Refresh behaviour are unchanged; shared plans stay view-only.

## 1.8.1 — Clothing note fix

- Tops and bottoms notes now match the rewear setting: “Change daily” says one per day instead of “rewear if comfortable”, and other settings show the days ÷ rewear interval (between washes when laundry is arranged) that produced each traveler’s quantity. Existing unedited rows pick up the new note after Refresh suggestions; edited rows, checks, status and owners are unchanged.

## 1.8.0 — Traveler packing lists

- Packing now builds an individual list for each traveler plus a shared-supplies list. Rename travelers in settings, switch lists from the tab bar, and move any item between shared and a person.
- Clothing preferences control how often tops and bottoms are reworn and whether a spare pair of underwear and socks is added. Laundry planning is unchanged: nothing is assumed until you arrange a wash interval and refresh.
- Activity kits (beach, hiking, ski, business, celebration, family, road trip, photography) start from the trip’s purpose and interests, and can be turned off or on before the next refresh.
- Weather-dependent suggestions now say Essential or Optional in their reason. They are Essential only when a forecast clearly supports them; seasonal, mixed, or partial weather stays Optional and notes the uncertainty.
- Track each item as need-to-buy, ready, or packed, and flag departure-day items. Progress counts packed rows; filters cover the new statuses. Older packed and last-minute items migrate without losing ticks.
- Saved and shared plans migrate in place. Refresh still protects edits, checks and removals, and never deletes older items. Budget, Plan, and the existing portable schema version are unchanged.


## 1.7.1 — Headline copy

- Hero headline now reads “Your next adventure, beautifully planned.” No other product changes.

## 1.7.0 — Packing studio

- Replaced implicit-laundry packing and quantity-in-name strings with a deterministic, shared packing engine and structured per-item quantities. Uses the full inclusive date range, per-person scope, opt-in wash interval, cautious caps, activity/purpose suggestions, and available climate extremes across all supplied legs (including departure-city stats).
- Packing workspace: overall and category progress, packed/not-needed status, essentials and last-minute flags, search/category/status/bag filters, explicit bag assignments, readable wrapping labels, custom items, category moves, editing, removal and one-step persisted undo. Preparation tasks stay separate.
- Explicit suggestion refresh protects every edited item, checks, skipped rows and removed suggestions. Refresh updates untouched suggestions and adds missing ones; it never automatically deletes items. Settings save without silently changing the list.
- Browser-local personal essentials: intentional save/apply/forget, deduplicating apply and no copied checkmarks. Templates never enter snapshots unless applied; sensitive/medical details are not needed.
- Packing model v2 validation/migration inside the existing schema-1 portable format; old IDs/names/checks retained with separated trailing quantities and safe defaults. Shared views disable all packing mutations while permitting filters. JSON and both share paths omit the deleted-item undo buffer. Print includes the entire list, quantity, category, bag and status even when screen filters are active.
- Removed obsolete preset packing generator and unsupported universal passport/medicine/liquid guidance from new suggestions. Bag assignments are not airline/security approval; entry, plug, voltage, transport and health requirements must be checked independently.
- Added 15 packing-focused behavior/render/integration tests (29 total tests), including four seeded production HTTP scenarios. Deterministic QA tooling is documented in `docs/PACKING-QA.md`.
- Scope: Plan and Budget are unchanged. No accounts, paid services, auto template application, separate blank-list mode, weight calculator, reminders, or invented weather for uncovered trip days.

## 1.6.0
- QA follow-up: print checklist completion as explicit [x]/[ ] text instead of background-dependent custom controls; packing/prep/timeline labels wrap and print in full. Narrow screens use a single packing column. Version remains 1.6.0 pending deployment.
- Portable sharing: new links always embed compressed versioned snapshots; oversized links ask for JSON export instead of silently storing on Render's ephemeral disk. Retained legacy short-link reads, with clear unrecoverable-record errors.
- Versioned JSON export/import with raw-plan migration, 750 KB UTF-8 and complexity limits, nested shape/date checks, prototype-key rejection, safe URLs and bounded decompression. Import is available without an existing plan and preserves edited text, budgets, packing/prep/timeline checks and preferences. Unreadable browser data is retained with a recovery download rather than overwritten.
- Weather cards and itinerary days distinguish forecasts from seasonal history; known HTTP receipt timestamps are shown without implying model freshness. Fixed all-null/missing forecast and empty historical cases so they cannot become fake 0° days. Validated real calendar dates at the API boundary and used traveller-local today in timeline calculations.
- Budget explains rough model bands, unknown baseline freshness and known FX date; road times disclose OSRM (without traffic) versus straight-line factor assumptions, including short-hop snapshot travel estimates.
- Restaurant/coffee provenance links, metadata inference and collection-age caveats; honest sparse states and current availability/allergy disclaimers. Expanded the source candidate pool before preference filtering. Legacy entries without provenance remain unknown, not newly certified.
- Pace/interests/walking tolerance/dietary controls influence actual itinerary selection/intensity, packing and restaurant sorting/filtering. Limited walking takes priority over strenuous presets; unknown dietary data stays explicitly unknown. Preferences persist through browser saves, JSON and links. Source caches are cloned before preference/leg mutations to avoid cross-request contamination.
- Source strings and imported HTML remain text, including Leaflet tooltips; only HTTP(S) details links are used. Updated caches/User-Agent/version surfaces and added `npm test` regression + production HTTP restart tests. Added optional `TRIPFILL_DISABLE_AI=1` QA/free-only switch.
- Preserved boho-chic design, Plan / Packing & Prep / Budget tabs, PWA, editable saves, multi-city and print. Actual browser/mobile/print review remains a separate manual release gate.

## 1.5.2
- Restaurants: local-cuisine ranking — dishes matching the destination country get a boost, clearly foreign cuisines are demoted and capped at 2 per list.
- Small towns: restaurant/coffee search widens 2.5 → 6 → 15 km (OSM + Wikidata) until there are ≥5 restaurants and ≥3 cafés.
- Geocoding: populated places (towns/cities) ranked ahead of islands, glaciers and other natural features; Tromsø now resolves straight to the city.
- Past start dates: inline warning on the form, confirm before planning; the API rejects past starts unless confirmed.
- "Today" uses the traveller's local timezone (sent by the browser), else the destination's — no more UTC rollover in the evening. Form defaults use local dates too.
- Coffee shops: cinemas, theatres, hotels, clubs and similar venues filtered out.
- Caches bumped (eats v4, places v10).

## 1.5.1
- Weather: last forecast-horizon day no longer shows 0°/blank (Open-Meteo nulls now filled from typical); forecast window trimmed to 14 days.
- Highlights: exact duplicate names removed (e.g. "Blackwell School" twice in Marfa).
- Restaurants: shops/stores (e.g. "Portuel Kosher Store") filtered out.
- Eats/places caches versioned (eats v3, places v9) so stale lists refresh after deploy.

## 1.5.0
- Visual refresh: **boho chic** — cream/sand paper backgrounds with a soft linen noise texture, terracotta + dusty-rose accents, sage/olive secondary, soft charcoal ink (no pure black).
- Warmer Fraunces display titles (italic accent on hero), airier spacing, softer rounded cards with gentle warm shadows, curated pill/rounded tab bar and gradient primary buttons.
- Dark mode retuned to warm espresso/earth tones (terracotta accents, sage secondary) instead of cool blue-gray.
- PWA theme/background colors updated to match; service-worker cache bumped to tripfill-v1.5.0.
- No feature changes — Plan / Packing & Prep / Budget tabs, packing ticks, share, print and PWA behaviour unchanged.
- Retest fix: drop "Chicken Licken" (and keep other SA chains filtered) from restaurant lists; eats cache key bumped to v2.


## 1.4.0
- Plan tab: "Food to try" dish lists replaced by **Restaurants** (up to 8) and **Coffee shops** (up to 6) near the destination.
- Source: OpenStreetMap via Overpass (free, no key), boosted/backed up by Wikivoyage Eat/Drink listings. Ranked by notability (Wikidata/Wikipedia/website tags, guide listing) and distance from centre; chains (brand tags + known names) and fast food dropped; near-duplicates merged; max 2 per street.
- Each place shows type (e.g. café, bakery, seafood), distance from centre/neighbourhood, and a map link.
- Day-by-day dinners now name real restaurants. "Local drinks" line removed.
- Cache keyed by city + coordinates (eats|v1, places|v8); old food caches are not reused.
- Plans saved before 1.4 load fine and show a "regenerate" hint in this section.

## 1.3.1
- Fix: food didn't change when switching to another city in the same country (e.g. Porto → Lisbon showed Porto's list). The food lookup was cached per country only, so the first city's list was reused; it is now keyed by country + that city's guide dishes, and old caches are invalidated.
- Dishes described as another city's speciality ("originally from Porto") move to the end of the list.
- Added `npm test` regression check for the food cache key.

## 1.3.0
- Three tabs: **Plan** (form, trip overview, weather, highlights, map, food, day by day), **Packing & Prep** (packing list, new "Before you leave" checklist, pre-trip timeline) and **Budget** (money/exchange-rate card, home currency picker, budget rows incl. flights estimate and totals).
- Accessible tabs: role=tablist/tab/tabpanel, arrow keys / Home / End, roving focus; the active tab is remembered. Packing & Budget are disabled until a plan exists. Sticky, thumb-sized tab bar on mobile; printing includes all tabs.
- "Before you leave" checklist: passport/visa, insurance, bank notice, eSIM, plug adapter for the destination's socket types, offline maps, home prep (mail, plants/pets, fridge, thermostat). Checkable, editable, saved with the plan; older saved/shared plans get it automatically.
- /healthz reads the version from package.json.

## 1.2.3
- Speed: Wikipedia/Wikidata/OSRM answers cached in memory + on disk for 24 h (`.cache/http`, `TRIPFILL_CACHE_DIR`); whole-place and per-country food results cached too. Throttled or partial results are never cached. Lookups run in parallel (food alongside sights, batched wbgetentities, drive times alongside pageviews), with Overpass capped at ~4 s (mirrors raced, optional), SPARQL at 7 s, and per-host concurrency limits. A 429 with a short Retry-After is retried; a long one fails fast.
- Drive times: still one batched OSRM table call; the estimate fallback uses a 2.0 mountain-road factor for ski fields, peaks and parks.
- Alcoholic drinks moved out of the dishes and dinners into a "🍷 Local drinks" line.
- Near-duplicates (e.g. Table Mountain vs Table Mountain National Park) deduped; the shorter landmark name is kept.
- Budget: rough flight/long-distance estimate from home (distance bands, round-trip; multi-city legs get one-way hops), labelled "rough estimate, editable".
- Food: thin local lists no longer padded with generic international foods; more neighbouring cuisines filtered.
- Budget inputs widen to fit 5+ digit amounts.

## 1.2.2
- Real drive times from OSRM (free, no key); falls back to straight-line x1.4 estimate labelled "est." when a point snaps >2 km from a road.
- Day trips over ~2.5 h each way are dropped; labels show "~Xh Ym drive each way".
- Rainy-day backups pull extra indoor venues from Wikipedia nearcoord, Wikidata SPARQL and OSM Overpass (best-effort); no repeats, max one place of worship; generic text only when none exist.
- Filtered event-type entries (e.g. massacres), border checkpoints; wineries count as mixed indoor/outdoor.
- Beach/hike presets no longer overwrite day-trip days.
- Fixed "1h 60m" rounding.

## 1.2.1 — 2026-11-04
- Day-trip afternoons are specific: a named sight nearby, or a suggestion that fits the place (shore walk, viewpoint, tasting lunch), plus a round-trip drive estimate.
- Ski rest-day options name a real unscheduled sight or day trip instead of "Explore a market or local street".
- Food: cheeses, wines and other ingredients that aren't dishes are dropped (e.g. Reggianito); so are dishes that name another cuisine first or jointly (e.g. Chocolate salami, Migas).
- Ski fields: only alpine resorts and fields; cross-country, terrain-park, heli-ski and snowfield entries are excluded (e.g. Snow Farm, Snow Park).

## 1.2.0 — 2026-11-04
- Highlights: suburbs, localities, towns and border checkpoints are filtered out; a wider (up to 120 km) Wikipedia nearcoord search adds day-trip attractions, labelled "🚐 Day trip (~N km)".
- Ski preset: nearby ski fields (e.g. The Remarkables, Coronet Peak, Cardrona, Treble Cone) are listed first and each ski day names a field.
- Packed pace: up to 20 highlights; day trips fill a day when city sights run out, so no filler days.
- Food: picks must be described as local to the destination country; dishes tied to other cuisines are dropped. Same-country legs rotate dinners instead of repeating.
- Rainy-day backups are unique venues and are never scheduled again elsewhere.
- Money: shared symbols are disambiguated (ARS$, CLP$, NZ$, CA$; USD shows US$ when home uses another $ currency).

## 1.1.1 — 2026-11-04
- Fix: food picks use the destination country's cuisine article; cleaner dish names; no people or guide warnings listed as dishes; same-country legs share one lookup.
- Fix: ambiguous names such as Queenstown now ask which one is meant.
- Fix: no beach time scheduled on the hike day.
- Fix: typical-weather days no longer say "Usually dry" and "Rain likely" at the same time.
- Fix: cross-border short hops note that the drive time is a straight-line estimate.
- Fix: editing the budget total keeps exactly the typed amount.

## 1.1.0 — 2026-11-04
### Changed — visual design pass (no functional changes)
- Design tokens (palette, spacing, radii, shadows) as CSS variables. Warm sand background, ink text, terracotta accent, teal secondary.
- Fraunces + Inter, self-hosted with @fontsource and precached by the service worker for offline use.
- Landing hero with an inline SVG illustration; restyled form, inputs, date pickers and trip-type chips.
- Trip header with kicker, display title, date range and stat tiles (days, travelers, avg temps, budget).
- Section cards with lucide icons, a grip handle, icon controls and pill-style collapsed summaries; smoother collapse.
- Weather day tiles with condition icons; numbered highlight cards; checklist-style packing with an animated check; itinerary as a timeline; budget bar chart.
- Map border, popups and controls themed (tiles dimmed in dark mode).
- Light/Auto/Dark theme toggle (follows system by default).
- Mobile: no horizontal overflow at 390px (was 9px wider than the screen before); single-column form on phones.
- Print: ink-only palette, no hero/toolbar/controls.
- PWA: new terracotta icons, theme colors for light/dark, SW cache version tripfill-v1.1.0.

## 1.0.0 — 2026-11-04
### 1.0.0
- Release bundling home city, share links, trip-type presets, map, calendar export, offline PWA and multi-city (0.5–0.11).
- README documents all v1 features and limitations.

## 0.11.0 — 2026-11-04
### Added — multi-city trips
- "+ Add another city" in the form: each extra city has its own travel day; trip start/end stay the outer dates. Single-city flow unchanged when no city is added.
- Per-leg weather (with per-leg averages), highlights, food and budget; itinerary stitched across legs with "Travel A → B" days and travel-time estimates between cities.
- Packing merged across legs (plug adapters listed for every country); grand total converted to your home currency.
- Route strip in the header with "not it?" alternatives per leg; map centres on all cities with a dashed route line.
- Extra-leg geocoding prefers places near the previous stop (Porto after Lisbon, not Porto Alegre).
### Fixed
- Sub-hour travel times read "~55m" instead of "~0h 55m".

## 0.10.0 — 2026-11-04
- **Installable PWA:** web manifest, 192/512 icons plus a maskable icon and an Apple touch icon, theme color, and an "📲 Install app" button when the browser offers one. Chrome reports no installability errors.
- **Service worker** (`public/sw.js`, production builds only):
  - It precaches the app shell and the hashed JS/CSS read from index.html.
  - Page loads are network-first with the cached shell as fallback.
  - `/api/fx` and `/api/share/:id` are network-first, and the last good response is served offline, flagged "cached (offline)".
  - Generate/geocode always need the network.
  - OSM map tiles and other cross-origin requests are never cached.
- **Offline use:** the last plan (in localStorage) opens fully offline, in a reload or a new tab, and you can still edit and save it. An offline banner appears and Generate is disabled until you're back online.

## 0.9.0 — 2026-11-04
- **📅 Calendar (.ics)** button. It exports one all-day event per itinerary day, with weather, morning/afternoon/evening, rain backup and notes in the description, plus one all-day event per open (not done) pre-trip checklist item.
- **RFC 5545 output:** CRLF line endings, lines folded at 75 octets (UTF-8 aware), escaped text, stable UIDs (so re-importing updates events instead of duplicating them), DTSTAMP in UTC, and `DTSTART;VALUE=DATE` with an exclusive DTEND of the next day.
- **Dates:** they are floating all-day dates. Itinerary days are destination-local dates and checklist dates are home-local dates, so they land on the right calendar day whatever the viewer's zone.
- **Importing:** Google Calendar (Settings → Import & export), Apple Calendar and Outlook.

## 0.8.0 — 2026-11-04
- **🗺 Map section** using Leaflet 1.9 with OpenStreetMap tiles. It is collapsible, reorderable and hideable like the other sections.
- **Pins:** every highlight with Wikidata coordinates is pinned and colored by the itinerary day it's scheduled on; unscheduled sights are grey. Each pin has a hover tooltip and a click popup showing the day, the slot and a Wikipedia link. There is a destination dot and a legend.
- **OSM tile policy:** standard tile URL, visible "© OpenStreetMap contributors" attribution, maxZoom 19, no prefetching or bulk download, and tiles are never cached by the app's service worker. The browser sends its own User-Agent and Referer. Scroll-wheel zoom is off so the page scrolls normally.

## 0.7.0 — 2026-11-04
- **Trip-type presets** (multi-select chips): 🏖 Beach, 🥾 Hiking, ⛷ Ski, 🏙 City, 💼 Business, 🧒 With kids, 🚗 Road trip. They are saved with the form.
- **Packing:** each preset adds specific items with reasons, using the forecast where it helps (e.g. "ski trip, lows ~−13 °C", "beach trip but highs only ~X — sea likely cool"). With kids adds a Kids group and Road trip adds a Car & Road group. Overlapping generic items are replaced and duplicates removed.
- **Itinerary tweaks:**
  - Business: morning work blocks.
  - Ski: slopes in the mornings, or afternoon skiing when combined with Business.
  - Hiking: a day hike on the driest full day.
  - Beach: beach afternoons on warm, dry days.
  - Road trip: a scenic-drive day on a different day from the hike, plus car pick-up on arrival.
  - City: an orientation walking tour.
  - With kids: rest/playground breaks and early dinners.
  - Tweaked days are tagged in Notes.

## 0.6.0 — 2026-11-04
- **🔗 Copy share link**, no account needed. The plan is compressed with lz-string into the URL `#fragment`. Fragments are never sent to a server, so links up to 16,000 characters carry the whole plan (a typical 1-week trip is about 11k).
- **Bigger plans** go to a small file-based share store on the Express server instead: `POST /api/share` and `GET /api/share/:id`. Each plan is saved as `data/shares/<random 72-bit id>.json` and gets a short `?share=<id>` link.
- **Opening a shared link** shows a read-only view in which all inputs are disabled. You can **Import as my plan** or **Close**; your own saved plan isn't touched until you import. Damaged or truncated links and unknown ids show a clear error.
- **Not included:** live collaboration. A link is a snapshot.
- **Dev-only test hook:** `?shareMax=<n>` forces the server fallback.

## 0.5.0 — 2026-11-04
- **Home city** (optional) on the form. It is geocoded with Open-Meteo, you can pick another match, and it is saved in localStorage as `tripfill:homeCity`.
- **Trip snapshot:** shows where you start from, whether the trip is domestic or international (same country code), and an approximate nonstop flight time. Flight time is great-circle distance × 1.05 at 800 km/h plus 30 min. Under 300 km it shows drive time instead; under 700 km it adds drive time. It also shows the time-zone difference on the start date, from the IANA time zones that Open-Meteo returns. All of this is labeled approximate.
- **Domestic trips:** packing uses "Government photo ID" in place of passport/visa and leaves out the plug adapter and local cash. The pre-trip timeline drops the visa, currency, vaccination and translation-pack steps.
- **Home currency default:** your explicit picker choice wins, then the home city's country, then the browser locale.

## 0.4.0 — 2026-11-04
- Home-currency picker (searchable, ~50 ISO currencies with names/symbols). Default comes from the browser locale (en-US → USD) and is saved in localStorage (`tripfill:homeCurrency`).
- "Money" card in the trip header: two-way rate (e.g. `1 USD = 0.893 EUR · 1 EUR = 1.119 USD`), source, last-updated time, ↻ refresh.
- Budget: ranges, totals and per-person in local currency ≈ home currency. Each line and the total can be edited in either currency; editing the total rescales the lines proportionally.
- FX: new `GET /api/fx`. It uses open.er-api.com, falls back to frankfurter.app (ECB), and caches for 6 h. If both fail, it uses the last cached rates; with no cache it shows local currency only, with a note.
- When home and local currency are the same (e.g. a US trip for a US user), the conversion is hidden.
- Dev-only test hook: `?fxForce=fallback|fail` in the page URL, or `FX_FORCE` env / `/api/fx?force=` (ignored in production).

## 0.3.0 — 2026-11-04
- **Collapsible sections:** every results section (Weather, Highlights, Food, Packing, Itinerary, Timeline, Budget) has a clickable header with a chevron and a smooth expand/collapse. When collapsed it shows a one-line summary (e.g. "25 items, 3 packed"). Added *Collapse all* / *Expand all*.
- **Rearrange:** drag sections by the ⠿ handle (@dnd-kit; mouse, touch and keyboard: focus the handle, Space, arrows, Space) or use the ↑/↓ buttons. Sections can be hidden (✕) and brought back from the *Hidden sections* menu.
- **Layout memory:** collapsed state, order, hidden sections and the print choice are saved per device in `localStorage` (`tripfill:layout:v1`), separate from trip data. *Reset layout* restores the defaults.
- **Print/PDF:** follows your section order, skips hidden sections, and prints collapsed sections expanded by default. Tick "Print collapsed sections as one-line summaries" to print them collapsed instead.
- Food to try is now its own section.

## 0.2.0 — 2026-11-04
- **Budget:** destination-aware estimate ranges. A US mid-range baseline is scaled by a bundled per-country price-level table (approximate tiers based on World Bank ICP 2021 price-level ratios, PA.NUS.PPPC.RF), trip length, travelers (2 per room) and pace. Shown in local currency with USD equivalent via open.er-api.com (falls back to frankfurter.app, then USD only). Always labelled as an estimate.
- **Highlights:** Wikidata instance-of (P31) class checks drop non-attractions (stock exchanges, office towers, banks, government offices, stations, universities, demolished sites…). Ranked by Wikipedia 30-day pageviews + sitelink count. Each sight is tagged indoor / outdoor / mixed from its Wikidata type (palaces, castles, shrines → mixed); rainy days prefer indoor, then mixed.
- **Food:** candidates come from the country's "<X> cuisine" Wikipedia article plus Wikivoyage mentions, validated as real dishes/drinks via their Wikidata short description, with generic ingredients removed (chicken, rice, tea, organic…). Ranked by pageviews with a boost for Wikivoyage mentions and country ties. Shows the local-language name plus a short English gloss.
- **Units:** °C/°F toggle (defaults to °F for US locales) applied to weather, packing reasons and itinerary; choice remembered.

## 0.1.0
- First version: weather, highlights, packing, itinerary, timeline, budget placeholders, print/JSON export.
