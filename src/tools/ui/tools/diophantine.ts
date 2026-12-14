import { formTool, R, ok, BI } from "../kit";
import { diophantine, checkDigits } from "../../math/arith";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "a", label: "a", pad: false, width: "130px" }, { id: "b", label: "b", pad: false, width: "130px" }, { id: "c", label: "c  (ax + by = c)", pad: false, width: "130px" }],
    run: f => { const a = checkDigits(BI(f, "a")), b = checkDigits(BI(f, "b")), c = checkDigits(BI(f, "c")); const d = diophantine(a, b, c);
      const eq = `${a}x + ${b}y = ${c}`;
      if (d.status === "none") return { status: "no_solution", message: d.g === 0n ? "Aucune solution (0 ≠ c)." : `Aucune solution entière : PGCD(${a}, ${b}) = ${d.g} ne divise pas ${c}.`, rows: [], warnings: [] };
      if (d.status === "all") return { status: "infinite_solutions", message: "Une infinité de solutions : " + d.note, rows: [], warnings: [] };
      const sg = (v: bigint, t: string) => (v === 0n ? "" : v < 0n ? ` − ${-v === 1n ? "" : -v}${t}` : ` + ${v === 1n ? "" : v}${t}`);
      const xs = `x = ${d.x0}${sg(d.dx!, "t")}`.replace("= 0 +", "=").replace("= 0 −", "= −"), ys = `y = ${d.y0}${sg(d.dy!, "t")}`.replace("= 0 +", "=").replace("= 0 −", "= −");
      const chk = [-2n, 0n, 3n].every(t => a * (d.x0! + d.dx! * t) + b * (d.y0! + d.dy! * t) === c);
      return ok([R("Équation", eq), R("PGCD(a, b)", d.g.toString(), "exact"), R("Condition d'existence", `PGCD(a, b) = ${d.g} divise c = ${c} ✔`), R("Solution particulière", `(${d.x0} ; ${d.y0})`, "exact"), R("Solution générale", `${xs},  ${ys},  t ∈ ℤ`, "exact"), R("Vérification", chk ? "ax + by = c pour t = −2, 0, 3 ✔" : "échec")], d.note ? [d.note] : []); } });
}
