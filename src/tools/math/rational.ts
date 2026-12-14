// Exact rational arithmetic on BigInt. Always normalised: gcd(n,d)=1, d>0.
import { invalid, limit, undef } from "./result";

export const MAX_BITS = 200000;           // refuse integers wider than this many bits
export const absB = (a: bigint) => (a < 0n ? -a : a);
export function gcdB(a: bigint, b: bigint): bigint { a = absB(a); b = absB(b); while (b) { [a, b] = [b, a % b]; } return a; }
export const bitLen = (a: bigint) => (a === 0n ? 0 : absB(a).toString(2).length);
export function checkSize(a: bigint) { if (bitLen(a) > MAX_BITS) throw limit(); return a; }

export class Q {
  readonly n: bigint; readonly d: bigint;
  private constructor(n: bigint, d: bigint) { this.n = n; this.d = d; }
  static of(n: bigint | number, d: bigint | number = 1n): Q {
    let N = typeof n === "number" ? BigInt(n) : n, D = typeof d === "number" ? BigInt(d) : d;
    if (D === 0n) throw undef("Division par zéro impossible.");
    if (D < 0n) { N = -N; D = -D; }
    const g = gcdB(N, D) || 1n;
    return new Q(N / g, D / g);
  }
  static ZERO = new Q(0n, 1n); static ONE = new Q(1n, 1n);
  /** Exact parse of "12", "-3.25", "3/4", "1,5", "2.5E-3". Returns null if not a plain number. */
  static parse(s: string): Q | null {
    s = s.trim().replace(/\s+/g, "").replace(",", ".").replace(/[−–]/g, "-");
    let m = /^([+-]?)(\d+)\/(\d+)$/.exec(s);
    if (m) { if (BigInt(m[3]) === 0n) throw undef("Division par zéro impossible."); return Q.of(BigInt(m[1] + m[2]), BigInt(m[3])); }
    m = /^([+-]?)(\d*)\.?(\d*)(?:[eE]([+-]?\d+))?$/.exec(s);
    if (!m || (!m[2] && !m[3])) return null;
    const frac = m[3] || "", exp = m[4] ? parseInt(m[4], 10) : 0;
    if (Math.abs(exp) > 5000 || frac.length > 5000) throw limit();
    let num = BigInt((m[2] || "0") + frac), den = 10n ** BigInt(frac.length);
    if (exp >= 0) num *= 10n ** BigInt(exp); else den *= 10n ** BigInt(-exp);
    return Q.of(m[1] === "-" ? -num : num, den);
  }
  isInt() { return this.d === 1n; } isZero() { return this.n === 0n; } sign() { return this.n < 0n ? -1 : this.n > 0n ? 1 : 0; }
  neg() { return new Q(-this.n, this.d); } abs() { return this.n < 0n ? this.neg() : this; }
  add(o: Q) { return Q.of(checkSize(this.n * o.d + o.n * this.d), checkSize(this.d * o.d)); }
  sub(o: Q) { return this.add(o.neg()); }
  mul(o: Q) { return Q.of(checkSize(this.n * o.n), checkSize(this.d * o.d)); }
  div(o: Q) { if (o.n === 0n) throw undef("Division par zéro impossible."); return Q.of(checkSize(this.n * o.d), checkSize(this.d * o.n)); }
  inv() { return Q.ONE.div(this); }
  /** Integer power; 0^0 is rejected (undefined). */
  pow(e: bigint | number): Q {
    let k = typeof e === "number" ? BigInt(e) : e;
    if (k === 0n) { if (this.n === 0n) throw undef(); return Q.ONE; }
    const base = k < 0n ? this.inv() : this; if (k < 0n) k = -k;
    if (BigInt(Math.max(bitLen(base.n), bitLen(base.d))) * k > BigInt(MAX_BITS)) throw limit();
    return new Q(base.n ** k, base.d ** k);
  }
  cmp(o: Q) { const a = this.n * o.d, b = o.n * this.d; return a < b ? -1 : a > b ? 1 : 0; }
  eq(o: Q) { return this.n === o.n && this.d === o.d; }
  toString() { return this.d === 1n ? this.n.toString() : `${this.n}/${this.d}`; }
  toNumber(): number { const a = Number(this.n), b = Number(this.d); return Number.isFinite(a) && Number.isFinite(b) ? a / b : bigRatio(this.n, this.d); }
  /** Decimal expansion with `digits` places (truncated, exact long division) and a flag telling whether it is exact. */
  decimal(digits = 12): { text: string; exact: boolean; period?: string } {
    const neg = this.n < 0n; let n = absB(this.n); const ip = n / this.d; let r = n % this.d;
    if (r === 0n) return { text: (neg ? "-" : "") + ip.toString(), exact: true };
    // detect termination: d = 2^a 5^b
    let dd = this.d; while (dd % 2n === 0n) dd /= 2n; while (dd % 5n === 0n) dd /= 5n;
    const terminating = dd === 1n; let out = ""; const lim = terminating ? Math.min(digits + 2000, 5000) : digits;
    const seen = new Map<bigint, number>(); let period: string | undefined;
    for (let i = 0; i < lim && r !== 0n; i++) {
      if (!terminating && !seen.has(r) && seen.size < 100000) seen.set(r, i);
      r *= 10n; out += (r / this.d).toString(); r %= this.d;
    }
    if (!terminating) { // find the repeating block for display
      let rr = absB(this.n) % this.d, digitsArr = "", map = new Map<bigint, number>(), i = 0;
      while (rr !== 0n && !map.has(rr) && i < 5000) { map.set(rr, i++); rr *= 10n; digitsArr += (rr / this.d).toString(); rr %= this.d; }
      if (rr !== 0n && map.has(rr)) { const s = map.get(rr)!; period = digitsArr.slice(s); const pre = digitsArr.slice(0, s); return { text: `${neg ? "-" : ""}${ip}.${pre}`, exact: false, period }; }
    }
    return { text: `${neg ? "-" : ""}${ip}.${out}`, exact: r === 0n };
  }
}
function bigRatio(n: bigint, d: bigint): number { // safe double of a huge ratio
  const neg = n < 0n; n = absB(n); const sh = Math.max(0, Math.max(bitLen(n), bitLen(d)) - 1000);
  const r = Number(n >> BigInt(sh)) / Number(d >> BigInt(sh)); return neg ? -r : r;
}
export const q = (n: number | bigint, d: number | bigint = 1) => Q.of(n, d);
export function parseIntStrict(s: string, what = "entier"): bigint {
  s = s.trim().replace(/\s+/g, "").replace(/[−–]/g, "-");
  if (!/^[+-]?\d+$/.test(s)) throw invalid(`Entrée invalide : un ${what} est attendu.`);
  if (s.replace(/^[+-]/, "").length > 6000) throw limit();
  return BigInt(s);
}
