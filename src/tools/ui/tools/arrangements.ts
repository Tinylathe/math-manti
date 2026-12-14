import { formTool, R, ok, BI } from "../kit";
import { arrangement, factorial } from "../../math/combi";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "n", label: "n (éléments disponibles)", value: "10", width: "140px", pad: false }, { id: "p", label: "p (places)", value: "3", width: "140px", pad: false }, { id: "rep", label: "Avec répétition", type: "checkbox" }],
    run: f => { const n = BI(f, "n"), p = BI(f, "p"), rep = f.bool("rep"); const v = arrangement(n, p, rep); const t = v.toString(); const shown = t.length > 40 ? `${t.slice(0, 20)}…${t.slice(-6)}  (${t.length} chiffres)` : t;
      return ok([R(rep ? `nᵖ = ${n}^${p}` : `A(${n}, ${p})`, shown, "exact"), R("Formule", rep ? "nᵖ : p choix indépendants parmi n" : "n! / (n − p)! = n(n−1)…(n−p+1)"), ...(!rep && n <= 200n ? [R("Contrôle", `${n}! / ${n - p}! = ${factorial(n) / factorial(n - p) === v ? "même valeur ✔" : "écart ✘"}`)] : [])], [], { copy: `${rep ? "n^p" : "A(n,p)"} = ${t}` }); } });
}
