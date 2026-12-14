// Exact analytic geometry (2D/3D) over ℚ with single-radical results (a + b√k).
import { Q } from "./rational";
import { sqrtQ, Quad } from "./algebra";
import { invalid, undef, unsupported } from "./result";
import { exactInverse, Ex, fracPi, exactTrig } from "./trig";

export type V = Q[];
export const vsub = (a: V, b: V): V => a.map((x, i) => x.sub(b[i])); export const vadd = (a: V, b: V): V => a.map((x, i) => x.add(b[i]));
export const vscale = (a: V, c: Q): V => a.map(x => x.mul(c)); export const dot = (a: V, b: V) => a.reduce((s, x, i) => s.add(x.mul(b[i])), Q.ZERO);
export const norm2 = (a: V) => dot(a, a); export const isZeroV = (a: V) => a.every(x => x.isZero());
export const cross = (a: V, b: V): V => [a[1].mul(b[2]).sub(a[2].mul(b[1])), a[2].mul(b[0]).sub(a[0].mul(b[2])), a[0].mul(b[1]).sub(a[1].mul(b[0]))];
export const cross2 = (a: V, b: V) => a[0].mul(b[1]).sub(a[1].mul(b[0]));
export function sameDim(...vs: V[]) { const d = vs[0].length; if (d !== 2 && d !== 3) throw invalid("Dimension 2 ou 3 attendue."); if (vs.some(v => v.length !== d)) throw invalid("Les points et vecteurs doivent avoir la même dimension."); return d; }
export const vText = (v: V) => `(${v.map(x => x.toString()).join(" ; ")})`;
export function parseV(s: string): V {
  const body = s.trim().replace(/^[(\[]|[)\]]$/g, ""); const parts = body.split(/[;]|,(?!\d)/).map(x => x.trim()).filter(x => x.length);
  const out = parts.map(x => { const q = Q.parse(x); if (!q) throw invalid(`Coordonnée invalide : « ${x} ».`); return q; });
  if (out.length < 2 || out.length > 3) throw invalid("Entrez 2 ou 3 coordonnées séparées par « ; »."); return out;
}
// ---- radicals ----
export function sqrtText(x: Q, tex = false): { text: string; approx: number; exact: boolean } {
  if (x.sign() < 0) throw undef(); const { c, k } = sqrtQ(x); const approx = c.toNumber() * Math.sqrt(Number(k));
  const r = tex ? `\\sqrt{${k}}` : `√${k}`;
  if (k === 1n) return { text: c.toString(), approx, exact: true };
  if (c.eq(Q.ONE)) return { text: r, approx, exact: true };
  if (c.isInt()) return { text: `${c.n}${tex ? "" : "·"}${r}`, approx, exact: true };
  return { text: tex ? `\\frac{${c.n}${r}}{${c.d}}` : (c.n === 1n ? `${r}/${c.d}` : `${c.n}${r}/${c.d}`), approx, exact: true };
}
export function quadText(q: Quad): string {
  const { a, b, k } = q; if (b.isZero() || k === 1n) return a.add(k === 1n ? b : Q.ZERO).toString();
  const rad = b.abs().eq(Q.ONE) ? `√${k}` : b.abs().isInt() ? `${b.abs().n}√${k}` : b.abs().n === 1n ? `√${k}/${b.abs().d}` : `${b.abs().n}√${k}/${b.abs().d}`;
  return a.isZero() ? `${b.sign() < 0 ? "-" : ""}${rad}` : `${a.toString()} ${b.sign() < 0 ? "-" : "+"} ${rad}`;
}
export const quadNum = (q: Quad) => q.a.toNumber() + q.b.toNumber() * Math.sqrt(Number(q.k));

