// Numerical study of the variations of a function on a window [a ; b]: domain holes, poles, critical points, sign of f'.
// Everything here is numeric (sampling + bisection): the UI states it, and the user must still justify with f'.
export type Fn = (x: number) => number;
export type ColKind = "edge" | "crit" | "pole" | "bound";
export interface Col { x: number; inf?: -1 | 1; kind: ColKind; val: number | null; left: number | null; right: number | null; leftDefined: boolean; rightDefined: boolean }
export interface Seg { sign: 1 | -1 | 0; defined: boolean }
export interface Variation { cols: Col[]; segs: Seg[] }
const ok = (y: number) => Number.isFinite(y);
const val = (f: Fn, x: number) => { try { return f(x); } catch { return NaN; } };
function bisect(g: (x: number) => boolean, lo: number, hi: number): number {       // g(lo) true, g(hi) false (or opposite): returns the frontier
  const glo = g(lo); for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (g(m) === glo) lo = m; else hi = m; } return (lo + hi) / 2;
}
export function analyse(F: Fn, D: Fn, a: number, b: number, grid?: number[]): Variation {
  const xs: number[] = grid ? grid : [], ys: number[] = []; if (!grid) for (let i = 0; i <= 4000; i++) xs.push(a + ((b - a) * i) / 4000); const N = xs.length - 1; for (const x of xs) ys.push(val(F, x)); a = xs[0]; b = xs[N];
  const pts: { x: number; kind: ColKind }[] = [];
  const add = (x: number, kind: ColKind) => { if (!pts.some(p => Math.abs(p.x - x) < 1e-7 * Math.max(1, Math.abs(x)))) pts.push({ x, kind }); };
  for (let i = 0; i < N; i++) {
    const g0 = ok(ys[i]), g1 = ok(ys[i + 1]);
    if (g0 !== g1) add(bisect(x => ok(val(F, x)), xs[i], xs[i + 1]), "bound");                       // domain frontier
    else if (g0 && g1 && ys[i] * ys[i + 1] < 0) { const r = bisect(x => val(F, x) > 0, xs[i], xs[i + 1]); if (Math.abs(val(F, r)) > 1e3 || !ok(val(F, r))) add(r, "pole"); }   // sign change through infinity
  }
  for (let i = 1; i < N; i++) if (ok(ys[i - 1]) && ok(ys[i]) && ok(ys[i + 1]) && Math.abs(ys[i]) > 200 && Math.abs(ys[i]) >= Math.abs(ys[i - 1]) && Math.abs(ys[i]) >= Math.abs(ys[i + 1])) {   // same-sign blow-up (1/x²)
    let lo = xs[i - 1], hi = xs[i + 1]; for (let k = 0; k < 80; k++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (Math.abs(val(F, m1)) < Math.abs(val(F, m2))) lo = m1; else hi = m2; }
    const r = (lo + hi) / 2; if (!(Math.abs(val(F, r)) < 1e6) || Math.abs(val(F, r)) > 1e6) add(r, "pole"); }
  // critical points: zeros of f' where f is defined
  const dy: number[] = xs.map(x => (ok(val(F, x)) ? val(D, x) : NaN));
  for (let i = 0; i < N; i++) { if (!ok(dy[i]) || !ok(dy[i + 1])) continue;
    if (dy[i] === 0) add(xs[i], "crit"); else if (dy[i] * dy[i + 1] < 0) { const r = bisect(x => val(D, x) > 0, xs[i], xs[i + 1]); if (ok(val(F, r)) && Math.abs(val(D, r)) < 1e-3 * Math.max(1, Math.abs(dy[i]), Math.abs(dy[i + 1]))) add(r, "crit"); } }
  if (dy[N] === 0 && ok(ys[N])) add(xs[N], "crit");
  pts.sort((p, q) => p.x - q.x);
  const inner = pts.filter(p => p.x > a + 1e-9 && p.x < b - 1e-9);
  const eps = (x: number) => 1e-7 * Math.max(1, Math.abs(x)), all = [{ x: a, kind: "edge" as ColKind }, ...inner, { x: b, kind: "edge" as ColKind }];
  const cols: Col[] = all.map(p => { const v = val(F, p.x), l = val(F, p.x - eps(p.x)), r = val(F, p.x + eps(p.x));
    const okb = (y: number) => ok(y) && Math.abs(y) < 1e12; return { x: p.x, kind: p.kind, val: okb(v) ? v : null, left: okb(l) ? l : ok(l) ? (l > 0 ? Infinity : -Infinity) : null, right: okb(r) ? r : ok(r) ? (r > 0 ? Infinity : -Infinity) : null, leftDefined: ok(l), rightDefined: ok(r) }; });
  const segs: Seg[] = []; for (let i = 0; i + 1 < cols.length; i++) { const m = (cols[i].x + cols[i + 1].x) / 2, fm = val(F, m);
    if (!ok(fm)) { segs.push({ sign: 0, defined: false }); continue; } let d = val(D, m); if (!ok(d)) { const h = (cols[i + 1].x - cols[i].x) * 1e-3; d = (val(F, m + h) - val(F, m - h)) / (2 * h); }
    segs.push({ sign: d > 0 ? 1 : d < 0 ? -1 : 0, defined: true }); }
  // a critical point with the same sign on both sides is not a change of variation: drop it
  for (let i = cols.length - 2; i >= 1; i--) if (cols[i].kind === "crit" && segs[i - 1].defined && segs[i].defined && segs[i - 1].sign === segs[i].sign) { cols.splice(i, 1); segs.splice(i, 1); }
  return { cols, segs };
}
/** Simple rational p/q (q ≤ 200) equal to r within 1e-9, or null. */
export function simpleRational(r: number): [number, number] | null { for (let q = 1; q <= 200; q++) { const p = Math.round(r * q); if (Math.abs(r - p / q) < 1e-9) return [p, q]; } return null; }

