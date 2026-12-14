import { formTool, R, ok, invalidErr } from "../kit";
import { parseV, vadd, vsub, vscale, vText, dot, cross, cross2, norm2, sqrtText, isZeroV, collinear, orthogonal, angleVectors, scalarProjection } from "../../math/geom";
import { Q } from "../../math/rational";
import { sqrtQ } from "../../math/algebra";
const L = (x: ReturnType<typeof sqrtText>) => x.text + (x.exact ? "" : `  ≈ ${x.approx.toPrecision(8)}`);
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "u", label: "u (2 ou 3 coordonnées séparées par ;)", value: "1 ; 2 ; -1", width: "180px", pad: false }, { id: "v", label: "v", value: "3 ; 0 ; 2", width: "180px", pad: false }, { id: "k", label: "Réel k", value: "2", width: "110px", pad: false }],
    run: f => { const u = parseV(f.get("u")), v = parseV(f.get("v")); if (u.length !== v.length) throw invalidErr("u et v doivent avoir le même nombre de coordonnées."); const k = Q.parse(f.get("k").trim()); if (!k) throw invalidErr("k doit être un nombre rationnel.");
      const rows = [R("u + v", vText(vadd(u, v)), "exact"), R("u − v", vText(vsub(u, v)), "exact"), R("k·u", vText(vscale(u, k)), "exact"), R("‖u‖", L(sqrtText(norm2(u))), "exact"), R("‖v‖", L(sqrtText(norm2(v))), "exact"), R("u · v", dot(u, v).toString(), "exact")];
      if (u.length === 2) rows.push(R("det(u, v)", cross2(u, v).toString(), "exact")); else rows.push(R("u ∧ v", vText(cross(u, v)), "exact"));
      { const c2 = u.length === 2 ? cross2(u, v).abs() : null, n2 = u.length === 3 ? norm2(cross(u, v)) : null; const half = (q: Q) => q.div(Q.of(2));
        if (c2) rows.push(R("Aire du parallélogramme construit sur u et v", c2.toString(), "exact"), R("Aire du triangle construit sur u et v", half(c2).toString(), "exact"), R("Interprétation", "|det(u, v)| est l'aire du parallélogramme ; elle est nulle si et seulement si u et v sont colinéaires.", "info"));
        else if (n2) { const sA = L(sqrtText(n2)), sT = sqrtQ(n2); rows.push(R("Aire du parallélogramme construit sur u et v", `‖u ∧ v‖ = ${sA}`, "exact"), R("Aire du triangle construit sur u et v", sT.k === 1n ? half(sT.c).toString() : `${sA}/2`, "exact"), R("Interprétation", "u ∧ v est orthogonal à u et à v ; ‖u ∧ v‖ = ‖u‖·‖v‖·sin θ est l'aire du parallélogramme ; u ∧ v = 0 si et seulement si u et v sont colinéaires.", "info")); } }
      rows.push(R("u et v colinéaires ?", collinear(u, v) ? "oui" : "non"), R("u ⟂ v ?", orthogonal(u, v) ? "oui" : "non"));
      if (!isZeroV(u) && !isZeroV(v)) { const a = angleVectors(u, v); rows.push(R("Angle (u, v) ∈ [0 ; π]", `${a.exactText}  (${a.degText})`, a.thetaPi ? "exact" : "approx")); const p = scalarProjection(u, v); rows.push(R("Projection de u sur v (mesure algébrique)", p.text, "exact")); }
      if (!isZeroV(u)) { const s = sqrtQ(norm2(u)); const rat = s.k === 1n; const nm = Math.sqrt(norm2(u).toNumber()); rows.push(R("Vecteur unitaire u/‖u‖", rat ? vText(vscale(u, Q.ONE.div(s.c))) : `(${u.map(x => (x.toNumber() / nm).toPrecision(8)).join(" ; ")})`, rat ? "exact" : "approx")); }
      return ok(rows, [], { copy: rows.map(r => `${r.label} : ${r.value}`).join("\n") }); } });
}
