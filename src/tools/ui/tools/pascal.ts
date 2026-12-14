import { h, formTool, R, ok, BI, table, invalidErr } from "../kit";
import { pascalRow } from "../../math/combi";
import { parse } from "../../math/expr";
import { toPoly, pText } from "../../math/poly";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "r", label: "Ligne n du triangle (0 ≤ n ≤ 2000)", value: "6", width: "170px", pad: false }, { id: "t", label: "Afficher le triangle jusqu'à la ligne (≤ 25)", value: "8", width: "220px", pad: false }, { id: "ex", label: "Développement de (a + b)ⁿ (n ≤ 30)", type: "checkbox", value: true }, { id: "k", label: "Indice k (identité de Pascal et symétrie)", value: "2", width: "190px", pad: false }, { id: "A", label: "Binôme de Newton : premier terme A", value: "2x", width: "170px" }, { id: "B", label: "second terme B", value: "-3", width: "170px" }],
    run: f => { const r = Number(BI(f, "r")), tmax = Number(BI(f, "t")); if (r < 0 || r > 2000) throw invalidErr("0 ≤ n ≤ 2000."); if (tmax < 0 || tmax > 25) throw invalidErr("Le triangle affiché va jusqu'à la ligne 25."); const row = pascalRow(r); const sum = row.reduce((a, b) => a + b, 0n);
      const rows = [R(`Ligne ${r} (nombre de termes : ${r + 1})`, r <= 40 ? row.join("  ") : `${row.slice(0, 6).join("  ")} … (${row.length} termes, voir ci-dessous)`, "exact"), R("Somme de la ligne", sum === 2n ** BigInt(r) ? `2^${r} ✔` : "✘")];
      if (f.bool("ex") && r <= 30) rows.push(R(`(a + b)^${r}`, row.map((c, k) => `${c === 1n ? "" : c}${r - k > 0 ? `a${r - k > 1 ? `^${r - k}` : ""}` : ""}${k > 0 ? `b${k > 1 ? `^${k}` : ""}` : ""}` || "1").map(x => (x === "" ? "1" : x)).join(" + "), "exact"));
      const kk = Number(BI(f, "k")); if (kk < 0 || kk > r) throw invalidErr("k doit vérifier 0 ≤ k ≤ n."); const C = (n: number, i: number) => (i < 0 || i > n ? 0n : pascalRow(n)[i]);
      rows.push(R(`Symétrie : C(${r}, ${kk}) = C(${r}, ${r - kk})`, `${C(r, kk)} = ${C(r, r - kk)} ${C(r, kk) === C(r, r - kk) ? "✔" : "✘"}`, "exact"));
      if (r >= 1) rows.push(R(`Identité de Pascal : C(${r}, ${kk}) = C(${r - 1}, ${kk - 1}) + C(${r - 1}, ${kk})`, `${C(r, kk)} = ${C(r - 1, kk - 1)} + ${C(r - 1, kk)} ${C(r, kk) === C(r - 1, kk - 1) + C(r - 1, kk) ? "✔" : "✘"}`, "exact"));
      const A = f.get("A").trim(), B = f.get("B").trim();
      if (A && B && r >= 1 && r <= 12) { const node = parse(`(${A} + ${B})^${r}`), terms = row.map((c, i) => { const pw = (X: string, e: number) => (e === 0 ? "" : e === 1 ? `(${X})` : `(${X})^${e}`); return [c === 1n && r > 0 ? "" : String(c), pw(A, r - i), pw(B, i)].filter(Boolean).join("·") || "1"; }); const P = toPoly(node);
        rows.push(R(`Binôme de Newton : (${A} + ${B})^${r} = Σ C(${r}, k)·A^${r}−k·B^k`, terms.join(" + "), "info"), R("Développement réduit", P.size ? pText(P) : "0", "exact", P.size ? pText(P, true) : "0")); }
      else if (A && B && r > 12) rows.push(R("Binôme de Newton", "Développement symbolique limité à n ≤ 12.", "info"));
      return ok(rows, [], { data: { r, tmax, row }, copy: row.join(" ") }); },
    after: (res, out) => { const { r, tmax, row } = (res as any).data as { r: number; tmax: number; row: bigint[] }; const tri = h("div", { class: "pascal", role: "img", "aria-label": `Triangle de Pascal jusqu'à la ligne ${tmax}` });
      for (let i = 0; i <= tmax; i++) { const rw = pascalRow(i); tri.append(h("div", { class: `prow${i === r ? " cur" : ""}` }, h("span", { class: "pn", text: String(i) }), rw.map(c => h("span", { class: "pc", text: c.toString() })))); }
      out.append(tri); if (r > 40) out.append(table(["k", `C(${r}, k)`], row.slice(0, 60).map((c, k) => [k, c.toString().length > 50 ? c.toString().slice(0, 24) + "…" : c.toString()]), row.length > 60 ? "60 premiers coefficients." : undefined)); } });
}
