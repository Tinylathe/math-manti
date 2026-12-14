import { formTool, R, ok, BIs, invalidErr } from "../kit";
import { gcdAll, lcmAll, checkDigits } from "../../math/arith";
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "n", label: "Entiers (séparés par des espaces, virgules ou points-virgules)", pad: false, placeholder: "84 -126 210" }],
    run: f => { const xs = BIs(f.get("n")); if (xs.length < 2) throw invalidErr("Entrez au moins deux entiers."); xs.forEach(checkDigits);
      return ok([R("PGCD", gcdAll(xs).toString(), "exact"), R("PPCM", lcmAll(xs).toString(), "exact")], ["Conventions : PGCD(0, 0) = 0 ; le PPCM est nul dès qu'un des entiers est nul ; les signes sont ignorés."].filter(() => xs.some(x => x === 0n))); } });
}
