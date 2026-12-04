import { useEffect, useMemo, useRef, useState } from "react";
import { ACTIVITIES, POPULAR_IDS, commitInterestOnEnter, detectActivities, removeTypedInterest, suggestActivities, typedInterestTerms, type ActivityId } from "../shared/activities";

/** Compact multi-select used on the Plan form and in Packing settings. */
export function ActivityPicker({ value, onChange, interests, onInterests, destination, disabled, idPrefix = "activity" }: {
  value: ActivityId[];
  onChange: (ids: ActivityId[]) => void;
  interests?: string;
  onInterests?: (text: string) => void;
  destination?: string;
  disabled?: boolean;
  idPrefix?: string;
}) {
  const selected = value;
  const extra = selected.filter(id => !POPULAR_IDS.includes(id));
  const [all, setAll] = useState(extra.length > 0);
  const visible = all ? ACTIVITIES : ACTIVITIES.filter(a => a.popular || selected.includes(a.id));
  const manualRef = useRef<Set<ActivityId>>(new Set());
  const destRef = useRef(destination);
  // v1.20.27: only chips that the Interests text ticked can be unticked by the text. Chips picked by hand
  // (or restored from a saved plan, like Beach & swimming) stay after a reload or when Edit opens.
  const detectedRef = useRef<ActivityId[] | null>(null);
  const toggle = (id: ActivityId, on: boolean) => {
    if (on) manualRef.current.add(id); else manualRef.current.delete(id);
    onChange(on ? [...selected, id] : selected.filter(x => x !== id));
  };
  const interestDetect = (text: string) => { onInterests?.(text); };
  useEffect(() => {
    const detected = detectActivities(interests || "");
    destRef.current = destination;
    const before = detectedRef.current ?? detected;
    detectedRef.current = detected;
    const gone = before.filter(id => !detected.includes(id) && !manualRef.current.has(id));
    const keep = selected.filter(id => !gone.includes(id));
    const next = [...keep, ...detected.filter(id => !keep.includes(id))];
    if (next.length !== selected.length || next.some((id, i) => id !== selected[i])) onChange(next);
  }, [interests, destination]); // eslint-disable-line react-hooks/exhaustive-deps
  const typed = useMemo(() => onInterests ? typedInterestTerms(interests || "") : [], [interests, onInterests]);
  const hint = useMemo(() => [...selected.map(id => ACTIVITIES.find(a => a.id === id)?.label), ...typed].filter(Boolean).join(", "), [selected, typed]);
  const suggestions = useMemo(() => suggestActivities(interests || "").filter(id => !selected.includes(id)), [interests, selected]);
  return <fieldset className="wide activity-picker" data-testid={`${idPrefix}-picker`}>
    <legend>What do you want to do? <small className="muted">(pick any)</small></legend>
    <p className="muted small">We’ll pack, add prep tasks and shape days around these. Type anything else below, like “volcano” or “turtles” — it shows up here as a picked chip.</p>
    <div className="chips activity-chips" role="group" aria-label="Activities">
      {visible.map(a => <label key={a.id} className={"chip" + (selected.includes(a.id) ? " on" : "")}>
        <input type="checkbox" data-activity={a.id} data-preset={a.legacyPresets?.[0]} checked={selected.includes(a.id)} disabled={disabled} onChange={e => toggle(a.id, e.target.checked)} />
        <span aria-hidden>{a.emoji}</span> {a.label}
      </label>)}
      {typed.map(term => <label key={`typed:${term.toLowerCase()}`} className="chip on typed-chip" data-testid={`${idPrefix}-typed-chip`} title="You typed this — we'll look for it in your days">
        <input type="checkbox" data-typed-interest={term} checked disabled={disabled} onChange={() => onInterests?.(removeTypedInterest(interests || "", term))} aria-label={`${term} (you typed this — untick to remove)`} />
        <span aria-hidden>✍️</span> {term}
      </label>)}
    </div>
    <button type="button" className="ghost small activity-more" data-testid={`${idPrefix}-show-all`} disabled={disabled} onClick={() => setAll(v => !v)} aria-expanded={all}>
      {all ? "Show fewer" : "Show all 25"}
    </button>
    {hint && <p className="muted small" data-testid={`${idPrefix}-selected`}>{selected.length + typed.length} selected · {hint}</p>}
    {suggestions.length > 0 && <p className="muted small activity-suggest" data-testid={`${idPrefix}-suggestions`}>Did you also want {suggestions.map((id, i) => { const a = ACTIVITIES.find(x => x.id === id); return a ? <button key={id} type="button" className="ghost small" disabled={disabled} onClick={() => toggle(id, true)}>{i ? ", " : ""}{a.emoji} {a.label}?</button> : null; })}</p>}
    {onInterests && <label className="wide">Interests<input data-testid={`${idPrefix}-interests`} placeholder="food, museums, hiking, photography…" value={interests || ""} disabled={disabled} onChange={e => interestDetect(e.target.value)} onKeyDown={e => { if (e.key !== "Enter" || e.nativeEvent.isComposing) return; e.preventDefault(); interestDetect(commitInterestOnEnter(e.currentTarget.value)); }} /></label>}
  </fieldset>;
}

export function formatActivities(ids: ActivityId[]) {
  return ids.map(id => {
    const a = ACTIVITIES.find(x => x.id === id);
    return a ? `${a.emoji} ${a.label}` : id;
  }).join(" · ");
}
