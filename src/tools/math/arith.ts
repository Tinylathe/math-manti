// Exact integer arithmetic (BigInt only).
import { absB, gcdB } from "./rational";
import { invalid, limit, undef } from "./result";

export const MAX_DIGITS = 400;                       // inputs longer than this are refused (resource limit)
export const checkDigits = (a: bigint) => { if (absB(a).toString().length > MAX_DIGITS) throw limit(); return a; };
export const gcd = (a: bigint, b: bigint) => gcdB(a, b);
export const gcdAll = (xs: bigint[]) => xs.reduce((g, x) => gcdB(g, x), 0n);
export function lcm2(a: bigint, b: bigint): bigint { if (a === 0n || b === 0n) return 0n; return absB(a / gcdB(a, b) * b); }
export const lcmAll = (xs: bigint[]) => xs.reduce((l, x) => lcm2(l, x), 1n);
export const mod = (a: bigint, m: bigint) => { if (m <= 0n) throw invalid("Le module doit être un entier strictement positif."); const r = a % m; return r < 0n ? r + m : r; };

export interface EuclidStep { a: bigint; b: bigint; q: bigint; r: bigint }
/** Successive divisions a = b q + r on |a|,|b| (remainders ≥ 0). pgcd(0,0)=0 by convention. */
export function euclid(a0: bigint, b0: bigint): { steps: EuclidStep[]; g: bigint } {
  let a = absB(a0), b = absB(b0); const steps: EuclidStep[] = [];
  if (b === 0n) return { steps, g: a };
  while (b !== 0n) { const q = a / b, r = a % b; steps.push({ a, b, q, r }); a = b; b = r; }
  return { steps, g: a };
}
export interface Bezout { g: bigint; u: bigint; v: bigint; steps: EuclidStep[]; table: { r: bigint; u: bigint; v: bigint; q?: bigint }[] }
/** Extended Euclid: a u + b v = pgcd(a,b), with the sign handling for negative inputs. */
export function bezout(a: bigint, b: bigint): Bezout {
  const A = absB(a), B = absB(b);
  let r0 = A, r1 = B, u0 = 1n, u1 = 0n, v0 = 0n, v1 = 1n; const table: Bezout["table"] = [{ r: r0, u: u0, v: v0 }, { r: r1, u: u1, v: v1 }]; const steps: EuclidStep[] = [];
  while (r1 !== 0n) {
    const q = r0 / r1, r2 = r0 - q * r1; steps.push({ a: r0, b: r1, q, r: r2 });
    [r0, r1] = [r1, r2]; [u0, u1] = [u1, u0 - q * u1]; [v0, v1] = [v1, v0 - q * v1]; table.push({ r: r1, u: u1, v: v1, q });
  }
  const u = a < 0n ? -u0 : u0, v = b < 0n ? -v0 : v0;      // |a|u0 + |b|v0 = g  =>  a(sign(a)u0) + b(sign(b)v0) = g
  if (a * u + b * v !== r0) throw invalid();               // internal consistency (never expected)
  return { g: r0, u, v, steps, table };
}
export function modPow(b: bigint, e: bigint, m: bigint): bigint {
  if (m <= 0n) throw invalid("Le module doit être un entier strictement positif."); if (e < 0n) throw invalid("L'exposant doit être positif ou nul pour cette opération.");
  if (e.toString(2).length > 4000) throw limit();
  let r = 1n % m, x = mod(b, m), k = e; while (k > 0n) { if (k & 1n) r = r * x % m; x = x * x % m; k >>= 1n; } return r;
}
export function modInv(a: bigint, m: bigint): bigint | null {
  if (m <= 0n) throw invalid("Le module doit être un entier strictement positif.");
  const g = bezout(mod(a, m), m); if (g.g !== 1n) return null; return mod(g.u, m);
}
export interface LinCong { solvable: boolean; g: bigint; x0?: bigint; modulus?: bigint; all?: bigint[] }
/** a x ≡ b (mod m) */
export function linCong(a: bigint, b: bigint, m: bigint): LinCong {
  if (m <= 0n) throw invalid("Le module doit être un entier strictement positif.");
  const A = mod(a, m), B = mod(b, m), g = gcdB(A, m);                   // g = pgcd(a,m) (= m when a ≡ 0)
  if (B % g !== 0n) return { solvable: false, g };
  const m2 = m / g; const inv = m2 === 1n ? 0n : modInv(A / g, m2)!; const x0 = m2 === 1n ? 0n : mod((B / g) * inv, m2);
  const all = g <= 50n ? Array.from({ length: Number(g) }, (_, k) => x0 + BigInt(k) * m2) : undefined;
  return { solvable: true, g, x0, modulus: m2, all };
}
export interface Dioph { status: "unique-family" | "none" | "all" | "line"; g: bigint; x0?: bigint; y0?: bigint; dx?: bigint; dy?: bigint; note?: string }
/** a x + b y = c over ℤ. General solution (x0 + dx t, y0 + dy t), t ∈ ℤ. */
export function diophantine(a: bigint, b: bigint, c: bigint): Dioph {
  if (a === 0n && b === 0n) return c === 0n ? { status: "all", g: 0n, note: "Tout couple (x, y) d'entiers est solution." } : { status: "none", g: 0n };
  if (a === 0n) { if (c % b !== 0n) return { status: "none", g: absB(b) }; return { status: "line", g: absB(b), x0: 0n, y0: c / b, dx: 1n, dy: 0n, note: "x est un entier quelconque." }; }
  if (b === 0n) { if (c % a !== 0n) return { status: "none", g: absB(a) }; return { status: "line", g: absB(a), x0: c / a, y0: 0n, dx: 0n, dy: 1n, note: "y est un entier quelconque." }; }
  const bz = bezout(a, b); if (c % bz.g !== 0n) return { status: "none", g: bz.g };
  const k = c / bz.g; return { status: "unique-family", g: bz.g, x0: bz.u * k, y0: bz.v * k, dx: b / bz.g, dy: -a / bz.g };
}

