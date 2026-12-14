import { formTool, R, ok } from "../kit";
import { humanTex } from "../../math/humantex";
import { Q } from "../../math/rational";
import { invalid } from "../../math/result";
import { fromText, add, sub, mul, div, inv, abs, square, scale, text, toIv, chain, crossesZero, sqrtText, type B } from "../../math/encadrement";
import { numberLine } from "../numberline";
const OPS: [string, string][] = [["add", "x + y"], ["sub", "x − y"], ["lin", "αx + βy"], ["mul", "x × y"], ["div", "x ÷ y"], ["inv", "1 / x"], ["abs", "|x|"], ["sq", "x²"], ["sqrt", "√x"]];
const tx = (s: string) => humanTex(s) ?? s;
const chainTex = (b: B, e: string) => `${tx(String(b.lo))} ${b.loC ? "\\leq" : "<"} ${e} ${b.hiC ? "\\leq" : "<"} ${tx(String(b.hi))}`;
export function mount(root: HTMLElement) {
  const t = formTool(root, { fields: [
    { id: "op", label: "Expression à encadrer", type: "select", options: OPS, value: "add" },
    { id: "x", label: "Encadrement de x (ex. [1 ; 3[ )", visual: false, pad: false, value: "[1 ; 3[" }, { id: "y", label: "Encadrement de y", visual: false, pad: false, value: "]2 ; 5]" },
    { id: "al", label: "α", visual: false, pad: false, value: "2" }, { id: "be", label: "β", visual: false, pad: false, value: "-3" }],
    run: f => {
      const op = f.get("op"), X = fromText(f.get("x"), "x"), needY = ["add", "sub", "lin", "mul", "div"].includes(op), Y = needY ? fromText(f.get("y"), "y") : null; let res: B | null = null, expr = "", rule = "", calc = "", resText = "";
      const rows = [R("Hypothèse", `x ∈ ${text(X)}, soit ${chain(X, "x")}` + (Y ? ` ; y ∈ ${text(Y)}, soit ${chain(Y, "y")}` : ""), "info")]; const notes: string[] = [];
      switch (op) {
        case "add": res = add(X, Y!); expr = "x + y"; rule = "On additionne membre à membre : a ≤ x ≤ b et c ≤ y ≤ d donnent a + c ≤ x + y ≤ b + d. Une borne reste stricte dès que l'une des deux est stricte."; calc = `${X.lo} + ${Y!.lo} ; ${X.hi} + ${Y!.hi}`; break;
        case "sub": { res = sub(X, Y!); expr = "x − y"; const ny = { lo: Y!.hi.neg(), hi: Y!.lo.neg(), loC: Y!.hiC, hiC: Y!.loC }; rule = "On encadre d'abord −y en multipliant par −1 (le sens des inégalités s'inverse), puis on additionne."; calc = `${chain(ny, "−y")} ; puis x + (−y)`; notes.push("Les encadrements de x et de y sont indépendants : on ne peut pas en déduire x − x = 0 ; pour x − x, simplifiez d'abord."); break; }
        case "lin": { const a = Q.parse(f.get("al").replace(/−/g, "-")), b = Q.parse(f.get("be").replace(/−/g, "-")); if (!a || !b) throw invalid("α et β doivent être des rationnels."); const ax = scale(X, a), by = scale(Y!, b); res = add(ax, by);
          expr = `${a}x + ${b}y`.replace("+ -", "− "); rule = "Multiplier par un réel positif garde le sens des inégalités ; par un réel négatif, il s'inverse. On encadre αx et βy puis on additionne."; calc = `${chain(ax, `${a}x`)} ; ${chain(by, `${b}y`)}`; break; }
        case "mul": { res = mul(X, Y!); expr = "x × y"; const ps = [X.lo.mul(Y!.lo), X.lo.mul(Y!.hi), X.hi.mul(Y!.lo), X.hi.mul(Y!.hi)];
          rule = X.lo.n >= 0n && Y!.lo.n >= 0n ? "Tous les nombres sont positifs : a ≤ x ≤ b et c ≤ y ≤ d donnent ac ≤ xy ≤ bd." : "Les signes ne sont pas tous positifs : les valeurs extrêmes de xy se trouvent parmi ac, ad, bc, bd ; on retient la plus petite et la plus grande."; calc = `ac, ad, bc, bd = ${ps.join(" ; ")}`; break; }
        case "div": { const iy = inv(Y!); res = mul(X, iy); expr = "x / y"; rule = "On encadre 1/y (y garde un signe constant et ne s'annule pas : l'ordre s'inverse), puis on multiplie par x."; calc = `${chain(iy, "1/y")} ; puis x × (1/y)`; break; }
        case "inv": res = inv(X); expr = "1/x"; rule = "t ↦ 1/t est décroissante sur chaque intervalle où elle est définie : l'ordre s'inverse, à condition que 0 n'appartienne pas à l'encadrement."; calc = `1/${X.hi} ; 1/${X.lo}`; break;
        case "abs": res = abs(X); expr = "|x|"; rule = X.lo.n >= 0n ? "x ≥ 0 sur cet intervalle : |x| = x." : X.hi.n <= 0n ? "x ≤ 0 sur cet intervalle : |x| = −x, le sens s'inverse." : "0 est dans l'intervalle : |x| prend la valeur 0 et au plus la plus grande des valeurs |a|, |b|."; calc = crossesZero(X) ? `max(|${X.lo}| ; |${X.hi}|)` : ""; break;
        case "sq": res = square(X); expr = "x²"; rule = X.lo.n >= 0n ? "t ↦ t² est croissante sur [0 ; +∞[ : a² ≤ x² ≤ b²." : X.hi.n <= 0n ? "t ↦ t² est décroissante sur ]−∞ ; 0] : b² ≤ x² ≤ a²." : "0 est dans l'intervalle : le minimum de x² est 0 et le maximum est le plus grand des carrés a², b²."; calc = `${X.lo}² = ${X.lo.mul(X.lo)} ; ${X.hi}² = ${X.hi.mul(X.hi)}`; break;
        case "sqrt": { if (X.lo.n < 0n) throw invalid("√x n'existe que pour x ≥ 0 : l'encadrement de x doit être inclus dans [0 ; +∞[."); expr = "√x"; rule = "t ↦ √t est croissante sur [0 ; +∞[ : a ≤ x ≤ b donne √a ≤ √x ≤ √b."; calc = ""; resText = `${sqrtText(X.lo)} ${X.loC ? "≤" : "<"} √x ${X.hiC ? "≤" : "<"} ${sqrtText(X.hi)}`; break; }
      }
      rows.push(R("Règle utilisée", rule, "info")); if (calc) rows.push(R("Calcul", calc, "info"));
      if (res) rows.push(R(`Encadrement de ${expr}`, chain(res, expr), "exact", chainTex(res, tx(expr.replace(/−/g, "-").replace("×", "*")))), R("Intervalle", text(res), "exact")); else rows.push(R("Encadrement de √x", resText, "exact", chainTex({ lo: X.lo, hi: X.hi, loC: X.loC, hiC: X.hiC }, "x").replace(/(\S+) (\\leq|<) x (\\leq|<) (\S+)/, `$1 $2 x $3 $4`).replace(tx(String(X.lo)), `\\sqrt{${tx(String(X.lo))}}`).replace(new RegExp(tx(String(X.hi)).replace(/[\\{}.*+?^$()|[\]]/g, "\\$&") + "$"), `\\sqrt{${tx(String(X.hi))}}`).replace(/ x /, " \\sqrt{x} ")));
      notes.push("Les bornes sont exactes (rationnels) et leur caractère strict ou large est suivi ; x et y sont supposés varier indépendamment, donc l'encadrement obtenu est le meilleur possible.");
      return ok(rows, notes, { data: { lines: [{ name: "x", ivs: [toIv(X)] }, ...(Y ? [{ name: "y", ivs: [toIv(Y)] }] : []), ...(res ? [{ name: expr, ivs: [toIv(res)] }] : [])] } });
    },
    after: (res, out) => numberLine((res as any).data.lines, out) });
  const op = t.form.inputs.op as HTMLSelectElement, sync = () => { const v = op.value, show = (id: string, on: boolean) => t.form.inputs[id].closest(".fld")!.toggleAttribute("hidden", !on); show("y", ["add", "sub", "lin", "mul", "div"].includes(v)); show("al", v === "lin"); show("be", v === "lin"); }; op.addEventListener("change", () => { sync(); t.calc(); }); sync();
}
