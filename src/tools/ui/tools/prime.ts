import { formTool, R, ok, BI } from "../kit";
import { primality, PRIME_LIMIT, factorize } from "../../math/arith";
import { fail } from "../../math/result";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "n", label: "Entier n (|n| < 3,3·10²⁴)", pad: false }],
    run: f => { const n = BI(f, "n"); const v = primality(n);
      switch (v.kind) {
        case "prime": return ok([R("Résultat", `${n} est premier.`, "exact"), R("Méthode", "Test de Miller–Rabin déterministe (bases 2 à 41), démontré correct pour n < 3 317 044 064 679 887 385 961 981.")]);
        case "composite": { let fac = ""; try { const r = factorize(n, 300000); if (r.complete) fac = [...r.factors].map(([p, k]) => (k > 1 ? `${p}^${k}` : `${p}`)).join(" × "); } catch { /* ignore */ }
          return ok([R("Résultat", `${n} est composé.`, "exact"), ...(v.witness ? [R("Diviseur trouvé", v.witness.toString())] : []), ...(fac ? [R("Décomposition", fac)] : [])]); }
        case "unit-or-zero": return ok([R("Résultat", `${n} n'est ni premier ni composé.`)]);
        case "negative": return ok([R("Résultat", `${n} est négatif : par convention, un nombre premier est un entier naturel ≥ 2.`)]);
        default: return fail("resource_limit", `Hors de la plage prise en charge (|n| < ${PRIME_LIMIT.toLocaleString("fr-FR")}) : primalité non établie.`); } } });
}
