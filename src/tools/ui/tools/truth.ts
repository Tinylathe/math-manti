import { formTool, R, ok, table } from "../kit";
import { parseLogic, truthTable, lText, lFull, logicWarnings } from "../../math/discrete";
const ex = "(p ⇒ q) ⇔ (¬q ⇒ ¬p)";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "f", visual: "logic", label: "Formule (¬ ∧ ∨ ⊕ ⇒ ⇔, variables p, q, r…, constantes 0/1 ou V/F)", value: ex, placeholder: ex }], live: false,
    run: f => { const n = parseLogic(f.get("f")); const t = truthTable(n); void lText;
      return ok([R("Lecture avec parenthèses complètes", lFull(n), "info"), R("Nature", t.kind === "tautologie" ? "Tautologie (toujours vraie)" : t.kind === "contradiction" ? "Contradiction (toujours fausse)" : "Contingente (ni tautologie ni contradiction)", "exact"), R("Variables", t.vars.join(", ") || "aucune"), R("Lignes vraies", `${t.ones} sur ${t.rows.length}`)], logicWarnings(f.get("f")), { data: t, copy: `${lFull(n)} : ${t.kind}` }); },
    after: (res, out) => { const t = (res as any).data; const head = [...t.vars, ...t.cols]; out.append(table(head, t.rows.map((r: any) => [...r.vals, ...r.out].map((b: boolean) => (b ? "V" : "F"))), "V = vrai, F = faux ; la dernière colonne est la formule entière.")); } });
}