// ---- distances ----
export const distance = (p: V, q: V) => { sameDim(p, q); return sqrtText(norm2(vsub(p, q))); };
/** distance from P to the line through A,B (2D or 3D) */
export function distPointLine(p: V, a: V, b: V) { const d = sameDim(p, a, b); const u = vsub(b, a); if (isZeroV(u)) throw invalid("Les deux points définissant la droite sont confondus."); const ap = vsub(p, a);
  return d === 2 ? sqrtText(cross2(ap, u).mul(cross2(ap, u)).div(norm2(u))) : sqrtText(norm2(cross(ap, u)).div(norm2(u))); }
/** line a x + b y + c = 0 */
export function distPointLineEq(p: V, a: Q, b: Q, c: Q) { if (a.isZero() && b.isZero()) throw invalid("Équation de droite dégénérée (a = b = 0)."); const n = a.mul(p[0]).add(b.mul(p[1])).add(c); return sqrtText(n.mul(n).div(a.mul(a).add(b.mul(b)))); }
/** plane a x + b y + c z + d = 0 */
export function distPointPlane(p: V, n: V, d: Q) { if (isZeroV(n)) throw invalid("Plan dégénéré (vecteur normal nul)."); const t = dot(n, p).add(d); return sqrtText(t.mul(t).div(norm2(n))); }
// ---- angles ----
export interface Angle { cosText: string; cosNum: number; thetaPi: Q | null; rad: number; deg: number; exactText: string; degText: string }
export function angleFromCos(cosSign: number, cos2: Q): Angle {
  const c = sqrtText(cos2); const cosNum = cosSign * c.approx; const rad = Math.acos(Math.max(-1, Math.min(1, cosNum)));
  let t: Q | null = null;
  for (const [a, k] of [[Q.ZERO, 1], [Q.ONE, 1], [Q.of(1, 2), 1], [Q.of(1, 4), 2], [Q.of(1, 6), 3], [Q.of(1, 3), 1]] as const) void a, k;
  const cands = [Q.ZERO, Q.of(1, 6), Q.of(1, 4), Q.of(1, 3), Q.of(1, 2), Q.of(2, 3), Q.of(3, 4), Q.of(5, 6), Q.ONE];
  for (const cand of cands) { const e = exactTrig("cos", cand) as Ex; const v = e.c.mul(e.c).mul(Q.of(e.k)); if (v.eq(cos2) && Math.sign(exactNumber(e)) === (cos2.isZero() ? 0 : cosSign) ) { t = cand; break; } }
  return { cosText: (cosSign < 0 && !cos2.isZero() ? "-" : "") + c.text, cosNum, thetaPi: t, rad, deg: rad * 180 / Math.PI, exactText: t ? fracPi(t) : `≈ ${rad.toPrecision(10)} rad`, degText: t ? `${t.mul(Q.of(180)).toString()}°` : `≈ ${(rad * 180 / Math.PI).toPrecision(10)}°` };
}
const exactNumber = (e: Ex) => e.c.toNumber() * Math.sqrt(e.k);
export function angleVectors(u: V, v: V): Angle { sameDim(u, v); if (isZeroV(u) || isZeroV(v)) throw undef("Angle non défini : un des vecteurs est nul."); const d = dot(u, v); return angleFromCos(d.sign(), d.mul(d).div(norm2(u).mul(norm2(v)))); }
export function angleLines(u: V, v: V): Angle { const a = angleVectors(u, v); if (a.cosNum >= 0) return a; const d = dot(u, v); return angleFromCos(1, d.mul(d).div(norm2(u).mul(norm2(v)))); }       // acute angle
export const anglePlanes = (n1: V, n2: V) => angleLines(n1, n2);
export function angleLinePlane(u: V, n: V): Angle {                                      // angle φ ∈ [0, π/2] between a line and a plane: sin φ = |u·n| / (|u||n|)
  if (isZeroV(u) || isZeroV(n)) throw undef("Objet dégénéré."); const d = dot(u, n); const sin2 = d.mul(d).div(norm2(u).mul(norm2(n))); const cos2 = Q.ONE.sub(sin2); const a = angleFromCos(1, cos2); return a;   // cos φ = √(1 - sin²φ)
}
// ---- vector tools ----
export const collinear = (u: V, v: V) => (u.length === 2 ? cross2(u, v).isZero() : isZeroV(cross(u, v)));
export const orthogonal = (u: V, v: V) => dot(u, v).isZero();
export function scalarProjection(u: V, onto: V): { value: Q | null; text: string } { if (isZeroV(onto)) throw undef("Projection sur le vecteur nul non définie."); const d = dot(u, onto); const sq = sqrtText(d.mul(d).div(norm2(onto))); return { value: null, text: (d.sign() < 0 ? "-" : "") + sq.text }; }
export function barycenter(points: V[], weights: Q[]) {
  if (points.length !== weights.length || points.length < 2) throw invalid("Au moins deux points pondérés sont nécessaires."); sameDim(...points);
  const s = weights.reduce((a, b) => a.add(b), Q.ZERO); if (s.isZero()) throw undef("La somme des coefficients est nulle : le barycentre n'existe pas (le résultat est un vecteur).");
  const d = points[0].length; const g = Array.from({ length: d }, (_, i) => points.reduce((a, p, j) => a.add(p[i].mul(weights[j])), Q.ZERO).div(s)); return { sum: s, g };
}
// ---- intersections ----
export interface Inter { kind: string; points: string[]; exactPoints: V[]; approx: number[][]; note?: string; line?: { point: V; dir: V } }
const none = (note: string, kind = "none"): Inter => ({ kind, points: [], exactPoints: [], approx: [], note });
const pt = (v: V): Inter => ({ kind: "point", points: [vText(v)], exactPoints: [v], approx: [v.map(x => x.toNumber())] });
export function lineLine2D(a: V, u: V, b: V, w: V): Inter {
  sameDim(a, u, b, w); if (isZeroV(u) || isZeroV(w)) throw invalid("Direction nulle : droite dégénérée.");
  const den = cross2(u, w);
  if (den.isZero()) return cross2(vsub(b, a), u).isZero() ? { ...none("Droites confondues : une infinité de points communs.", "coincident"), kind: "coincident" } : none("Droites parallèles distinctes : aucun point commun.", "parallel");
  const t = cross2(vsub(b, a), w).div(den); return pt(vadd(a, vscale(u, t)));
}
export function lineLine3D(a: V, u: V, b: V, w: V): Inter {
  sameDim(a, u, b, w); if (a.length !== 3) throw invalid("Dimension 3 attendue."); if (isZeroV(u) || isZeroV(w)) throw invalid("Direction nulle : droite dégénérée.");
  const n = cross(u, w), ab = vsub(b, a);
  if (isZeroV(n)) return isZeroV(cross(ab, u)) ? none("Droites confondues.", "coincident") : none("Droites parallèles distinctes.", "parallel");
  if (!dot(ab, n).isZero()) return none("Droites non coplanaires (gauches) : aucun point commun.", "skew");
  const t = dot(cross(ab, w), n).div(norm2(n)); return pt(vadd(a, vscale(u, t)));
}
/** line (a + t u) with a circle/sphere (centre c, radius² r2) in 2D or 3D */
export function lineSphere(a: V, u: V, c: V, r2: Q): Inter {
  const d = sameDim(a, u, c); if (isZeroV(u)) throw invalid("Direction nulle."); if (r2.sign() <= 0) throw invalid("Le rayon doit être strictement positif.");
  const ac = vsub(a, c), A = norm2(u), B = dot(u, ac), C = norm2(ac).sub(r2), disc = B.mul(B).sub(A.mul(C));
  if (disc.sign() < 0) return none(d === 2 ? "La droite ne coupe pas le cercle." : "La droite ne coupe pas la sphère.");
  if (disc.isZero()) { const t = B.neg().div(A); const p = vadd(a, vscale(u, t)); return { ...pt(p), kind: "tangent", note: "Droite tangente : un seul point de contact." }; }
  const { c: s, k } = sqrtQ(disc); const p0 = B.neg().div(A), h = s.div(A);
  const mk = (sg: 1 | -1) => u.map((ui, i) => new Quad(a[i].add(ui.mul(p0)), sg === 1 ? ui.mul(h) : ui.mul(h).neg(), k));
  if (k === 1n) { const pts = ([1, -1] as const).map(sg => vadd(a, vscale(u, p0.add(sg === 1 ? h : h.neg())))); return { kind: "two", points: pts.map(vText), exactPoints: pts, approx: pts.map(p => p.map(x => x.toNumber())) }; }
  const q1 = mk(1), q2 = mk(-1);
  return { kind: "two", points: [q1, q2].map(q => `(${q.map(quadText).join(" ; ")})`), exactPoints: [], approx: [q1, q2].map(q => q.map(quadNum)) };
}
export function circleCircle(c1: V, r1: Q, c2: V, r2: Q): Inter {
  sameDim(c1, c2); if (c1.length !== 2) throw invalid("Dimension 2 attendue."); if (r1.sign() <= 0 || r2.sign() <= 0) throw invalid("Les rayons doivent être strictement positifs.");
  const dv = vsub(c2, c1);
  if (isZeroV(dv)) return r1.eq(r2) ? none("Cercles confondus : une infinité de points communs.", "coincident") : none("Cercles concentriques distincts : aucun point commun.");
  // radical axis: 2 (c2 - c1)·X = r1² - r2² + |c2|² - |c1|²  → line through P0 with direction ⟂ dv
  const rhs = r1.mul(r1).sub(r2.mul(r2)).add(norm2(c2)).sub(norm2(c1)), nd = vscale(dv, Q.of(2)), p0 = vscale(nd, rhs.div(norm2(nd)));
  return lineSphere(p0, [dv[1].neg(), dv[0]], c1, r1.mul(r1));
}
/** plane: n·X = h0 */
export function linePlane(a: V, u: V, n: V, h0: Q): Inter {
  if (isZeroV(u) || isZeroV(n)) throw invalid("Objet dégénéré."); const nu = dot(n, u);
  if (nu.isZero()) return dot(n, a).eq(h0) ? { ...none("La droite est contenue dans le plan : une infinité de points communs.", "contained") } : none("La droite est parallèle au plan : aucun point commun.", "parallel");
  return pt(vadd(a, vscale(u, h0.sub(dot(n, a)).div(nu))));
}
export function planePlane(n1: V, h1: Q, n2: V, h2: Q): Inter {
  if (isZeroV(n1) || isZeroV(n2)) throw invalid("Plan dégénéré."); const w = cross(n1, n2);
  if (isZeroV(w)) { // parallel: coincident iff (n1,h1) ∝ (n2,h2)
    const i = n1.findIndex(x => !x.isZero()), k = n2[i].div(n1[i]); return n1.every((x, j) => x.mul(k).eq(n2[j])) && h1.mul(k).eq(h2) ? none("Plans confondus.", "coincident") : none("Plans parallèles distincts : aucune intersection.", "parallel"); }
  const d = norm2(w), n12 = dot(n1, n2); const p = vadd(vscale(n1, h1.mul(norm2(n2)).sub(h2.mul(n12)).div(d)), vscale(n2, h2.mul(norm2(n1)).sub(h1.mul(n12)).div(d)));
  return { kind: "line", points: [], exactPoints: [], approx: [], line: { point: p, dir: w }, note: `Droite : M = ${vText(p)} + t·${vText(w)}, t ∈ ℝ` };
}
export function threePlanes(ns: V[], hs: Q[]): Inter {
  const M = ns.map((n, i) => [...n, hs[i]]); const A = M.map(r => r.slice()); let row = 0; const piv: number[] = [];
  for (let c = 0; c < 3 && row < 3; c++) { let p = -1; for (let i = row; i < 3; i++) if (!A[i][c].isZero()) { p = i; break; } if (p < 0) continue; [A[row], A[p]] = [A[p], A[row]]; const pv = A[row][c]; A[row] = A[row].map(x => x.div(pv)); for (let i = 0; i < 3; i++) if (i !== row && !A[i][c].isZero()) { const f = A[i][c]; A[i] = A[i].map((x, j) => x.sub(f.mul(A[row][j]))); } piv.push(c); row++; }
  for (let i = row; i < 3; i++) if (!A[i][3].isZero()) return none("Système incompatible : aucune intersection commune aux trois plans.");
  if (row === 3) return pt([A[0][3], A[1][3], A[2][3]]);
  if (row === 2) { const fcol = [0, 1, 2].find(c => !piv.includes(c))!; const dir: V = [Q.ZERO, Q.ZERO, Q.ZERO]; dir[fcol] = Q.ONE; piv.forEach((c, r) => { dir[c] = A[r][fcol].neg(); }); const p: V = [Q.ZERO, Q.ZERO, Q.ZERO]; piv.forEach((c, r) => { p[c] = A[r][3]; });
    return { kind: "line", points: [], exactPoints: [], approx: [], line: { point: p, dir }, note: `Les trois plans se coupent selon la droite M = ${vText(p)} + t·${vText(dir)}, t ∈ ℝ` }; }
  return none("Les trois plans sont confondus : intersection = un plan.", "coincident");
}
// ---- transformations (2D, exact for rational data) ----
export type P2 = [Q, Q];
export const translate = (p: P2, v: P2): P2 => [p[0].add(v[0]), p[1].add(v[1])];
export const centralSym = (p: P2, c: P2): P2 => [c[0].mul(Q.of(2)).sub(p[0]), c[1].mul(Q.of(2)).sub(p[1])];
export const homothety = (p: P2, c: P2, k: Q): P2 => [c[0].add(k.mul(p[0].sub(c[0]))), c[1].add(k.mul(p[1].sub(c[1])))];
/** reflection in the line a x + b y + c = 0 */
export function axialSym(p: P2, a: Q, b: Q, c: Q): P2 { if (a.isZero() && b.isZero()) throw invalid("Droite dégénérée."); const t = a.mul(p[0]).add(b.mul(p[1])).add(c).mul(Q.of(2)).div(a.mul(a).add(b.mul(b))); return [p[0].sub(a.mul(t)), p[1].sub(b.mul(t))]; }
/** rotation about c by angle θ = tπ (t rational multiple of π). Exact when cos, sin are rational (multiples of π/2); otherwise numeric. */
export function rotation(p: P2, c: P2, t: Q): { exact: P2 | null; approx: [number, number] } {
  const x = p[0].sub(c[0]), y = p[1].sub(c[1]); const th = t.toNumber() * Math.PI; const co = Math.cos(th), si = Math.sin(th);
  const m = ((t.n % (2n * t.d)) + 2n * t.d) % (2n * t.d); const r = Q.of(m, t.d);
  const table: Record<string, [number, number]> = { "0": [1, 0], "1/2": [0, 1], "1": [-1, 0], "3/2": [0, -1] }; const e = table[r.toString()];
  const approx: [number, number] = [c[0].toNumber() + x.toNumber() * co - y.toNumber() * si, c[1].toNumber() + x.toNumber() * si + y.toNumber() * co];
  if (!e) return { exact: null, approx };
  const [cc, ss] = [Q.of(e[0]), Q.of(e[1])]; return { exact: [c[0].add(x.mul(cc)).sub(y.mul(ss)), c[1].add(x.mul(ss)).add(y.mul(cc))], approx };
}
export { unsupported };
