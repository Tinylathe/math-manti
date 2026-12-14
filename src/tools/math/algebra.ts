// Linear / quadratic equations (exact), radicals, linear systems (exact Gauss-Jordan), complex arithmetic.
import { Node, parse, vars as astVars, toText } from "./expr";
import { Q, absB } from "./rational";
import { toPoly, toUni, UPoly, pAdd, Poly, pVars, pDegree, pText, fromUni } from "./poly";
import { qRoot } from "./numeric";
import { invalid, limit, unsupported, undef } from "./result";

// ---------- radicals: sqrt of a nonnegative rational as  s·√k  (k squarefree integer) ----------
function squarefree(n: bigint): { s: bigint; k: bigint } {
  let s = 1n, k = n; if (n <= 1n) return { s: 1n, k: n };
  for (let p = 2n; p * p <= k && p < 1_000_000n; p += p === 2n ? 1n : 2n) { while (k % (p * p) === 0n) { k /= p * p; s *= p; } }
  return { s, k };
}
/** √x for x ≥ 0 rational: returns coef (rational) and k squarefree integer with √x = coef √k (k = 1 means rational). Large primes squares are not detected: documented. */
export function sqrtQ(x: Q): { c: Q; k: bigint } {
  if (x.sign() < 0) throw undef();
  const exact = qRoot(x, 2n); if (exact) return { c: exact, k: 1n };
  // √(n/d) = √(n d)/d
  const nd = x.n * x.d, { s, k } = squarefree(nd); return { c: Q.of(s, x.d), k };
}
/** a + b√k element of the field ℚ(√k) (k any integer, k<0 gives ℚ(i√|k|)). */
export class Quad {
  constructor(public a: Q, public b: Q, public k: bigint) {}
  mul(o: Quad) { return new Quad(this.a.mul(o.a).add(this.b.mul(o.b).mul(Q.of(this.k))), this.a.mul(o.b).add(this.b.mul(o.a)), this.k); }
  add(o: Quad) { return new Quad(this.a.add(o.a), this.b.add(o.b), this.k); }
  scale(c: Q) { return new Quad(this.a.mul(c), this.b.mul(c), this.k); }
  isZero() { return this.a.isZero() && this.b.isZero(); }
}
export interface Root { re: Q; im: Q; k: bigint; kind: "rational" | "real-radical" | "complex" }       // value re ± im·√k   (k<0 -> √k=i√|k|)

