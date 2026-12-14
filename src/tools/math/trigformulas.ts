// Trigonometric identities checked on exact values (angles are rational multiples of π). Radicals √1, √2, √3, √6 only.
import { Q } from "./rational";
import { exactTrig } from "./trig";
type Alg = Map<number, Q>;                                   // squarefree radicand → rational coefficient
const SQ = [1, 2, 3, 6]; const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const clean = (m: Alg): Alg => { for (const [k, v] of m) if (v.isZero()) m.delete(k); return m; };
const aAdd = (a: Alg, b: Alg, s = 1): Alg => { const r = new Map(a); for (const [k, v] of b) r.set(k, (r.get(k) ?? Q.ZERO).add(s === 1 ? v : v.neg())); return clean(r); };
const aMul = (a: Alg, b: Alg): Alg => { const r: Alg = new Map(); for (const [k1, v1] of a) for (const [k2, v2] of b) { const g = gcd(k1, k2), k = (k1 * k2) / (g * g); r.set(k, (r.get(k) ?? Q.ZERO).add(v1.mul(v2).mul(Q.of(g)))); } return clean(r); };
const aScale = (a: Alg, q: Q): Alg => clean(new Map([...a].map(([k, v]) => [k, v.mul(q)])));
export function algText(a: Alg, tex = false): string {
  if (!a.size) return "0"; let D = 1n; for (const v of a.values()) D = (D * v.d) / (D === 1n ? 1n : gcdB(D, v.d)) ; const ks = [...a.keys()].sort((x, y) => y - x);
  const term = (k: number, c: bigint, first: boolean) => { const mag = c < 0n ? -c : c, r = k === 1 ? "" : tex ? `\\sqrt{${k}}` : `√${k}`; const body = k === 1 ? String(mag) : mag === 1n ? r : `${mag}${tex ? "" : ""}${r}`; return (c < 0n ? "−" : first ? "" : "+") + body; };
  const parts = ks.map((k, i) => { const v = a.get(k)!; return term(k, (v.n * D) / v.d, i === 0); }); const num = parts.join(" ").replace(/ ([+−])/g, " $1 ").replace(/^− /, "−");
  if (D === 1n) return num; const single = ks.length === 1 && parts[0].replace(/^[−]/, "").length > 0; return tex ? `\\frac{${num.replace(/−/g, "-")}}{${D}}` : single && !num.includes(" ") ? `${num}/${D}` : `(${num})/${D}`;
}
function gcdB(a: bigint, b: bigint): bigint { while (b) [a, b] = [b, a % b]; return a < 0n ? -a : a; }
/** value carrying both a float and (when available) an exact radical form */
export class E {
  constructor(public x: number, public a: Alg | null) {}
  static of(fn: "sin" | "cos", t: Q) { const e = exactTrig(fn, t), num = Math[fn](t.toNumber() * Math.PI); if (e === null || e === "undefined") return new E(num, null); return new E(num, clean(new Map([[e.k, e.c]]))); }
  static k(q: Q) { return new E(q.toNumber(), q.isZero() ? new Map() : new Map([[1, q]])); }
  add(o: E, s = 1) { return new E(this.x + s * o.x, this.a && o.a ? aAdd(this.a, o.a, s) : null); } sub(o: E) { return this.add(o, -1); }
  mul(o: E) { return new E(this.x * o.x, this.a && o.a ? aMul(this.a, o.a) : null); } scale(q: Q) { return new E(this.x * q.toNumber(), this.a ? aScale(this.a, q) : null); }
  text = () => (this.a ? algText(this.a) : null); tex = () => (this.a ? algText(this.a, true) : null);
}
const S = (t: Q) => E.of("sin", t), C = (t: Q) => E.of("cos", t), half = Q.of(1, 2);
export interface Formula { name: string; tex: string; lhs: (a: Q, b: Q) => E; rhs: (a: Q, b: Q) => E; needB: boolean; domain?: (a: Q, b: Q) => string | null }
export const FORMULAS: Record<string, Formula[]> = {
  add: [
    { name: "cos(a + b) = cos a cos b − sin a sin b", tex: "\\cos(a+b)=\\cos a\\cos b-\\sin a\\sin b", needB: true, lhs: (a, b) => C(a.add(b)), rhs: (a, b) => C(a).mul(C(b)).sub(S(a).mul(S(b))) },
    { name: "cos(a − b) = cos a cos b + sin a sin b", tex: "\\cos(a-b)=\\cos a\\cos b+\\sin a\\sin b", needB: true, lhs: (a, b) => C(a.sub(b)), rhs: (a, b) => C(a).mul(C(b)).add(S(a).mul(S(b))) },
    { name: "sin(a + b) = sin a cos b + cos a sin b", tex: "\\sin(a+b)=\\sin a\\cos b+\\cos a\\sin b", needB: true, lhs: (a, b) => S(a.add(b)), rhs: (a, b) => S(a).mul(C(b)).add(C(a).mul(S(b))) },
    { name: "sin(a − b) = sin a cos b − cos a sin b", tex: "\\sin(a-b)=\\sin a\\cos b-\\cos a\\sin b", needB: true, lhs: (a, b) => S(a.sub(b)), rhs: (a, b) => S(a).mul(C(b)).sub(C(a).mul(S(b))) }],
  dup: [
    { name: "cos 2a = cos²a − sin²a", tex: "\\cos 2a=\\cos^2a-\\sin^2a", needB: false, lhs: a => C(a.mul(Q.of(2))), rhs: a => C(a).mul(C(a)).sub(S(a).mul(S(a))) },
    { name: "cos 2a = 2cos²a − 1", tex: "\\cos 2a=2\\cos^2a-1", needB: false, lhs: a => C(a.mul(Q.of(2))), rhs: a => C(a).mul(C(a)).scale(Q.of(2)).sub(E.k(Q.ONE)) },
    { name: "cos 2a = 1 − 2sin²a", tex: "\\cos 2a=1-2\\sin^2a", needB: false, lhs: a => C(a.mul(Q.of(2))), rhs: a => E.k(Q.ONE).sub(S(a).mul(S(a)).scale(Q.of(2))) },
    { name: "sin 2a = 2 sin a cos a", tex: "\\sin 2a=2\\sin a\\cos a", needB: false, lhs: a => S(a.mul(Q.of(2))), rhs: a => S(a).mul(C(a)).scale(Q.of(2)) }],
  lin: [
    { name: "cos²a = (1 + cos 2a)/2", tex: "\\cos^2a=\\dfrac{1+\\cos 2a}{2}", needB: false, lhs: a => C(a).mul(C(a)), rhs: a => E.k(Q.ONE).add(C(a.mul(Q.of(2)))).scale(half) },
    { name: "sin²a = (1 − cos 2a)/2", tex: "\\sin^2a=\\dfrac{1-\\cos 2a}{2}", needB: false, lhs: a => S(a).mul(S(a)), rhs: a => E.k(Q.ONE).sub(C(a.mul(Q.of(2)))).scale(half) },
    { name: "cos³a = (3cos a + cos 3a)/4", tex: "\\cos^3a=\\dfrac{3\\cos a+\\cos 3a}{4}", needB: false, lhs: a => C(a).mul(C(a)).mul(C(a)), rhs: a => C(a).scale(Q.of(3)).add(C(a.mul(Q.of(3)))).scale(Q.of(1, 4)) },
    { name: "sin³a = (3sin a − sin 3a)/4", tex: "\\sin^3a=\\dfrac{3\\sin a-\\sin 3a}{4}", needB: false, lhs: a => S(a).mul(S(a)).mul(S(a)), rhs: a => S(a).scale(Q.of(3)).sub(S(a.mul(Q.of(3)))).scale(Q.of(1, 4)) },
    { name: "sin a cos a = (sin 2a)/2", tex: "\\sin a\\cos a=\\dfrac{\\sin 2a}{2}", needB: false, lhs: a => S(a).mul(C(a)), rhs: a => S(a.mul(Q.of(2))).scale(half) }],
  prod: [
    { name: "cos a cos b = [cos(a − b) + cos(a + b)]/2", tex: "\\cos a\\cos b=\\dfrac{\\cos(a-b)+\\cos(a+b)}{2}", needB: true, lhs: (a, b) => C(a).mul(C(b)), rhs: (a, b) => C(a.sub(b)).add(C(a.add(b))).scale(half) },
    { name: "sin a sin b = [cos(a − b) − cos(a + b)]/2", tex: "\\sin a\\sin b=\\dfrac{\\cos(a-b)-\\cos(a+b)}{2}", needB: true, lhs: (a, b) => S(a).mul(S(b)), rhs: (a, b) => C(a.sub(b)).sub(C(a.add(b))).scale(half) },
    { name: "sin a cos b = [sin(a + b) + sin(a − b)]/2", tex: "\\sin a\\cos b=\\dfrac{\\sin(a+b)+\\sin(a-b)}{2}", needB: true, lhs: (a, b) => S(a).mul(C(b)), rhs: (a, b) => S(a.add(b)).add(S(a.sub(b))).scale(half) },
    { name: "cos a + cos b = 2 cos((a+b)/2) cos((a−b)/2)", tex: "\\cos a+\\cos b=2\\cos\\dfrac{a+b}{2}\\cos\\dfrac{a-b}{2}", needB: true, lhs: (a, b) => C(a).add(C(b)), rhs: (a, b) => C(a.add(b).mul(half)).mul(C(a.sub(b).mul(half))).scale(Q.of(2)) },
    { name: "cos a − cos b = −2 sin((a+b)/2) sin((a−b)/2)", tex: "\\cos a-\\cos b=-2\\sin\\dfrac{a+b}{2}\\sin\\dfrac{a-b}{2}", needB: true, lhs: (a, b) => C(a).sub(C(b)), rhs: (a, b) => S(a.add(b).mul(half)).mul(S(a.sub(b).mul(half))).scale(Q.of(-2)) },
    { name: "sin a + sin b = 2 sin((a+b)/2) cos((a−b)/2)", tex: "\\sin a+\\sin b=2\\sin\\dfrac{a+b}{2}\\cos\\dfrac{a-b}{2}", needB: true, lhs: (a, b) => S(a).add(S(b)), rhs: (a, b) => S(a.add(b).mul(half)).mul(C(a.sub(b).mul(half))).scale(Q.of(2)) },
    { name: "sin a − sin b = 2 cos((a+b)/2) sin((a−b)/2)", tex: "\\sin a-\\sin b=2\\cos\\dfrac{a+b}{2}\\sin\\dfrac{a-b}{2}", needB: true, lhs: (a, b) => S(a).sub(S(b)), rhs: (a, b) => C(a.add(b).mul(half)).mul(S(a.sub(b).mul(half))).scale(Q.of(2)) }],
};
