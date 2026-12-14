// Numerical (double) and exact (rational) evaluation of an AST. No eval/Function: closures built from the tree.
import { Node } from "./expr";
import { Q, absB } from "./rational";
import { ToolError, undef, unsupported, limit, invalid } from "./result";

export type Fn = (a: number[]) => number;
const isInt = (x: number) => Number.isInteger(x);

export function powReal(a: number, b: number): number {
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  if (a === 0) return b > 0 ? 0 : NaN;                           // 0^0 and 0^negative are undefined
  if (a < 0) return isInt(b) ? Math.pow(a, b) : NaN;             // negative base: integer exponents only
  return Math.pow(a, b);
}
export function rootReal(x: number, n: number): number {
  if (!isInt(n) || n < 2) return NaN;
  if (x >= 0) return Math.pow(x, 1 / n);
  return n % 2 === 1 ? -Math.pow(-x, 1 / n) : NaN;
}
export function factReal(x: number): number {
  if (!isInt(x) || x < 0 || x > 170) return NaN;
  let r = 1; for (let i = 2; i <= x; i++) r *= i; return r;
}
const fin = (x: number) => (Number.isFinite(x) ? x : NaN);

/** Compile an AST to a function of the listed variables (NaN = undefined in ℝ). Variables not listed -> error. */
export function compile(node: Node, names: string[]): Fn {
  const idx = new Map(names.map((n, i) => [n, i]));
  const go = (n: Node): Fn => {
    switch (n.t) {
      case "num": { const v = n.v.toNumber(); return () => v; }
      case "const": { if (n.n === "i") return () => NaN; const v = n.n === "pi" ? Math.PI : Math.E; return () => v; }
      case "var": { const i = idx.get(n.n); if (i === undefined) throw invalid(`Variable inconnue : « ${n.n} ».`); return a => a[i]; }
      case "neg": { const f = go(n.a); return a => -f(a); }
      case "bin": {
        const f = go(n.a), g = go(n.b);
        switch (n.op) {
          case "+": return a => f(a) + g(a); case "-": return a => f(a) - g(a); case "*": return a => f(a) * g(a);
          case "/": return a => { const d = g(a); return d === 0 ? NaN : f(a) / d; };
          case "^": return a => fin(powReal(f(a), g(a)));
        }
        break;
      }
      case "fn": {
        const f = n.a.map(go), f0 = f[0];
        switch (n.n) {
          case "sqrt": return a => { const x = f0(a); return x < 0 ? NaN : Math.sqrt(x); };
          case "cbrt": return a => Math.cbrt(f0(a));
          case "root": return a => rootReal(f0(a), f[1](a));
          case "abs": return a => Math.abs(f0(a));
          case "exp": return a => fin(Math.exp(f0(a)));
          case "ln": return a => { const x = f0(a); return x > 0 ? Math.log(x) : NaN; };
          case "log": return f.length === 1 ? (a => { const x = f0(a); return x > 0 ? Math.log10(x) : NaN; }) : (a => { const x = f0(a), b = f[1](a); return x > 0 && b > 0 && b !== 1 ? Math.log(x) / Math.log(b) : NaN; });
          case "sin": return a => Math.sin(f0(a)); case "cos": return a => Math.cos(f0(a));
          case "tan": return a => { const x = f0(a); return Math.abs(Math.cos(x)) < 1e-14 ? NaN : Math.tan(x); };
          case "asin": return a => { const x = f0(a); return Math.abs(x) <= 1 ? Math.asin(x) : NaN; };
          case "acos": return a => { const x = f0(a); return Math.abs(x) <= 1 ? Math.acos(x) : NaN; };
          case "atan": return a => Math.atan(f0(a));
          case "fact": return a => factReal(f0(a));
          case "conj": case "re": return a => f0(a);
          case "im": return a => (Number.isNaN(f0(a)) ? NaN : 0);
        }
      }
    }
    throw unsupported();
  };
  return go(node);
}

