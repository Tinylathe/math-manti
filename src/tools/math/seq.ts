// Numerical sequences: explicit u_n = f(n) and first-order recurrence u_{n+1} = g(u_n). Exact in ℚ while possible, then floating point.
import { Q, bitLen } from "./rational";
import { Node, parse } from "./expr";
import { evalQ, compile } from "./numeric";
import { invalid, limit, undef } from "./result";
export const SEQ_LIMITS = { maxTerms: 500, maxBits: 4000 };
export interface Term { n: number; exact: Q | null; val: number }
export interface Analysis { monotone: string; arithmetic: Q | null; geometric: Q | null; bounded: string; limit: string; note: string[] }
const exactOK = (q: Q) => bitLen(q.n) + bitLen(q.d) < SEQ_LIMITS.maxBits;
export function explicitTerms(src: string, n0: number, count: number): Term[] {
  if (!Number.isInteger(n0) || n0 < 0 || n0 > 1e6) throw invalid("Le rang initial doit être un entier naturel."); if (!Number.isInteger(count) || count < 1 || count > SEQ_LIMITS.maxTerms) throw limit(`Entre 1 et ${SEQ_LIMITS.maxTerms} termes.`);
  const node = parse(src, { vars: ["n"] }); const fn = compile(node, ["n"]); const out: Term[] = [];
  for (let i = 0; i < count; i++) { const n = n0 + i; let ex: Q | null = null; try { ex = evalQ(node, { n: Q.of(n) }); } catch { ex = null; } if (ex && !exactOK(ex)) ex = null; const val = ex ? ex.toNumber() : fn([n]); if (!Number.isFinite(val)) throw undef(`u${n} n'est pas définie (la formule n'a pas de valeur réelle pour n = ${n}). Choisissez un autre rang initial.`); out.push({ n, exact: ex, val }); }
  return out;
}
export function recurrenceTerms(src: string, u0: string, n0: number, count: number): { terms: Term[]; g: (u: number) => number; node: Node } {
  if (!Number.isInteger(n0) || n0 < 0 || n0 > 1e6) throw invalid("Le rang initial doit être un entier naturel."); if (!Number.isInteger(count) || count < 1 || count > SEQ_LIMITS.maxTerms) throw limit(`Entre 1 et ${SEQ_LIMITS.maxTerms} termes.`);
  const node = parse(src, { vars: ["u"] }); const fn = compile(node, ["u"]); const q0 = Q.parse(u0.trim()); if (!q0) throw invalid("Le premier terme doit être un nombre rationnel (entier, fraction ou décimal).");
  const out: Term[] = [{ n: n0, exact: q0, val: q0.toNumber() }];
  for (let i = 1; i < count; i++) { const p = out[i - 1]; let ex: Q | null = null; if (p.exact) { try { ex = evalQ(node, { u: p.exact }); } catch { ex = null; } if (ex && !exactOK(ex)) ex = null; } const val = ex ? ex.toNumber() : fn([p.val]); if (!Number.isFinite(val)) throw undef(`u${n0 + i} n'est pas défini : g n'est pas définie en u${n0 + i - 1} = ${+p.val.toPrecision(10)}.`); out.push({ n: n0 + i, exact: ex, val }); }
  return { terms: out, g: u => fn([u]), node };
}
export function analyse(t: Term[]): Analysis {
  const note: string[] = []; const N = t.length; if (N < 2) return { monotone: "non déterminée (un seul terme)", arithmetic: null, geometric: null, bounded: "—", limit: "—", note };
  const cmp = (a: Term, b: Term) => (a.exact && b.exact ? a.exact.cmp(b.exact) : Math.abs(a.val - b.val) <= 1e-12 * Math.max(1, Math.abs(a.val), Math.abs(b.val)) ? 0 : a.val < b.val ? -1 : 1);
  let inc = true, dec = true, sinc = true, sdec = true; for (let i = 1; i < N; i++) { const c = cmp(t[i - 1], t[i]); if (c > 0) { inc = false; sinc = false; } if (c < 0) { dec = false; sdec = false; } if (c === 0) { sinc = false; sdec = false; } }
  const monotone = inc && dec ? "constante" : sinc ? "strictement croissante" : sdec ? "strictement décroissante" : inc ? "croissante" : dec ? "décroissante" : "non monotone";
  let arithmetic: Q | null = null, geometric: Q | null = null;
  if (t.every(x => x.exact)) { const d = t[1].exact!.sub(t[0].exact!); if (t.every((x, i) => i === 0 || x.exact!.sub(t[i - 1].exact!).eq(d))) arithmetic = d;
    if (!t[0].exact!.isZero()) { const r = t[1].exact!.div(t[0].exact!); if (t.every((x, i) => i === 0 || (!t[i - 1].exact!.isZero() && x.exact!.div(t[i - 1].exact!).eq(r)))) geometric = r; } }
  const vals = t.map(x => x.val), mn = Math.min(...vals), mx = Math.max(...vals);
  const bounded = `entre ${+mn.toPrecision(8)} et ${+mx.toPrecision(8)} sur les termes calculés`;
  const last = vals[N - 1], prev = vals[N - 2]; let lim: string;
  if (Math.abs(last) > 1e12) lim = last > 0 ? "diverge vers +∞ (observé)" : "diverge vers −∞ (observé)";
  else if (N >= 20 && Math.abs(last - prev) <= 1e-9 * Math.max(1, Math.abs(last))) lim = `semble converger vers ≈ ${+last.toPrecision(10)}`;
  else if (N >= 20 && (inc || dec) && Math.abs(last - prev) < Math.abs(vals[1] - vals[0])) lim = `évolution de plus en plus lente : convergence plausible (valeur actuelle ≈ ${+last.toPrecision(10)}) ; calculez plus de termes pour conclure`;
  else if (N >= 20) lim = "pas de tendance claire sur les termes calculés"; else lim = "trop peu de termes pour conjecturer une limite";
  note.push("Monotonie, bornes et limite sont observées sur les termes calculés : ce ne sont pas des démonstrations.");
  return { monotone, arithmetic, geometric, bounded, limit: lim, note };
}
export const partialSum = (t: Term[]): { exact: Q | null; val: number } => ({ exact: t.every(x => x.exact) ? t.reduce((a, x) => a.add(x.exact!), Q.ZERO) : null, val: t.reduce((a, x) => a + x.val, 0) });
