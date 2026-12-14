// Scientific calculator core: exact results in ℚ(√k) where possible, strict real evaluation, complex numerics.
import { Node, parse, toText } from "./expr";
import { Q } from "./rational";
import { Quad, sqrtQ, CQ, evalC } from "./algebra";
import { evalQ, qRoot, factQ, powReal, rootReal } from "./numeric";
import { exactTrig, exactInverse, piMultiple, fracPi, Ex, exNum } from "./trig";
import { ToolError, undef, unsupported, invalid } from "./result";

export type Angle = "rad" | "deg";
const lift = (q: Q) => new Quad(q, Q.ZERO, 1n);
const isRat = (x: Quad) => x.b.isZero();
function unify(a: Quad, b: Quad): bigint | null { if (a.b.isZero()) return b.b.isZero() ? 1n : b.k; if (b.b.isZero()) return a.k; return a.k === b.k ? a.k : null; }
function qadd(a: Quad, b: Quad): Quad | null { const k = unify(a, b); return k === null ? null : new Quad(a.a.add(b.a), a.b.add(b.b), k); }
function qmul(a: Quad, b: Quad): Quad | null { const k = unify(a, b); return k === null ? null : new Quad(a.a.mul(b.a).add(a.b.mul(b.b).mul(Q.of(k))), a.a.mul(b.b).add(a.b.mul(b.a)), k); }
function qinv(a: Quad): Quad { const den = a.a.mul(a.a).sub(a.b.mul(a.b).mul(Q.of(a.k))); if (den.isZero()) throw undef("Division par zéro impossible."); return new Quad(a.a.div(den), a.b.neg().div(den), a.k); }
export const quadNumber = (a: Quad) => a.a.toNumber() + a.b.toNumber() * Math.sqrt(Number(a.k));
function quadSign(a: Quad): number { const sa = a.a.sign(), sb = a.b.sign(); if (!sb) return sa; if (!sa) return sb; if (sa === sb) return sa; const l = a.a.mul(a.a), r = a.b.mul(a.b).mul(Q.of(a.k)); const c = l.cmp(r); return c === 0 ? 0 : c > 0 ? sa : sb; }
function fromEx(e: Ex): Quad { return e.k === 1 ? lift(e.c) : new Quad(Q.ZERO, e.c, BigInt(e.k)); }
function toEx(a: Quad): Ex | null { if (a.b.isZero()) return { c: a.a, k: 1 }; if (a.a.isZero() && (a.k === 2n || a.k === 3n)) return { c: a.b, k: Number(a.k) as 2 | 3 }; return null; }
export function quadText(a: Quad, tex = false): string {
  const f = (q: Q) => (q.isInt() ? q.n.toString() : tex ? `\\frac{${q.n < 0n ? -q.n : q.n}}{${q.d}}` : `${q.n}/${q.d}`);
  if (a.b.isZero()) return tex && !a.a.isInt() ? `${a.a.sign() < 0 ? "-" : ""}${f(a.a.abs())}` : f(a.a);
  const rad = tex ? `\\sqrt{${a.k}}` : `√${a.k}`; const bb = a.b.abs();
  let term: string;
  if (bb.eq(Q.ONE)) term = rad; else if (bb.isInt()) term = `${bb.n}${tex ? "" : "·"}${rad}`;
  else term = tex ? `\\frac{${bb.n === 1n ? "" : bb.n}${rad}}{${bb.d}}` : `${bb.n === 1n ? "" : bb.n}${rad}/${bb.d}`;
  if (a.a.isZero()) return (a.b.sign() < 0 ? "-" : "") + term;
  return `${f(a.a)} ${a.b.sign() < 0 ? "-" : "+"} ${term}`;
}
export interface ExactCtx { angle: Angle }
/** exact value in ℚ(√k), or null when not representable. Throws for undefined operations. */
export function evalRad(n: Node, ctx: ExactCtx): Quad | null {
  switch (n.t) {
    case "num": return lift(n.v);
    case "const": return null; case "var": return null;
    case "neg": { const a = evalRad(n.a, ctx); return a && new Quad(a.a.neg(), a.b.neg(), a.k); }
    case "bin": {
      const a = evalRad(n.a, ctx), b = evalRad(n.b, ctx); if (!a || !b) { if (n.op === "/" && b && quadSign(b) === 0 && b.b.isZero()) throw undef("Division par zéro impossible."); return null; }
      if (n.op === "+") return qadd(a, b); if (n.op === "-") return qadd(a, new Quad(b.a.neg(), b.b.neg(), b.k)); if (n.op === "*") return qmul(a, b);
      if (n.op === "/") return qmul(a, qinv(b));
      if (!isRat(b)) return null; const e = b.a;
      if (e.isInt()) { let k = e.n, base = a; if (k === 0n) { if (quadSign(a) === 0) throw undef(); return lift(Q.ONE); } if (k < 0n) { base = qinv(a); k = -k; } if (k > 2000n) throw unsupported(); let r: Quad | null = lift(Q.ONE), x: Quad | null = base; while (k > 0n && r && x) { if (k & 1n) r = qmul(r, x); k >>= 1n; if (k) x = qmul(x, x); } return r; }
      if (!isRat(a) || a.a.sign() < 0 || e.d > 1000n) { if (!isRat(a) || a.a.sign() < 0) { if (isRat(a) && a.a.sign() < 0) throw undef(); } return null; }
      const r = qRoot(a.a, e.d); return r ? lift(r.pow(e.n)) : null;
    }
    case "fn": {
      const f = n.n; const a0 = n.a[0]; const args = n.a.map(x => evalRad(x, ctx));
      if (f === "sin" || f === "cos" || f === "tan") {
        let t: Q | null = null; if (ctx.angle === "rad") t = piMultiple(a0); else { const q = evalQ(a0); t = q ? q.div(Q.of(180)) : null; }
        if (!t) { if (args[0] && quadSign(args[0]) === 0) return f === "cos" ? lift(Q.ONE) : lift(Q.ZERO); return null; }
        const e = exactTrig(f, t); if (e === "undefined") throw undef("Tangente non définie en cet angle."); return e ? fromEx(e) : null;
      }
      const a = args[0]; if (!a) return null;
      switch (f) {
        case "abs": return quadSign(a) < 0 ? new Quad(a.a.neg(), a.b.neg(), a.k) : a;
        case "sqrt": { if (quadSign(a) < 0) throw undef(); if (!isRat(a)) return null; const r = sqrtQ(a.a); return r.k === 1n ? lift(r.c) : new Quad(Q.ZERO, r.c, r.k); }
        case "cbrt": return isRat(a) ? ((r => (r ? lift(r) : null))(qRoot(a.a, 3n))) : null;
        case "root": { const k = args[1]; if (!k || !isRat(k) || !k.a.isInt() || k.a.n < 2n || !isRat(a)) return null; const r = qRoot(a.a, k.a.n); return r ? lift(r) : null; }
        case "fact": { if (!isRat(a) || !a.a.isInt() || a.a.sign() < 0) throw undef("La factorielle n'est définie que pour les entiers positifs ou nuls."); return lift(Q.of(factQ(a.a.n))); }
        case "exp": return isRat(a) && a.a.isZero() ? lift(Q.ONE) : null;
        case "ln": { if (quadSign(a) <= 0) throw undef(); return isRat(a) && a.a.eq(Q.ONE) ? lift(Q.ZERO) : null; }
        case "log": { const r = evalQ(n); if (quadSign(a) <= 0) throw undef(); return r ? lift(r) : null; }
        case "asin": case "acos": case "atan": return null;                       // angle results contain π (handled at top level)
      }
      return null;
    }
  }
}
/** strict real evaluation (double). Throws a ToolError with the right French message for undefined operations. */
export function evalNum(n: Node, ctx: ExactCtx): number {
  const toRad = (x: number) => (ctx.angle === "deg" ? x * Math.PI / 180 : x), fromRad = (x: number) => (ctx.angle === "deg" ? x * 180 / Math.PI : x);
  const go = (n: Node): number => {
    switch (n.t) {
      case "num": return n.v.toNumber();
      case "const": if (n.n === "i") throw undef("Expression non définie dans ℝ (nombre complexe : activez le mode complexe)."); return n.n === "pi" ? Math.PI : Math.E;
      case "var": throw invalid(`Variable inconnue : « ${n.n} ».`);
      case "neg": return -go(n.a);
      case "bin": { const a = go(n.a), b = go(n.b); switch (n.op) { case "+": return a + b; case "-": return a - b; case "*": return a * b; case "/": if (b === 0) throw undef("Division par zéro impossible."); return a / b;
        case "^": { const r = powReal(a, b); if (Number.isNaN(r)) throw undef(a === 0 ? "Division par zéro impossible." : undefined); if (!Number.isFinite(r)) throw new ToolError("resource_limit", "Dépassement de capacité numérique."); return r; } } break; }
      case "fn": {
        const x = go(n.a[0]); let r: number;
        switch (n.n) {
          case "sqrt": if (x < 0) throw undef(); r = Math.sqrt(x); break; case "cbrt": r = Math.cbrt(x); break;
          case "root": r = rootReal(x, go(n.a[1])); if (Number.isNaN(r)) throw undef(); break;
          case "abs": r = Math.abs(x); break; case "exp": r = Math.exp(x); break;
          case "ln": if (x <= 0) throw undef(); r = Math.log(x); break;
          case "log": if (x <= 0) throw undef(); if (n.a.length === 1) r = Math.log10(x); else { const b = go(n.a[1]); if (b <= 0 || b === 1) throw undef(); r = Math.log(x) / Math.log(b); } break;
          case "sin": r = Math.sin(toRad(x)); if (Math.abs(r) < 1e-15) r = 0; break; case "cos": r = Math.cos(toRad(x)); if (Math.abs(r) < 1e-15) r = 0; break;
          case "tan": { const c = Math.cos(toRad(x)); if (Math.abs(c) < 1e-14) throw undef("Tangente non définie en cet angle."); r = Math.tan(toRad(x)); break; }
          case "asin": if (Math.abs(x) > 1) throw undef(); r = fromRad(Math.asin(x)); break; case "acos": if (Math.abs(x) > 1) throw undef(); r = fromRad(Math.acos(x)); break; case "atan": r = fromRad(Math.atan(x)); break;
          case "fact": { if (!Number.isInteger(x) || x < 0) throw undef("La factorielle n'est définie que pour les entiers positifs ou nuls."); if (x > 170) throw new ToolError("resource_limit", "Dépassement de capacité numérique."); r = 1; for (let i = 2; i <= x; i++) r *= i; break; }
          case "conj": case "re": r = x; break; case "im": r = 0; break;
          default: throw unsupported();
        }
        if (!Number.isFinite(r)) throw new ToolError("resource_limit", "Dépassement de capacité numérique."); return r;
      }
    }
    throw unsupported();
  };
  return go(n);
}
/** Result of the scientific calculator for one expression. */
export interface CalcOut { exact?: string; exactTex?: string; approx?: string; approxNum?: number; mode: "exact" | "approx"; prevText: string; note?: string }
const sig = (x: number, d: number) => { if (x === 0) return "0"; const ax = Math.abs(x); const s = ax >= 1e15 || ax < 1e-6 ? x.toExponential(Math.max(0, d - 1)).replace(/\.?0+e/, "e").replace("e+", "e") : String(Number(x.toPrecision(d))); return s.replace("e", " × 10^").replace(/(\d)\^?$/, "$1").replace("10^-", "10^−").replace(/ × 10\^(-?\d+)/, (_m, e) => ` × 10^${e}`); };
export const fmtSig = sig;
export function calculate(src: string, o: { angle: Angle; digits: number; complex: boolean; ans?: string }): CalcOut {
  let s = src; if (o.ans !== undefined) s = s.replace(/\b(Ans|Rép)\b/g, `(${o.ans})`);
  const node = parse(s); const d = Math.min(15, Math.max(2, o.digits || 10));
  if (o.complex) {
    const z = evalC(node, {});
    if (z) { const t = `${z.re}${z.im.isZero() ? "" : (z.im.sign() < 0 ? " - " : " + ") + (z.im.abs().eq(Q.ONE) ? "" : z.im.abs().toString() + "·") + "i"}`; const c = z.num(); return { exact: z.im.isZero() ? z.re.toString() : (z.re.isZero() ? "" : z.re.toString()) + (z.im.isZero() ? "" : (z.re.isZero() ? (z.im.sign() < 0 ? "-" : "") : (z.im.sign() < 0 ? " - " : " + ")) + (z.im.abs().eq(Q.ONE) ? "" : z.im.abs().toString() + "·") + "i"), approx: `${sig(c.re, d)} ${c.im < 0 ? "-" : "+"} ${sig(Math.abs(c.im), d)}i`, approxNum: c.re, mode: "exact", prevText: `(${t.replace(/·/g, "*")})` }; }
    const c = evalComplexNum(node); return { approx: `${sig(c.re, d)} ${c.im < 0 ? "-" : "+"} ${sig(Math.abs(c.im), d)}i`, approxNum: c.re, mode: "approx", prevText: `(${c.re}${c.im < 0 ? "-" : "+"}${Math.abs(c.im)}i)`, note: "Valeur approchée." };
  }
  // top level inverse trig with an exact standard value → exact angle
  if (node.t === "fn" && (node.n === "asin" || node.n === "acos" || node.n === "atan")) {
    const a = evalRad(node.a[0], { angle: o.angle }); const ex = a && toEx(a);
    if (ex) { const t = exactInverse(node.n, ex); if (t) { const val = t.toNumber() * Math.PI; const deg = o.angle === "deg"; return { exact: deg ? `${t.mul(Q.of(180))}°`.replace("°", "") : fracPi(t), approx: sig(deg ? t.toNumber() * 180 : val, d), approxNum: deg ? t.toNumber() * 180 : val, mode: "exact", prevText: deg ? `(${t.mul(Q.of(180))})` : `(${t.n}*pi/${t.d})` }; } }
  }
  const ex = evalRad(node, { angle: o.angle });
  if (ex) {
    const v = quadNumber(ex); const rat = ex.b.isZero();
    const dec = rat ? ex.a.decimal(Math.max(d, 12)) : null;
    return { exact: quadText(ex), exactTex: quadText(ex, true), approx: rat && !ex.a.isInt() && dec!.exact ? dec!.text : sig(v, d), approxNum: v, mode: "exact", prevText: rat ? `(${ex.a})` : `(${ex.a}+${ex.b}*sqrt(${ex.k}))`, note: rat && !dec!.exact ? "Valeur approchée (décimal non terminant) ; le résultat exact est la fraction." : (!rat ? "Valeur approchée de l'écriture exacte." : undefined) };
  }
  const v = evalNum(node, { angle: o.angle }); return { approx: sig(v, d), approxNum: v, mode: "approx", prevText: `(${v})`, note: "Valeur approchée." };
}
// ---------------- complex numerics (principal branches) ----------------
type Cn = { re: number; im: number };
const cmul = (a: Cn, b: Cn): Cn => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
const cexp = (a: Cn): Cn => ({ re: Math.exp(a.re) * Math.cos(a.im), im: Math.exp(a.re) * Math.sin(a.im) });
const clog = (a: Cn): Cn => { if (a.re === 0 && a.im === 0) throw undef(); return { re: Math.log(Math.hypot(a.re, a.im)), im: Math.atan2(a.im, a.re) }; };
export function evalComplexNum(n: Node): Cn {
  const go = (n: Node): Cn => {
    switch (n.t) {
      case "num": return { re: n.v.toNumber(), im: 0 }; case "const": return n.n === "i" ? { re: 0, im: 1 } : { re: n.n === "pi" ? Math.PI : Math.E, im: 0 };
      case "var": throw invalid(`Variable inconnue : « ${n.n} ».`); case "neg": { const a = go(n.a); return { re: -a.re, im: -a.im }; }
      case "bin": { const a = go(n.a), b = go(n.b);
        switch (n.op) { case "+": return { re: a.re + b.re, im: a.im + b.im }; case "-": return { re: a.re - b.re, im: a.im - b.im }; case "*": return cmul(a, b);
          case "/": { const den = b.re * b.re + b.im * b.im; if (den === 0) throw undef("Division par zéro impossible."); return { re: (a.re * b.re + a.im * b.im) / den, im: (a.im * b.re - a.re * b.im) / den }; }
          case "^": { if (a.re === 0 && a.im === 0) { if (b.re > 0 && b.im === 0) return { re: 0, im: 0 }; throw undef(); } if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 1000) { let r: Cn = { re: 1, im: 0 }, x = a, k = Math.abs(b.re); while (k > 0) { if (k & 1) r = cmul(r, x); k = Math.floor(k / 2); if (k) x = cmul(x, x); } return b.re < 0 ? go({ t: "bin", op: "/", a: { t: "num", v: Q.ONE }, b: { t: "num", v: Q.ONE } }) && (() => { const den = r.re * r.re + r.im * r.im; return { re: r.re / den, im: -r.im / den }; })() : r; } return cexp(cmul(b, clog(a))); } } break; }
      case "fn": { const a = go(n.a[0]);
        switch (n.n) {
          case "sqrt": { const m = Math.hypot(a.re, a.im); return { re: Math.sqrt((m + a.re) / 2), im: (a.im < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (m - a.re) / 2)) }; }
          case "abs": return { re: Math.hypot(a.re, a.im), im: 0 }; case "exp": return cexp(a); case "ln": return clog(a);
          case "sin": return { re: Math.sin(a.re) * Math.cosh(a.im), im: Math.cos(a.re) * Math.sinh(a.im) }; case "cos": return { re: Math.cos(a.re) * Math.cosh(a.im), im: -Math.sin(a.re) * Math.sinh(a.im) };
          case "conj": return { re: a.re, im: -a.im }; case "re": return { re: a.re, im: 0 }; case "im": return { re: a.im, im: 0 };
        } throw unsupported("Fonction non prise en charge en mode complexe."); }
    }
    throw unsupported();
  };
  const r = go(n); if (!Number.isFinite(r.re) || !Number.isFinite(r.im)) throw new ToolError("resource_limit", "Dépassement de capacité numérique."); return r;
}
export { toText, CQ, exNum };