// ---------------- exact evaluation over ℚ ----------------
function intRoot(n: bigint, k: bigint): bigint | null { // exact k-th root of a nonnegative bigint, or null
  if (n < 2n) return n; const kk = Number(k); if (kk > 4000) return null;
  let lo = 1n, hi = 1n << (BigInt(n.toString(2).length) / k + 1n);
  while (lo < hi) { const mid = (lo + hi) >> 1n; if (mid ** k < n) lo = mid + 1n; else hi = mid; }
  return lo ** k === n ? lo : null;
}
export function qRoot(x: Q, k: bigint): Q | null {
  if (x.sign() < 0) { if (k % 2n === 0n) throw undef(); const r = qRoot(x.neg(), k); return r ? r.neg() : null; }
  const a = intRoot(x.n, k), b = intRoot(x.d, k); return a !== null && b !== null ? Q.of(a, b) : null;
}
export function factQ(n: bigint): bigint {
  if (n < 0n) throw undef(); if (n > 5000n) throw limit(); let r = 1n; for (let i = 2n; i <= n; i++) r *= i; return r;
}
/** Exact value or null when the result is not (provably) rational. Throws for undefined operations. */
export function evalQ(n: Node, env: Record<string, Q> = {}): Q | null {
  switch (n.t) {
    case "num": return n.v;
    case "const": return null;
    case "var": return env[n.n] ?? null;
    case "neg": { const a = evalQ(n.a, env); return a && a.neg(); }
    case "bin": {
      const a = evalQ(n.a, env), b = evalQ(n.b, env);
      if (n.op === "^") {
        if (!a || !b) return null;
        if (b.isInt()) return a.pow(b.n);
        if (a.sign() < 0) throw undef();
        if (b.d > 1000n) return null;
        const r = qRoot(a, b.d); return r ? r.pow(b.n) : null;
      }
      if (!a || !b) { if (n.op === "/" && b && b.isZero()) throw undef("Division par zéro impossible."); return null; }
      return n.op === "+" ? a.add(b) : n.op === "-" ? a.sub(b) : n.op === "*" ? a.mul(b) : a.div(b);
    }
    case "fn": {
      const a = n.a.map(x => evalQ(x, env));
      const a0 = a[0];
      switch (n.n) {
        case "abs": return a0 && a0.abs();
        case "sqrt": if (!a0) return null; if (a0.sign() < 0) throw undef(); return qRoot(a0, 2n);
        case "cbrt": return a0 && qRoot(a0, 3n);
        case "root": { if (!a0 || !a[1] || !a[1].isInt() || a[1].n < 2n) return null; return qRoot(a0, a[1].n); }
        case "fact": { if (!a0) return null; if (!a0.isInt() || a0.sign() < 0) throw undef(); return Q.of(factQ(a0.n)); }
        case "exp": return a0 && a0.isZero() ? Q.ONE : null;
        case "ln": if (!a0) return null; if (a0.sign() <= 0) throw undef(); return a0.eq(Q.ONE) ? Q.ZERO : null;
        case "log": {
          if (!a0) return null; if (a0.sign() <= 0) throw undef();
          if (a.length === 1) { if (a0.eq(Q.ONE)) return Q.ZERO; if (a0.isInt() && a0.n > 1n) { let k = 0n, v = a0.n; while (v % 10n === 0n) { v /= 10n; k++; } if (v === 1n) return Q.of(k); } return null; }
          const b = a[1]; if (!b) return null; if (b.sign() <= 0 || b.eq(Q.ONE)) throw undef();
          if (a0.eq(Q.ONE)) return Q.ZERO; if (a0.eq(b)) return Q.ONE;
          if (a0.isInt() && b.isInt() && a0.n > 1n && b.n > 1n) { let k = 0n, v = a0.n; while (v % b.n === 0n) { v /= b.n; k++; } if (v === 1n) return Q.of(k); }
          return null;
        }
        case "sin": case "tan": case "asin": case "atan": return a0 && a0.isZero() ? Q.ZERO : null;
        case "cos": return a0 && a0.isZero() ? Q.ONE : null;
        case "acos": return a0 && a0.eq(Q.ONE) ? Q.ZERO : null;
      }
    }
  }
  return null;
}
export const hasVarsOrConsts = (n: Node): boolean => n.t === "var" || n.t === "const" || (n.t === "neg" ? hasVarsOrConsts(n.a) : n.t === "bin" ? hasVarsOrConsts(n.a) || hasVarsOrConsts(n.b) : n.t === "fn" ? n.a.some(hasVarsOrConsts) : false);
export { ToolError, absB };
