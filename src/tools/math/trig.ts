// Exact trigonometry on standard angles (multiples of π/6 and π/4), angle utilities, supported trigonometric equations.
import { Node, parse, vars as astVars, bin, num as nnum, vr, toText } from "./expr";
import { Q } from "./rational";
import { toPoly, toUni } from "./poly";
import { evalQ, compile } from "./numeric";
import { sqrtQ } from "./algebra";
import { invalid, unsupported, undef } from "./result";

export interface Ex { c: Q; k: 1 | 2 | 3 }            // value c·√k
export const exNum = (e: Ex) => e.c.toNumber() * Math.sqrt(e.k);
export function exText(e: Ex, tex = false): string {
  if (e.c.isZero()) return "0"; const ab = e.c.abs(), s = e.c.sign() < 0 ? "-" : "";
  if (e.k === 1) return s + (ab.isInt() ? ab.n.toString() : tex ? `\\frac{${ab.n}}{${ab.d}}` : `${ab.n}/${ab.d}`);
  const r = tex ? `\\sqrt{${e.k}}` : `√${e.k}`;
  if (ab.n === 1n && !ab.isInt() ) return tex ? `${s}\\frac{${r}}{${ab.d}}` : `${s}${r}/${ab.d}`;
  if (ab.isInt()) return `${s}${ab.eq(Q.ONE) ? "" : ab.n.toString()}${r}`;
  return tex ? `${s}\\frac{${ab.n}${r}}{${ab.d}}` : `${s}${ab.n}${r}/${ab.d}`;
}
const SIN_REF: Record<string, Ex> = { "0": { c: Q.ZERO, k: 1 }, "1/6": { c: Q.of(1, 2), k: 1 }, "1/4": { c: Q.of(1, 2), k: 2 }, "1/3": { c: Q.of(1, 2), k: 3 }, "1/2": { c: Q.ONE, k: 1 } };
const COS_REF: Record<string, Ex> = { "0": { c: Q.ONE, k: 1 }, "1/6": { c: Q.of(1, 2), k: 3 }, "1/4": { c: Q.of(1, 2), k: 2 }, "1/3": { c: Q.of(1, 2), k: 1 }, "1/2": { c: Q.ZERO, k: 1 } };
const TAN_REF: Record<string, Ex | null> = { "0": { c: Q.ZERO, k: 1 }, "1/6": { c: Q.of(1, 3), k: 3 }, "1/4": { c: Q.ONE, k: 1 }, "1/3": { c: Q.ONE, k: 3 }, "1/2": null };
const negEx = (e: Ex): Ex => ({ c: e.c.neg(), k: e.k });
export const isStandard = (t: Q) => [1n, 2n, 3n, 4n, 6n].includes(t.d);
/** t = angle/π as a rational. Returns exact value, "undefined" (tan at π/2 + kπ) or null when the angle is not a standard one. */
export function exactTrig(fn: "sin" | "cos" | "tan", t: Q): Ex | "undefined" | null {
  if (!isStandard(t)) return null;
  const m = ((t.n % (2n * t.d)) + 2n * t.d) % (2n * t.d); const a = Q.of(m, t.d);       // a ∈ [0,2)
  let ref = a, q = 0;
  if (a.cmp(Q.of(1, 2)) <= 0) { q = 1; ref = a; } else if (a.cmp(Q.ONE) <= 0) { q = 2; ref = Q.ONE.sub(a); } else if (a.cmp(Q.of(3, 2)) <= 0) { q = 3; ref = a.sub(Q.ONE); } else { q = 4; ref = Q.of(2).sub(a); }
  const key = ref.toString();
  if (fn === "sin") { const v = SIN_REF[key]; return q >= 3 ? negEx(v) : v; }
  if (fn === "cos") { const v = COS_REF[key]; return q === 2 || q === 3 ? negEx(v) : v; }
  const v = TAN_REF[key]; if (v === null) return "undefined"; return q === 2 || q === 4 ? negEx(v) : v;
}
/** arcsin/arccos/arctan of an exact value of the standard set → angle/π as Q (principal value). */
export function exactInverse(fn: "asin" | "acos" | "atan", v: Ex): Q | null {
  const cands = [Q.ZERO, Q.of(1, 6), Q.of(1, 4), Q.of(1, 3), Q.of(1, 2), Q.of(-1, 6), Q.of(-1, 4), Q.of(-1, 3), Q.of(-1, 2), Q.of(2, 3), Q.of(3, 4), Q.of(5, 6), Q.ONE];
  const fnn = fn === "asin" ? "sin" : fn === "acos" ? "cos" : "tan";
  for (const t of cands) {
    const inRange = fn === "asin" ? t.cmp(Q.of(-1, 2)) >= 0 && t.cmp(Q.of(1, 2)) <= 0 : fn === "acos" ? t.sign() >= 0 && t.cmp(Q.ONE) <= 0 : t.cmp(Q.of(-1, 2)) > 0 && t.cmp(Q.of(1, 2)) < 0;
    if (!inRange) continue; const e = exactTrig(fnn, t); if (e && e !== "undefined" && e.k === v.k && e.c.eq(v.c)) return t;
    if (e && e !== "undefined" && e.c.isZero() && v.c.isZero()) return t;
  }
  return null;
}
export const fracPi = (t: Q, tex = false): string => {
  if (t.isZero()) return "0"; const s = t.sign() < 0 ? "-" : "", a = t.abs(), pi = tex ? "\\pi" : "π";
  if (a.isInt()) return `${s}${a.n === 1n ? "" : a.n}${pi}`; return tex ? `${s}\\frac{${a.n === 1n ? "" : a.n}${pi}}{${a.d}}` : `${s}${a.n === 1n ? "" : a.n}${pi}/${a.d}`;
};
/** If the node equals c·π (c rational) return c. */
export function piMultiple(n: Node): Q | null {
  const sub = (x: Node): Node => x.t === "const" && x.n === "pi" ? vr("#") : x.t === "neg" ? { t: "neg", a: sub(x.a) } : x.t === "bin" ? { ...x, a: sub(x.a), b: sub(x.b) } : x.t === "fn" ? { ...x, a: x.a.map(sub) } : x;
  try { const p = toPoly(sub(n)); const c = toUni(p, "#"); if (c.length === 2 && c[0].isZero()) return c[1]; if (c.length === 0) return Q.ZERO; return null; } catch { return null; }
}
export const degToPi = (d: Q) => d.div(Q.of(180)); export const piToDeg = (t: Q) => t.mul(Q.of(180));
export function normalizeAngle(t: Q): { principal: Q; signed: Q; turns: bigint } {       // all in units of π
  const two = Q.of(2); const turns = (() => { let f = t.n / (t.d * 2n); if (t.n < 0n && (t.n % (t.d * 2n)) !== 0n) f -= 1n; return f; })();
  const principal = t.sub(two.mul(Q.of(turns))); const signed = principal.cmp(Q.ONE) > 0 ? principal.sub(two) : principal; return { principal, signed, turns };
}
export const referenceAngle = (t: Q): Q => { const a = normalizeAngle(t).principal; return a.cmp(Q.of(1, 2)) <= 0 ? a : a.cmp(Q.ONE) <= 0 ? Q.ONE.sub(a) : a.cmp(Q.of(3, 2)) <= 0 ? a.sub(Q.ONE) : Q.of(2).sub(a); };
export const quadrant = (t: Q): string => { const a = normalizeAngle(t).principal; if (a.isZero()) return "axe des abscisses (positif)"; if (a.eq(Q.of(1, 2))) return "axe des ordonnées (positif)"; if (a.eq(Q.ONE)) return "axe des abscisses (négatif)"; if (a.eq(Q.of(3, 2))) return "axe des ordonnées (négatif)"; return a.cmp(Q.of(1, 2)) < 0 ? "1er quadrant" : a.cmp(Q.ONE) < 0 ? "2e quadrant" : a.cmp(Q.of(3, 2)) < 0 ? "3e quadrant" : "4e quadrant"; };

