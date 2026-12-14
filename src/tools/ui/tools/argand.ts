import { s, formTool, R, ok, table, invalidErr } from "../kit";
import { parse } from "../../math/expr";
import { evalC, CQ } from "../../math/algebra";
import { modulus, argument, algText } from "../../math/cplx";
import { fracPi } from "../../math/trig";
const COL = ["#B4533A", "#2F6B3D", "#3A5FB4", "#8A5A00", "#7A3A9C", "#9C2B2B"];
function nice(max: number) { const p = 10 ** Math.floor(Math.log10(max)); for (const m of [1, 2, 5, 10]) if (m * p >= max) return m * p; return 10 * p; }
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "z", label: "Points : un par ligne, « nom = nombre » ou simplement le nombre (jusqu'à 12)", type: "textarea", rows: 4, value: "A = 3 + 2i\nB = -1 + 4i\nC = 2 - 3i" },
    { id: "cj", label: "Afficher les conjugués", type: "checkbox" }, { id: "ci", label: "Afficher les cercles de rayon |z|", type: "checkbox" }],
    run: f => { const lines = f.get("z").split("\n").map(x => x.trim()).filter(Boolean); if (!lines.length) throw invalidErr("Saisissez au moins un point."); if (lines.length > 12) throw invalidErr("12 points au plus.");
      const pts = lines.map((ln, i) => { const m = /^([A-Za-z][A-Za-z0-9']{0,3})\s*=\s*(.+)$/.exec(ln); const name = m && !/^i$/.test(m[1]) ? m[1] : `M${i + 1}`; const z = evalC(parse(m ? m[2] : ln), {}); if (!z) throw invalidErr(`« ${ln} » n'est pas un nombre complexe à coordonnées rationnelles.`); return { name, z }; });
      return ok([R("Points", String(pts.length))], [], { data: { pts, cj: f.bool("cj"), ci: f.bool("ci") } }); },
    after: (res, out) => { const { pts, cj, ci } = (res as any).data as { pts: { name: string; z: CQ }[]; cj: boolean; ci: boolean };
      const all = pts.flatMap(p => [p.z.re.toNumber(), p.z.im.toNumber(), ...(cj ? [p.z.re.toNumber(), -p.z.im.toNumber()] : []), ...(ci ? [modulus(p.z).num] : [])]); const M = nice(Math.max(1, ...all.map(Math.abs)) * 1.15); const W = 420, O = W / 2, k = (O - 24) / M; const X = (v: number) => O + v * k, Y = (v: number) => O - v * k;
      const svg = s("svg", { viewBox: `0 0 ${W} ${W}`, class: "argand", role: "img", "aria-label": "Plan complexe" });
      svg.append(s("rect", { x: 1, y: 1, width: W - 2, height: W - 2, class: "ax-bg", rx: 6 }));
      const step = M / 5; for (let i = -5; i <= 5; i++) { const v = i * step; if (i === 0) continue; svg.append(s("line", { x1: X(v), y1: 0, x2: X(v), y2: W, class: "ax-grid" }), s("line", { x1: 0, y1: Y(v), x2: W, y2: Y(v), class: "ax-grid" }), s("text", { x: X(v), y: O + 13, class: "ax-t", "text-anchor": "middle", text: String(+v.toPrecision(3)) }), s("text", { x: O - 5, y: Y(v) + 4, class: "ax-t", "text-anchor": "end", text: String(+v.toPrecision(3)) })); }
      svg.append(s("line", { x1: 0, y1: O, x2: W, y2: O, class: "ax" }), s("line", { x1: O, y1: 0, x2: O, y2: W, class: "ax" }), s("text", { x: W - 8, y: O - 6, class: "ax-t", "text-anchor": "end", text: "Re" }), s("text", { x: O + 6, y: 12, class: "ax-t", text: "Im" }));
      pts.forEach((p, i) => { const c = COL[i % COL.length], x = X(p.z.re.toNumber()), y = Y(p.z.im.toNumber());
        if (ci) svg.append(s("circle", { cx: O, cy: O, r: modulus(p.z).num * k, fill: "none", stroke: c, "stroke-dasharray": "4 4", opacity: 0.6 }));
        svg.append(s("line", { x1: O, y1: O, x2: x, y2: y, stroke: c, "stroke-width": 1.5 }), s("circle", { cx: x, cy: y, r: 4, fill: c }), s("text", { x: x + 6, y: y - 6, class: "ax-n", fill: c, text: p.name }));
        if (cj && !p.z.im.isZero()) { const yc = Y(-p.z.im.toNumber()); svg.append(s("circle", { cx: x, cy: yc, r: 3.5, fill: "none", stroke: c, "stroke-width": 1.5 }), s("text", { x: x + 6, y: yc + 14, class: "ax-n", fill: c, text: `${p.name}̄` })); } });
      out.append(svg, table(["Point", "Affixe", "Module", "Argument"], pts.map(p => { if (p.z.isZero()) return [p.name, "0", "0", "—"]; const a = argument(p.z), m = modulus(p.z); return [p.name, algText(p.z), m.text + (/√/.test(m.text) ? ` ≈ ${m.num.toFixed(4)}` : ""), a.pi ? fracPi(a.pi) : `≈ ${a.rad.toFixed(4)} rad`]; }))); } });
}
