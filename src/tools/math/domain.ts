// Domain of definition of a function of one variable, found numerically (sampling, sign changes, bisection) and written in French notation.
// Boundaries that are rational or ±√m are written exactly; anything else is approximate and flagged.
import { analyse, simpleRational } from "./variation";
export interface Domain { text: string; tex: string; approx: boolean; all: boolean }
const val = (f: (x: number) => number, x: number) => { try { return f(x); } catch { return NaN; } };
function snap(x: number): number { const r = simpleRational(x); if (r) return r[0] / r[1]; const m = simpleRational(x * x); return m && m[1] === 1 && m[0] <= 1000 ? Math.sign(x) * Math.sqrt(m[0]) : x; }
function boundary(x: number): { t: string; tex: string; exact: boolean } {
  const r = simpleRational(x); if (r) { const t = r[1] === 1 ? String(r[0]) : `${r[0]}/${r[1]}`; return { t: t.replace("-", "−"), tex: r[1] === 1 ? String(r[0]) : `${r[0] < 0 ? "-" : ""}\\frac{${Math.abs(r[0])}}{${r[1]}}`, exact: true }; }
  const m = simpleRational(x * x); if (m && m[1] === 1 && m[0] <= 1000) { const neg = x < 0; return { t: `${neg ? "−" : ""}√${m[0]}`, tex: `${neg ? "-" : ""}\\sqrt{${m[0]}}`, exact: true }; }
  const d = String(Math.round(x * 1e5) / 1e5); return { t: `≈ ${d}`, tex: `\\approx ${d}`, exact: false };
}
export function domainOf(F: (x: number) => number): Domain {
  const zero = () => 1;                                     // no critical points wanted: only holes and poles
  const pts: { x: number; kind: string }[] = []; for (const R of [20, 1000]) for (const c of analyse(F, zero, -R, R).cols) if ((c.kind === "pole" || c.kind === "bound") && !pts.some(p => Math.abs(p.x - snap(c.x)) < 1e-6 * Math.max(1, Math.abs(c.x)))) pts.push({ x: snap(c.x), kind: c.kind });
  pts.sort((a, b) => a.x - b.x);
  const xs = pts.map(p => p.x), edges = [-Infinity, ...xs, Infinity];
  const probe = (lo: number, hi: number) => (lo === -Infinity ? xs.length ? xs[0] - 1 : 0 : hi === Infinity ? lo + 1 : (lo + hi) / 2);
  const gaps = edges.slice(0, -1).map((lo, i) => ({ lo, hi: edges[i + 1], def: Number.isFinite(val(F, probe(lo, edges[i + 1]))) }));
  const incl = pts.map(p => p.kind !== "pole" && Number.isFinite(val(F, p.x)) && Math.abs(val(F, p.x)) < 1e12);
  const ivs: { lo: number; hi: number; loIn: boolean; hiIn: boolean }[] = [];
  gaps.forEach((g, i) => { if (!g.def) return; const last = ivs[ivs.length - 1];
    if (last && last.hi === g.lo && incl[i - 1]) { last.hi = g.hi; last.hiIn = i < xs.length ? incl[i] : false; }
    else ivs.push({ lo: g.lo, hi: g.hi, loIn: i > 0 && incl[i - 1], hiIn: i < xs.length && incl[i] }); });
  if (!ivs.length) return { text: "Df = ∅", tex: "D_f=\\varnothing", approx: false, all: false };
  let approx = false; const B = (x: number) => { const b = boundary(x); if (!b.exact) approx = true; return b; };
  const allDef = gaps.every(g => g.def);
  if (allDef && xs.every((_, i) => !incl[i])) {                                         // ℝ minus isolated points
    if (!xs.length) return { text: "Df = ℝ", tex: "D_f=\\mathbb{R}", approx: false, all: true };
    const bs = xs.map(B); return { text: `Df = ℝ \\ {${bs.map(b => b.t).join(" ; ")}}`, tex: `D_f=\\mathbb{R}\\setminus\\left\\{${bs.map(b => b.tex).join(";")}\\right\\}`, approx, all: false };
  }
  if (allDef && xs.every((_, i) => incl[i])) return { text: "Df = ℝ", tex: "D_f=\\mathbb{R}", approx: false, all: true };
  const parts = ivs.map(v => { const lo = v.lo === -Infinity ? { t: "−∞", tex: "-\\infty" } : B(v.lo), hi = v.hi === Infinity ? { t: "+∞", tex: "+\\infty" } : B(v.hi);
    const lb = v.lo === -Infinity || !v.loIn ? "]" : "[", rb = v.hi === Infinity || !v.hiIn ? "[" : "]"; return { t: `${lb}${lo.t} ; ${hi.t}${rb}`, tex: `\\left${lb}${lo.tex};${hi.tex}\\right${rb}` }; });
  return { text: `Df = ${parts.map(p => p.t).join(" ∪ ")}`, tex: `D_f=${parts.map(p => p.tex).join("\\cup ")}`, approx, all: false };
}