export interface EqResult {
  kind: "identity" | "none" | "linear" | "quadratic"; variable: string; coeffs: Q[]; normalized: string;
  delta?: Q; roots: { text: string; tex: string; approx: string; exact: boolean; value: { re: number; im: number }; verified: boolean }[]; realCount: number; note?: string;
}
const fq = (q: Q) => (q.isInt() ? q.n.toString() : `${q.n}/${q.d}`);
const num = (q: Q) => q.toNumber();
function radText(c: Q, k: bigint, tex: boolean) { // c√k  (k>1)
  const ab = c.abs(); const body = tex ? `\\sqrt{${k}}` : `√${k}`;
  if (ab.eq(Q.ONE)) return body; return ab.isInt() ? `${ab.n}${tex ? "" : "·"}${body}` : (tex ? `\\frac{${ab.n}}{${ab.d}}${body}` : `(${ab.n}/${ab.d})·${body}`);
}
function fmtRoot(p: Q, c: Q, k: bigint, sign: 1 | -1, complex: boolean, tex: boolean): string {
  // p + sign * c * √k  (k>0) or p + sign*c*i√k when complex
  const rad = k === 1n ? "" : radText(c, k, tex); const imag = complex ? (tex ? "\\mathrm{i}" : "i") : "";
  const coefAbs = c.abs(); let part: string;
  if (k === 1n) part = complex ? (coefAbs.eq(Q.ONE) ? imag : `${fq(coefAbs)}${tex ? "" : "·"}${imag}`) : fq(coefAbs);
  else part = complex ? `${imag}${tex ? "" : "·"}${rad}` : rad;
  if (k === 1n && !complex) { const v = p.add(sign === 1 ? coefAbs : coefAbs.neg()); return fq(v); }
  const s = sign === 1 ? "+" : "-";
  if (p.isZero()) return (sign === 1 ? "" : "-") + part;
  return `${fq(p)} ${s} ${part}`;
}
const horner = (co: UPoly, x: Q) => co.reduceRight((acc, c) => acc.mul(x).add(c), Q.ZERO);
function evalQuad(co: UPoly, r: Quad): Quad { // Horner in ℚ(√k)
  let acc = new Quad(Q.ZERO, Q.ZERO, r.k); for (let i = co.length - 1; i >= 0; i--) { acc = acc.mul(r).add(new Quad(co[i], Q.ZERO, r.k)); } return acc;
}
/** Solve a first or second degree equation given as text ("lhs = rhs" or an expression equal to 0). */
export function solveEquation(src: string, complex = false): EqResult {
  const parts = src.split("="); if (parts.length > 2) throw invalid("Une seule égalité est attendue.");
  const L = parse(parts[0]), R = parts.length === 2 ? parse(parts[1]) : parse("0");
  const vs = new Set([...astVars(L), ...astVars(R)]); if (vs.size > 1) throw unsupported("Une seule inconnue est prise en charge.");
  const v = [...vs][0] ?? "x";
  let P: Poly; try { P = pAdd(toPoly(L), toPoly(R), -1); } catch (e: any) { if (e?.status === "unsupported") throw unsupported("Seules les équations qui se ramènent à un polynôme de degré 1 ou 2 sont prises en charge."); throw e; }
  const co = toUni(P, v); const deg = co.length - 1;
  const normalized = `${co.length ? pText(fromUni(co, v)) : "0"} = 0`;
  const base: EqResult = { kind: "none", variable: v, coeffs: co, normalized, roots: [], realCount: 0 };
  if (deg > 2) throw unsupported("Degré supérieur à 2 : équation non prise en charge.");
  if (deg < 0) return { ...base, kind: "identity" };
  if (deg === 0) return { ...base, kind: "none" };
  if (deg === 1) {
    const x = co[0].neg().div(co[1]); const ok = co[1].mul(x).add(co[0]).isZero();
    return { ...base, kind: "linear", roots: [{ text: fq(x), tex: texQ(x), approx: x.decimal(10).text + (x.decimal(10).exact ? "" : "…"), exact: true, value: { re: num(x), im: 0 }, verified: ok }], realCount: 1 };
  }
  const [c, b, a] = co as [Q, Q, Q];
  const delta = b.mul(b).sub(Q.of(4).mul(a).mul(c)); const base2 = { ...base, kind: "quadratic" as const, delta };
  const twoA = Q.of(2).mul(a), p = b.neg().div(twoA);
  if (delta.isZero()) return { ...base2, roots: [{ text: fq(p), tex: texQ(p), approx: p.decimal(10).text, exact: true, value: { re: num(p), im: 0 }, verified: horner(co, p).isZero() }], realCount: 1, note: "Racine double." };
  const neg = delta.sign() < 0; const { c: sc, k } = sqrtQ(neg ? delta.neg() : delta);   // √|Δ| = sc√k
  const half = sc.div(twoA.abs()).mul(Q.ONE);                                           // |sqrt|/|2a|
  if (neg && !complex) return { ...base2, roots: [], realCount: 0, note: "Δ < 0 : aucune solution réelle." };
  const roots = ([1, -1] as const).map(sg => {
    const exactRational = !neg && k === 1n;
    const re = p, im = half;
    const val = neg ? { re: num(re), im: sg * num(im) * Math.sqrt(Number(k)) } : { re: num(re) + sg * num(im) * Math.sqrt(Number(k)), im: 0 };
    // exact verification in ℚ(√(±k)): root = p + sg*half*√(±k)
    const kk = neg ? -k : k; const rootQ = new Quad(re, sg === 1 ? im : im.neg(), kk);
    const ver = exactRational ? horner(co, re.add(sg === 1 ? im : im.neg())).isZero() : evalQuad(co, rootQ).isZero();
    const text = fmtRoot(re, im, k, sg, neg, false), tex = fmtRoot(re, im, k, sg, neg, true);
    const approx = neg ? `${fixed(val.re)} ${val.im < 0 ? "-" : "+"} ${fixed(Math.abs(val.im))}i` : fixed(val.re);
    return { text, tex, approx, exact: true, value: val, verified: ver };
  });
  return { ...base2, roots, realCount: neg ? 0 : 2 };
}
const fixed = (x: number) => { const s = Number(x.toPrecision(12)).toString(); return s === "-0" ? "0" : s; };
const texQ = (q: Q) => (q.isInt() ? q.n.toString() : `${q.n < 0n ? "-" : ""}\\frac{${absB(q.n)}}{${q.d}}`);
function polyAsText(co: UPoly, v: string) { return co.map((c, i) => [c, i] as const).filter(([c]) => !c.isZero()).reverse().map(([c, i]) => `(${c.n}/${c.d})${i ? `*${v}^${i}` : ""}`).join("+") || "0"; }

