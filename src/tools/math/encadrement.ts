// Exact interval arithmetic with open/closed bounds (encadrements, 1ère Bac SM). x and y are independent variables.
import { Q } from "./rational";
import { type Iv, parseIntervals, ivText } from "./discrete";
import { invalid } from "./result";
export interface B { lo: Q; hi: Q; loC: boolean; hiC: boolean }
export const fromText = (src: string, name: string): B => { const iv = parseIntervals(src); if (iv.length !== 1 || !iv[0].lo.v || !iv[0].hi.v) throw invalid(`${name} : saisissez un seul intervalle borné, par exemple [1 ; 3[.`);
  if (iv[0].lo.v.eq(iv[0].hi.v)) throw invalid(`${name} : l'intervalle doit contenir plusieurs valeurs.`); return { lo: iv[0].lo.v, hi: iv[0].hi.v, loC: iv[0].lo.closed, hiC: iv[0].hi.closed }; };
export const toIv = (b: B): Iv => ({ lo: { v: b.lo, inf: 0, closed: b.loC }, hi: { v: b.hi, inf: 0, closed: b.hiC } });
export const text = (b: B) => ivText([toIv(b)]);
export const neg = (b: B): B => ({ lo: b.hi.neg(), hi: b.lo.neg(), loC: b.hiC, hiC: b.loC });
export const add = (a: B, b: B): B => ({ lo: a.lo.add(b.lo), hi: a.hi.add(b.hi), loC: a.loC && b.loC, hiC: a.hiC && b.hiC });
export const sub = (a: B, b: B) => add(a, neg(b));
export const scale = (a: B, k: Q): B => (k.n >= 0n ? (k.n === 0n ? { lo: Q.ZERO, hi: Q.ZERO, loC: true, hiC: true } : { lo: a.lo.mul(k), hi: a.hi.mul(k), loC: a.loC, hiC: a.hiC }) : scale(neg(a), k.neg()));
type Cand = [Q, boolean];
const attained = (p: Q, pc: boolean, q: Q, qc: boolean) => (pc && qc) || (p.n === 0n && pc) || (q.n === 0n && qc);
export function mul(a: B, b: B): B {
  const c: Cand[] = [[a.lo, a.loC, b.lo, b.loC], [a.lo, a.loC, b.hi, b.hiC], [a.hi, a.hiC, b.lo, b.loC], [a.hi, a.hiC, b.hi, b.hiC]].map(([p, pc, q, qc]) => [(p as Q).mul(q as Q), attained(p as Q, pc as boolean, q as Q, qc as boolean)] as Cand);
  const pick = (dir: 1 | -1): Cand => c.reduce((m, x) => { const k = x[0].cmp(m[0]) * dir; return k > 0 || (k === 0 && x[1]) ? [x[0], x[1] || (k === 0 && m[1])] as Cand : m; });
  const lo = pick(-1), hi = pick(1); return { lo: lo[0], hi: hi[0], loC: lo[1], hiC: hi[1] };
}
export const crossesZero = (b: B) => b.lo.n <= 0n && b.hi.n >= 0n;
export function inv(b: B): B { if (crossesZero(b)) throw invalid("Le dénominateur peut s'annuler (0 appartient à l'encadrement) : on ne peut pas encadrer l'inverse."); return { lo: b.hi.inv(), hi: b.lo.inv(), loC: b.hiC, hiC: b.loC }; }
export const div = (a: B, b: B) => mul(a, inv(b));
export function abs(b: B): B { if (b.lo.n >= 0n) return b; if (b.hi.n <= 0n) return neg(b); const m = b.hi.cmp(b.lo.neg()); const hiV = m > 0 ? b.hi : b.lo.neg(); return { lo: Q.ZERO, hi: hiV, loC: true, hiC: m > 0 ? b.hiC : m < 0 ? b.loC : b.hiC || b.loC }; }
export function square(b: B): B { const s = (x: Q) => x.mul(x); if (b.lo.n >= 0n) return { lo: s(b.lo), hi: s(b.hi), loC: b.loC, hiC: b.hiC }; if (b.hi.n <= 0n) return { lo: s(b.hi), hi: s(b.lo), loC: b.hiC, hiC: b.loC };
  const m = s(b.hi).cmp(s(b.lo)); return { lo: Q.ZERO, hi: m >= 0 ? s(b.hi) : s(b.lo), loC: true, hiC: m > 0 ? b.hiC : m < 0 ? b.loC : b.hiC || b.loC }; }
/** exact square root text of a rational endpoint: perfect squares stay rational, others stay as √(p/q) */
export function sqrtText(x: Q): string { const r = (n: bigint) => { if (n < 0n) return null; let s = BigInt(Math.floor(Math.sqrt(Number(n)))); while (s * s > n) s--; while ((s + 1n) * (s + 1n) <= n) s++; return s * s === n ? s : null; };
  const a = r(x.n), b = r(x.d); if (a !== null && b !== null) return Q.of(a, b).toString(); return `√${x.d === 1n ? x.n : `(${x})`}`; }
/** inequality text "lo ⋈ E ⋈ hi" for an expression E. */
export const chain = (b: B, e: string) => `${b.lo} ${b.loC ? "≤" : "<"} ${e} ${b.hiC ? "≤" : "<"} ${b.hi}`;
