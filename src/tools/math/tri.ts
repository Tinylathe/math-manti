// Exact plane-geometry helpers: triangle properties and line equations (rational coordinates).
import { Q, gcdB } from "./rational";
import { V, vsub, dot, norm2, cross2, sqrtText, angleVectors, Angle } from "./geom";
import { invalid, undef } from "./result";
const two = Q.of(2);
export interface Line2D { a: bigint; b: bigint; c: bigint; text: string; slope: string | null }
/** line through A and B as a x + b y + c = 0 with coprime integer coefficients, a > 0 (or a = 0, b > 0) */
export function lineThrough(A: V, B: V): Line2D {
  if (A.length !== 2 || B.length !== 2) throw invalid("Deux points du plan sont attendus."); const u = vsub(B, A); if (u.every(x => x.isZero())) throw invalid("Les deux points sont confondus.");
  let a = u[1], b = u[0].neg(); let c = a.mul(A[0]).add(b.mul(A[1])).neg();
  let L = 1n; for (const x of [a, b, c]) L = (L * x.d) / gcdB(L, x.d); let ai = a.n * (L / a.d), bi = b.n * (L / b.d), ci = c.n * (L / c.d);
  const g = gcdB(gcdB(ai, bi), ci); ai /= g; bi /= g; ci /= g; if (ai < 0n || (ai === 0n && bi < 0n)) { ai = -ai; bi = -bi; ci = -ci; }
  const term = (k: bigint, v: string, first: boolean) => (k === 0n ? "" : `${first ? (k < 0n ? "-" : "") : k < 0n ? " - " : " + "}${(k < 0n ? -k : k) === 1n ? "" : (k < 0n ? -k : k)}${v}`);
  let t = term(ai, "x", true) + term(bi, "y", ai === 0n) + (ci === 0n ? "" : `${ci < 0n ? " - " : " + "}${ci < 0n ? -ci : ci}`) + " = 0";
  const slope = bi === 0n ? null : (() => { const m = Q.of(-ai, bi), p = Q.of(-ci, bi); return `y = ${m.isZero() ? "" : (m.eq(Q.ONE) ? "x" : m.eq(Q.of(-1)) ? "-x" : `${m}·x`)}${p.isZero() ? (m.isZero() ? "0" : "") : (m.isZero() ? `${p}` : p.sign() < 0 ? ` - ${p.abs()}` : ` + ${p}`)}`; })();
  return { a: ai, b: bi, c: ci, text: t, slope };
}
export interface TriInfo {
  sides: { name: string; sq: Q; len: ReturnType<typeof sqrtText> }[]; perimeter: { text: string; approx: number }; area: Q; angles: { at: string; a: Angle }[]; nature: string[];
  centroid: V; circumcenter: V; circumradius: ReturnType<typeof sqrtText>; orthocenter: V;
}
export function triangle(A: V, B: V, C: V): TriInfo {
  for (const p of [A, B, C]) if (p.length !== 2) throw invalid("Triangle plan : points à 2 coordonnées."); const AB = vsub(B, A), AC = vsub(C, A), BC = vsub(C, B);
  const cr = cross2(AB, AC); if (cr.isZero()) throw undef("Les trois points sont alignés : le triangle est aplati.");
  const sq = [norm2(AB), norm2(BC), norm2(AC)]; const names = ["AB", "BC", "CA"]; const sides = sq.map((s, i) => ({ name: names[i], sq: s, len: sqrtText(s) }));
  const perimeter = { text: sides.map(s => s.len.text).join(" + "), approx: sides.reduce((a, s) => a + s.len.approx, 0) };
  const angles = [{ at: "A", a: angleVectors(AB, AC) }, { at: "B", a: angleVectors(vsub(A, B), BC) }, { at: "C", a: angleVectors(vsub(A, C), vsub(B, C)) }];
  const nature: string[] = []; const [x, y, z] = sq; const eq = x.eq(y) && y.eq(z);
  if (eq) nature.push("équilatéral"); else { if (x.eq(y)) nature.push("isocèle en B"); if (y.eq(z)) nature.push("isocèle en C"); if (x.eq(z)) nature.push("isocèle en A"); }
  if (dot(AB, AC).isZero()) nature.push("rectangle en A"); if (dot(vsub(A, B), BC).isZero()) nature.push("rectangle en B"); if (dot(vsub(A, C), vsub(B, C)).isZero()) nature.push("rectangle en C");
  if (!nature.length) nature.push("quelconque");
  const centroid: V = [A[0].add(B[0]).add(C[0]).div(Q.of(3)), A[1].add(B[1]).add(C[1]).div(Q.of(3))];
  // circumcentre: 2(B-A)·O = |B|²-|A|², 2(C-A)·O = |C|²-|A|²
  const r1 = norm2(B).sub(norm2(A)), r2 = norm2(C).sub(norm2(A)), D = two.mul(cr); const O: V = [AC[1].mul(r1).sub(AB[1].mul(r2)).div(D), AB[0].mul(r2).sub(AC[0].mul(r1)).div(D)];
  const R2 = norm2(vsub(O, A)); const H: V = [A[0].add(B[0]).add(C[0]).sub(two.mul(O[0])), A[1].add(B[1]).add(C[1]).sub(two.mul(O[1]))];
  return { sides, perimeter, area: cr.abs().div(two), angles, nature, centroid, circumcenter: O, circumradius: sqrtText(R2), orthocenter: H };
}
