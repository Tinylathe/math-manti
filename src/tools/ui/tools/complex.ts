import { formTool, R, ok, invalidErr } from "../kit";
import { parse, toTextFull } from "../../math/expr";
import { evalC, CQ } from "../../math/algebra";
import { evalComplexNum } from "../../math/calc";
import { modulus, argument, algText, polarText } from "../../math/cplx";
import { fracPi } from "../../math/trig";
export function mount(root: HTMLElement) {
  formTool(root, { expr: ["e"], fields: [{ id: "e", label: "Nombre complexe ou expression (i, conj(), re(), im(), puissances entières)", value: "(2 + 3i)(1 - i) / (1 + 2i)" }],
    run: f => { const src = f.get("e"); if (!src.trim()) throw invalidErr("Saisissez un nombre complexe."); const node = parse(src); const z: CQ | null = evalC(node, {});
      if (!z) { const c = evalComplexNum(node); return ok([R("Valeur approchée", `${c.re.toPrecision(10)} ${c.im < 0 ? "-" : "+"} ${Math.abs(c.im).toPrecision(10)}i`, "approx")], ["Expression hors des rationnels de Gauss : calcul approché uniquement."]); }
      const rows = [R("Lecture avec parenthèses complètes", toTextFull(node), "info"), R("Forme algébrique", algText(z), "exact"), R("Partie réelle", z.re.toString()), R("Partie imaginaire", z.im.toString()), R("Conjugué", algText(z.conj()), "exact")];
      if (!z.isZero()) { const m = modulus(z), a = argument(z); const inv = CQ.of(1).div(z); rows.push(R("Module", `${m.text}${/√/.test(m.text) ? `  ≈ ${m.num.toPrecision(10)}` : ""}`, "exact"), R("Argument principal", a.pi ? `${fracPi(a.pi)}  (${a.deg.toFixed(6).replace(/\.?0+$/, "")}°)` : `≈ ${a.rad.toPrecision(10)} rad  (${a.deg.toPrecision(8)}°)`, a.pi ? "exact" : "approx"), R("Forme trigonométrique", polarText(z), a.pi ? "exact" : "approx"), R("Inverse", algText(inv), "exact")); }
      else rows.push(R("Module", "0"), R("Argument", "non défini pour 0"));
      return ok(rows, [], { copy: `${src} = ${algText(z)}` }); } });
}
