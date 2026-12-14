// Safe expression parser (explicit allowlists, no eval / Function). Produces an immutable AST.
import { Q } from "./rational";
import { invalid, ToolError } from "./result";

export interface Sigma { kind: "sum" | "prod"; name: string; from: bigint; to: bigint; body: Node }
export type Node =
  | { t: "num"; v: Q }
  | { t: "const"; n: "pi" | "e" | "i" }
  | { t: "var"; n: string }
  | { t: "neg"; a: Node }
  | { t: "bin"; op: "+" | "-" | "*" | "/" | "^"; a: Node; b: Node; sigma?: Sigma }
  | { t: "fn"; n: string; a: Node[] };

export const LIMITS = { maxLen: 600, maxDepth: 80, maxNodes: 3000 };
// name -> allowed argument counts
export const FUNCS: Record<string, number[]> = {
  sqrt: [1], cbrt: [1], root: [2], abs: [1], exp: [1], ln: [1], log: [1, 2],
  sin: [1], cos: [1], tan: [1], asin: [1], acos: [1], atan: [1], fact: [1], conj: [1], re: [1], im: [1], sum: [4], prod: [4],
};
const ALIAS: Record<string, string> = { arcsin: "asin", arccos: "acos", arctan: "atan", ln: "ln", racine: "sqrt", sinus: "sin", cosinus: "cos", tangente: "tan", somme: "sum", produit: "prod" };
const FNAMES = [...Object.keys(FUNCS), ...Object.keys(ALIAS)].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => b.length - a.length);

type Tok = { k: "num"; v: Q; comma?: boolean } | { k: "id"; v: string } | { k: "fn"; v: string } | { k: "op"; v: string } | { k: "end" };

function normalise(s: string): string {
  const sup: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => "^(" + [...m].map(c => sup[c]).join("") + ")");
  return s.replace(/[−–—]/g, "-").replace(/[×·⋅]/g, "*").replace(/÷/g, "/").replace(/[Σ∑]/g, "sum").replace(/∏/g, "prod").replace(/π/g, "pi").replace(/√/g, "√").replace(/ /g, " ");
}

function tokenize(src: string): Tok[] {
  const s = normalise(src), toks: Tok[] = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === " " || c === "\t" || c === "\n") { i++; continue; }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(s[i + 1] || ""))) {
      let j = i; let comma = false;
      while (j < s.length && /[0-9]/.test(s[j])) j++;
      if ((s[j] === "." ) && /[0-9]/.test(s[j + 1] || "")) { j++; while (j < s.length && /[0-9]/.test(s[j])) j++; }
      else if (s[j] === "," && /[0-9]/.test(s[j + 1] || "") && !/\s/.test(s[j + 1])) { comma = true; j++; while (j < s.length && /[0-9]/.test(s[j])) j++; }
      else if (s[j] === ".") { j++; }                                   // "3." ok
      let txt = s.slice(i, j).replace(",", ".");
      const m = /^[Ee]([+-]?\d{1,4})/.exec(s.slice(j));                  // scientific notation: only capital E
      if (s[j] === "E" && m && !/[A-Za-z]/.test(s[j + m[0].length] || "")) { txt += "E" + m[1]; j += m[0].length; }
      const v = Q.parse(txt); if (!v) throw invalid();
      toks.push({ k: "num", v, comma }); i = j; continue;
    }
    if (/[A-Za-zΑ-Ωα-ω]/.test(c)) {
      let j = i; while (j < s.length && /[A-Za-zΑ-Ωα-ω]/.test(s[j])) j++;
      const run = s.slice(i, j); let p = 0;
      { let q = j; while (s[q] === " ") q++;
        const startsFn = FNAMES.some(f => run.startsWith(f)) || run.startsWith("pi");
        if (!startsFn && run.length > 3) throw invalid(`Identifiant inconnu : « ${run} ».`);
        if (!startsFn && run.length > 1 && s[q] === "(") throw invalid(`Fonction inconnue : « ${run} ».`); }
      const rest = (x: number) => s.slice(i + x, j);
      while (p < run.length) {
        const sub = run.slice(p); const fname = FNAMES.find(f => sub.startsWith(f));
        if (fname) {
          let q = i + p + fname.length; while (s[q] === " ") q++;
          if (s[q] !== "(" ) throw invalid(`Écrivez ${fname}(…) avec des parenthèses.`);
          toks.push({ k: "fn", v: ALIAS[fname] ?? fname }); p += fname.length; continue;
        }
        if (sub.startsWith("pi")) { toks.push({ k: "id", v: "pi" }); p += 2; continue; }
        toks.push({ k: "id", v: sub[0] }); p += 1;
      }
      void rest; i = j; continue;
    }
    if ("+-*/^(),;!|=<>√".includes(c)) { toks.push({ k: "op", v: c === ";" ? "," : c }); i++; continue; }
    throw invalid(`Caractère non pris en charge : « ${c} ».`);
  }
  toks.push({ k: "end" }); return toks;
}

