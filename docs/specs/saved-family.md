# Saved family + home habits + "Plan another like this"

**Problem:** "Make each new trip faster." (Ben, Nov 24, 2026.) A family planning its second trip types the same people, ages, home city and habits again, and starting a new trip overwrites the old one.

**Who:** A returning family with kids, often with a 10-year-old doing the typing. The same group goes on most trips, sometimes with a grandparent.

**Today (v1.20.2):**
- The browser keeps one plan (`tripfill:v1`, form plus plan). A new destination edits that form, and Generate replaces the old plan; Export JSON is the only way to keep it.
- People live in `form.members` and `plan.packing.settings.members`, with a fixed number for each age. `withMembers()` copies them from the plan, so they survive by accident, not by design.
- Home city has its own key (`useHomeCity`); unit and distance are prefs; personal packing essentials are an opt-in template (`TEMPLATE_KEY`).
- Habits (pace, walking, diet, Simple mode, rewear and laundry) are re-picked every trip.
- Cost: around 1–2 minutes of retyping for each repeat trip, ages that are a year out of date, and lost trips.

**Proposal:**
1. **Saved family:** on the first Generate, ask once, "Save these people for next time?" Save names, profile (girl, boy, infant…) and a birth year or month instead of a fixed age, so ages roll over by themselves.
2. **Home habits:** save home city, pace, how much walking, diet, Simple mode and laundry or rewear choices as defaults. Show them as chips on a new trip ("Slow · A little walking · Vegetarian — change").
3. **Plan another like this:** a button on a finished plan. It keeps the family and habits, clears destination and dates, and moves the current plan into a short **My trips** list (the last 5) instead of overwriting it.
4. A new trip then needs only a destination and dates.

**Success metric:** returning-trip setup (open the app → Generate clicked) under 20 s, with 0 retyped names or ages, in the Orlando → London persona run.

**Scope:**
- In: the family, habits and My trips (last 5), all in localStorage, plus a JSON export and import that includes them.
- Out: accounts or sync, sharing the family through share links, more than 5 stored trips, and any change to Budget.

**UX sketch:**
- *Empty:* first visit is unchanged.
- *After the first Generate:* a small "Save these people for next time? Yes / Not now" prompt.
- *Default (returning):* "Planning for: Mom, Dad, Mia (8), Leo (6) — Edit", habit chips, and Destination with the cursor in it.
- *Edited:* changing people for one trip ("Grandma is coming") is a one-trip change unless they tap "Save to family".
- *Error:* storage is full, so we say "Couldn't save your family. Export JSON to keep it" and the trip still generates.

**Edge cases:**
- Ages roll over: work the age out from the birth year at the trip's start date, and ask "Is Mia still 8?" if there is only a month.
- Someone leaves the family or joins for one trip.
- A shared link opened on a new device never reads or writes the family.
- Two tabs open at once: the last write wins.
- An older single-slot save migrates to My trips[0].
- Kids under 8 keep the rest rules, from their age on the trip date.

**Risks & privacy:**
- Names and birth years of children stay on this browser only, never in share links or on the server.
- Add a "Forget my family" button in Settings, also cleared by "Clear saved data". Store birth year only, never the full date.
- Explain it in kid words: "Saved on this device only."

**Test plan:**
- Unit tests: age-from-birth-year at the trip date; migrating a v1 save to My trips; "Plan another like this" keeps members and habits and clears destination and dates; share links strip the family; the 5-trip cap.
- DOM test: the returning screen shows the chips and the US/UK wording through T().
- Live: run the Orlando persona, then "Plan another like this" for London (time it under 20 s, and keep the under-8 rest rule), and the Honolulu grandparent added for one trip only.

**Rollout:** v1.21.0 (minor), on by default. The save prompt is the opt-in, and the old single-slot save is migrated, not deleted.

## Open questions (ranked by how much they change the build)
1. **Birth year (and month) or a fixed age?** This decides the storage shape, the migration and the "is Mia still 8?" prompt. *Ask Ben.*
2. **How many trips does My trips keep, and does an old trip keep its own copy of the people?** This changes the storage size and the "full" error path. *Ask Ben.*
3. Should habits apply silently or only as chips the kid confirms? (Can default to chips.)
4. Should the family ride along in Export JSON by default? (Can default to yes, with a note.)
