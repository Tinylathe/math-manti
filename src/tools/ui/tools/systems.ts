import { formTool, R, ok, table, invalidErr } from "../kit";
import { parseSystemEquations, solveLinear } from "../../math/algebra";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "s", label: "Une équation par ligne (système linéaire, jusqu'à 12 inconnues)", type: "textarea", rows: 4, value: "2x + y - z = 3\nx - y + 2z = 1\n3x + 2y + z = 10" }],
    run: f => { const lines = f.get("s").split(/\n|;/); const { A, vars } = parseSystemEquations(lines); if (!vars.length) throw invalidErr("Aucune inconnue."); const r = solveLinear(A, vars);
      const eqs = `Système ${A.length}×${vars.length} en ${vars.join(", ")}`;
      if (r.status === "none") return { status: "no_solution", message: "Système incompatible : aucune solution.", rows: [R("Système", eqs), R("Rang", String(r.rank))], warnings: [], data: r } as any;
      if (r.status === "unique") return ok([R("Système", eqs), ...vars.map((v, i) => R(v, r.solution![i].toString(), "exact")), R("Vérification", "chaque équation est vérifiée ✔")], [], { data: r, copy: vars.map((v, i) => `${v} = ${r.solution![i]}`).join(", ") });
      return { status: "infinite_solutions", message: "Une infinité de solutions.", rows: [R("Système", eqs), R("Rang", `${r.rank} (inconnues : ${vars.length})`), ...(r.param ?? []).map(p => R(p.var, p.expr, "exact"))], warnings: ["Les inconnues libres peuvent prendre n'importe quelle valeur réelle."], data: r } as any; },
    after: (res, out) => { const r: any = (res as any).data; if (r?.rref) out.append(table([...r.vars, "second membre"], r.rref.map((row: any[]) => row.map(String)), "Forme échelonnée réduite (Gauss–Jordan)")); } });
}
