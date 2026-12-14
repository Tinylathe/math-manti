import { formTool, R, ok, BI, invalidErr } from "../kit";
import { factorial, multinomial } from "../../math/combi";
const digits = (x: bigint) => { const t = x.toString(); return t.length > 40 ? `${t.slice(0, 20)}…${t.slice(-6)}  (${t.length} chiffres)` : t; };
export function mount(root: HTMLElement) {
  const t = formTool(root, { fields: [{ id: "mode", label: "Type", type: "select", options: [["n", "n objets distincts : n!"], ["circ", "Permutations circulaires : (n − 1)!"], ["rep", "Avec objets identiques (effectifs n₁ ; n₂ ; …)"], ["word", "Anagrammes d'un mot"]] },
    { id: "n", label: "n", value: "6", width: "120px", pad: false }, { id: "eff", label: "Effectifs n₁ ; n₂ ; …", value: "3 ; 2 ; 1", width: "220px", pad: false }, { id: "w", label: "Mot (lettres)", value: "MATHS", width: "220px", pad: false }],
    run: f => { const m = f.get("mode");
      if (m === "n") { const n = BI(f, "n"); return ok([R(`${n}!`, digits(factorial(n)), "exact"), R("Formule", `n! = n × (n−1) × … × 1`)]); }
      if (m === "circ") { const n = BI(f, "n"); if (n < 1n) throw invalidErr("n ≥ 1."); return ok([R(`(${n} − 1)!`, digits(factorial(n - 1n)), "exact")]); }
      if (m === "rep") { const c = f.get("eff").split(/[;,\s]+/).filter(Boolean).map(x => { if (!/^\d+$/.test(x)) throw invalidErr("Effectifs : entiers naturels séparés par ;"); return BigInt(x); }); if (c.length < 1) throw invalidErr("Saisissez au moins un effectif."); const r = multinomial(c); return ok([R("Nombre total n", r.n.toString()), R("n! / (n₁! n₂! …)", digits(r.value), "exact")]); }
      const w = f.get("w").trim().replace(/\s+/g, ""); if (!w) throw invalidErr("Saisissez un mot."); if (w.length > 200) throw invalidErr("Mot trop long (200 lettres au plus)."); const cnt = new Map<string, bigint>(); for (const ch of w.toUpperCase()) cnt.set(ch, (cnt.get(ch) ?? 0n) + 1n); const r = multinomial([...cnt.values()]);
      return ok([R("Lettres", [...cnt].map(([k, v]) => `${k}×${v}`).join(" ")), R(`Anagrammes de « ${w.toUpperCase()} »`, digits(r.value), "exact")], ["Les anagrammes sont comptés sans tenir compte du sens des mots."]); } });
  const mode = t.form.inputs.mode as HTMLSelectElement; const sync = () => { const m = mode.value; t.form.inputs.n.closest(".fld")!.toggleAttribute("hidden", !(m === "n" || m === "circ")); t.form.inputs.eff.closest(".fld")!.toggleAttribute("hidden", m !== "rep"); t.form.inputs.w.closest(".fld")!.toggleAttribute("hidden", m !== "word"); }; mode.addEventListener("change", sync); sync();
}
