import { h, tex } from "../kit";
import { copyText } from "../../../scripts/copy";
export async function mount(root: HTMLElement) {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
  const status = h("p", { class: "small", role: "status", "aria-live": "polite" }, "Chargement de l'éditeur…"); root.append(status);
  const { MathfieldElement } = await import("mathlive");
  MathfieldElement.fontsDirectory = `${base}tools-assets/mathlive/fonts`; MathfieldElement.soundsDirectory = null; MathfieldElement.locale = "fr";
  const mf = new MathfieldElement(); mf.setAttribute("aria-label", "Éditeur de formule"); mf.classList.add("mf"); mf.mathVirtualKeyboardPolicy = "auto";
  const latexOut = h("pre", { class: "latex-out", tabindex: 0, "aria-label": "Code LaTeX" }); const ascii = h("pre", { class: "latex-out", tabindex: 0, "aria-label": "Écriture linéaire" }); const prev = h("div", { class: "latex-prev", "aria-label": "Aperçu rendu" }); const msg = h("span", { class: "small", role: "status", "aria-live": "polite" });
  const refresh = () => { const l = mf.getValue("latex"); latexOut.textContent = l; ascii.textContent = mf.getValue("ascii-math"); void tex(prev, l || "\\ ", true); };
  mf.addEventListener("input", refresh);
  const btn = (label: string, fn: () => void) => h("button", { type: "button", class: "btn quiet", onclick: fn }, label);
  status.remove();
  root.append(h("div", { class: "fld" }, h("label", {}, "Formule (le clavier virtuel s'ouvre au toucher du champ)"), mf),
    h("div", { class: "row-actions" }, btn("Copier le LaTeX", () => copyText(mf.getValue("latex"), msg, "LaTeX copié")), btn("Copier l'écriture linéaire", () => copyText(mf.getValue("ascii-math"), msg, "Écriture copiée")), btn("Effacer", () => { mf.setValue(""); refresh(); mf.focus(); }), btn("Clavier", () => { (window as any).mathVirtualKeyboard?.show(); }), msg),
    h("h3", {}, "Aperçu"), prev, h("h3", {}, "LaTeX"), latexOut, h("h3", {}, "Écriture linéaire"), ascii);
  mf.setValue("\\frac{a+b}{2}\\ge\\sqrt{ab}"); refresh();
}