// ---------------- linear systems ----------------
export interface LinSys { status: "unique" | "none" | "infinite"; vars: string[]; rref: Q[][]; rank: number; solution?: Q[]; pivots: number[]; free: number[]; param?: { var: string; expr: string }[]; approximate?: false; residual?: number }
export function parseSystemEquations(lines: string[]): { A: Q[][]; vars: string[] } {
  const rows: Poly[] = []; const all = new Set<string>();
  for (const ln of lines) { if (!ln.trim()) continue; const p = ln.split("="); if (p.length !== 2) throw invalid("Chaque équation doit contenir exactement un signe « = »."); const poly = pAdd(toPoly(parse(p[0])), toPoly(parse(p[1])), -1); for (const v of pVars(poly)) all.add(v); if (pDegree(poly) > 1) throw unsupported("Système non linéaire : non pris en charge."); rows.push(poly); }
  if (!rows.length) throw invalid("Saisissez au moins une équation.");
  const vs = [...all].sort(); if (!vs.length) throw invalid("Aucune inconnue dans le système."); if (vs.length > 12 || rows.length > 24) throw limit();
  for (const poly of rows) for (const k of poly.keys()) if (k.includes("|")) throw unsupported("Système non linéaire : non pris en charge.");
  const A = rows.map(poly => [...vs.map(v => poly.get(`${v}:1`) ?? Q.ZERO), (poly.get("") ?? Q.ZERO).neg()]);
  return { A, vars: vs };
}
export function solveLinear(Aug: Q[][], names: string[]): LinSys {
  const m = Aug.length, n = names.length; if (m > 30 || n > 20) throw limit();
  const M = Aug.map(r => r.slice()); const pivots: number[] = []; let row = 0;
  for (let col = 0; col < n && row < m; col++) {
    let p = -1; for (let i = row; i < m; i++) if (!M[i][col].isZero()) { p = i; break; }
    if (p < 0) continue; [M[row], M[p]] = [M[p], M[row]];
    const pv = M[row][col]; M[row] = M[row].map(x => x.div(pv));
    for (let i = 0; i < m; i++) if (i !== row && !M[i][col].isZero()) { const f = M[i][col]; M[i] = M[i].map((x, j) => x.sub(f.mul(M[row][j]))); }
    pivots.push(col); row++;
  }
  const rank = pivots.length;
  for (let i = rank; i < m; i++) if (M[i].slice(0, n).every(x => x.isZero()) && !M[i][n].isZero()) return { status: "none", vars: names, rref: M, rank, pivots, free: [] };
  const free = [...Array(n).keys()].filter(c => !pivots.includes(c));
  if (!free.length) return { status: "unique", vars: names, rref: M, rank, pivots, free, solution: pivots.map((_, i) => M[i][n]) };
  const params = free.map((c, i) => `t${free.length > 1 ? i + 1 : ""}`);
  const param = names.map((nm, c) => {
    const fi = free.indexOf(c); if (fi >= 0) return { var: nm, expr: params[fi] };
    const r = pivots.indexOf(c); let s = fq(M[r][n]);
    free.forEach((fc, i) => { const co = M[r][fc].neg(); if (!co.isZero()) s += ` ${co.sign() < 0 ? "-" : "+"} ${co.abs().eq(Q.ONE) ? "" : fq(co.abs()) + "·"}${params[i]}`; });
    return { var: nm, expr: s.replace(/^0 \+ /, "").replace(/^0 - /, "-") };
  });
  return { status: "infinite", vars: names, rref: M, rank, pivots, free, param };
}
/** Numerical Gauss elimination with partial pivoting for inexact (irrational) coefficients. */
export function solveLinearFloat(Aug: number[][], tol = 1e-10): { status: "unique" | "none" | "infinite"; solution?: number[]; rank: number } {
  const m = Aug.length, n = Aug[0].length - 1, M = Aug.map(r => r.slice()); let row = 0; const scale = Math.max(1, ...Aug.flat().map(Math.abs));
  for (let col = 0; col < n && row < m; col++) {
    let p = row; for (let i = row + 1; i < m; i++) if (Math.abs(M[i][col]) > Math.abs(M[p][col])) p = i;
    if (Math.abs(M[p][col]) < tol * scale) continue; [M[row], M[p]] = [M[p], M[row]];
    for (let i = 0; i < m; i++) if (i !== row) { const f = M[i][col] / M[row][col]; for (let j = col; j <= n; j++) M[i][j] -= f * M[row][j]; }
    row++;
  }
  for (let i = row; i < m; i++) if (Math.abs(M[i][n]) > tol * scale) return { status: "none", rank: row };
  if (row < n) return { status: "infinite", rank: row };
  return { status: "unique", rank: row, solution: Array.from({ length: n }, (_, i) => { const r = M.findIndex(rr => Math.abs(rr[i]) > tol * scale); return M[r][n] / M[r][i]; }) };
}

