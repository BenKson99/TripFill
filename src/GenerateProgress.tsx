import { useSyncExternalStore } from "react";

export const GENERATE_STEPS = [
  "Checking the weather",
  "Finding fun places",
  "Packing your bags",
] as const;

export const GENERATE_STEP_MS = 2800;

/** Let the browser paint before the next synchronous chunk of work. */
export function yieldToPaint(): Promise<void> {
  return new Promise(resolve => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0)));
    } else {
      setTimeout(resolve, 0);
    }
  });
}

export function generateStepAt(elapsedMs: number, stepMs = GENERATE_STEP_MS): string {
  const i = Math.min(GENERATE_STEPS.length - 1, Math.max(0, Math.floor(Math.max(0, elapsedMs) / stepMs)));
  return GENERATE_STEPS[i];
}

type TimerId = ReturnType<typeof setInterval>;

/**
 * Drive generate-step labels one index at a time. A late tick must not jump to
 * the last label just because wall-clock time passed while the thread was busy.
 */
export function startGenerateStepTimer(
  onPaint: (step: string) => void,
  opts: {
    stepMs?: number;
    now?: () => number;
    interval?: (fn: () => void, ms: number) => TimerId;
    clear?: (id: TimerId) => void;
    flush?: (fn: () => void) => void;
  } = {},
): () => void {
  const stepMs = opts.stepMs ?? GENERATE_STEP_MS;
  const every = opts.interval ?? ((fn, ms) => setInterval(fn, ms));
  const stop = opts.clear ?? (id => clearInterval(id));
  const flush = opts.flush ?? (fn => fn());
  let i = 0;
  flush(() => onPaint(GENERATE_STEPS[0]));
  const id = every(() => {
    i = Math.min(i + 1, GENERATE_STEPS.length - 1);
    flush(() => onPaint(GENERATE_STEPS[i]));
  }, stepMs);
  return () => stop(id);
}

type Snapshot = { loading: boolean; step: string };

let snapshot: Snapshot = { loading: false, step: GENERATE_STEPS[0] };
const listeners = new Set<() => void>();
let timerStop: (() => void) | undefined;

function emit(next: Snapshot) {
  // Never hand useSyncExternalStore a new object for the same state: a store change during the
  // plan's startTransition render makes React redo the whole plan tree synchronously (a 400–500 ms task at 4x).
  if (next.loading === snapshot.loading && next.step === snapshot.step) return;
  snapshot = next;
  listeners.forEach(l => l());
}

export function getGenerateSnapshot(): Snapshot { return snapshot; }
export function subscribeGenerate(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** Paint the first label immediately (including a direct DOM write) and start the incrementing timer. */
export function beginGenerateProgress(): void {
  timerStop?.();
  emit({ loading: true, step: GENERATE_STEPS[0] });
  timerStop = startGenerateStepTimer(step => emit({ loading: true, step }));
}

export function endGenerateProgress(): void {
  timerStop?.();
  timerStop = undefined;
  emit({ loading: false, step: GENERATE_STEPS[0] });
}

export function useGenerateBusy(): Snapshot {
  return useSyncExternalStore(subscribeGenerate, getGenerateSnapshot, getGenerateSnapshot);
}

/** Cheap leaf: does not require App to re-render the plan tree. */
export function GenerateProgress() {
  const { loading, step } = useGenerateBusy();
  return <p className="generate-progress muted" data-testid="generate-progress" aria-live="polite" hidden={!loading}>{loading ? `${step}…` : ""}</p>;
}

export function GenerateButton({ online, invalid }: { online: boolean; invalid?: boolean }) {
  const { loading, step } = useGenerateBusy();
  const label = !online ? "Offline — connect to generate" : loading ? `${step}…` : "Make my trip plan ✨";
  return <button type="submit" className="generate-btn" data-offline={online ? undefined : "1"} disabled={loading || !online || !!invalid}>{label}</button>;
}
