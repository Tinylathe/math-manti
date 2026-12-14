import { formTool, R, ok, invalidErr } from "../kit";
import { parse, toText, toTextFull, toTex, vars as astVars } from "../../math/expr";
import { diff, domainConds, diffConds, condText } from "../../math/diff";
import { compile } from "../../math/numeric";
import { domainRow } from "../domainrow";
export function mount(root: HTMLElement) {
  formTool(root, { expr: ["f"], fields: [{ id: "f", label: "Fonction f (variable x par défaut)", value: "x * exp(2x) / (x^2 + 1)" }, { id: "v", label: "Variable", value: "x", width: "100px", pad: false }, { id: "ord", label: "Ordre de dérivation", type: "select", options: [["1", "f'"], ["2", "f''"], ["3", "f'''"]], width: "140px" }],
    run: f => { const src = f.get("f"); if (!src.trim()) throw invalidErr("Saisissez une fonction."); const v = f.get("v").trim() || "x"; if (!/^[a-z]$/.test(v)) throw invalidErr("La variable est une lettre minuscule."); const node = parse(src, { vars: [v] });
      for (const x of astVars(node)) if (x !== v) throw invalidErr(`Seule la variable « ${v} » est permise (trouvé : ${x}).`);
      const ord = Number(f.get("ord")); let cur = node; const rows = [R("f lue avec parenthèses", toTextFull(node), "info"), R("f", toText(node), undefined, toTex(node))]; const names = ["f'", "f''", "f'''"];
      for (let i = 0; i < ord; i++) { cur = diff(cur, v); rows.push(R(names[i], toText(cur), "exact", toTex(cur))); }
      const dc = domainConds(node).map(condText), kc = diffConds(node).map(condText);
      { const Fd = compile(node, [v]), Dd = compile(cur, [v]); rows.push(domainRow(x => Fd([x]), "f")); if (ord >= 1) rows.push(domainRow(x => Dd([x]), names[ord - 1])); }
      rows.push(R("Conditions d'existence de f", dc.length ? dc.join(" ; ") : "aucune condition particulière")); if (kc.length && kc.join() !== dc.join()) rows.push(R("Conditions de dérivabilité (au sens du calcul formel)", kc.join(" ; ")));
      // numerical self-check against a central difference at points where everything is defined
      const F = compile(node, [v]), D = compile(cur, [v]); let checked = 0, bad = 0; for (const t of [0.3, 0.7, 1.3, 2.1, -0.6, -1.7]) { const hh = 1e-5; let ref: number; if (ord === 1) ref = (F([t + hh]) - F([t - hh])) / (2 * hh); else continue; const val = D([t]); if (Number.isFinite(ref) && Number.isFinite(val)) { checked++; if (Math.abs(ref - val) > 1e-4 * Math.max(1, Math.abs(val))) bad++; } }
      if (ord === 1) rows.push(R("Contrôle numérique", checked ? (bad ? `écart détecté en ${bad} point(s) sur ${checked}` : `cohérent avec un taux d'accroissement en ${checked} point(s) ✔`) : "aucun point de contrôle dans le domaine"));
      return ok(rows, ["Le résultat est une expression formelle : vérifiez les conditions d'existence avant de l'utiliser."], { copy: rows.filter(r => /^f/.test(r.label)).map(r => `${r.label} = ${r.value}`).join("\n") }); } });
}
