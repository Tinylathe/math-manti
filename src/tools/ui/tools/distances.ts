import { formTool, R, ok, invalidErr } from "../kit";
import { parseV, distance, distPointLine, distPointLineEq, distPointPlane, angleVectors, angleLines, anglePlanes, angleLinePlane, vsub, type V } from "../../math/geom";
import { Q } from "../../math/rational";
const q = (s: string, what: string) => { const x = Q.parse(s.trim()); if (!x) throw invalidErr(`${what} doit être un rationnel.`); return x; };
const fmt = (x: { text: string; exact: boolean; approx: number }) => x.text + (x.exact ? "" : `  ≈ ${x.approx.toPrecision(8)}`);
const OPS: [string, string, string[]][] = [
  ["pp", "Distance entre deux points", ["P", "Q"]], ["pdl", "Distance d'un point à une droite (par deux points)", ["P", "A", "B"]], ["pde", "Distance d'un point à une droite ax + by + c = 0 (plan)", ["P", "abc"]], ["ppl", "Distance d'un point à un plan ax + by + cz + d = 0", ["P", "abcd"]],
  ["avv", "Angle de deux vecteurs", ["u", "v"]], ["all", "Angle de deux droites (vecteurs directeurs)", ["u", "v"]], ["app", "Angle de deux plans (vecteurs normaux)", ["u", "v"]], ["alp", "Angle d'une droite et d'un plan (directeur, normal)", ["u", "v"]]];
export function mount(root: HTMLElement) {
  const t = formTool(root, { fields: [{ id: "op", label: "Calcul", type: "select", options: OPS.map(o => [o[0], o[1]] as [string, string]) },
    { id: "P", label: "P / Point", value: "1 ; 2 ; 3", width: "160px", pad: false }, { id: "Q", label: "Q", value: "4 ; 6 ; 3", width: "160px", pad: false }, { id: "A", label: "A", value: "0 ; 0 ; 0", width: "160px", pad: false }, { id: "B", label: "B", value: "1 ; 0 ; 0", width: "160px", pad: false },
    { id: "abc", label: "a ; b ; c", value: "3 ; -4 ; 5", width: "160px", pad: false }, { id: "abcd", label: "a ; b ; c ; d", value: "1 ; 2 ; 2 ; -3", width: "180px", pad: false }, { id: "u", label: "u", value: "1 ; 1 ; 0", width: "160px", pad: false }, { id: "v", label: "v", value: "0 ; 1 ; 1", width: "160px", pad: false }],
    run: f => { const op = f.get("op"); const g = (id: string): V => parseV(f.get(id));
      switch (op) {
        case "pp": return ok([R("Distance PQ", fmt(distance(g("P"), g("Q"))), "exact")]);
        case "pdl": return ok([R("Distance de P à (AB)", fmt(distPointLine(g("P"), g("A"), g("B"))), "exact")]);
        case "pde": { const c = g("abc"); if (c.length !== 3) throw invalidErr("Trois coefficients a ; b ; c."); const P = g("P"); if (P.length !== 2) throw invalidErr("Point du plan : deux coordonnées."); return ok([R("Distance", fmt(distPointLineEq(P, c[0], c[1], c[2])), "exact")]); }
        case "ppl": { const c = f.get("abcd").split(/[;,]/).map(x => q(x, "Un coefficient")); if (c.length !== 4) throw invalidErr("Quatre coefficients a ; b ; c ; d."); const P = g("P"); if (P.length !== 3) throw invalidErr("Point de l'espace : trois coordonnées."); return ok([R("Distance", fmt(distPointPlane(P, [c[0], c[1], c[2]], c[3])), "exact")]); }
        default: { const u = g("u"), v = g("v"); const a = op === "avv" ? angleVectors(u, v) : op === "all" ? angleLines(u, v) : op === "app" ? anglePlanes(u, v) : angleLinePlane(u, v);
          return ok([R(op === "avv" ? "Angle ∈ [0 ; π]" : "Angle aigu ∈ [0 ; π/2]", `${a.exactText}  (${a.degText})`, a.thetaPi ? "exact" : "approx"), R("Cosinus", `${a.cosText}  ≈ ${a.cosNum.toPrecision(8)}`)]); } } } });
  const op = t.form.inputs.op as HTMLSelectElement; const sync = () => { const need = new Set(OPS.find(o => o[0] === op.value)![2]); for (const id of ["P", "Q", "A", "B", "abc", "abcd", "u", "v"]) t.form.inputs[id].closest(".fld")!.toggleAttribute("hidden", !need.has(id)); }; op.addEventListener("change", sync); sync(); void vsub;
}
