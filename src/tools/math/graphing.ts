// Numeric helpers for plotting: path sampling with discontinuity breaks, root finding, automatic window.
export type Fn1 = (x: number) => number;
export type Pt = [number, number];
export const MAX_SAMPLES = 4000;

/** Sample f on [xmin,xmax] into polylines; the line is cut where f is undefined or jumps across the window (asymptotes). */
export function samplePath(f: Fn1, xmin: number, xmax: number, ymin: number, ymax: number, n = 800): Pt[][] {
  n = Math.min(MAX_SAMPLES, Math.max(2, Math.floor(n))); const H = ymax - ymin, out: Pt[][] = []; let cur: Pt[] = []; let prev: Pt | null = null;
  const big = 6 * H;
  for (let i = 0; i <= n; i++) {
    const x = xmin + ((xmax - xmin) * i) / n; let y = NaN; try { y = f(x); } catch { y = NaN; }
    if (!Number.isFinite(y)) { if (cur.length > 1) out.push(cur); cur = []; prev = null; continue; }
    if (prev && Math.abs(y - prev[1]) > big && Math.sign(y) !== Math.sign(prev[1])) { if (cur.length > 1) out.push(cur); cur = []; }
    else if (prev && Math.abs(y - prev[1]) > big * 4) { if (cur.length > 1) out.push(cur); cur = []; }
    cur.push([x, y]); prev = [x, y];
  }
  if (cur.length > 1) out.push(cur); return out;
}
function safe(f: Fn1, x: number) { try { const y = f(x); return Number.isFinite(y) ? y : NaN; } catch { return NaN; } }
/** Real zeros of f in [a,b] (sign changes refined by bisection, plus tangential zeros). Poles are rejected. */
export function findRoots(f: Fn1, a: number, b: number, n = 2000, maxRoots = 40): number[] {
  if (!(b > a)) return []; const xs: number[] = [], ys: number[] = []; for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; xs.push(x); ys.push(safe(f, x)); }
  const roots: number[] = []; const add = (r: number) => { if (!roots.some(q => Math.abs(q - r) <= 1e-9 * Math.max(1, Math.abs(r)))) roots.push(r); };
  const scale = Math.max(1e-12, ...ys.filter(Number.isFinite).map(Math.abs).sort((p, q) => p - q).slice(0, Math.max(1, Math.floor(n / 2))).slice(-1));
  for (let i = 0; i < n && roots.length < maxRoots; i++) {
    const y0 = ys[i], y1 = ys[i + 1]; if (!Number.isFinite(y0) || !Number.isFinite(y1)) continue;
    if (y0 === 0) { add(xs[i]); continue; }
    if (y0 * y1 < 0) { let lo = xs[i], hi = xs[i + 1], flo = y0; for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2, fm = safe(f, m); if (!Number.isFinite(fm)) break; if (fm === 0) { lo = hi = m; break; } if (fm * flo < 0) hi = m; else { lo = m; flo = fm; } } const r = (lo + hi) / 2, fr = safe(f, r);
      if (Number.isFinite(fr) && Math.abs(fr) <= 1e-6 * Math.max(1, Math.abs(y0), Math.abs(y1)) && Math.abs(fr) <= Math.max(Math.abs(y0), Math.abs(y1))) add(r); }
  }
  if (ys[n] === 0) add(xs[n]);
  // tangential zeros: local minima of |f| that are numerically zero
  for (let i = 1; i < n && roots.length < maxRoots; i++) { const p = ys[i - 1], c = ys[i], q = ys[i + 1]; if (![p, c, q].every(Number.isFinite)) continue; const ap = Math.abs(p), ac = Math.abs(c), aq = Math.abs(q);
    if (ac < ap && ac <= aq && p * q >= 0 && (p === 0 || p * q > 0 || true)) { let lo = xs[i - 1], hi = xs[i + 1]; for (let k = 0; k < 100; k++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (Math.abs(safe(f, m1)) < Math.abs(safe(f, m2))) hi = m2; else lo = m1; } const r = (lo + hi) / 2, fr = Math.abs(safe(f, r));
      if (fr < 1e-11 * Math.max(1, scale) && (p * q > 0 || p === 0 || q === 0) && !roots.some(t => Math.abs(t - r) <= 1e-5 * Math.max(1, Math.abs(r)))) add(r); } }
  return roots.sort((p, q) => p - q);
}
/** A comfortable y-window for f over [xmin,xmax] (robust to poles: uses the 5th–95th percentiles). */
export function autoYRange(fs: Fn1[], xmin: number, xmax: number): [number, number] {
  const ys: number[] = []; for (const f of fs) for (let i = 0; i <= 400; i++) { const y = safe(f, xmin + ((xmax - xmin) * i) / 400); if (Number.isFinite(y)) ys.push(y); }
  if (!ys.length) return [-5, 5]; ys.sort((a, b) => a - b); const lo = ys[Math.floor(ys.length * 0.05)], hi = ys[Math.min(ys.length - 1, Math.floor(ys.length * 0.95))];
  let a = Math.min(lo, 0), b = Math.max(hi, 0); if (b - a < 1e-9) { a -= 1; b += 1; } const pad = (b - a) * 0.12; return [a - pad, b + pad];
}
export function niceStep(range: number, target = 8): number { const raw = range / target, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
import { niceText } from "./nice";
const plain = (x: number) => (Math.abs(x) < 1e-12 ? "0" : String(+x.toPrecision(6)));
/** Number as text: exact fraction / radical / multiple of π when it is one, else 6 significant digits. */
export const fmtNum = (x: number) => niceText(x) ?? plain(x);
/** Same, with "≈ " in front when only a decimal is available. */
export const approx = (x: number) => niceText(x) ?? (Math.abs(x) < 1e-12 || Number.isInteger(x) ? plain(x) : `≈ ${plain(x)}`);
