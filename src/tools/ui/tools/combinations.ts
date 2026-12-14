import { formTool, R, ok, BI } from "../kit";
import { combination, binom } from "../../math/combi";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "n", label: "n", value: "20", width: "140px", pad: false }, { id: "k", label: "k", value: "5", width: "140px", pad: false }, { id: "rep", label: "Avec répétition", type: "checkbox" }],
    run: f => { const n = BI(f, "n"), k = BI(f, "k"), rep = f.bool("rep"); const v = combination(n, k, rep); const t = v.toString(); const shown = t.length > 40 ? `${t.slice(0, 20)}…${t.slice(-6)}  (${t.length} chiffres)` : t;
      const rows = [R(rep ? `Γ(${n}, ${k}) = C(${n + k - 1n}, ${k})` : `C(${n}, ${k})`, shown, "exact"), R("Formule", rep ? "C(n + k − 1, k)" : "n! / (k! (n − k)!)")];
      if (!rep && n <= 100000n) { rows.push(R("Symétrie C(n, k) = C(n, n−k)", binom(n, n - k) === v ? "vérifiée ✔" : "✘")); if (n >= 1n && k >= 1n) rows.push(R("Relation de Pascal C(n−1, k−1) + C(n−1, k)", binom(n - 1n, k - 1n) + binom(n - 1n, k) === v ? "= C(n, k) ✔" : "✘")); }
      return ok(rows, [], { copy: `C(${n},${k}) = ${t}` }); } });
}
