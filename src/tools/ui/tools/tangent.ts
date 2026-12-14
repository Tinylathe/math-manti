import { h, formTool, R, ok, invalidErr } from "../kit";
import { parse, toText, toTextFull, Node } from "../../math/expr";
import { diff } from "../../math/diff";
import { compile } from "../../math/numeric";
import { evalRad, quadText } from "../../math/calc";
import { Quad } from "../../math/algebra";
import { Q } from "../../math/rational";
import { fmtNum, autoYRange } from "../../math/graphing";
import { domainRow } from "../domainrow";
import { createPlot, COLORS } from "../plot";
const sub = (n: Node, a: Q): Node => (n.t === "var" ? { t: "num", v: a } : n.t === "neg" ? { t: "neg", a: sub(n.a, a) } : n.t === "bin" ? { ...n, a: sub(n.a, a), b: sub(n.b, a) } : n.t === "fn" ? { ...n, a: n.a.map(x => sub(x, a)) } : n);
const qd = (x: Quad) => quadText(x);
const isOne = (x: Quad, s = 1) => x.b.isZero() && x.a.eq(Q.of(s));
const par = (x: Quad) => (!x.a.isZero() && !x.b.isZero() ? `(${qd(x)})` : qd(x));
function lineText(m: Quad, c: Quad): string {
  const mp = m.isZero() ? "" : isOne(m) ? "x" : isOne(m, -1) ? "−x" : `${par(m)}·x`.replace(/^\(-/, "(−");
  if (c.isZero()) return `y = ${mp || "0"}`;
  const neg = c.b.isZero() ? c.a.sign() < 0 : (c.a.isZero() ? c.b.sign() < 0 : false); const cs = neg ? qd(new Quad(c.a.neg(), c.b.neg(), c.k)) : par(c);
  return mp ? `y = ${mp} ${neg ? "−" : "+"} ${cs}` : `y = ${neg ? "−" : ""}${cs}`;
}
export function mount(root: HTMLElement) {
  let plot: ReturnType<typeof createPlot> | null = null; let tool: ReturnType<typeof formTool>; const live = h("p", { class: "small plot-read", role: "status" });
  tool = formTool(root, { expr: ["f"], fields: [{ id: "f", label: "Fonction f(x)", value: "x^3 - 2x + 1" }, { id: "a", label: "Abscisse a (rationnel)", value: "1", width: "160px", pad: false }],
    run: f => { const src = f.get("f"); if (!src.trim()) throw invalidErr("Saisissez une fonction."); const a = Q.parse(f.get("a").trim()); if (!a) throw invalidErr("a doit être un nombre rationnel (entier, fraction ou décimal)."); const node = parse(src, { vars: ["x"] }); const dn = diff(node, "x");
      const F = compile(node, ["x"]), D = compile(dn, ["x"]); const av = a.toNumber(); const y0 = F([av]); const m = D([av]);
      if (!Number.isFinite(y0)) return { status: "undefined", message: `f n'est pas définie en a = ${a}.`, rows: [], warnings: [] } as any;
      if (!Number.isFinite(m)) return { status: "undefined", message: `f n'est pas dérivable en a = ${a} (dérivée non définie) : pas de tangente de pente finie.`, rows: [R("f(a) ≈", fmtNum(y0))], warnings: [] } as any;
      const ex0 = evalRad(sub(node, a), { angle: "rad" }), exm = evalRad(sub(dn, a), { angle: "rad" });
      const rows = [R("f lue avec parenthèses", toTextFull(node), "info"), domainRow(x => F([x]), "f"), R("f(x)", toText(node)), R("f'(x)", toText(dn), "exact"), R(`f(${a})`, ex0 ? qd(ex0) : `≈ ${fmtNum(y0)}`, ex0 ? "exact" : "approx"), R(`f'(${a})`, exm ? qd(exm) : `≈ ${fmtNum(m)}`, exm ? "exact" : "approx")];
      let eqT: string;
      if (ex0 && exm && ex0.k === exm.k) { const p = exm.mul(new Quad(a, Q.ZERO, exm.k)); const c = new Quad(ex0.a.sub(p.a), ex0.b.sub(p.b), ex0.k); eqT = lineText(exm, c); rows.push(R("Tangente en a", eqT, "exact")); }
      else { const b = y0 - m * av; eqT = `y ≈ ${fmtNum(m)}·x ${b < 0 ? "−" : "+"} ${fmtNum(Math.abs(b))}`; rows.push(R("Tangente en a (valeurs approchées)", eqT, "approx")); }
      rows.push(R("Normale (si f'(a) ≠ 0)", Math.abs(m) < 1e-12 ? `tangente horizontale : la normale est la droite x = ${a}` : `y ≈ ${fmtNum(-1 / m)}·(x − ${fmtNum(av)}) + ${fmtNum(y0)}`, "approx"));
      return ok(rows, [], { data: { F, D, m, y0, av }, copy: `Tangente en ${a} : ${eqT}` }); },
    after: (res, out) => { const { F, D, av } = (res as any).data; plot?.destroy(); const f1 = (x: number) => F([x]); const [ymin, ymax] = autoYRange([f1], av - 4, av + 4);
      const say = (x: number) => { const y = F([x]), mm = D([x]); live.textContent = Number.isFinite(y) && Number.isFinite(mm) ? `a ≈ ${fmtNum(x)}   f(a) ≈ ${fmtNum(y)}   f'(a) ≈ ${fmtNum(mm)}   T : y ≈ ${fmtNum(mm)}·(x − ${fmtNum(x)}) + ${fmtNum(y)}` : "f n'est pas dérivable ici."; }; say(av);
      plot = createPlot({ view: { xmin: av - 4, xmax: av + 4, ymin, ymax }, cursor: false, layers: () => [{ k: "fn", f: f1, color: COLORS[0], name: "f" }, { k: "glider", f: f1, x: av, color: COLORS[2], label: "M", tangent: COLORS[2], onMove: say, onEnd: x => { setTimeout(() => { tool.form.set("a", String(Math.round(x * 100) / 100)); tool.calc(); }, 60); } }] });
      out.append(h("p", { class: "small" }, "Faites glisser le point M sur la courbe : la tangente suit. En relâchant, a est arrondi au centième et le calcul exact est refait."), plot.el, live); } });
  void h;
}
