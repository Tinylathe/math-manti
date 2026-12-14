import { formTool, R, ok, invalidErr } from "../kit";
import { parseV, dot, norm2, sqrtText, angleVectors, isZeroV, scalarProjection, vscale, vText, orthogonal } from "../../math/geom";
import { calculate } from "../../math/calc";
import { Q } from "../../math/rational";
export function mount(root: HTMLElement) {
  const t = formTool(root, { fields: [
    { id: "mode", label: "Données", type: "select", options: [["xy", "Coordonnées de u et v"], ["na", "Normes et angle"]] },
    { id: "u", label: "u", value: "2 ; -1 ; 3", width: "170px", pad: false }, { id: "v", label: "v", value: "1 ; 4 ; 0", width: "170px", pad: false },
    { id: "nu", label: "‖u‖", value: "3", width: "110px", pad: false }, { id: "nv", label: "‖v‖", value: "2", width: "110px", pad: false }, { id: "th", label: "Angle (u, v) en multiple de π (ex. pi/3)", value: "pi/3", width: "200px", pad: false }],
    run: f => { if (f.get("mode") === "na") { const o = calculate(`(${f.get("nu")})*(${f.get("nv")})*cos(${f.get("th")})`, { angle: "rad", digits: 10, complex: false }); return ok([R("u · v = ‖u‖‖v‖cos θ", o.exact ?? o.approx ?? "", o.exact ? "exact" : "approx"), ...(o.exact ? [R("Valeur approchée", o.approx ?? "")] : [])], o.note ? [o.note] : []); }
      const u = parseV(f.get("u")), v = parseV(f.get("v")); if (u.length !== v.length) throw invalidErr("u et v doivent avoir le même nombre de coordonnées."); const d = dot(u, v); const rows = [R("u · v", d.toString(), "exact"), R("Orthogonaux ?", orthogonal(u, v) ? "oui (u · v = 0)" : "non")];
      if (!isZeroV(u) && !isZeroV(v)) { const a = angleVectors(u, v), p = scalarProjection(u, v); rows.push(R("cos θ", a.cosText + `  ≈ ${a.cosNum.toPrecision(8)}`, "exact"), R("θ", `${a.exactText}  (${a.degText})`, a.thetaPi ? "exact" : "approx"), R("Projection orthogonale de u sur v (mesure)", p.text, "exact"), R("Vecteur projeté", vText(vscale(v, d.div(norm2(v)))), "exact"));
        const uv = [...u.map((x, i) => x.add(v[i]))]; rows.push(R("Identité ½(‖u+v‖² − ‖u‖² − ‖v‖²)", String(norm2(uv).sub(norm2(u)).sub(norm2(v)).div(Q.of(2))) + (norm2(uv).sub(norm2(u)).sub(norm2(v)).div(Q.of(2)).eq(d) ? "  = u · v ✔" : "  ≠ u · v ✘"))); void sqrtText; }
      return ok(rows, [], { copy: rows.map(r => `${r.label} : ${r.value}`).join("\n") }); } });
  const mode = t.form.inputs.mode as HTMLSelectElement; const sync = () => { const na = mode.value === "na"; for (const id of ["u", "v"]) t.form.inputs[id].closest(".fld")!.toggleAttribute("hidden", na); for (const id of ["nu", "nv", "th"]) t.form.inputs[id].closest(".fld")!.toggleAttribute("hidden", !na); }; mode.addEventListener("change", sync); sync();
}