// ---------------- Gaussian rationals ----------------
export class CQ {
  constructor(public re: Q, public im: Q) {}
  static of(re: Q | number, im: Q | number = 0) { return new CQ(re instanceof Q ? re : Q.of(re), im instanceof Q ? im : Q.of(im)); }
  add(o: CQ) { return new CQ(this.re.add(o.re), this.im.add(o.im)); } sub(o: CQ) { return new CQ(this.re.sub(o.re), this.im.sub(o.im)); }
  mul(o: CQ) { return new CQ(this.re.mul(o.re).sub(this.im.mul(o.im)), this.re.mul(o.im).add(this.im.mul(o.re))); }
  conj() { return new CQ(this.re, this.im.neg()); } norm2() { return this.re.mul(this.re).add(this.im.mul(this.im)); }
  div(o: CQ) { const n = o.norm2(); if (n.isZero()) throw undef("Division par zéro impossible."); const t = this.mul(o.conj()); return new CQ(t.re.div(n), t.im.div(n)); }
  pow(e: bigint): CQ { if (e < 0n) return CQ.of(1).div(this.pow(-e)); if (e > 5000n) throw limit(); let r = CQ.of(1), x: CQ = this, k = e; while (k > 0n) { if (k & 1n) r = r.mul(x); k >>= 1n; if (k) x = x.mul(x); } return r; }
  isZero() { return this.re.isZero() && this.im.isZero(); } neg() { return new CQ(this.re.neg(), this.im.neg()); }
  num() { return { re: this.re.toNumber(), im: this.im.toNumber() }; }
}
/** exact Gaussian-rational evaluation; returns null when the expression leaves ℚ(i) */
export function evalC(n: Node, env: Record<string, CQ> = {}): CQ | null {
  switch (n.t) {
    case "num": return CQ.of(n.v);
    case "const": return n.n === "i" ? CQ.of(0, 1) : null;
    case "var": return env[n.n] ?? null;
    case "neg": return evalC(n.a, env)?.neg() ?? null;
    case "bin": {
      const a = evalC(n.a, env), b = evalC(n.b, env); if (!a || !b) return null;
      if (n.op === "+") return a.add(b); if (n.op === "-") return a.sub(b); if (n.op === "*") return a.mul(b); if (n.op === "/") return a.div(b);
      if (b.im.isZero() && b.re.isInt()) { if (a.isZero() && b.re.sign() <= 0) throw undef(); return a.pow(b.re.n); } return null;
    }
    case "fn": {
      const a = n.a.map(x => evalC(x, env)); if (a.some(x => !x)) return null; const z = a[0]!;
      if (n.n === "conj") return z.conj(); if (n.n === "re") return CQ.of(z.re); if (n.n === "im") return CQ.of(z.im);
      if (n.n === "abs") { if (!z.im.isZero() || true) { const s = sqrtQ(z.norm2()); return s.k === 1n ? CQ.of(s.c) : null; } }
      return null;
    }
  }
}
export { fq };
