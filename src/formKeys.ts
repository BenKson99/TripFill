/**
 * v1.20.7: Enter inside the trip form must never start Generate by itself.
 * Browsers "implicitly submit" a <form> when Enter is pressed in a text, number or date field,
 * and closing a <select> with Enter can bubble the same way. Generate costs a run, so only a
 * click on (or Enter/Space on a focused) Generate button may start it.
 */
export type EnterTarget = { tagName?: string; type?: string | null };

/** True when this Enter keydown should be stopped so it cannot submit the form. */
export function blocksImplicitSubmit(key: string, target: EnterTarget | null | undefined): boolean {
  if (key !== "Enter" || !target) return false;
  const tag = (target.tagName || "").toUpperCase();
  if (tag === "TEXTAREA") return false; // new lines are fine
  if (tag === "BUTTON" || tag === "A") return false; // a focused button still works from the keyboard
  if (tag === "INPUT") {
    const t = (target.type || "text").toLowerCase();
    if (t === "submit" || t === "button" || t === "reset" || t === "image" || t === "checkbox" || t === "radio") return false;
    return true;
  }
  return tag === "SELECT";
}

/** Only the Generate button counts as a real submit. Older browsers without `submitter` fall through to allowed. */
export function isGenerateSubmit(submitter: { classList?: { contains(c: string): boolean } } | null | undefined): boolean {
  if (submitter === undefined) return true;
  if (submitter === null) return false;
  return !!submitter.classList?.contains("generate-btn");
}