export function parse(src: string, opts: { vars?: string[] } = {}): Node {
  if (typeof src !== "string" || !src.trim()) throw invalid("Saisissez une expression.");
  if (src.length > LIMITS.maxLen) throw invalid("Expression trop longue.");
  const toks = tokenize(src); let pos = 0, nodes = 0;
  // ambiguity: decimal comma together with log/root (comma separates arguments there)
  if (toks.some(t => t.k === "num" && t.comma) && toks.some(t => t.k === "fn" && (t.v === "log" || t.v === "root")))
    throw invalid("Saisie ambiguë : séparez les arguments de log/racine par « ; » lorsque vous utilisez la virgule décimale.");
  const peek = () => toks[pos], next = () => toks[pos++];
  const isOp = (v: string) => peek().k === "op" && (peek() as any).v === v;
  const mk = <T extends Node>(n: T): T => { if (++nodes > LIMITS.maxNodes) throw invalid("Expression trop complexe."); return n; };
  let absDepth = 0; let lenient: Set<string> | null = null;
  const bad = (m = "Expression invalide : vérifiez les opérateurs, les parenthèses et les virgules.") => invalid(m);

  function sigma(kind: "sum" | "prod", d: number): Node {
    const syntax = "Syntaxe : sum(terme ; k ; début ; fin), par exemple sum(k^2 ; k ; 1 ; 10).";
    if (!isOp("(")) throw bad(syntax); next();
    const outer = lenient, unk = new Set<string>(); lenient = unk;
    const body = expr(d + 1); if (!isOp(",")) throw bad(syntax); next();
    const v = expr(d + 1); lenient = outer;
    if (!isOp(",")) throw bad(syntax); next(); const lo = expr(d + 1); if (!isOp(",")) throw bad(syntax); next(); const hi = expr(d + 1);
    if (!isOp(")")) throw bad("Parenthèse fermante manquante."); next();
    if (!((v.t === "var") || (v.t === "const" && v.n === "i"))) throw bad("Le deuxième argument de " + kind + " doit être l'indice (une lettre, par ex. k).");
    const name = v.n; unk.delete(name);
    for (const u of unk) { if (outer) outer.add(u); else throw bad(`Variable inconnue : « ${u} ».`); }
    const fold = (n: Node): bigint | null => n.t === "num" ? (n.v.isInt() ? n.v.n : null) : n.t === "neg" ? (() => { const x = fold(n.a); return x === null ? null : -x; })() : n.t === "bin" && (n.op === "+" || n.op === "-" || n.op === "*") ? (() => { const a = fold(n.a), b = fold(n.b); return a === null || b === null ? null : n.op === "+" ? a + b : n.op === "-" ? a - b : a * b; })() : null;
    const a = fold(lo), b = fold(hi); if (a === null || b === null) throw bad("Les bornes de " + (kind === "sum" ? "Σ" : "Π") + " doivent être des entiers (par ex. de 1 à 10) ; une borne littérale comme n n'est pas prise en charge.");
    if (b - a + 1n > 2000n) throw bad("Trop de termes (maximum 2000).");
    const size = (n: Node): number => n.t === "neg" ? 1 + size(n.a) : n.t === "bin" ? 1 + size(n.a) + size(n.b) : n.t === "fn" ? 1 + n.a.reduce((s, x) => s + size(x), 0) : 1;
    if (a <= b && Number(b - a + 1n) * size(body) > 60000) throw bad("Somme trop grosse.");
    if (a > b) return mk({ t: "num", v: Q.of(kind === "sum" ? 0 : 1) });
    let acc: Node | null = null;
    for (let k = a; k <= b; k++) { const term = substIndex(body, name, Q.of(Number(k))); acc = acc ? { t: "bin", op: kind === "sum" ? "+" : "*", a: acc, b: term } : term; }
    if (a === b) return acc!;
    (acc as any).sigma = { kind, name, from: a, to: b, body } as Sigma; return acc!;
  }
  function expr(d: number): Node {
    if (d > LIMITS.maxDepth) throw bad("Expression trop imbriquée.");
    let a = term(d + 1);
    while (isOp("+") || isOp("-")) { const op = (next() as any).v; a = mk({ t: "bin", op, a, b: term(d + 1) }); }
    return a;
  }
  function startsAtom(): "num" | "id" | "paren" | "fn" | "sqrt" | null {
    const t = peek();
    if (t.k === "num") return "num"; if (t.k === "id") return "id"; if (t.k === "fn") return "fn";
    if (t.k === "op" && t.v === "(") return "paren"; if (t.k === "op" && t.v === "√") return "sqrt";
    return null;
  }
  function term(d: number): Node {
    let a = factor(d + 1); let prevKind: string = lastKind;
    for (;;) {
      if (isOp("*") || isOp("/")) { const op = (next() as any).v; a = mk({ t: "bin", op, a, b: factor(d + 1) }); prevKind = lastKind; continue; }
      const k = startsAtom();
      if (!k) break;
      // implicit multiplication: reject ambiguous adjacencies
      if (k === "num") throw bad("Saisie ambiguë : ajoutez un opérateur (*) avant le nombre.");
      a = mk({ t: "bin", op: "*", a, b: factor(d + 1, true) }); prevKind = lastKind;
    }
    return a;
  }
  let lastKind: string = "";
  function factor(d: number, implicit = false): Node {
    if (d > LIMITS.maxDepth) throw bad("Expression trop imbriquée.");
    if (!implicit && (isOp("-") || isOp("+"))) {
      const sg = (next() as any).v; const a = factor(d + 1);
      return sg === "-" ? mk({ t: "neg", a }) : a;
    }
    return power(d + 1);
  }
  function power(d: number): Node {
    const base = postfix(d + 1);
    if (isOp("^")) {
      next(); const e = expo(d + 1); const r = mk({ t: "bin", op: "^", a: base, b: e }); lastKind = "paren"; return r;
    }
    return base;
  }
  function expo(d: number): Node {
    if (d > LIMITS.maxDepth) throw bad("Expression trop imbriquée.");
    if (isOp("-")) { next(); return mk({ t: "neg", a: expo(d + 1) }); }
    if (isOp("+")) { next(); return expo(d + 1); }
    return power(d + 1);
  }
  function postfix(d: number): Node {
    let a = atom(d + 1);
    while (isOp("!")) { next(); a = mk({ t: "fn", n: "fact", a: [a] }); lastKind = "paren"; }
    return a;
  }
  function atom(d: number): Node {
    if (d > LIMITS.maxDepth) throw bad("Expression trop imbriquée.");
    const t = next();
    if (t.k === "num") { lastKind = "num"; return mk({ t: "num", v: t.v }); }
    if (t.k === "id") {
      lastKind = "id";
      if (t.v === "pi" || t.v === "e" || t.v === "i") return mk({ t: "const", n: t.v });
      if (opts.vars && !opts.vars.includes(t.v)) { if (lenient) lenient.add(t.v); else throw bad(`Variable inconnue : « ${t.v} ».`); }
      return mk({ t: "var", n: t.v });
    }
    if (t.k === "fn" && (t.v === "sum" || t.v === "prod")) return sigma(t.v, d);
    if (t.k === "fn") {
      if (!isOp("(")) throw bad(); next();
      const args: Node[] = [expr(d + 1)];
      while (isOp(",")) { next(); args.push(expr(d + 1)); }
      if (!isOp(")")) throw bad("Parenthèse fermante manquante."); next();
      if (!FUNCS[t.v].includes(args.length)) throw bad(`Nombre d'arguments incorrect pour ${t.v}.`);
      lastKind = "paren"; return mk({ t: "fn", n: t.v, a: args });
    }
    if (t.k === "op" && t.v === "(") {
      const a = expr(d + 1);
      if (!isOp(")")) throw bad("Parenthèse fermante manquante."); next(); lastKind = "paren"; return a;
    }
    if (t.k === "op" && t.v === "|") {
      absDepth++; const a = expr(d + 1);
      if (!isOp("|")) throw bad("Barre de valeur absolue manquante."); next(); absDepth--; lastKind = "paren";
      return mk({ t: "fn", n: "abs", a: [a] });
    }
    if (t.k === "op" && t.v === "√") {
      const tk = peek(); let a: Node;
      if (tk.k === "num") { next(); a = mk({ t: "num", v: tk.v }); }
      else if (tk.k === "id") { next(); lastKind = "id"; a = tk.v === "pi" || tk.v === "e" || tk.v === "i" ? mk({ t: "const", n: tk.v }) : mk({ t: "var", n: tk.v }); }
      else if (isOp("(")) { next(); a = expr(d + 1); if (!isOp(")")) throw bad("Parenthèse fermante manquante."); next(); }
      else throw bad();
      if (isOp("^")) throw bad("Saisie ambiguë : écrivez √(…)^n ou √(x^n).");
      lastKind = "paren"; return mk({ t: "fn", n: "sqrt", a: [a] });
    }
    throw bad();
  }
  const root = expr(0);
  if (peek().k !== "end") throw bad(isOp(")") ? "Parenthèse fermante en trop." : "Expression invalide : vérifiez les opérateurs, les parenthèses et les virgules.");
  void absDepth; return root;
}

