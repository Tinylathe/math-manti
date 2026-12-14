import { h, formTool, R, ok, BI, table, invalidErr } from "../kit";
import { makeBinom, pmf, pmfExact, probRange, binomStats } from "../../math/combi";
import { Q } from "../../math/rational";
import { barChart } from "../charts";
import { COLORS } from "../plot";
const frac = (q: Q) => { const t = q.toString(); return t.length > 60 ? `${t.slice(0, 28)}…/…${t.slice(-12)}` : t; };
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "n", label: "n (nombre d'épreuves)", value: "10", width: "150px", pad: false }, { id: "p", label: "p (probabilité de succès)", value: "1/4", width: "150px", pad: false },
    { id: "op", label: "Calcul", type: "select", options: [["eq", "P(X = k)"], ["le", "P(X ≤ k)"], ["lt", "P(X < k)"], ["ge", "P(X ≥ k)"], ["gt", "P(X > k)"], ["rg", "P(a ≤ X ≤ b)"]] }, { id: "k", label: "k (ou a)", value: "3", width: "110px", pad: false }, { id: "b", label: "b", value: "5", width: "110px", pad: false }],
    run: f => { const n = BI(f, "n"), p = Q.parse(f.get("p").trim()); if (!p) throw invalidErr("p doit être un rationnel (fraction ou décimal) dans [0 ; 1]."); const B = makeBinom(n, p); const k = Number(BI(f, "k")), op = f.get("op"); const N = B.n;
      let lo = k, hi = k, lab = `P(X = ${k})`; if (op === "le") { lo = 0; lab = `P(X ≤ ${k})`; } else if (op === "lt") { lo = 0; hi = k - 1; lab = `P(X < ${k})`; } else if (op === "ge") { hi = N; lab = `P(X ≥ ${k})`; } else if (op === "gt") { lo = k + 1; hi = N; lab = `P(X > ${k})`; } else if (op === "rg") { hi = Number(BI(f, "b")); lab = `P(${k} ≤ X ≤ ${hi})`; if (hi < k) throw invalidErr("Il faut a ≤ b."); }
      const r = probRange(B, lo, hi); const st = binomStats(B); const rows = [R("Loi", `X ~ B(${n}, ${p})`), R(lab, r.exact ? frac(r.exact) : "—", r.exact ? "exact" : "approx"), R(`${lab} ≈`, r.approx.toPrecision(10), "approx")];
      rows.push(R("Espérance E(X) = np", st.meanQ ? st.meanQ.toString() : st.mean.toPrecision(8), "exact"), R("Variance V(X) = np(1−p)", st.varQ ? st.varQ.toString() : st.variance.toPrecision(8), "exact"), R("Écart-type σ(X)", st.sd.toPrecision(8), "approx"));
      return ok(rows, B.exact ? [] : ["n > 600 : valeurs calculées en nombres flottants (précision d'environ 12 chiffres), sans fraction exacte."], { data: { B, lo, hi }, copy: rows.map(x => `${x.label} : ${x.value}`).join("\n") }); },
    after: (res, out) => { const { B, lo, hi } = (res as any).data; const N = B.n; const from = N <= 60 ? 0 : Math.max(0, Math.round(B.n * B.pf - 4 * Math.sqrt(Math.max(1, B.n * B.pf * (1 - B.pf))))), to = N <= 60 ? N : Math.min(N, from + 59);
      const ks = Array.from({ length: to - from + 1 }, (_, i) => from + i); const vals = ks.map(x => pmf(B, x)); const inR = ks.map(x => (x >= lo && x <= hi ? vals[ks.indexOf(x)] : 0)); void pmfExact;
      out.append(barChart(ks.map(String), [{ name: "P(X = k)", values: vals, color: COLORS[2] }, { name: "k sélectionnés", values: inR, color: COLORS[0] }].slice(0, 2), { aria: "Loi binomiale" }), h("p", { class: "small" }, N > 60 ? `Affichage de k de ${from} à ${to}.` : "Loi complète."),
        table(["k", "P(X = k)"], ks.slice(0, 40).map((x, i) => [x, vals[i].toPrecision(8)]), ks.length > 40 ? "40 premières valeurs." : undefined)); } });
}