// ---------------- primality (deterministic) and factorisation ----------------
/** Deterministic Miller–Rabin with the 13 first primes is proven correct for n < 3 317 044 064 679 887 385 961 981. */
export const PRIME_LIMIT = 3317044064679887385961981n;
const SMALL = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n];
export function isPrimeDet(n: bigint): boolean {
  if (n < 2n) return false;
  for (const p of SMALL) { if (n === p) return true; if (n % p === 0n) return false; }
  let d = n - 1n, s = 0; while ((d & 1n) === 0n) { d >>= 1n; s++; }
  outer: for (const a of SMALL) {
    let x = modPow(a, d, n); if (x === 1n || x === n - 1n) continue;
    for (let i = 1; i < s; i++) { x = x * x % n; if (x === n - 1n) continue outer; }
    return false;
  }
  return true;
}
export type PrimeVerdict = { kind: "prime" | "composite" | "unit-or-zero" | "negative" | "out-of-range"; witness?: bigint };
export function primality(n: bigint): PrimeVerdict {
  if (n < 0n) return { kind: "negative" }; if (n < 2n) return { kind: "unit-or-zero" };
  if (n >= PRIME_LIMIT) return { kind: "out-of-range" };
  if (isPrimeDet(n)) return { kind: "prime" };
  // composite: exhibit a factor when cheap
  const f = smallFactor(n, 1000000n); return { kind: "composite", witness: f ?? undefined };
}
const SIEVE: bigint[] = (() => { const N = 100000, s = new Uint8Array(N + 1), o: bigint[] = []; for (let i = 2; i <= N; i++) { if (!s[i]) { o.push(BigInt(i)); for (let j = i * i; j <= N; j += i) s[j] = 1; } } return o; })();
function smallFactor(n: bigint, lim: bigint): bigint | null { for (const p of SIEVE) { if (p > lim || p * p > n) break; if (n % p === 0n) return p; } return null; }
function rho(n: bigint, budget: { left: number }): bigint | null {
  if (n % 2n === 0n) return 2n;
  for (let c = 1n; c < 40n; c++) {
    let x = 2n, y = 2n, d = 1n; const f = (v: bigint) => (v * v + c) % n;
    while (d === 1n) {
      if (budget.left-- <= 0) return null;
      x = f(x); y = f(f(y)); d = gcdB(absB(x - y), n);
    }
    if (d !== n) return d;
  }
  return null;
}
export interface Factorization { complete: boolean; factors: Map<bigint, number>; remaining: bigint[] }
/** Prime factorisation for 2 ≤ n < PRIME_LIMIT. `iterations` bounds the Pollard-rho work; the result states whether it is complete. */
export function factorize(n: bigint, iterations = 3_000_000): Factorization {
  if (n < 2n) throw invalid("Entrez un entier supérieur ou égal à 2."); if (n >= PRIME_LIMIT) throw limit("Entier hors de la plage prise en charge (inférieur à 3,3·10²⁴).");
  const factors = new Map<bigint, number>(), remaining: bigint[] = [], budget = { left: iterations };
  const add = (p: bigint, k = 1) => factors.set(p, (factors.get(p) ?? 0) + k);
  let m = n;
  for (const p of SIEVE) { if (p * p > m) break; if (m % p === 0n) { let k = 0; while (m % p === 0n) { m /= p; k++; } add(p, k); } }
  const stack = m > 1n ? [m] : [];
  while (stack.length) {
    const v = stack.pop()!;
    if (v === 1n) continue;
    if (isPrimeDet(v)) { add(v); continue; }
    const d = rho(v, budget);
    if (d === null) { remaining.push(v); continue; }
    stack.push(d, v / d);
  }
  return { complete: remaining.length === 0, factors, remaining };
}
export const fmtFactors = (f: Map<bigint, number>) => [...f].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([p, k]) => (k > 1 ? `${p}^${k}` : `${p}`)).join(" × ");
export { undef };
