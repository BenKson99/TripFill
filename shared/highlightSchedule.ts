/** Which itinerary day mentions a highlight, if any. */
export function scheduledHighlightDay(
  name: string,
  itinerary: { label?: string; morning?: string; afternoon?: string; evening?: string }[] = [],
): { index: number; label: string; dayN: string } | undefined {
  const stem = (name || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (!stem) return undefined;
  // v1.20.18: a "Kailua Beach Park" card matches a day line that says "Kailua Beach".
  const park = /\b(?:Beach|Bay)\s+(?:State\s+|County\s+)?Park$/i.test(stem) ? stem.replace(/\s+(?:State\s+|County\s+)?Park$/i, "") : "";
  for (let i = 0; i < itinerary.length; i++) {
    const d = itinerary[i];
    const blob = `${d.morning || ""} ${d.afternoon || ""} ${d.evening || ""}`;
    if (blob.includes(name) || (stem.length >= 5 && blob.includes(stem)) || (park.length >= 8 && blob.includes(park))) {
      const num = (d.label || "").match(/Day\s+(\d+)/i)?.[1] || String(i + 1);
      return { index: i, label: d.label || `Day ${num}`, dayN: `Day ${num}` };
    }
  }
  return undefined;
}

/** v1.20.16: a highlight that is only a rain backup ("If it rains: USS Missouri (…)") is not "unused".
 * Returns the day(s) where it is the rainy-day idea, so the card can say "Day 5 if it rains". */
export function rainBackupHighlightDays(
  name: string,
  itinerary: { label?: string; rainyBackup?: string }[] = [],
): string[] {
  const stem = (name || "").replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();
  if (stem.length < 4) return [];
  const out: string[] = [];
  for (let i = 0; i < itinerary.length; i++) {
    const d = itinerary[i];
    const bak = (d.rainyBackup || "")
      .replace(/^If it rains:\s*/i, "").replace(/^Rain likely — try\s*/i, "")
      .replace(/^Mixed rain and snow — waterproof layers; indoor option:\s*/i, "")
      .replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();
    if (!bak) continue;
    if (bak === stem || bak.startsWith(stem) || (bak.length >= 5 && stem.startsWith(bak))) {
      const num = (d.label || "").match(/Day\s+(\d+)/i)?.[1] || String(i + 1);
      out.push(`Day ${num}`);
    }
  }
  return out;
}

/** Strip the "If it rains:" style prefix from a day's rain backup. */
function bareBackup(text = ""): string {
  return text.replace(/^If it rains:\s*/i, "").replace(/^Rain likely — try\s*/i, "")
    .replace(/^Mixed rain and snow — waterproof layers; indoor option:\s*/i, "").trim();
}

/** v1.20.17: rain backups named on a day that have no highlight card yet (e.g. a curated
 * "Hawaii Children's Discovery Center (hands-on play for kids — open mornings)").
 * Each one gets a small card in "Rainy-day ideas" so every rain chip has something to read. */
export function rainChipsWithoutCards(
  itinerary: { label?: string; rainyBackup?: string }[] = [],
  shownNames: string[] = [],
): { name: string; hint: string; days: string[] }[] {
  const out: { name: string; hint: string; days: string[] }[] = [];
  for (let i = 0; i < itinerary.length; i++) {
    const d = itinerary[i];
    const bare = bareBackup(d.rainyBackup);
    if (!bare) continue;
    const m = bare.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    const name = (m ? m[1] : bare).trim(), hint = (m ? m[2] : "").trim();
    if (name.length < 4) continue;
    // Already has a card (in your days or rainy-day ideas)?
    if (shownNames.some(n => rainBackupHighlightDays(n, [d]).length > 0)) continue;
    const dayN = `Day ${(d.label || "").match(/Day\s+(\d+)/i)?.[1] || i + 1}`;
    const same = out.find(o => o.name.toLowerCase() === name.toLowerCase());
    if (same) { if (!same.days.includes(dayN)) same.days.push(dayN); if (!same.hint && hint) same.hint = hint; continue; }
    out.push({ name, hint, days: [dayN] });
  }
  return out;
}

/** v1.20.17: the rain tag already says "Day N if it rains", so drop the "Indoor — good if it rains" line. */
export function dropRainReason(reason: string): string {
  return (reason || "").split(" · ").filter(p => !/^(?:Indoor — good if it rains|A good pick on a rainy day)$/i.test(p.trim())).join(" · ");
}
