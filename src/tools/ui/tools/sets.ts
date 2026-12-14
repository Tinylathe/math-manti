import { h, formTool, R, ok } from "../kit";
import { parseElements, sunion, sinter, sdiff, ssym, subset, cartesian, parseIntervals, ivUnion, ivInter, ivDiff, ivComplement, ivSym, ivEqual, ivSubset, ivContains, ivText } from "../../math/discrete";
import { Q } from "../../math/rational";
import { parseIneq, ineqText, absForm, absText } from "../../math/intervals";
import { numberLine } from "../numberline";
import { invalid, limit } from "../../math/result";
const set = (xs: string[]) => (xs.length ? `{${xs.join(" ; ")}}` : "∅");
export function mount(root: HTMLElement) {
  const t = formTool(root, { fields: [
    { id: "mode", label: "Type d'ensembles", type: "select", options: [["fin", "Ensembles finis (listes d'éléments)"], ["iv", "Intervalles de ℝ (réunions)"], ["ineq", "Intervalle ↔ inégalité ↔ |x − c|"]] },
    { id: "a", visual: false, label: "A", value: "1 ; 2 ; 3 ; 4" }, { id: "b", visual: false, label: "B", value: "3 ; 4 ; 5" }, { id: "x", label: "Test d'appartenance d'un nombre x (intervalles, facultatif)", value: "", pad: false }],
    run: f => {
      if (f.get("mode") === "fin") { const A = parseElements(f.get("a")), B = parseElements(f.get("b"));
        const rows = [R("A", set(A)), R("B", set(B)), R("Cardinaux", `|A| = ${A.length} ; |B| = ${B.length}`), R("A ∪ B", set(sunion(A, B)), "exact"), R("A ∩ B", set(sinter(A, B)), "exact"), R("A ∖ B", set(sdiff(A, B)), "exact"), R("B ∖ A", set(sdiff(B, A)), "exact"), R("A △ B", set(ssym(A, B)), "exact"),
          R("A ⊂ B ?", subset(A, B) ? "oui" : "non"), R("B ⊂ A ?", subset(B, A) ? "oui" : "non"), R("A = B ?", subset(A, B) && subset(B, A) ? "oui" : "non"), R("A et B disjoints ?", sinter(A, B).length ? "non" : "oui"),
          R("|A ∪ B| = |A| + |B| − |A ∩ B|", `${sunion(A, B).length} = ${A.length} + ${B.length} − ${sinter(A, B).length}`)];
        if (A.length * B.length <= 2000) rows.push(R(`A × B (${A.length * B.length} couples)`, A.length * B.length <= 60 ? cartesian(A, B).join("  ") : `${A.length * B.length} couples (liste non affichée)`));
        if (A.length <= 10) rows.push(R("Parties de A", `2^${A.length} = ${2 ** A.length}`)); if (A.length <= 4) { const ps: string[] = []; for (let m = 0; m < 1 << A.length; m++) ps.push(set(A.filter((_, i) => m & (1 << i)))); rows.push(R("Liste des parties de A", ps.join("  "))); }
        return ok(rows); }
      if (f.get("mode") === "ineq") { const src = f.get("a").trim(), isIneq = /[x<>≤≥=]/.test(src.replace(/∞/g, "")) && /x/.test(src), A = isIneq ? parseIneq(src) : parseIntervals(src), rows: any[] = [];
        rows.push(R(isIneq ? "Inégalité lue" : "Intervalle lu", isIneq ? src : ivText(A), "info"), R("Intervalle", ivText(A), "exact"), R("Inégalités sur x", ineqText(A), "exact"));
        const af = A.length === 1 ? absForm(A[0]) : null; if (af) rows.push(R("Valeur absolue", absText(af.c, af.r, af.strict), "exact"), R("Distance", `x est à une distance ${af.strict ? "strictement inférieure à" : "inférieure ou égale à"} ${af.r} de ${af.c}.`, "info"));
        else if (A.length === 1 && A[0].lo.v && A[0].hi.v && !A[0].lo.v.eq(A[0].hi.v)) rows.push(R("Valeur absolue", "Un intervalle semi-ouvert ne s'écrit pas |x − c| ⋈ r.", "info"));
        return ok(rows, ["Exemples : 1 < x ≤ 5 ; x ≥ 2 ou x < -1 ; |x − 3| ≤ 2 ; ]1 ; 5[ ∪ {7}."], { data: { lines: [{ name: "A", ivs: A }] } }); }
      const A = parseIntervals(f.get("a")), B = parseIntervals(f.get("b"));
      const rows = [R("A", ivText(A)), R("B", ivText(B)), R("A ∪ B", ivText(ivUnion(A, B)), "exact"), R("A ∩ B", ivText(ivInter(A, B)), "exact"), R("A ∖ B", ivText(ivDiff(A, B)), "exact"), R("B ∖ A", ivText(ivDiff(B, A)), "exact"), R("A △ B", ivText(ivSym(A, B)), "exact"), R("Complémentaire de A dans ℝ", ivText(ivComplement(A)), "exact"), R("Complémentaire de B dans ℝ", ivText(ivComplement(B)), "exact"),
        R("A ⊂ B ?", ivSubset(A, B) ? "oui" : "non"), R("B ⊂ A ?", ivSubset(B, A) ? "oui" : "non"), R("A = B ?", ivEqual(A, B) ? "oui" : "non")];
      const xs = f.get("x").trim(); if (xs) { const q = Q.parse(xs); if (!q) throw invalid("x doit être un nombre rationnel (entier, fraction ou décimal)."); rows.push(R(`${xs} ∈ A ?`, ivContains(A, q) ? "oui" : "non"), R(`${xs} ∈ B ?`, ivContains(B, q) ? "oui" : "non")); }
      return ok(rows, ["Les bornes sont des rationnels ; utilisez ∞ ou -∞ pour les bornes infinies."], { data: { lines: [{ name: "A", ivs: A }, { name: "B", ivs: B }] } }); },
    after: (res, out) => { const d = (res as any).data; if (d?.lines) numberLine(d.lines, out); } });
  const mode = t.form.inputs.mode as HTMLSelectElement; const sync = () => { const iv = mode.value !== "fin"; t.form.inputs.b.closest(".fld")!.toggleAttribute("hidden", mode.value === "ineq"); (t.form.inputs.a as HTMLInputElement).placeholder = iv ? "[1 ; 5[ ∪ {7}" : "1 ; 2 ; 3"; t.form.inputs.x.closest(".fld")!.toggleAttribute("hidden", mode.value !== "iv"); };
  mode.addEventListener("change", () => { const iv = mode.value !== "fin"; t.form.set("a", mode.value === "ineq" ? "1 < x ≤ 5" : iv ? "[1 ; 5[ ∪ {7}" : "1 ; 2 ; 3 ; 4"); t.form.set("b", iv ? "]3 ; +∞[" : "3 ; 4 ; 5"); sync(); }); sync();
}
