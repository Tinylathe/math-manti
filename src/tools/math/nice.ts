// "Nice" exact text for a number that is really a fraction with a recurring decimal, a multiple of π or a radical (k√b/q).
// Terminating decimals and integers return null (plain decimal is better there).
import { simpleRational } from "./variation";
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const smooth25 = (q: number) => { while (q % 2 === 0) q /= 2; while (q % 5 === 0) q /= 5; return q === 1; };
export function niceText(x: number): string | null {
  if (!Number.isFinite(x) || x === 0) return null; const sg = x < 0 ? "-" : "", a = Math.abs(x);
  const r = simpleRational(a); if (r) return r[1] === 1 || smooth25(r[1]) ? null : `${sg}${r[0]}/${r[1]}`;
  const pr = simpleRational(a / Math.PI); if (pr && pr[0] <= 24 && pr[1] <= 12) { const p = pr[0] === 1 ? "π" : `${pr[0]}π`; return `${sg}${p}${pr[1] === 1 ? "" : `/${pr[1]}`}`; }
  for (const [k, txt] of [[1, "e"], [2, "e²"], [-1, "1/e"], [-2, "1/e²"]] as [number, string][]) if (Math.abs(a - Math.E ** k) < 1e-9 * Math.max(1, a)) return `${sg}${txt}`;
  const er = simpleRational(a / Math.E); if (er && er[0] <= 9 && er[1] <= 4 && er[0] / er[1] !== 1) return `${sg}${er[0] === 1 ? "" : er[0]}e${er[1] === 1 ? "" : `/${er[1]}`}`;
  for (let n = 2; n <= 30; n++) if (Math.abs(a - Math.log(n)) < 1e-9 * Math.max(1, a)) return `${sg}ln ${n}`;
  for (let q = 1; q <= 60; q++) { const s = (a * q) ** 2, n = Math.round(s); if (n < 2 || n > 100000 || Math.abs(s - n) > 1e-7 * Math.max(1, s)) continue;
    let k = 1, b = n; for (let f = 2; f * f <= b; f++) while (b % (f * f) === 0) { b /= f * f; k *= f; }
    if (b === 1) continue; const g = gcd(k, q), kk = k / g, qq = q / g; return `${sg}${kk > 1 ? kk : ""}√${b}${qq > 1 ? `/${qq}` : ""}`; }
  return null;
}
