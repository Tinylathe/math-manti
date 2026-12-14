import { h, formTool, R, ok, table, invalidErr } from "../kit";
import { explicitTerms, recurrenceTerms, analyse, partialSum } from "../../math/seq";
import { findRoots, fmtNum, approx, type Fn1 } from "../../math/graphing";
import { parse } from "../../math/expr";
import { compile } from "../../math/numeric";
import { domainRow } from "../domainrow";
import { createPlot, COLORS, type Layer } from "../plot";
import { Q } from "../../math/rational";
export function mount(root: HTMLElement) {
  let plot: ReturnType<typeof createPlot> | null = null;
  const t = formTool(root, { expr: ["f"], fields: [
    { id: "mode", label: "Définition", type: "select", options: [["exp", "Explicite : uₙ = f(n)"], ["rec", "Récurrente : uₙ₊₁ = g(uₙ)"]] },
    { id: "f", label: "Formule (variable n)", value: "(2n + 1)/(n + 3)" }, { id: "u0", label: "Premier terme u₀ (récurrence)", value: "1", width: "170px", pad: false }, { id: "n0", label: "Rang initial", type: "number", value: "0", min: 0, step: 1, width: "110px" }, { id: "cnt", label: "Nombre de termes", type: "number", value: "20", min: 1, max: 500, step: 1, width: "110px" }],
    run: f => { const rec = f.get("mode") === "rec"; const src = f.get("f"); if (!src.trim()) throw invalidErr("Saisissez une formule."); const n0 = Number(f.get("n0")), cnt = Number(f.get("cnt"));
      const r = rec ? recurrenceTerms(src, f.get("u0"), n0, cnt) : null; const terms = r ? r.terms : explicitTerms(src, n0, cnt); const a = analyse(terms); const S = partialSum(terms);
      const rows = [R("Termes calculés", String(terms.length)), R("Sens de variation", a.monotone), R("Bornes observées", a.bounded), R("Limite (conjecture)", a.limit)];
      if (a.arithmetic) rows.push(R("Suite arithmétique (sur les termes calculés)", `raison r = ${a.arithmetic}`, "exact")); if (a.geometric) rows.push(R("Suite géométrique (sur les termes calculés)", `raison q = ${a.geometric}`, "exact"));
      rows.push(R(`Somme u${n0} + … + u${n0 + terms.length - 1}`, S.exact ? S.exact.toString() : approx(S.val), S.exact ? "exact" : "approx"));
      try { if (r) rows.push(domainRow(r.g, "g")); else { const Fn = compile(parse(src, { vars: ["n"] }), ["n"]); rows.push(domainRow(x => Fn([x]), "f")); } } catch { /* domain shown only when computable */ }
      if (r) { const fp = findRoots(x => r.g(x) - x, -1e3, 1e3, 4000); rows.push(R("Points fixes de g (solutions de g(x) = x)", fp.length ? fp.map(fmtNum).join(" ; ") : "aucun sur [−1000 ; 1000]", "approx")); }
      return ok(rows, a.note, { data: { terms, g: r?.g }, copy: terms.map(x => `u${x.n} = ${x.exact ?? fmtNum(x.val)}`).join("\n") }); },
    after: (res, out) => { const { terms, g } = (res as any).data as { terms: { n: number; exact: Q | null; val: number }[]; g?: Fn1 }; plot?.destroy();
      out.append(table(["n", "uₙ (exact)", "uₙ (≈)"], terms.slice(0, 200).map(x => [x.n, x.exact ? x.exact.toString().slice(0, 60) + (x.exact.toString().length > 60 ? "…" : "") : "—", fmtNum(x.val)]), terms.length > 200 ? "200 premiers termes affichés." : undefined));
      const fin = terms.filter(x => Number.isFinite(x.val)).slice(0, 60); if (!fin.length) return; const ys = fin.map(x => x.val);
      if (g) { const lo = Math.min(...ys, 0), hi = Math.max(...ys, 1), pad = (hi - lo || 1) * 0.15; const pts: [number, number][] = []; let u = terms[0].val; pts.push([u, 0]); for (let i = 1; i < Math.min(terms.length, 25); i++) { const v = terms[i].val; pts.push([u, v], [v, v]); u = v; }
        plot = createPlot({ view: { xmin: lo - pad, xmax: hi + pad, ymin: lo - pad, ymax: hi + pad }, equal: true, label: "Escalier de la suite récurrente", layers: (): Layer[] => [{ k: "fn", f: g, color: COLORS[0], name: "g" }, { k: "fn", f: (x: number) => x, color: COLORS[2], dash: true, name: "y=x" }, { k: "poly", pts, color: COLORS[1] }] }); out.append(h("p", { class: "small" }, "Escalier : courbe de g, droite y = x et chemin des premiers termes."), plot.el); }
      else { const n0 = fin[0].n, nN = fin[fin.length - 1].n, lo = Math.min(...ys), hi = Math.max(...ys), pad = (hi - lo || 1) * 0.2; plot = createPlot({ view: { xmin: n0 - 1, xmax: nN + 1, ymin: lo - pad, ymax: hi + pad }, label: "Termes de la suite", layers: (): Layer[] => fin.map(x => ({ k: "pt", x: x.n, y: x.val, color: COLORS[0] })) }); out.append(plot.el); } } });
  const mode = t.form.inputs.mode as HTMLSelectElement; const sync = () => { const rec = mode.value === "rec"; t.form.inputs.u0.closest(".fld")!.toggleAttribute("hidden", !rec); (t.form.inputs.f.closest(".fld")!.querySelector("label") as HTMLElement).textContent = rec ? "g(u) (variable u)" : "Formule (variable n)"; };
  mode.addEventListener("change", () => { t.form.set("f", mode.value === "rec" ? "u/2 + 1" : "(2n + 1)/(n + 3)"); sync(); }); sync();
}
