/** Which itinerary day mentions a highlight, if any. */
export function scheduledHighlightDay(
  name: string,
  itinerary: { label?: string; morning?: string; afternoon?: string; evening?: string }[] = [],
): { index: number; label: string; dayN: string } | undefined {
  const stem = (name || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (!stem) return undefined;
  for (let i = 0; i < itinerary.length; i++) {
    const d = itinerary[i];
    const blob = `${d.morning || ""} ${d.afternoon || ""} ${d.evening || ""}`;
    if (blob.includes(name) || (stem.length >= 5 && blob.includes(stem))) {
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
