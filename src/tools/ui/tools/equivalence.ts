import { formTool, R, ok, table } from "../kit";
import { parseLogic, equivalent, lFull, logicWarnings } from "../../math/discrete";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "a", visual: "logic", label: "Formule 1", value: "p ⇒ q" }, { id: "b", visual: "logic", label: "Formule 2", value: "¬p ∨ q" }],
    run: f => { const a = parseLogic(f.get("a")), b = parseLogic(f.get("b")); const e = equivalent(a, b);
      return ok([R("Formule 1 lue", lFull(a), "info"), R("Formule 2 lue", lFull(b), "info"), R("Conclusion", e.equivalent ? "Les deux formules sont équivalentes." : "Les deux formules ne sont pas équivalentes.", "exact"), R("Variables examinées", e.vars.join(", ") || "aucune"),
        ...(e.equivalent ? [] : [R("Contre-exemples", `${e.counter.length} ligne(s) de la table où elles diffèrent`)])], [...logicWarnings(f.get("a")), ...logicWarnings(f.get("b"))], { data: e }); },
    after: (res, out) => { const e = (res as any).data; if (!e.equivalent) out.append(table([...e.vars, "F1", "F2"], e.counter.slice(0, 32).map((c: any) => [...e.vars.map((v: string) => (c.env[v] ? "V" : "F")), c.a ? "V" : "F", c.b ? "V" : "F"]), e.counter.length > 32 ? "32 premiers contre-exemples." : "Contre-exemples")); } });
}