export interface Whole extends Variation { limited: [number, number] | null }
const limitAt = (F: Fn, s: 1 | -1): { ok: boolean; v: number } => { const v = [1e3, 1e5, 1e7, 1e9].map(x => val(F, s * x)); if (v.some(y => !ok(y))) return { ok: false, v: NaN };
  const grow = v.every((y, k) => k === 0 || (Math.sign(y) === Math.sign(v[0]) && Math.abs(y) > Math.abs(v[k - 1]) * 1.05)); if (grow && Math.abs(v[3]) > 100) return { ok: true, v: v[3] > 0 ? Infinity : -Infinity };
  const b = v[3]; if (Math.abs(v[2] - b) < 1e-4 * (1 + Math.abs(b)) && Math.abs(v[1] - b) < 1e-2 * (1 + Math.abs(b))) { const r = simpleRational(Math.round(b * 1e6) / 1e6); return { ok: true, v: r ? r[0] / r[1] : b }; } return { ok: false, v: NaN }; };
/** Variations over the whole domain of definition (window [-1000 ; 1000], ±∞ columns with limits). Functions with too many extrema (periodic) are limited to a small window. */
export function analyseAll(F: Fn, D: Fn): Whole {
  const grid: number[] = []; for (let x = -1000; x < -20; x += 0.5) grid.push(x); for (let i = 0; i <= 4000; i++) grid.push(-20 + i * 0.01); for (let x = 20.5; x <= 1000; x += 0.5) grid.push(x);
  let V = analyse(F, D, -1000, 1000, grid), lim: [number, number] | null = null; const L = limitAt(F, -1), Rr = limitAt(F, 1);
  const tooMany = (v: Variation) => v.cols.length > 14;
  if (tooMany(V) || (!L.ok && V.segs[0]?.defined) || (!Rr.ok && V.segs[V.segs.length - 1]?.defined)) {
    for (const R of [4 * Math.PI, 2 * Math.PI]) { V = analyse(F, D, -R, R); lim = [-R, R]; if (!tooMany(V)) break; }
  } else {
    while (V.segs.length && !V.segs[0].defined) { V.cols.shift(); V.segs.shift(); }
    while (V.segs.length && !V.segs[V.segs.length - 1].defined) { V.cols.pop(); V.segs.pop(); }
    const f = V.cols[0], l = V.cols[V.cols.length - 1];
    if (f && f.kind === "edge" && Math.abs(f.x + 1000) < 1e-6) { f.inf = -1; f.val = L.v; f.left = f.right = L.v; f.kind = "edge"; }
    if (l && l.kind === "edge" && Math.abs(l.x - 1000) < 1e-6) { l.inf = 1; l.val = Rr.v; l.left = l.right = Rr.v; }
  }
  return { ...V, limited: lim };
}
