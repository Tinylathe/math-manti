import { formTool, R, ok, invalidErr } from "../kit";
import { parseV, barycenter, vText, type V } from "../../math/geom";
import { Q } from "../../math/rational";
import { createPlot, COLORS } from "../plot";
import { bbox } from "../geo";
export function mount(root: HTMLElement) {
  let plot: ReturnType<typeof createPlot> | null = null;
  formTool(root, { fields: [{ id: "p", label: "Points pondérés, un par ligne : « coordonnées : coefficient » (jusqu'à 10, plan ou espace)", type: "textarea", rows: 4, value: "0 ; 0 : 1\n6 ; 0 : 2\n0 ; 3 : 3", pad: false }],
    run: f => { const lines = f.get("p").split("\n").map(x => x.trim()).filter(Boolean); if (lines.length < 2) throw invalidErr("Au moins deux points pondérés."); if (lines.length > 10) throw invalidErr("10 points au plus."); const pts: V[] = [], ws: Q[] = [];
      for (const ln of lines) { const i = ln.lastIndexOf(":"); if (i < 0) throw invalidErr(`Ligne « ${ln} » : écrivez « coordonnées : coefficient ».`); pts.push(parseV(ln.slice(0, i))); const w = Q.parse(ln.slice(i + 1).trim()); if (!w) throw invalidErr(`Coefficient invalide dans « ${ln} ».`); ws.push(w); }
      const { sum, g } = barycenter(pts, ws); const rows = [R("Somme des coefficients", sum.toString()), R("Barycentre G", vText(g), "exact"), R("Relation vectorielle", `${ws.map(String).join(" + ")} = ${sum} ≠ 0 : Σ αᵢ·GMᵢ = 0`)];
      const ok2 = pts[0].map((_, c) => pts.reduce((a, p, j) => a.add(ws[j].mul(p[c].sub(g[c]))), Q.ZERO)).every(x => x.isZero()); rows.push(R("Vérification", ok2 ? "Σ αᵢ·GMᵢ = 0 ✔" : "échec"));
      return ok(rows, ws.some(w => w.sign() < 0) ? ["Coefficients de signes différents : G peut être situé hors de l'enveloppe convexe des points."] : [], { data: { pts, g }, copy: `G = ${vText(g)}` }); },
    after: (res, out) => { const { pts, g } = (res as any).data as { pts: V[]; g: V }; if (g.length !== 2) return; plot?.destroy(); const P = pts.map(p => [p[0].toNumber(), p[1].toNumber()] as [number, number]), G: [number, number] = [g[0].toNumber(), g[1].toNumber()];
      plot = createPlot({ view: bbox([...P, G]), equal: true, trace: false, label: "Points et barycentre", layers: () => [...P.map((p, i) => ({ k: "poly" as const, pts: [p, G], color: COLORS[2], dash: true })), ...P.map((p, i) => ({ k: "pt" as const, x: p[0], y: p[1], color: COLORS[0], label: `M${i + 1}` })), { k: "pt" as const, x: G[0], y: G[1], color: COLORS[1], label: "G" }] }); out.append(plot.el); } });
}
