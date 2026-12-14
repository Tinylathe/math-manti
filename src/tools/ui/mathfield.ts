// Visual formula input (MathLive) for the expression fields. The plain text input stays the source of truth for the tools:
// every edit of the visual field is converted to the text syntax and written to it. Without MathLive (load failure) the text input remains.
import { h } from "./kit";
import { latexToText, type LatexMode } from "../math/latex";
let ml: Promise<any> | null = null;
export function loadMathlive(): Promise<any> {
  return (ml ??= import("mathlive").then(m => { const base = import.meta.env.BASE_URL.replace(/\/?$/, "/"); const M = m.MathfieldElement; M.fontsDirectory = `${base}tools-assets/mathlive/fonts`; M.soundsDirectory = null; M.locale = "fr"; return m; }));
}
export interface Visual { set(v: string): void }
export function attachVisual(text: HTMLInputElement, mode: LatexMode, row: HTMLElement, label: string, onEnter: () => void, kbdBtn: HTMLElement | null, opts: { sigma?: boolean } = {}): Visual {
  let mf: any = null, silent = false, visual = false, last = ""; const holder = row.querySelector(".fr") as HTMLElement;
  const toggle = h("button", { type: "button", class: "btn sm quiet kbd", title: "Basculer entre saisie en formule et saisie en texte", "aria-pressed": "false" }, "Aa");
  const fromText = (v: string) => { if (!mf) return; silent = true; try { mode === "expr" ? mf.setValue(v, { format: "ascii-math" }) : mf.setValue(v); last = mf.getValue("latex"); } catch { /* keep */ } silent = false; };
  const show = (v: boolean) => { visual = v; if (mf) mf.hidden = !v; text.hidden = v; if (kbdBtn) kbdBtn.hidden = v; toggle.setAttribute("aria-pressed", String(!v)); toggle.textContent = v ? "Aa" : "ƒ"; toggle.title = v ? "Passer en saisie texte" : "Passer en saisie formule"; };
  loadMathlive().then(m => {
    mf = new m.MathfieldElement(); mf.classList.add("mf", "mf-field"); mf.setAttribute("aria-label", label); mf.mathVirtualKeyboardPolicy = "auto"; mf.smartFence = true;
    holder.insertBefore(mf, text); fromText(text.value);
    mf.addEventListener("input", () => { if (silent || mf.getValue("latex") === last) return; last = mf.getValue("latex"); try { text.value = latexToText(mf.getValue("latex"), mode); } catch { return; } text.dispatchEvent(new Event("input", { bubbles: true })); });
    mf.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); onEnter(); } });
    text.addEventListener("input", () => { if (!visual) return; });
    show(true);
  }).catch(e => { if ((globalThis as any).__TOOLS_DEBUG__) console.error("[outils] éditeur visuel indisponible", e); });
  toggle.addEventListener("click", () => { if (!mf) return; if (visual) { show(false); text.focus(); } else { fromText(text.value); show(true); mf.focus(); } });
  if (opts.sigma) { const sg = h("button", { type: "button", class: "btn sm quiet kbd", "aria-label": "Insérer une somme Σ", title: "Insérer une somme Σ (indice k de 1 à 10)" }, "Σ");
    sg.addEventListener("click", () => { if (visual && mf) { mf.insert("\\sum_{k=1}^{10}#?", { selectionMode: "placeholder", format: "latex" }); mf.focus(); }
      else { const a = text.selectionStart ?? text.value.length; text.setRangeText("sum(k^2; k; 1; 10)", a, text.selectionEnd ?? a, "end"); text.dispatchEvent(new Event("input", { bubbles: true })); text.focus(); } });
    holder.append(sg); }
  holder.append(toggle);
  return { set: v => { fromText(v); } };
}
