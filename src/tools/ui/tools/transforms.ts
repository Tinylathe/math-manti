import { formTool, R, ok, invalidErr } from "../kit";
import { parseV, translate, centralSym, homothety, axialSym, rotation, type P2 } from "../../math/geom";
import { parse } from "../../math/expr";
import { piMultiple, fracPi } from "../../math/trig";
import { Q } from "../../math/rational";
import { createPlot, COLORS } from "../plot";
import { bbox } from "../geo";
const p2 = (s: string, what: string): P2 => { const v = parseV(s); if (v.length !== 2) throw invalidErr(`${what} : deux coordonnées.`); return [v[0], v[1]]; };
const qq = (s: string, what: string) => { const x = Q.parse(s.trim()); if (!x) throw invalidErr(`${what} doit être un rationnel.`); return x; };
const T = (p: P2) => `(${p[0]} ; ${p[1]})`;
export function mount(root: HTMLElement) {
  let plot: ReturnType<typeof createPlot> | null = null;
  const t = formTool(root, { fields: [{ id: "op", label: "Transformation", type: "select", options: [["tr", "Translation de vecteur w"], ["cs", "Symétrie centrale de centre Ω"], ["as", "Symétrie axiale d'axe ax + by + c = 0"], ["ho", "Homothétie de centre Ω et de rapport k"], ["ro", "Rotation de centre Ω et d'angle θ"]] },
    { id: "pts", label: "Points à transformer (un par ligne, jusqu'à 8)", type: "textarea", rows: 3, value: "1 ; 1\n3 ; 1\n2 ; 3", pad: false }, { id: "w", label: "w (vecteur)", value: "2 ; -1", width: "130px", pad: false }, { id: "c", label: "Centre Ω", value: "0 ; 0", width: "130px", pad: false },
    { id: "k", label: "Rapport k", value: "2", width: "110px", pad: false }, { id: "abc", label: "a ; b ; c", value: "1 ; -1 ; 0", width: "130px", pad: false }, { id: "th", label: "Angle θ (multiple de π)", value: "pi/2", width: "150px", pad: false }],
    run: f => { const op = f.get("op"); const pts = f.get("pts").split("\n").map(x => x.trim()).filter(Boolean).map((x, i) => p2(x, `Point ${i + 1}`)); if (!pts.length) throw invalidErr("Saisissez au moins un point."); if (pts.length > 8) throw invalidErr("8 points au plus.");
      let img: P2[], approx: [number, number][] | null = null, note: string[] = [];
      if (op === "tr") { const w = p2(f.get("w"), "w"); img = pts.map(p => translate(p, w)); } else if (op === "cs") { const c = p2(f.get("c"), "Ω"); img = pts.map(p => centralSym(p, c)); }
      else if (op === "as") { const m = f.get("abc").split(/[;,]/).map(x => qq(x, "Un coefficient")); if (m.length !== 3) throw invalidErr("Trois coefficients a ; b ; c."); img = pts.map(p => axialSym(p, m[0], m[1], m[2])); }
      else if (op === "ho") { const c = p2(f.get("c"), "Ω"), k = qq(f.get("k"), "k"); if (k.isZero()) throw invalidErr("Le rapport doit être non nul."); img = pts.map(p => homothety(p, c, k)); }
      else { const c = p2(f.get("c"), "Ω"); const th = piMultiple(parse(f.get("th"))); if (!th) throw invalidErr("θ doit être un multiple rationnel de π."); const rs = pts.map(p => rotation(p, c, th)); if (rs.every(r => r.exact)) img = rs.map(r => r.exact!); else { img = []; approx = rs.map(r => r.approx); note = [`Rotation d'angle ${fracPi(th)} : valeurs approchées (cos et sin non rationnels).`]; } }
      const rows = pts.map((p, i) => R(`${T(p)} ↦`, img[i] ? T(img[i]) : `(${approx![i][0].toPrecision(8)} ; ${approx![i][1].toPrecision(8)})`, img[i] ? "exact" : "approx"));
      const P = pts.map(p => [p[0].toNumber(), p[1].toNumber()] as [number, number]), I = img.length ? img.map(p => [p[0].toNumber(), p[1].toNumber()] as [number, number]) : approx!; return ok(rows, note, { data: { P, I }, copy: rows.map(r => `${r.label} ${r.value}`).join("\n") }); },
    after: (res, out) => { const { P, I } = (res as any).data as { P: [number, number][]; I: [number, number][] }; plot?.destroy(); const cl = (a: [number, number][]) => (a.length > 2 ? [...a, a[0]] : a);
      plot = createPlot({ view: bbox([...P, ...I]), equal: true, trace: false, label: "Figure et image", layers: () => [{ k: "poly", pts: cl(P), color: COLORS[2] }, { k: "poly", pts: cl(I), color: COLORS[0], dash: true }, ...P.map((p, i) => ({ k: "pt" as const, x: p[0], y: p[1], color: COLORS[2], label: String(i + 1) })), ...I.map((p, i) => ({ k: "pt" as const, x: p[0], y: p[1], color: COLORS[0], label: `${i + 1}'` }))] }); out.append(plot.el); } });
  const op = t.form.inputs.op as HTMLSelectElement; const show: Record<string, string[]> = { tr: ["w"], cs: ["c"], as: ["abc"], ho: ["c", "k"], ro: ["c", "th"] }; const sync = () => { for (const id of ["w", "c", "k", "abc", "th"]) t.form.inputs[id].closest(".fld")!.toggleAttribute("hidden", !show[op.value].includes(id)); }; op.addEventListener("change", sync); sync();
}