/** Parse and rethrow only ToolErrors (wrap unexpected errors). */
export function tryParse(src: string, opts?: { vars?: string[] }): Node {
  try { return parse(src, opts); } catch (e) { if (e instanceof ToolError) throw e; throw invalid(); }
}

// ---------- AST helpers ----------
export const num = (v: Q | number | bigint): Node => ({ t: "num", v: v instanceof Q ? v : Q.of(v) });
export const vr = (n: string): Node => ({ t: "var", n });
export const bin = (op: "+" | "-" | "*" | "/" | "^", a: Node, b: Node): Node => ({ t: "bin", op, a, b });
export const neg = (a: Node): Node => ({ t: "neg", a });
export const fn = (n: string, ...a: Node[]): Node => ({ t: "fn", n, a });
export function vars(n: Node, acc = new Set<string>()): Set<string> {
  if (n.t === "var") acc.add(n.n); else if (n.t === "neg") vars(n.a, acc); else if (n.t === "bin") { vars(n.a, acc); vars(n.b, acc); } else if (n.t === "fn") n.a.forEach(x => vars(x, acc));
  return acc;
}
export function hasConst(n: Node, c: string): boolean {
  if (n.t === "const") return n.n === c; if (n.t === "neg") return hasConst(n.a, c);
  if (n.t === "bin") return hasConst(n.a, c) || hasConst(n.b, c); if (n.t === "fn") return n.a.some(x => hasConst(x, c)); return false;
}
export function nodeEq(a: Node, b: Node): boolean {
  if (a.t !== b.t) return false;
  switch (a.t) {
    case "num": return a.v.eq((b as any).v);
    case "const": case "var": return a.n === (b as any).n;
    case "neg": return nodeEq(a.a, (b as any).a);
    case "bin": return a.op === (b as any).op && nodeEq(a.a, (b as any).a) && nodeEq(a.b, (b as any).b);
    case "fn": return a.n === (b as any).n && a.a.length === (b as any).a.length && a.a.every((x, i) => nodeEq(x, (b as any).a[i]));
  }
}

