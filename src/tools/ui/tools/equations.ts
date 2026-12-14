import { formTool, R, ok, invalidErr } from "../kit";
import { solveEquation } from "../../math/algebra";
import { parse, toTextFull } from "../../math/expr";
export function mount(root: HTMLElement) {
  formTool(root, { expr: ["e"], fields: [{ id: "e", label: "Équation du 1er ou du 2d degré (une inconnue)", value: "2x^2 - 3x - 5 = 0" }, { id: "cx", label: "Chercher aussi les racines complexes", type: "checkbox" }],
    run: f => { const src = f.get("e"); if (!src.trim()) throw invalidErr("Saisissez une équation."); const r = solveEquation(src, f.bool("cx")); const v = r.variable;
      if (r.kind === "identity") return { status: "infinite_solutions", message: "Identité : tout réel est solution.", rows: [R("Forme normalisée", r.normalized)], warnings: [] };
      if (r.kind === "none") return { status: "no_solution", message: "Aucune solution (équation impossible).", rows: [R("Forme normalisée", r.normalized)], warnings: [] };
      const rows = [R("Lecture avec parenthèses complètes", src.split("=").map(x => toTextFull(parse(x))).join(" = "), "info"), R("Forme normalisée", r.normalized)]; if (r.delta) rows.push(R("Discriminant Δ", r.delta.toString(), "exact"));
      rows.push(...r.roots.map((x, i) => R(r.roots.length > 1 ? `${v}${i + 1}` : v, `${x.text}${x.exact ? "" : `  ≈ ${x.approx}`}`, x.exact ? "exact" : "approx", x.tex)));
      rows.push(R("Solutions réelles", String(r.realCount))); if (!r.roots.every(x => x.verified)) rows.push(R("Vérification", "échec")); else rows.push(R("Vérification", "chaque racine annule l'équation ✔"));
      return ok(rows, r.note ? [r.note] : [], { copy: `${src}\n${r.roots.map(x => x.text).join(" ; ")}` }); } });
}
