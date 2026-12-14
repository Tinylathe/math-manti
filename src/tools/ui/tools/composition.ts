import { h, formTool, R, ok, invalidErr } from "../kit";
import { parse, toText, toTex } from "../../math/expr";
import { compile } from "../../math/numeric";
import { fmtNum, autoYRange } from "../../math/graphing";
import { compose, sameFn } from "../../math/composition";
import { domainRow } from "../domainrow";
import { createPlot, COLORS } from "../plot";
const MINUS = (t: string) => t.replace(/-/g, "−");
export function mount(root: HTMLElement) {
  let plot: ReturnType<typeof createPlot> | null = null;
  formTool(root, { expr: ["f", "g"], calcLabel: "Composer",
    fields: [{ id: "f", label: "Fonction f(x)", value: "x^2 + 1" }, { id: "g", label: "Fonction g(x)", value: "sqrt(x - 1)" },
      { id: "x0", label: "Valeur x₀ pour calculer (f∘g)(x₀) et (g∘f)(x₀) — facultatif", type: "text", value: "5" }],
    run: f => {
      if (!f.get("f").trim() || !f.get("g").trim()) throw invalidErr("Saisissez f et g.");
      const fn = parse(f.get("f"), { vars: ["x"] }), gn = parse(f.get("g"), { vars: ["x"] });
      const fg = compose(fn, gn), gf = compose(gn, fn), Ff = compile(fn, ["x"]), Gg = compile(gn, ["x"]);
      const rows = [R("f(x)", toText(fn), undefined, toTex(fn)), R("g(x)", toText(gn), undefined, toTex(gn)),
        R("(f∘g)(x) = f(g(x))", fg.text, "exact", fg.tex)];
      if (fg.expanded) rows.push(R("(f∘g)(x) développée", fg.expanded.text, "exact", fg.expanded.tex));
      rows.push(domainRow(fg.F, "f∘g"), R("(g∘f)(x) = g(f(x))", gf.text, "exact", gf.tex));
      if (gf.expanded) rows.push(R("(g∘f)(x) développée", gf.expanded.text, "exact", gf.expanded.tex));
      rows.push(domainRow(gf.F, "g∘f"), domainRow(x => Ff([x]), "f"), domainRow(x => Gg([x]), "g"));
      const same = sameFn(fg.F, gf.F);
      rows.push(R("Comparaison", same.equal ? `f∘g = g∘f (vérifié numériquement sur ${same.tested} points).` : same.tested ? `f∘g ≠ g∘f en général (par exemple en x = ${MINUS(fmtNum(same.diff!))}).` : "Aucun point commun de définition pour comparer."));
      const x0s = f.get("x0").trim();
      if (x0s) { const x0 = Number(x0s.replace(",", ".").replace("−", "-")); if (!Number.isFinite(x0)) throw invalidErr("x₀ doit être un nombre."); const v = (F: (x: number) => number) => { const y = F(x0); return Number.isFinite(y) ? MINUS(fmtNum(y)) : "non défini"; };
        rows.push(R(`En x₀ = ${MINUS(fmtNum(x0))}`, `g(x₀) = ${v(x => Gg([x]))} → (f∘g)(x₀) = ${v(fg.F)}\nf(x₀) = ${v(x => Ff([x]))} → (g∘f)(x₀) = ${v(gf.F)}`)); }
      return ok(rows, ["(f∘g)(x) n'existe que si x ∈ Dg et g(x) ∈ Df. Les domaines sont trouvés numériquement : vérifiez les bornes par le calcul.",
        "Substitution exacte ; la forme développée n'est donnée que si le résultat est un polynôme."], { data: { Ff: (x: number) => Ff([x]), Gg: (x: number) => Gg([x]), a: fg.F, b: gf.F } });
    },
    after: (res, out) => { const d = (res as any).data as Record<"Ff" | "Gg" | "a" | "b", (x: number) => number>; plot?.destroy();
      const fs = [d.Ff, d.Gg, d.a, d.b], [ymin, ymax] = autoYRange(fs, -6, 6);
      plot = createPlot({ view: { xmin: -6, xmax: 6, ymin, ymax }, equal: false, layers: () => [{ k: "fn", f: d.Ff, color: COLORS[0], name: "f" }, { k: "fn", f: d.Gg, color: COLORS[1], name: "g" }, { k: "fn", f: d.a, color: COLORS[2], name: "f∘g" }, { k: "fn", f: d.b, color: COLORS[3], dash: true, name: "g∘f" }] });
      out.append(h("h3", {}, "Courbes de f, g, f∘g et g∘f"), plot.el); } });
}
