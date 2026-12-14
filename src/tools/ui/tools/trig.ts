import { formTool, R, ok, ok as ok0, invalidErr } from "../kit";
import { solveTrigEquation, piMultiple, degToPi, fracPi } from "../../math/trig";
import { parse } from "../../math/expr";
import { Q } from "../../math/rational";
import { FORMULAS, E } from "../../math/trigformulas";
import { humanTex } from "../../math/humantex";
export function mount(root: HTMLElement) {
  const ang = (src: string, unit: string, name: string): Q => { const n = parse(src); if (unit === "deg") { const v = Q.parse(src.replace(/°/g, "").replace(/−/g, "-").trim()); if (!v) throw invalidErr(`${name} : entrez un nombre de degrés (ex. 30).`); return degToPi(v); } const c = piMultiple(n); if (c === null) throw invalidErr(`${name} doit être un multiple rationnel de π (ex. pi/3, 2pi/5).`); return c; };
  const MODES: [string, string][] = [["eq", "Résoudre une équation trigonométrique"], ["add", "Formules d'addition et de soustraction"], ["dup", "Formules de duplication"], ["lin", "Linéarisation (cos², sin², cos³, sin³)"], ["prod", "Transformations produit ↔ somme"]];
  let tool: ReturnType<typeof formTool>;
  tool = formTool(root, { fields: [{ id: "mode", label: "Fonction", type: "select", options: MODES, value: "eq" }, { id: "a", label: "Angle a (multiple de π)", value: "pi/3", pad: false, width: "170px" }, { id: "b", label: "Angle b (multiple de π)", value: "pi/4", pad: false, width: "170px" }, { id: "e", label: "Équation sin(u) = a, cos(u) = a ou tan(u) = a, avec u = p·x + q", value: "cos(2x - pi/3) = 1/2" }, { id: "u", label: "Unité", type: "select", options: [["rad", "Radians"], ["deg", "Degrés"]], width: "150px" }],
    run: f => { const mode = f.get("mode");
      if (mode !== "eq") { const a = ang(f.get("a"), f.get("u"), "a"), fs = FORMULAS[mode], needB = fs.some(x => x.needB), b = needB ? ang(f.get("b"), f.get("u"), "b") : Q.ZERO; const T = (s: string) => humanTex(s) ?? s;
        const rows = [R("Angles", `a = ${fracPi(a)}${needB ? `, b = ${fracPi(b)}` : ""}`, "info", `a=${fracPi(a, true)}${needB ? `,\ b=${fracPi(b, true)}` : ""}`)]; let allOk = true;
        for (const fm of fs) { const l = fm.lhs(a, b), r = fm.rhs(a, b), ok = Math.abs(l.x - r.x) < 1e-9; allOk &&= ok; const lt = l.text(), rt = r.text();
          const ex = lt && rt ? `${lt} = ${rt}  (valeur exacte)` : rt || lt ? `${l.x.toFixed(6).replace(".", ",")} = ${rt ?? lt}  (valeur exacte donnée par la formule : un des membres porte sur un angle non remarquable)` : `${l.x.toFixed(6).replace(".", ",")} ≈ ${r.x.toFixed(6).replace(".", ",")}  (valeurs non exactes : contrôle numérique)`;
          rows.push(R(fm.name, ex, lt || rt ? "exact" : "approx", `${fm.tex}\\ :\\ ${l.tex() ?? r.tex() ?? l.x.toFixed(6)}=${r.tex() ?? l.tex() ?? r.x.toFixed(6)}`)); void T; }
        return ok0(rows, [allOk ? "Les deux membres de chaque formule coïncident pour ces valeurs." : "Écart numérique : vérifiez les angles saisis.", "Les valeurs exactes sont données pour les angles de la forme kπ/12 qui se ramènent aux angles remarquables (π/6, π/4, π/3…)."]); }
      const src = f.get("e"); if (!src.trim()) throw invalidErr("Saisissez une équation."); const r = solveTrigEquation(src, f.get("u") as "rad" | "deg");
      const rows = r.lines.map(l => R(l.label, l.text, "exact", l.tex)); const bad = r.checks.filter(c => !c.ok).length; rows.push(R("Vérification numérique", r.checks.length ? (bad ? `${bad} contrôle(s) en échec sur ${r.checks.length}` : `${r.checks.length} solutions testées ✔`) : "—"));
      return ok(rows, r.note ? [r.note] : [], { copy: `${src}\n${r.lines.map(l => `${l.label} ${l.text}`).join("\n")}` }); } });
  const mode = tool.form.inputs.mode as HTMLSelectElement, sync = () => { const m = mode.value, show = (id: string, on: boolean) => tool.form.inputs[id].closest(".fld")!.toggleAttribute("hidden", !on); show("e", m === "eq"); show("a", m !== "eq"); show("b", m === "add" || m === "prod"); };
  mode.addEventListener("change", () => { sync(); tool.form.set("a", "pi/3"); tool.form.set("b", "pi/4"); if (mode.value !== "eq") tool.calc(); }); sync(); void E;
}
