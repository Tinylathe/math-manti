// Exact polynomials (multivariate, rational coefficients) and univariate Euclidean division.
import { Node, vars as astVars, toText } from "./expr";
import { Q } from "./rational";
import { evalQ } from "./numeric";
import { invalid, limit, unsupported } from "./result";

export const POLY_LIMITS = { maxTerms: 4000, maxDegree: 300, maxPower: 120 };
export type Poly = Map<string, Q>;                      // key: "x:2|y:1" (sorted), "" = constant
const keyOf = (m: Record<string, number>) => Object.keys(m).filter(k => m[k] > 0).sort().map(k => `${k}:${m[k]}`).join("|");
const parseKey = (k: string): Record<string, number> => { const m: Record<string, number> = {}; if (k) for (const p of k.split("|")) { const [v, e] = p.split(":"); m[v] = +e; } return m; };
const degOf = (k: string) => Object.values(parseKey(k)).reduce((a, b) => a + b, 0);

export const pConst = (c: Q): Poly => (c.isZero() ? new Map() : new Map([["", c]]));
export const pVar = (v: string): Poly => new Map([[`${v}:1`, Q.ONE]]);
function clean(p: Poly): Poly { for (const [k, c] of p) if (c.isZero()) p.delete(k); return p; }
export function pAdd(a: Poly, b: Poly, sign = 1): Poly {
  const r: Poly = new Map(a); for (const [k, c] of b) { const v = (r.get(k) ?? Q.ZERO).add(sign === 1 ? c : c.neg()); r.set(k, v); }
  if (r.size > POLY_LIMITS.maxTerms) throw limit(); return clean(r);
}
export const pNeg = (a: Poly): Poly => new Map([...a].map(([k, c]) => [k, c.neg()]));
export function pMul(a: Poly, b: Poly): Poly {
  if (a.size * b.size > 2_000_000) throw limit("Développement trop volumineux (limite de calcul atteinte).");
  const r: Poly = new Map();
  for (const [ka, ca] of a) { const ma = parseKey(ka); for (const [kb, cb] of b) {
    const m = { ...ma }; for (const [v, e] of Object.entries(parseKey(kb))) m[v] = (m[v] ?? 0) + e;
    const k = keyOf(m); if (degOf(k) > POLY_LIMITS.maxDegree) throw limit("Degré trop élevé."); r.set(k, (r.get(k) ?? Q.ZERO).add(ca.mul(cb)));
  } }
  if (r.size > POLY_LIMITS.maxTerms) throw limit(); return clean(r);
}
export function pPow(a: Poly, n: number): Poly {
  if (n > POLY_LIMITS.maxPower) throw limit("Exposant trop grand."); let r = pConst(Q.ONE), x = a, k = n;
  while (k > 0) { if (k & 1) r = pMul(r, x); k >>= 1; if (k) x = pMul(x, x); } return r;
}
/** Convert an AST into a polynomial; throws "unsupported" for anything that is not a polynomial with rational coefficients. */
export function toPoly(n: Node): Poly {
  switch (n.t) {
    case "num": return pConst(n.v);
    case "var": return pVar(n.n);
    case "const": throw unsupported("Expression non polynomiale (constante non rationnelle).");
    case "neg": return pNeg(toPoly(n.a));
    case "bin": {
      if (n.op === "+") return pAdd(toPoly(n.a), toPoly(n.b)); if (n.op === "-") return pAdd(toPoly(n.a), toPoly(n.b), -1);
      if (n.op === "*") return pMul(toPoly(n.a), toPoly(n.b));
      if (n.op === "/") { const d = astVars(n.b).size === 0 ? evalQ(n.b) : null; if (!d) throw unsupported("Expression non polynomiale (division par une expression non constante)."); if (d.isZero()) throw invalid("Division par zéro impossible."); return pMul(toPoly(n.a), pConst(d.inv())); }
      const e = astVars(n.b).size === 0 ? evalQ(n.b) : null;
      if (!e || !e.isInt() || e.sign() < 0) throw unsupported("Expression non polynomiale (exposant non entier naturel).");
      if (e.n > BigInt(POLY_LIMITS.maxPower)) throw limit("Exposant trop grand.");
      const base = toPoly(n.a); if (e.isZero()) { if (base.size === 0) throw invalid("0^0 n'est pas défini."); return pConst(Q.ONE); } return pPow(base, Number(e.n));
    }
    case "fn": { if (astVars(n).size === 0) { const v = evalQ(n); if (v) return pConst(v); } throw unsupported("Expression non polynomiale (fonction)."); }
  }
}
export const pVars = (p: Poly): string[] => [...new Set([...p.keys()].flatMap(k => Object.keys(parseKey(k))))].sort();
export function pDegree(p: Poly): number { let d = -Infinity; for (const k of p.keys()) d = Math.max(d, degOf(k)); return d; }
export function pEval(p: Poly, env: Record<string, Q>): Q {
  let s = Q.ZERO; for (const [k, c] of p) { let t = c; for (const [v, e] of Object.entries(parseKey(k))) { if (!(v in env)) throw invalid(`Valeur manquante pour ${v}.`); t = t.mul(env[v].pow(e)); } s = s.add(t); } return s;
}
export function pDiff(p: Poly, v: string): Poly {
  const r: Poly = new Map();
  for (const [k, c] of p) { const m = parseKey(k); const e = m[v] ?? 0; if (!e) continue; m[v] = e - 1; const nk = keyOf(m); r.set(nk, (r.get(nk) ?? Q.ZERO).add(c.mul(Q.of(e)))); }
  return clean(r);
}
// ---- display ----
const monoOrder = (a: string, b: string) => degOf(b) - degOf(a) || (a < b ? -1 : a > b ? 1 : 0);
function termText(c: Q, k: string, tex: boolean, first: boolean): string {
  const m = parseKey(k), vs = Object.keys(m).sort(); const abs = c.abs();
  const mono = vs.map(v => (m[v] === 1 ? v : tex ? `${v}^{${m[v]}}` : `${v}^${m[v]}`)).join(tex ? "" : "·");
  let coef = "";
  if (!vs.length) coef = abs.isInt() ? abs.n.toString() : tex ? `\\frac{${abs.n}}{${abs.d}}` : `${abs.n}/${abs.d}`;
  else if (!abs.eq(Q.ONE)) coef = abs.isInt() ? abs.n.toString() : tex ? `\\frac{${abs.n}}{${abs.d}}` : `(${abs.n}/${abs.d})`;
  const body = coef + (coef && mono && !tex ? "·" : "") + mono;
  return c.sign() < 0 ? (first ? "-" : tex ? " - " : " - ") + body : (first ? "" : " + ") + body;
}
export function pText(p: Poly, tex = false): string {
  if (!p.size) return "0"; return [...p].sort((a, b) => monoOrder(a[0], b[0])).map(([k, c], i) => termText(c, k, tex, i === 0)).join("");
}
export const pEq = (a: Poly, b: Poly) => pAdd(a, b, -1).size === 0;

