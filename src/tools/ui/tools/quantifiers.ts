import { formTool, R, ok } from "../kit";
import { humanTex } from "../../math/humantex";
import { parseBody, negation, texOf, texQ, type Q } from "../../math/quant";
import { invalid } from "../../math/result";
type Pre = { qs: [string, string, string][]; body: string };
const PRESETS: Record<string, Pre> = {
  a: { qs: [["∀", "x", "ℝ"]], body: "x² ≥ 0" },
  b: { qs: [["∀", "x", "ℝ"], ["∃", "y", "ℝ"]], body: "x + y = 0" },
  c: { qs: [["∀", "x", "ℝ"]], body: "x > 1 ⇒ x² > 1" },
  d: { qs: [["∃", "x", "ℝ"]], body: "x > 0 ∧ x² < 1" },
  e: { qs: [["∀", "x", "ℝ"]], body: "0 ≤ x ≤ 1 ⇒ x² ≤ x" },
  f: { qs: [["∀", "ε", "ℝ+*"], ["∃", "N", "ℕ"], ["∀", "n", "ℕ"]], body: "n ≥ N ⇒ |u_n − l| < ε" },
};
const QOPT: [string, string][] = [["", "(aucun)"], ["∀", "∀ pour tout"], ["∃", "∃ il existe"]];
export function mount(root: HTMLElement) {
  const fields: any[] = [{ id: "pre", label: "Exemple", type: "select", options: [["a", "∀x ∈ ℝ, x² ≥ 0"], ["b", "∀x ∃y : x + y = 0 (quantificateurs imbriqués)"], ["c", "Implication : x > 1 ⇒ x² > 1"], ["d", "∃x : x > 0 ∧ x² < 1"], ["e", "Encadrement : 0 ≤ x ≤ 1 ⇒ x² ≤ x"], ["f", "Définition de limite d'une suite (2ème Bac)"]], value: "a" }];
  for (let k = 1; k <= 3; k++) fields.push({ id: `q${k}`, label: `Quantificateur ${k}`, type: "select", options: QOPT, value: PRESETS.a.qs[k - 1]?.[0] ?? "" }, { id: `v${k}`, label: `Variable ${k}`, visual: false, pad: false, value: PRESETS.a.qs[k - 1]?.[1] ?? "" }, { id: `d${k}`, label: `Ensemble ${k} (ex. ℝ, ℕ, ℝ+*)`, visual: false, pad: false, value: PRESETS.a.qs[k - 1]?.[2] ?? "" });
  fields.push({ id: "body", label: "Proposition (relations =, ≠, <, >, ≤, ≥, ∈, ∉ ; connecteurs ¬ ∧ ∨ ⇒ ⇔ et parenthèses)", visual: false, value: PRESETS.a.body });
  const t = formTool(root, { fields, run: f => {
    const qs: Q[] = []; for (let k = 1; k <= 3; k++) { const q = f.get(`q${k}`) as "" | "∀" | "∃", v = f.get(`v${k}`).trim(); if (!q) { if (v) throw invalid(`Choisissez un quantificateur pour la variable ${v}.`); continue; }
      if (!v) throw invalid(`Quantificateur ${k} : indiquez la variable.`); if (!/^[A-Za-zα-ωΑ-Ω][\wα-ω]*$/.test(v)) throw invalid(`« ${v} » n'est pas un nom de variable valide.`); qs.push({ q, v, dom: f.get(`d${k}`).trim() }); }
    const body = parseBody(f.get("body")), r = negation(qs, body), side = (s: string) => humanTex(s.replace(/²/g, "^2").replace(/³/g, "^3")) ?? s;
    const T = (x: Q[], b: any) => (x.length ? texQ(x) + ",\\ " : "") + texOf(b, side), flip = (q: Q): Q => ({ ...q, q: q.q === "∀" ? "∃" : "∀" });
    const rows = [R("Proposition P", r.statement, "info", T(qs, body))];
    rows.push(R("Négation, étape 0", `non(P) : ¬(${r.statement})`, "info", `\\neg\\left(${T(qs, body)}\\right)`));
    r.flips.forEach((s, k) => rows.push(R(`Étape ${k + 1} : on change le quantificateur ${qs[k].q} ${qs[k].v}`, s, "info", `${texQ(qs.slice(0, k + 1).map(flip))},\\ \\neg\\left(${T(qs.slice(k + 1), body)}\\right)`)));
    rows.push(R(`Étape ${qs.length + 1} : on nie la proposition`, r.laws.join(" "), "info"));
    rows.push(R("non(P)", r.result, "exact", T(qs.map(flip), r.nbody)));
    const notes = ["Règles : ¬(∀x P) ≡ ∃x ¬P ; ¬(∃x P) ≡ ∀x ¬P ; l'ensemble auquel appartient la variable ne change pas."];
    if (body.t === "imp") notes.push("Pour une implication, P ⇒ Q est fausse seulement quand P est vraie et Q fausse : sa négation est P ∧ ¬Q (jamais une implication).");
    return ok(rows, notes);
  } });
  const sel = t.form.inputs.pre as HTMLSelectElement;
  sel.addEventListener("change", () => { const p = PRESETS[sel.value]; for (let k = 1; k <= 3; k++) { const q = p.qs[k - 1]; t.form.set(`q${k}`, q?.[0] ?? ""); t.form.set(`v${k}`, q?.[1] ?? ""); t.form.set(`d${k}`, q?.[2] ?? ""); } t.form.set("body", p.body); t.calc(); });
}
