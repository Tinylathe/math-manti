// Symbolic differentiation with domain-safe simplification, plus domain conditions.
import { Node, num, bin, neg, fn, nodeEq, toText, vars, hasConst } from "./expr";
import { Q } from "./rational";
import { evalQ, hasVarsOrConsts } from "./numeric";
import { unsupported, limit } from "./result";

const ZERO = num(0), ONE = num(1);
const isNum = (n: Node, v?: number): boolean => n.t === "num" && (v === undefined || n.v.eq(Q.of(v)));
const free = (n: Node, v: string) => !vars(n).has(v);

/** true when the expression is defined for every real value of its variables (polynomial in variables with rational constants) */
export function isTotal(n: Node): boolean {
  switch (n.t) {
    case "num": case "var": return true; case "const": return n.n !== "i";
    case "neg": return isTotal(n.a);
    case "bin": if (n.op === "^") return n.b.t === "num" && n.b.v.isInt() && n.b.v.sign() >= 0 && isTotal(n.a); if (n.op === "/") return false; return isTotal(n.a) && isTotal(n.b);
    case "fn": return ["sin", "cos", "abs", "exp", "atan", "cbrt"].includes(n.n) && n.a.every(isTotal);
  }
}

export function simplify(n: Node): Node {
  switch (n.t) {
    case "num": case "const": case "var": return n;
    case "neg": {
      const a = simplify(n.a);
      if (a.t === "num") return num(a.v.neg());
      if (a.t === "neg") return a.a;
      return neg(a);
    }
    case "fn": {
      const a = n.a.map(simplify);
      const r: Node = { t: "fn", n: n.n, a };
      if (!hasVarsOrConsts(r)) { try { const v = evalQ(r); if (v) return num(v); } catch { /* keep symbolic */ } }
      return r;
    }
    case "bin": {
      let a = simplify(n.a), b = simplify(n.b);
      if (!hasVarsOrConsts({ t: "bin", op: n.op, a, b })) { try { const v = evalQ({ t: "bin", op: n.op, a, b }); if (v) return num(v); } catch { /* keep */ } }
      switch (n.op) {
        case "+":
          if (isNum(a, 0)) return b; if (isNum(b, 0)) return a;
          if (b.t === "neg") return simplify(bin("-", a, b.a));
          if (a.t === "neg") return simplify(bin("-", b, a.a));
          if (nodeEq(a, b)) return simplify(bin("*", num(2), a));
          { const [ca, ra] = coef(a), [cb, rb] = coef(b); if (ra && rb && nodeEq(ra, rb)) { const c = ca.add(cb); return c.isZero() && isTotal(ra) ? ZERO : simplify(bin("*", num(c), ra)); } }
          return bin("+", a, b);
        case "-":
          if (isNum(b, 0)) return a; if (isNum(a, 0)) return simplify(neg(b));
          if (b.t === "neg") return simplify(bin("+", a, b.a));
          { const [ca, ra] = coef(a), [cb, rb] = coef(b); if (ra && rb && nodeEq(ra, rb)) { const c = ca.sub(cb); return c.isZero() && isTotal(ra) ? ZERO : simplify(bin("*", num(c), ra)); } }
          return bin("-", a, b);
        case "*": return mul(a, b);
        case "/":
          if (isNum(b, 1)) return a;
          if (isNum(a, 0) && b.t === "num" && !b.v.isZero()) return ZERO;
          if (a.t === "neg" && b.t === "neg") return simplify(bin("/", a.a, b.a));
          if (a.t === "neg") return neg(bin("/", a.a, b)); if (b.t === "neg") return neg(bin("/", a, b.a));
          if (b.t === "num" && !b.v.isZero()) return simplify(bin("*", num(b.v.inv()), a));   // x/3 -> (1/3)x
          return bin("/", a, b);
        case "^":
          if (isNum(b, 1)) return a;
          if (isNum(a, 1) && (isTotal(b))) return ONE;
          return bin("^", a, b);
      }
    }
  }
}
function coef(n: Node): [Q, Node | null] {
  if (n.t === "bin" && n.op === "*" && n.a.t === "num") return [n.a.v, n.b];
  if (n.t === "neg") { const [c, r] = coef(n.a); return [c.neg(), r ?? null]; }
  if (n.t === "num") return [n.v, null];
  return [Q.ONE, n];
}
function mul(a: Node, b: Node): Node {
  if (a.t === "neg" && b.t === "neg") return mul(a.a, b.a);
  if (a.t === "neg") return simplify(neg(mul(a.a, b))); if (b.t === "neg") return simplify(neg(mul(a, b.a)));
  if (isNum(a, 1)) return b; if (isNum(b, 1)) return a;
  if ((isNum(a, 0) && isTotal(b)) || (isNum(b, 0) && isTotal(a))) return ZERO;
  if (a.t === "num" && b.t === "num") return num(a.v.mul(b.v));
  if (b.t === "num") return mul(b, a);                                      // numbers first
  if (a.t === "num" && b.t === "bin" && b.op === "*" && b.a.t === "num") return mul(num(a.v.mul(b.a.v)), b.b);
  if (a.t === "num" && b.t === "bin" && b.op === "/" && b.a.t === "num") return simplify(bin("/", mul(num(a.v.mul(b.a.v)), ONE), b.b)); // c*(d/e)
  if (b.t === "bin" && b.op === "*" && b.a.t === "num") return mul(mul(num(b.a.v), a), b.b);
  if (nodeEq(a, b)) return bin("^", a, num(2));
  if (b.t === "bin" && b.op === "^" && nodeEq(a, b.a) && b.b.t === "num" && b.b.v.isInt() && b.b.v.sign() > 0) return bin("^", a, num(b.b.v.add(Q.ONE)));
  if (a.t === "bin" && a.op === "^" && nodeEq(b, a.a) && a.b.t === "num" && a.b.v.isInt() && a.b.v.sign() > 0) return bin("^", b, num(a.b.v.add(Q.ONE)));
  return bin("*", a, b);
}