// ---------- printing ----------
const PREC: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 4 };
export function toText(n: Node, parent = 0, right = false): string {
  if (n.t === "bin" && n.sigma) { const s = sigText(n.sigma, x => toText(x, 3)); return parent > 0 ? `(${s})` : s; }
  let s: string, p = 0;
  switch (n.t) {
    case "num": { const v = n.v; if (v.isInt()) { s = v.n.toString(); p = v.n < 0n ? 1.5 : 9; } else { s = `${v.n}/${v.d}`; p = 2; } break; }
    case "const": s = n.n === "pi" ? "π" : n.n; p = 9; break;
    case "var": s = n.n; p = 9; break;
    case "neg": s = "-" + toText(n.a, 3); p = 1.5; break;
    case "bin": {
      p = PREC[n.op];
      const a = toText(n.a, p, false), b = toText(n.b, p, true);
      s = n.op === "*" ? `${a}·${b}` : n.op === "^" ? `${a}^${b}` : `${a} ${n.op} ${b}`;
      if (n.op === "^") { /* left operand needs parens for ^ chains / negatives, handled by prec */ }
      break;
    }
    case "fn": {
      if (n.n === "abs") { s = `|${toText(n.a[0])}|`; p = 9; break; }
      if (n.n === "fact") { s = `${toText(n.a[0], 5)}!`; p = 9; break; }
      s = `${n.n === "asin" ? "arcsin" : n.n === "acos" ? "arccos" : n.n === "atan" ? "arctan" : n.n}(${n.a.map(x => toText(x)).join("; ")})`; p = 9; break;
    }
  }
  const need = p < parent || (p === parent && right && (n.t === "bin") && n.op !== "^") || (n.t === "bin" && n.op === "^" && parent === 4 && !right);
  return need ? `(${s})` : s;
}
export function substIndex(n: Node, name: string, v: Q): Node {
  if ((n.t === "var" || n.t === "const") && n.n === name) return { t: "num", v };
  if (n.t === "neg") return { t: "neg", a: substIndex(n.a, name, v) };
  if (n.t === "bin") return { ...n, sigma: undefined, a: substIndex(n.a, name, v), b: substIndex(n.b, name, v) };
  if (n.t === "fn") return { ...n, a: n.a.map(x => substIndex(x, name, v)) };
  return n;
}
const sigText = (s: Sigma, f: (n: Node) => string) => `${s.kind === "sum" ? "Σ" : "Π"}(${s.name}=${s.from}..${s.to}) ${f(s.body)}`;
export function toTex(n: Node, parent = 0, right = false): string {
  if (n.t === "bin" && n.sigma) { const g = n.sigma, s = `\\${g.kind === "sum" ? "sum" : "prod"}_{${g.name}=${g.from}}^{${g.to}} ${toTex(g.body, 3)}`; return parent > 0 ? `\\left(${s}\\right)` : s; }
  let s: string, p = 0;
  switch (n.t) {
    case "num": { const v = n.v; if (v.isInt()) { s = v.n.toString(); p = v.n < 0n ? 1.5 : 9; } else { s = `${v.n < 0n ? "-" : ""}\\frac{${v.n < 0n ? -v.n : v.n}}{${v.d}}`; p = 2; } break; }
    case "const": s = n.n === "pi" ? "\\pi" : n.n === "e" ? "\\mathrm{e}" : "\\mathrm{i}"; p = 9; break;
    case "var": s = n.n; p = 9; break;
    case "neg": s = "-" + toTex(n.a, 3); p = 1.5; break;
    case "bin": {
      p = PREC[n.op];
      if (n.op === "/") { s = `\\frac{${toTex(n.a)}}{${toTex(n.b)}}`; p = 9; break; }
      if (n.op === "^") { s = `${toTex(n.a, 4)}^{${toTex(n.b)}}`; p = 4; break; }
      const a = toTex(n.a, p, false), b = toTex(n.b, p, true);
      s = n.op === "*" ? `${a}\\cdot ${b}` : `${a} ${n.op} ${b}`; break;
    }
    case "fn": {
      const a = n.a.map(x => toTex(x));
      switch (n.n) {
        case "sqrt": s = `\\sqrt{${a[0]}}`; break; case "cbrt": s = `\\sqrt[3]{${a[0]}}`; break; case "root": s = `\\sqrt[${a[1]}]{${a[0]}}`; break;
        case "abs": s = `\\left|${a[0]}\\right|`; break; case "exp": s = `\\mathrm{e}^{${a[0]}}`; break;
        case "ln": s = `\\ln\\left(${a[0]}\\right)`; break; case "log": s = a.length === 1 ? `\\log\\left(${a[0]}\\right)` : `\\log_{${a[1]}}\\left(${a[0]}\\right)`; break;
        case "asin": s = `\\arcsin\\left(${a[0]}\\right)`; break; case "acos": s = `\\arccos\\left(${a[0]}\\right)`; break; case "atan": s = `\\arctan\\left(${a[0]}\\right)`; break;
        case "fact": s = `${toTex(n.a[0], 5)}!`; break;
        default: s = `\\${n.n}\\left(${a.join(";")}\\right)`;
      }
      p = n.n === "exp" ? 4 : 9; break;
    }
  }
  const need = p < parent || (p === parent && right && n.t === "bin" && n.op !== "^") || (n.t === "bin" && n.op === "^" && parent === 4 && !right);
  return need ? `\\left(${s}\\right)` : s;
}

