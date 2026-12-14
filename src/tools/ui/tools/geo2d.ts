import { formTool, R, ok, invalidErr } from "../kit";
import { parseV, vsub, vText, norm2, sqrtText, collinear, orthogonal, distance } from "../../math/geom";
import { triangle, lineThrough } from "../../math/tri";
import { Q } from "../../math/rational";
import { createPlot, COLORS } from "../plot";
import { bbox } from "../geo";
export function mount(root: HTMLElement) {
  let plot: ReturnType<typeof createPlot> | null = null;
  formTool(root, { fields: [{ id: "A", label: "A (x ; y)", value: "0 ; 0", width: "140px", pad: false }, { id: "B", label: "B", value: "4 ; 1", width: "140px", pad: false }, { id: "C", label: "C (facultatif : triangle)", value: "1 ; 3", width: "140px", pad: false }],
    run: f => { const A = parseV(f.get("A")), B = parseV(f.get("B")), Cs = f.get("C").trim(); if (A.length !== 2 || B.length !== 2) throw invalidErr("Points du plan : deux coordonnées."); const C = Cs ? parseV(Cs) : null; if (C && C.length !== 2) throw invalidErr("Points du plan : deux coordonnées.");
      const rows = [R("Vecteur AB", vText(vsub(B, A)), "exact"), R("Longueur AB", distance(A, B).text + (distance(A, B).exact ? "" : `  ≈ ${distance(A, B).approx.toPrecision(8)}`), "exact"), R("Milieu de [AB]", vText([A[0].add(B[0]).div(Q.of(2)), A[1].add(B[1]).div(Q.of(2))]), "exact")];
      const L = lineThrough(A, B); rows.push(R("Droite (AB)", L.text, "exact")); if (L.slope) rows.push(R("Forme réduite", L.slope, "exact")); else rows.push(R("Droite (AB)", "verticale"));
      const pts: [number, number][] = [A, B].map(p => [p[0].toNumber(), p[1].toNumber()]); const polys: [number, number][][] = [pts.slice()];
      if (C) { pts.push([C[0].toNumber(), C[1].toNumber()]); const AC = vsub(C, A), AB = vsub(B, A);
        if (collinear(AB, AC)) rows.push(R("Alignement", "A, B et C sont alignés.", "exact")); else { const t = triangle(A, B, C); polys[0] = [...pts, pts[0]];
          rows.push(...t.sides.map(sd => R(`Longueur ${sd.name}`, sd.len.text + (sd.len.exact ? "" : `  ≈ ${sd.len.approx.toPrecision(8)}`), "exact")), R("Périmètre", `${t.perimeter.text}  ≈ ${t.perimeter.approx.toPrecision(8)}`), R("Aire", t.area.toString(), "exact"), R("Nature", t.nature.join(", "), "exact"),
            ...t.angles.map(an => R(`Angle en ${an.at}`, `${an.a.exactText}  (${an.a.degText})`, an.a.thetaPi ? "exact" : "approx")), R("Centre de gravité G", vText(t.centroid), "exact"), R("Centre du cercle circonscrit O", vText(t.circumcenter), "exact"), R("Rayon du cercle circonscrit", t.circumradius.text, "exact"), R("Orthocentre H", vText(t.orthocenter), "exact")); }
        rows.push(R("(AB) ⟂ (AC) ?", orthogonal(AB, AC) ? "oui" : "non")); void norm2; void sqrtText; }
      return ok(rows, [], { data: { pts, polys }, copy: rows.map(r => `${r.label} : ${r.value}`).join("\n") }); },
    after: (res, out) => { const { pts, polys } = (res as any).data as { pts: [number, number][]; polys: [number, number][][] }; plot?.destroy(); const names = ["A", "B", "C"];
      plot = createPlot({ view: bbox(pts), equal: true, trace: false, label: "Figure", layers: () => [...polys.map(p => ({ k: "poly" as const, pts: p, color: COLORS[2] })), ...pts.map((p, i) => ({ k: "pt" as const, x: p[0], y: p[1], color: COLORS[0], label: names[i] }))] }); out.append(plot.el); } });
}
