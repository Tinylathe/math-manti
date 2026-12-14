// Small shared UI helpers (no storage): sliding pill of a segmented control, animated list reorder.
export const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function placePill(seg: HTMLElement, animate = true) {
  const on = seg.querySelector<HTMLElement>('[aria-pressed="true"],[aria-checked="true"]'), pill = seg.querySelector(".pill"); if (!on || !pill) return;
  if (!animate) seg.classList.add("no-anim");
  seg.style.setProperty("--x", on.offsetLeft + "px"); seg.style.setProperty("--w", on.offsetWidth + "px");
  if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => seg.classList.remove("no-anim")));
}
/** FLIP: animate the elements of `container` matching `sel` (each with data-id) from their old to their new position. */
export function flip(container: HTMLElement, sel: string, mutate: () => void) {
  const els = () => [...container.querySelectorAll<HTMLElement>(sel)];
  const before = new Map(els().map(el => [el.dataset.id, el.getBoundingClientRect().top]));
  mutate();
  if (reduceMotion()) return;
  for (const el of els()) { const t = before.get(el.dataset.id); if (t == null) continue; const dy = t - el.getBoundingClientRect().top; if (dy) el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,.7,.2,1)" }); }
}
