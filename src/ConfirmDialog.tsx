import { useEffect, useRef, type ReactNode } from "react";
import { tabbables, trapTarget } from "./SettingsMenu";

/** Kid-friendly wording for the Clear prompt (UK-canonical; render through T()). */
export const CLEAR_TRIP_TEXT = {
  title: "Start a new trip?",
  body: "This clears your plan, where you're going, your dates, your travellers and what you like to do. Your home city and settings stay.",
  cancel: "No, keep my plan",
  confirm: "Yes, start a new trip",
} as const;

/**
 * In-app yes/no prompt (never a native confirm(), which box/automated browsers can suppress).
 * Cancel is focused first, so a stray Enter keeps the plan. Escape or the backdrop also cancels;
 * Tab stays inside; focus returns to whatever opened it.
 */
export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel, onConfirm, onCancel, testId = "confirm-dialog" }: {
  open: boolean; title: string; children?: ReactNode; confirmLabel: string; cancelLabel: string;
  onConfirm: () => void; onCancel: () => void; testId?: string;
}) {
  const panel = useRef<HTMLDivElement>(null), cancelBtn = useRef<HTMLButtonElement>(null), opener = useRef<Element | null>(null);
  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    cancelBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onCancel(); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const target = trapTarget(tabbables(panel.current), document.activeElement, e.shiftKey);
      if (target) { e.preventDefault(); target.focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      const el = opener.current as HTMLElement | null;
      if (el && el.isConnected && typeof el.focus === "function") el.focus();
    };
  }, [open, onCancel]);
  if (!open) return null;
  return <>
    <div className="confirm-backdrop noprint" data-testid={`${testId}-backdrop`} onClick={onCancel} />
    <div ref={panel} className="confirm-dialog noprint" role="alertdialog" aria-modal="true" aria-labelledby={`${testId}-title`} aria-describedby={`${testId}-body`} data-testid={testId}>
      <h2 id={`${testId}-title`}>{title}</h2>
      <p id={`${testId}-body`}>{children}</p>
      <div className="confirm-actions">
        <button ref={cancelBtn} type="button" className="ghost" data-testid={`${testId}-cancel`} onClick={onCancel}>{cancelLabel}</button>
        <button type="button" data-testid={`${testId}-confirm`} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </div>
  </>;
}