/** Fully parenthesised reading of an expression: every binary operation is wrapped, so the student sees the order of operations used. */
export function toTextFull(n: Node, top = true): string {
  if (n.t === "bin" && n.sigma) { const s = sigText(n.sigma, x => toTextFull(x, false)); return top ? s : `(${s})`; }
  switch (n.t) {
    case "num": return n.v.isInt() ? (n.v.n < 0n ? `(${n.v.n})` : n.v.n.toString()) : `(${n.v.n}/${n.v.d})`;
    case "const": return n.n === "pi" ? "π" : n.n; case "var": return n.n;
    case "neg": return `-${toTextFull(n.a, false)}`;
    case "bin": { const s = `${toTextFull(n.a, false)} ${n.op === "*" ? "·" : n.op} ${toTextFull(n.b, false)}`; return top ? s : `(${s})`; }
    case "fn": return n.n === "abs" ? `|${toTextFull(n.a[0])}|` : n.n === "fact" ? `${toTextFull(n.a[0], false)}!` : `${n.n === "asin" ? "arcsin" : n.n === "acos" ? "arccos" : n.n === "atan" ? "arctan" : n.n}(${n.a.map(x => toTextFull(x)).join("; ")})`;
  }
}

/** Heuristic warnings about readings a student may not expect (implicit product after a division, chained divisions, unary minus before a power). */
export function exprWarnings(src: string): string[] {
  const w: string[] = []; const s = src.replace(/\s+/g, "");
  if (/\/[\d.]+[a-zπ(]/i.test(s)) w.push("« a/bx » est lu (a/b)·x et non a/(bx). Pour diviser par bx, écrivez a/(bx).");
  if (/\/[^/()+\-]+\//.test(s)) w.push("« a/b/c » est lu (a/b)/c, de gauche à droite.");
  if (/(^|[(+\-*/;])-[\d.a-zπ]+\^/i.test(s)) w.push("« -a^n » est lu -(aⁿ) : la puissance est prioritaire sur le signe moins.");
  if (/\^[^()+\-*/;]+\^/.test(s)) w.push("« a^b^c » est lu a^(b^c).");
  return w;
}