// ---------------- univariate ----------------
export type UPoly = Q[];                                       // coefficients, index = degree, normalised (no trailing zeros)
const trim = (a: UPoly) => { while (a.length && a[a.length - 1].isZero()) a.pop(); return a; };
export function toUni(p: Poly, v: string): UPoly {
  const a: UPoly = []; for (const [k, c] of p) { const m = parseKey(k); const e = m[v] ?? 0; if (Object.keys(m).some(x => x !== v)) throw unsupported("Un seul indéterminé est pris en charge."); while (a.length <= e) a.push(Q.ZERO); a[e] = a[e].add(c); } return trim(a);
}
export const fromUni = (a: UPoly, v: string): Poly => { const p: Poly = new Map(); a.forEach((c, i) => { if (!c.isZero()) p.set(i === 0 ? "" : `${v}:${i}`, c); }); return p; };
export function uDivide(a: UPoly, b: UPoly): { q: UPoly; r: UPoly } {
  if (!b.length) throw invalid("Division par le polynôme nul impossible.");
  let r = a.slice(), q: UPoly = []; const lb = b[b.length - 1];
  while (r.length >= b.length) {
    const k = r.length - b.length, c = r[r.length - 1].div(lb); while (q.length <= k) q.push(Q.ZERO); q[k] = c;
    for (let i = 0; i < b.length; i++) r[i + k] = r[i + k].sub(c.mul(b[i])); r = trim(r.slice(0, r.length - 1).concat([]));
    // after cancelling the leading term the top entry is zero; ensure trimmed
  }
  return { q: trim(q), r: trim(r) };
}
export { toText };