export function diff(n: Node, v: string): Node { return simplify(d(n, v)); }

function d(n: Node, v: string): Node {
  switch (n.t) {
    case "num": case "const": return ZERO;
    case "var": return n.n === v ? ONE : ZERO;
    case "neg": return neg(d(n.a, v));
    case "bin": {
      const { a, b } = n;
      switch (n.op) {
        case "+": return bin("+", d(a, v), d(b, v));
        case "-": return bin("-", d(a, v), d(b, v));
        case "*": return bin("+", bin("*", d(a, v), b), bin("*", a, d(b, v)));
        case "/": return bin("/", bin("-", bin("*", d(a, v), b), bin("*", a, d(b, v))), bin("^", b, num(2)));
        case "^": {
          if (free(b, v)) {
            if (free(a, v)) return ZERO;
            if (b.t === "num") return bin("*", bin("*", b, bin("^", a, num(b.v.sub(Q.ONE)))), d(a, v));
            return bin("*", bin("*", b, bin("^", a, bin("-", b, ONE))), d(a, v));
          }
          if (free(a, v)) {                                   // a^u(x), a constant > 0
            const la = hasConst(a, "e") && a.t === "const" ? ONE : fn("ln", a);
            return bin("*", bin("*", n, la), d(b, v));
          }
          // u^w with both variable: exp(w ln u) for u>0
          return bin("*", n, bin("+", bin("*", d(b, v), fn("ln", a)), bin("/", bin("*", b, d(a, v)), a)));
        }
      }
      break;
    }
    case "fn": {
      const u = n.a[0], du = d(u, v);
      const chain = (g: Node) => bin("*", du, g);
      switch (n.n) {
        case "sqrt": return bin("/", du, bin("*", num(2), n));
        case "cbrt": return bin("/", du, bin("*", num(3), bin("^", n, num(2))));
        case "root": { const k = n.a[1]; if (!free(k, v)) throw unsupported("Dérivation non prise en charge : l'indice de la racine doit être constant."); return bin("/", du, bin("*", k, bin("^", n, bin("-", k, ONE)))); }
        case "abs": return bin("*", du, bin("/", u, n));
        case "exp": return chain(n);
        case "ln": return bin("/", du, u);
        case "log": { const base = n.a.length === 2 ? n.a[1] : num(10); if (!free(base, v)) throw unsupported("Dérivation non prise en charge : la base du logarithme doit être constante."); return bin("/", du, bin("*", u, fn("ln", base))); }
        case "sin": return chain(fn("cos", u));
        case "cos": return neg(chain(fn("sin", u)));
        case "tan": return bin("/", du, bin("^", fn("cos", u), num(2)));
        case "asin": return bin("/", du, fn("sqrt", bin("-", ONE, bin("^", u, num(2)))));
        case "acos": return neg(bin("/", du, fn("sqrt", bin("-", ONE, bin("^", u, num(2))))));
        case "atan": return bin("/", du, bin("+", ONE, bin("^", u, num(2))));
        case "fact": if (free(u, v)) return ZERO; throw unsupported("Dérivation non prise en charge : factorielle d'une variable.");
      }
    }
  }
  throw unsupported();
}