// ---------------- supported trigonometric equations:  f(p·x + q) = a ----------------
export interface TrigSolution { lines: { label: string; text: string; tex: string }[]; exactAngle: boolean; note?: string; checks: { x: number; ok: boolean }[] }
/** f ∈ {sin,cos,tan}; p x + q is linear with rational coefficients; a is a real constant (numbers, √, π allowed). Unit rad (π symbolic) or deg. */
export function solveTrigEquation(src: string, unit: "rad" | "deg"): TrigSolution {
  const parts = src.split("="); if (parts.length !== 2) throw invalid("Écrivez l'équation sous la forme sin(2x + pi/3) = 1/2.");
  const L = parse(parts[0]), R = parse(parts[1]);
  if (L.t !== "fn" || !["sin", "cos", "tan"].includes(L.n)) throw unsupported("Formes prises en charge : sin(u) = a, cos(u) = a, tan(u) = a avec u = p·x + q.");
  if (astVars(R).size) throw unsupported("Le second membre doit être une constante.");
  const fn = L.n as "sin" | "cos" | "tan"; const U = L.a[0];
  const vs = astVars(U); if (vs.size !== 1) throw unsupported("L'argument doit contenir exactement une inconnue.");
  const v = [...vs][0];
  // u = p x + q  with p rational, q = c·π (rad) or rational (deg)
  const sub = (x: Node): Node => x.t === "const" && x.n === "pi" ? vr("#") : x.t === "neg" ? { t: "neg", a: sub(x.a) } : x.t === "bin" ? { ...x, a: sub(x.a), b: sub(x.b) } : x.t === "fn" ? { ...x, a: x.a.map(sub) } : x;
  let P; try { P = toPoly(sub(U)); } catch { throw unsupported("L'argument doit être de la forme p·x + q (p, q rationnels)."); }
  let p = Q.ZERO, qq = Q.ZERO;
  for (const [k, c] of P) { if (k === `${v}:1`) p = c; else if (k === "") { if (unit === "deg") qq = c; else throw unsupported("En radians, la constante de l'argument doit être un multiple de π."); } else if (k === "#:1") { if (unit === "rad") qq = c; else throw unsupported("Utilisez des degrés sans π dans l'argument."); } else throw unsupported("L'argument doit être de la forme p·x + q (p, q rationnels)."); }
  if (p.isZero()) throw unsupported("L'argument ne dépend pas de l'inconnue.");
  const full = unit === "rad" ? Q.of(2) : Q.of(360), half = unit === "rad" ? Q.ONE : Q.of(180);      // units: π for rad, degrees for deg
  const fmt = (c: Q, tex = false) => unit === "rad" ? fracPi(c, tex) : (c.isInt() ? c.n.toString() : tex ? `\\frac{${c.n}}{${c.d}}` : `${c.n}/${c.d}`) + (tex ? "^\\circ" : "°");
  const rhsNum = compile(R, [])([]); if (!Number.isFinite(rhsNum)) throw undef();
  // find α (in units) with f(α) = a, principal value
  const toExUnits = (t: Q) => (unit === "rad" ? t : t.div(Q.of(180)));                                  // in π
  let alpha: Q | null = null;
  const exactRhs = (() => { // exact a as c√k?
    const q = evalQ(R); if (q) return { c: q, k: 1 as const };
    for (const k of [2, 3] as const) { const r = (rhsNum * rhsNum) / k; for (const d of [1, 2, 3, 4, 6, 8, 12]) { const c2 = Math.round(r * d * d) ; if (Math.abs(r * d * d - c2) < 1e-12 && c2 >= 0) { const sq = Math.round(Math.sqrt(c2)); if (sq * sq === c2) { const val = (sq / d) * Math.sqrt(k) * Math.sign(rhsNum || 1); if (Math.abs(val - rhsNum) < 1e-12 && R.t !== "num") return { c: Q.of(Math.sign(rhsNum || 1) * sq, d), k }; } } } }
    return null; })();
  const inv = fn === "sin" ? "asin" : fn === "cos" ? "acos" : "atan";
  if ((fn === "sin" || fn === "cos") && Math.abs(rhsNum) > 1 + 1e-15) return { lines: [{ label: "Solutions", text: "Aucune solution (|a| > 1).", tex: "\\varnothing" }], exactAngle: true, checks: [] };
  if (exactRhs) { const t = exactInverse(inv, exactRhs); if (t) alpha = unit === "rad" ? t : piToDeg(t); }
  const lines: TrigSolution["lines"] = [], checks: TrigSolution["checks"] = [];
  const two = (c: Q) => c;                                        // helper
  const fam = (base: Q, period: Q) => { const x0 = base.sub(qq).div(p), step = period.div(p.abs()); return { x0, step }; };
  const emit = (label: string, base: Q | null, period: Q, sign?: string) => {
    if (base === null) return;
    const { x0, step } = fam(base, period);
    lines.push({ label, text: `${v} = ${fmt(x0)} + k·${fmt(step)},  k ∈ ℤ`, tex: `${v} = ${fmt(x0, true)} + k\\cdot ${fmt(step, true)},\; k\\in\\mathbb{Z}` });
    const stepN = unit === "rad" ? Math.PI : 1; for (const k of [-1, 0, 2]) { const X = (x0.toNumber() + k * step.toNumber()) * stepN; const arg = p.toNumber() * X + (unit === "rad" ? qq.toNumber() * Math.PI : qq.toNumber()); const th = unit === "rad" ? arg : arg * Math.PI / 180; const val = fn === "sin" ? Math.sin(th) : fn === "cos" ? Math.cos(th) : Math.tan(th); checks.push({ x: X, ok: Math.abs(val - rhsNum) < 1e-9 * Math.max(1, Math.abs(rhsNum)) }); }
    void sign; void two;
  };
  if (alpha === null) {
    // non standard: symbolic arcsin/arccos/arctan with numerical approximation
    const a0 = fn === "sin" ? Math.asin(rhsNum) : fn === "cos" ? Math.acos(rhsNum) : Math.atan(rhsNum); const aU = unit === "rad" ? a0 / Math.PI : a0 * 180 / Math.PI;
    const name = fn === "sin" ? "arcsin" : fn === "cos" ? "arccos" : "arctan"; const ap = `${name}(${toText(R)})`;
    const stepTxt = (per: Q) => fmt(per.div(p.abs()));
    const base = (s: number) => `(${s < 0 ? "-" : ""}${ap}${unit === "rad" ? "" : ""} ${qq.isZero() ? "" : "− " + fmt(qq)})/${p.n === 1n && p.d === 1n ? "1" : p.toString()}`;
    lines.push({ label: "Solutions (valeurs approchées)", text: `${v} ≈ ${(((aU - qq.toNumber()) / p.toNumber())).toPrecision(10)} ${unit === "rad" ? "π" : "°"} + k·${stepTxt(fn === "tan" ? half : full)},  k ∈ ℤ   (famille 1)`, tex: "" });
    if (fn !== "tan") lines.push({ label: "", text: fn === "sin" ? `${v} ≈ ${(((half.toNumber() - aU - qq.toNumber()) / p.toNumber())).toPrecision(10)} ${unit === "rad" ? "π" : "°"} + k·${stepTxt(full)},  k ∈ ℤ   (famille 2)` : `${v} ≈ ${(((-aU - qq.toNumber()) / p.toNumber())).toPrecision(10)} ${unit === "rad" ? "π" : "°"} + k·${stepTxt(full)},  k ∈ ℤ   (famille 2)`, tex: "" });
    void base; void ap; void toExUnits;
    return { lines, exactAngle: false, note: "Valeur non standard : angles donnés en valeur approchée.", checks };
  }
  if (fn === "sin") { emit("Famille 1", alpha, full); const b2 = half.sub(alpha); if (!b2.sub(alpha).div(full).isInt()) emit("Famille 2", b2, full); }
  else if (fn === "cos") { emit("Famille 1", alpha, full); if (!alpha.isZero() && !alpha.eq(half)) emit("Famille 2", alpha.neg(), full); }
  else emit("Solutions", alpha, half);
  void bin; void nnum;
  return { lines, exactAngle: true, checks };
}
export { sqrtQ };
