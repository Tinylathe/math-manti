import { formTool, R, ok, BI, table } from "../kit";
import { euclid, checkDigits } from "../../math/arith";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "a", label: "a", pad: false, width: "180px" }, { id: "b", label: "b", pad: false, width: "180px" }],
    run: f => { const a = checkDigits(BI(f, "a")), b = checkDigits(BI(f, "b")); const e = euclid(a, b);
      const steps = e.steps.map(s => `${s.a} = ${s.b} × ${s.q} + ${s.r}`);
      return ok([R("PGCD", e.g.toString(), "exact"), R("Nombre de divisions", String(e.steps.length)), ...(e.steps.length ? [R("Divisions successives", steps.join("\n"))] : [R("Remarque", "b = 0 : aucune division, PGCD(a, 0) = |a|.")])], a < 0n || b < 0n ? ["Les valeurs absolues |a| et |b| sont utilisées."] : [], { copy: `PGCD(${a}, ${b}) = ${e.g}\n${steps.join("\n")}`, data: e }); },
    after: (res, out) => { const e = (res as any).data; if (e.steps.length) out.append(table(["Dividende", "Diviseur", "Quotient", "Reste"], e.steps.map((s: any) => [s.a, s.b, s.q, s.r]))); } });
}
