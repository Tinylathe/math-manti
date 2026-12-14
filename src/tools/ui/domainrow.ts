import { R } from "./kit";
import { domainOf } from "../math/domain";
/** Result row "Domaine de définition" for a compiled one-variable function. `label` names the function (f, g, f′ …). */
export function domainRow(F: (x: number) => number, label = "f") {
  const d = domainOf(F); const name = label.replace("′", "'");
  const text = d.text.replace(/^Df/, `D${name}`), tex = d.tex.replace(/^D_f/, `D_{${label.replace("′", "'")}}`);
  return R(`Domaine de définition de ${label}`, text + (d.approx ? "  (bornes approchées)" : ""), d.approx ? "approx" : "exact", tex);
}
