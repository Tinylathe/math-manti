import { formTool, R, ok, BI, table } from "../kit";
import { bezout, checkDigits } from "../../math/arith";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "a", label: "a", pad: false, width: "180px" }, { id: "b", label: "b", pad: false, width: "180px" }],
    run: f => { const a = checkDigits(BI(f, "a")), b = checkDigits(BI(f, "b")); const z = bezout(a, b);
      const id = `${a}×(${z.u}) + ${b}×(${z.v}) = ${a * z.u + b * z.v}`;
      return ok([R("PGCD(a, b)", z.g.toString(), "exact"), R("u", z.u.toString(), "exact"), R("v", z.v.toString(), "exact"), R("Identité", id), R("Vérification", a * z.u + b * z.v === z.g ? "a·u + b·v = PGCD(a, b) ✔" : "échec")],
        [], { copy: `${id}\nPGCD = ${z.g}`, data: z }); },
    after: (res, out) => { const z = (res as any).data; out.append(table(["Reste rᵢ", "uᵢ", "vᵢ", "Quotient"], z.table.map((t: any) => [t.r, t.u, t.v, t.q ?? ""]), "Algorithme d'Euclide étendu (|a|, |b|) ; remontée : rᵢ = |a|·uᵢ + |b|·vᵢ")); } });
}
