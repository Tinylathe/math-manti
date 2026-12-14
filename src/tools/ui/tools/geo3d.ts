import { h, formTool, R, ok, invalidErr } from "../kit";
import { parseV, vsub, vText, cross, dot, norm2, isZeroV, sqrtText, distance, distPointPlane, type V } from "../../math/geom";
import { Q } from "../../math/rational";
import { view3d } from "../geo";
const eq = (n: V, d: Q) => { const t = (c: Q, v: string, first: boolean) => (c.isZero() ? "" : `${first ? (c.sign() < 0 ? "-" : "") : c.sign() < 0 ? " - " : " + "}${c.abs().eq(Q.ONE) ? "" : c.abs()}${v}`); return t(n[0], "x", true) + t(n[1], "y", n[0].isZero()) + t(n[2], "z", n[0].isZero() && n[1].isZero()) + (d.isZero() ? "" : `${d.sign() < 0 ? " - " : " + "}${d.abs()}`) + " = 0"; };
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "A", label: "A (x ; y ; z)", value: "1 ; 0 ; 0", width: "150px", pad: false }, { id: "B", label: "B", value: "0 ; 2 ; 0", width: "150px", pad: false }, { id: "C", label: "C", value: "0 ; 0 ; 3", width: "150px", pad: false }, { id: "D", label: "D (facultatif : tétraèdre)", value: "1 ; 1 ; 1", width: "150px", pad: false }],
    run: f => { const g = (id: string, opt = false): V | null => { const t = f.get(id).trim(); if (!t) { if (opt) return null; throw invalidErr(`Le point ${id} est requis.`); } const v = parseV(t); if (v.length !== 3) throw invalidErr(`${id} : trois coordonnées attendues.`); return v; };
      const A = g("A")!, B = g("B")!, C = g("C")!, D = g("D", true); const AB = vsub(B, A), AC = vsub(C, A); const n = cross(AB, AC); const dd = (x: V) => ({ t: distance(A, x) }); void dd;
      const dlen = (P: V, Q2: V) => { const d = distance(P, Q2); return d.text + (d.exact ? "" : `  ≈ ${d.approx.toPrecision(8)}`); };
      const rows = [R("Vecteur AB", vText(AB), "exact"), R("Vecteur AC", vText(AC), "exact"), R("AB", dlen(A, B), "exact"), R("AC", dlen(A, C), "exact"), R("BC", dlen(B, C), "exact")];
      if (isZeroV(n)) rows.push(R("Alignement", "A, B, C sont alignés : pas de plan défini.", "exact")); else { const dcoef = dot(n, A).neg(); const ar = sqrtText(norm2(n).div(Q.of(4))); rows.push(R("Vecteur normal AB ∧ AC", vText(n), "exact"), R("Plan (ABC)", eq(n, dcoef), "exact"), R("Aire du triangle ABC", ar.text + (ar.exact ? "" : `  ≈ ${ar.approx.toPrecision(8)}`), "exact"));
        if (D) { const vol = dot(vsub(D, A), n).abs().div(Q.of(6)); rows.push(R("Volume du tétraèdre ABCD", vol.toString(), "exact"), R("D dans le plan (ABC) ?", dot(vsub(D, A), n).isZero() ? "oui (points coplanaires)" : "non"));
          const dp = distPointPlane(D, n, dcoef); rows.push(R("Distance de D au plan (ABC)", dp.text + (dp.exact ? "" : `  ≈ ${dp.approx.toPrecision(8)}`), "exact")); } }
      rows.push(R("Droite (AB)", `M = ${vText(A)} + t·${vText(AB)}, t ∈ ℝ`, "exact"));
      const n3 = (v: V): [number, number, number] => [v[0].toNumber(), v[1].toNumber(), v[2].toNumber()]; return ok(rows, [], { data: { pts: [["A", A], ["B", B], ["C", C], ...(D ? [["D", D]] : [])] as [string, V][], hasD: !!D }, copy: rows.map(r => `${r.label} : ${r.value}`).join("\n") }); },
    after: (res, out) => { const { pts, hasD } = (res as any).data as { pts: [string, V][]; hasD: boolean }; const P = pts.map(([nm, v]) => ({ name: nm, p: [v[0].toNumber(), v[1].toNumber(), v[2].toNumber()] as [number, number, number] })); const segs: [[number, number, number], [number, number, number]][] = [];
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) segs.push([P[i].p, P[j].p]); out.append(view3d(P, segs), h("p", { class: "small" }, hasD ? "Tétraèdre ABCD." : "Triangle ABC.")); } });
}