// -------- domain conditions --------
export interface Cond { expr: Node; rel: ">0" | "≥0" | "≠0" | "∈[-1;1]" | "∈]-1;1[" }
const cText = (c: Cond) => c.rel === "∈[-1;1]" ? `-1 ≤ ${toText(c.expr)} ≤ 1` : c.rel === "∈]-1;1[" ? `-1 < ${toText(c.expr)} < 1` : `${toText(c.expr)} ${c.rel === "≥0" ? "≥ 0" : c.rel === ">0" ? "> 0" : "≠ 0"}`;
export const condText = cText;

function collect(n: Node, out: Cond[], strict: boolean) {
  const add = (c: Cond) => { if (!hasVarsOrConsts(c.expr) && c.expr.t === "num") return; if (!out.some(o => o.rel === c.rel && nodeEq(o.expr, c.expr))) out.push(c); };
  switch (n.t) {
    case "neg": collect(n.a, out, strict); return;
    case "bin": {
      collect(n.a, out, strict); collect(n.b, out, strict);
      if (n.op === "/") add({ expr: n.b, rel: "≠0" });
      if (n.op === "^") {
        const e = n.b;
        if (e.t === "num") {
          if (!e.v.isInt()) add({ expr: n.a, rel: e.v.sign() < 0 || strict && e.v.cmp(Q.ONE) < 0 ? ">0" : "≥0" });
          else if (e.v.sign() < 0) add({ expr: n.a, rel: "≠0" });
        } else add({ expr: n.a, rel: ">0" });
      }
      return;
    }
    case "fn": {
      n.a.forEach(x => collect(x, out, strict)); const u = n.a[0];
      switch (n.n) {
        case "sqrt": add({ expr: u, rel: strict ? ">0" : "≥0" }); break;
        case "root": { const k = n.a[1]; if (k.t === "num" && k.v.isInt() && k.v.n % 2n === 0n) add({ expr: u, rel: strict ? ">0" : "≥0" }); else if (strict) add({ expr: u, rel: "≠0" }); break; }
        case "cbrt": if (strict) add({ expr: u, rel: "≠0" }); break;
        case "ln": case "log": add({ expr: u, rel: ">0" }); if (n.n === "log" && n.a.length === 2) { add({ expr: n.a[1], rel: ">0" }); add({ expr: bin("-", n.a[1], ONE), rel: "≠0" }); } break;
        case "tan": add({ expr: fn("cos", u), rel: "≠0" }); break;
        case "asin": case "acos": add({ expr: u, rel: strict ? "∈]-1;1[" : "∈[-1;1]" }); break;
        case "abs": if (strict) add({ expr: u, rel: "≠0" }); break;
        case "fact": add({ expr: u, rel: "≥0" }); break;
      }
      return;
    }
  }
}
/** Domain conditions of f (necessary for f to be defined in ℝ, sufficient up to the stated restrictions). */
export function domainConds(n: Node): Cond[] { const o: Cond[] = []; collect(n, o, false); return o; }
/** Extra-strict conditions under which the symbolic derivative formula is valid. */
export function diffConds(n: Node): Cond[] { const o: Cond[] = []; collect(n, o, true); return o; }
export { limit };
