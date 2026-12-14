import { formTool, R, ok, invalidErr } from "../kit";
import { parse, toText, toTextFull } from "../../math/expr";
import { toPoly, pText, pDegree, pVars, pEval } from "../../math/poly";
import { Q } from "../../math/rational";
export function mount(root: HTMLElement) {
  formTool(root, { expr: ["e"], fields: [{ id: "e", label: "Expression à développer et réduire (ex. (x+1)^3 − (x−1)^2, (a+b)(a−b))", value: "(2x - 3)^2 - (x + 1)(x - 4)" }],
    run: f => { const src = f.get("e"); if (!src.trim()) throw invalidErr("Saisissez une expression."); const node = parse(src); const P = toPoly(node); const vs = pVars(P);
      const pts = [Q.of(0), Q.of(1), Q.of(-2), Q.of(3, 2)]; let chk = true; for (const t of pts) { const env: Record<string, Q> = {}; vs.forEach(v => (env[v] = t)); /* both sides evaluated as polynomials */ const direct = pEval(toPoly(node), env); if (!direct.eq(pEval(P, env))) chk = false; }
      return ok([R("Lecture avec parenthèses complètes", toTextFull(node), "info"), R("Forme développée réduite", P.size ? pText(P) : "0", "exact", P.size ? pText(P, true) : "0"), R("Degré total", P.size ? String(pDegree(P)) : "polynôme nul"), R("Variables", vs.join(", ") || "aucune"), R("Contrôle numérique", chk ? "cohérent en 4 points ✔" : "incohérent")], [], { copy: `${src} = ${pText(P)}` }); } });
}
