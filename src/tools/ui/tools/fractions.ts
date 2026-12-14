import { formTool, R, ok, invalidErr } from "../kit";
import { parse, toTextFull } from "../../math/expr";
import { evalQ } from "../../math/numeric";
import { Q } from "../../math/rational";
export function mount(root: HTMLElement) {
  formTool(root, { expr: ["e"], fields: [{ id: "e", label: "Expression en fractions, décimaux et entiers (+ − × / ^ et parenthèses)", value: "3/4 + 5/6 - 1/12", placeholder: "3/4 + 5/6" }],
    run: f => { const src = f.get("e"); if (!src.trim()) throw invalidErr("Saisissez une expression."); const q: Q | null = evalQ(parse(src)); if (!q) throw invalidErr("Cette expression ne se ramène pas à un nombre rationnel.");
      const d = q.decimal(30); const ip = q.n / q.d; const rem = (q.n < 0n ? -q.n : q.n) % q.d; const mixed = !q.isInt() && (q.n < 0n ? -q.n : q.n) > q.d ? `${q.n < 0n ? "-" : ""}${(q.n < 0n ? -ip : ip)} ${rem}/${q.d}` : null;
      const rows = [R("Lecture avec parenthèses complètes", toTextFull(parse(src)), "info"), R("Fraction irréductible", q.toString(), "exact", q.isInt() ? q.n.toString() : `${q.n < 0n ? "-" : ""}\\frac{${q.n < 0n ? -q.n : q.n}}{${q.d}}`), R("Écriture décimale", d.exact ? d.text : `${d.text}(${d.period ?? ""})  — la partie entre parenthèses se répète`, d.exact ? "exact" : "approx")];
      if (mixed) rows.push(R("Nombre mixte", mixed)); rows.push(R("Pourcentage", `${(() => { const x = q.mul(Q.of(100)).decimal(12); return x.exact ? x.text : `${x.text}(${x.period ?? ""})`; })()} %`), R("Signe", q.sign() > 0 ? "positif" : q.sign() < 0 ? "négatif" : "nul"));
      return ok(rows, [], { copy: `${src} = ${q}` }); } });
}
