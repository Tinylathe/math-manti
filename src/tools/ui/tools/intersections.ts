import { formTool, R, ok, invalidErr } from "../kit";
import { parseV, lineLine2D, lineLine3D, lineSphere, circleCircle, linePlane, planePlane, threePlanes, vText, type V, type Inter } from "../../math/geom";
import { Q } from "../../math/rational";
const OPS: [string, string, string[]][] = [["l2", "Deux droites du plan", ["a", "u", "b", "w"]], ["l3", "Deux droites de l'espace", ["a", "u", "b", "w"]], ["ls", "Droite et cercle / sphère", ["a", "u", "c", "r"]], ["cc", "Deux cercles", ["c", "r", "c2", "r2"]], ["lp", "Droite et plan (n·X = h)", ["a", "u", "n", "h"]], ["pp", "Deux plans", ["n", "h", "n2", "h2"]], ["ppp", "Trois plans", ["n", "h", "n2", "h2", "n3", "h3"]]];
const FIELDS: Record<string, string> = { a: "Point A (de la droite)", u: "Direction u", b: "Point B (de la 2e droite)", w: "Direction w", c: "Centre", r: "Rayon (> 0)", c2: "Centre 2", r2: "Rayon 2", n: "Normal n (plan 1)", h: "h (plan 1 : n·X = h)", n2: "Normal n₂", h2: "h₂", n3: "Normal n₃", h3: "h₃" };
const DEF: Record<string, Record<string, string>> = {
  l2: { a: "0 ; 0", u: "1 ; 1", b: "0 ; 2", w: "1 ; -1" }, l3: { a: "0 ; 0 ; 0", u: "1 ; 1 ; 1", b: "1 ; 0 ; 0", w: "0 ; 1 ; 1" }, ls: { a: "0 ; 0", u: "1 ; 1", c: "0 ; 0", r: "2" }, cc: { c: "0 ; 0", r: "2", c2: "3 ; 0", r2: "2" },
  lp: { a: "0 ; 0 ; 0", u: "1 ; 1 ; 1", n: "1 ; 2 ; 3", h: "6" }, pp: { n: "1 ; 1 ; 0", h: "2", n2: "0 ; 1 ; 1", h2: "3" }, ppp: { n: "1 ; 0 ; 0", h: "1", n2: "0 ; 1 ; 0", h2: "2", n3: "0 ; 0 ; 1", h3: "3" } };
export function mount(root: HTMLElement) {
  const all = Object.keys(FIELDS);
  const t = formTool(root, { fields: [{ id: "op", label: "Intersection de", type: "select", options: OPS.map(o => [o[0], o[1]] as [string, string]) }, ...all.map(id => ({ id, label: FIELDS[id], value: "", width: "170px", pad: false }))],
    run: f => { const op = f.get("op"); const v = (id: string): V => parseV(f.get(id)); const q = (id: string) => { const x = Q.parse(f.get(id).trim()); if (!x) throw invalidErr(`${FIELDS[id]} : rationnel attendu.`); return x; }; let r: Inter;
      switch (op) { case "l2": r = lineLine2D(v("a"), v("u"), v("b"), v("w")); break; case "l3": r = lineLine3D(v("a"), v("u"), v("b"), v("w")); break; case "ls": { const rad = q("r"); r = lineSphere(v("a"), v("u"), v("c"), rad.mul(rad)); break; } case "cc": r = circleCircle(v("c"), q("r"), v("c2"), q("r2")); break;
        case "lp": r = linePlane(v("a"), v("u"), v("n"), q("h")); break; case "pp": r = planePlane(v("n"), q("h"), v("n2"), q("h2")); break; default: r = threePlanes([v("n"), v("n2"), v("n3")], [q("h"), q("h2"), q("h3")]); }
      const rows = [R("Configuration", ({ point: "un point", two: "deux points", tangent: "tangence (un point)", line: "une droite", none: "aucun point commun", parallel: "parallélisme", coincident: "objets confondus", skew: "droites non coplanaires", contained: "droite contenue dans le plan" } as Record<string, string>)[r.kind] ?? r.kind, "exact"), ...r.points.map((p, i) => R(r.points.length > 1 ? `Point ${i + 1}` : "Point commun", p, "exact"))];
      if (r.approx.length && r.exactPoints.length === 0) rows.push(...r.approx.map((p, i) => R(`Point ${i + 1} (valeurs approchées)`, `(${p.map(x => x.toPrecision(8)).join(" ; ")})`, "approx"))); if (r.line) rows.push(R("Droite d'intersection", `M = ${vText(r.line.point)} + t·${vText(r.line.dir)}, t ∈ ℝ`, "exact"));
      return ok(rows, r.note ? [r.note] : [], { copy: rows.map(x => `${x.label} : ${x.value}`).join("\n") }); } });
  const op = t.form.inputs.op as HTMLSelectElement; const sync = (reset: boolean) => { const need = new Set(OPS.find(o => o[0] === op.value)![2]); for (const id of all) { t.form.inputs[id].closest(".fld")!.toggleAttribute("hidden", !need.has(id)); if (reset && need.has(id)) t.form.set(id, DEF[op.value][id] ?? ""); } };
  op.addEventListener("change", () => sync(true)); sync(true);
}
