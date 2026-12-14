// LaTeX (as produced by the MathLive editor) → the plain-text syntax understood by the tool parsers. Pure, no DOM.
export type LatexMode = "expr" | "logic" | "sets";
const FUNCS = ["arcsin", "arccos", "arctan", "sin", "cos", "tan", "ln", "log", "exp"];
const SYM: Record<string, string> = {
  cdot: "*", times: "*", div: "/", pi: "pi", infty: "∞", neg: "¬", lnot: "¬", land: "∧", wedge: "∧", lor: "∨", vee: "∨", oplus: "⊕", veebar: "⊕", Rightarrow: "⇒", implies: "⇒", rightarrow: "⇒", to: "⇒",
  Leftrightarrow: "⇔", iff: "⇔", leftrightarrow: "⇔", cup: "∪", cap: "∩", setminus: "∖", smallsetminus: "∖", triangle: "△", bigtriangleup: "△", emptyset: "∅", varnothing: "∅", exponentialE: "e", imaginaryI: "i", differentialD: "d",
  ",": " ", ";": " ", ":": " ", "!": "", " ": " ", quad: " ", qquad: " ", left: "", right: "", displaystyle: "", ldots: "", cdots: "", lbrace: "{", rbrace: "}", "{": "{", "}": "}", "%": "%", "&": "&", "_": "_", "#": "#", "|": "|", lvert: "|", rvert: "|", vert: "|",
  lparen: "(", rparen: ")", le: "<=", leq: "<=", ge: ">=", geq: ">=", neq: "≠", ne: "≠", pm: "±", mid: "|", dots: "", in: "∈",
};
const atom = (s: string) => /^(\d+(\.\d+)?|[A-Za-z])$/.test(s);
const par = (s: string) => (atom(s) ? s : `(${s})`);
function stripOuter(s: string): string { while (s.startsWith("(") && s.endsWith(")")) { let d = 0, ok = true; for (let i = 0; i < s.length; i++) { if (s[i] === "(") d++; else if (s[i] === ")") { d--; if (d === 0 && i < s.length - 1) { ok = false; break; } } } if (!ok) break; s = s.slice(1, -1); } return s; }
class P {
  i = 0; absOpen = false;
  constructor(public s: string, public mode: LatexMode) {}
  eof() { return this.i >= this.s.length; }
  peek() { return this.s[this.i]; }
  group(): string {            // parse a {...} group, or a single token
    this.skipSp(); if (this.peek() === "{") { this.i++; const d = this.parseUntil("}"); return d; }
    if (this.peek() === "\\") return this.command(); const c = this.s[this.i++] ?? ""; return c;
  }
  skipSp() { while (this.peek() === " ") this.i++; }
  name(): string { let j = this.i; if (/[A-Za-z]/.test(this.s[j] ?? "")) { while (/[A-Za-z]/.test(this.s[j] ?? "")) j++; } else j++; const n = this.s.slice(this.i, j); this.i = j; return n; }
  command(): string {
    this.i++; const n = this.name();
    switch (n) {
      case "frac": case "dfrac": case "tfrac": { const a = this.group(), b = this.group(); return `(${par(a)}/${par(b)})`; }
      case "sqrt": { this.skipSp(); if (this.peek() === "[") { this.i++; const k = this.parseUntil("]"); const x = this.group(); return `root(${x};${k})`; } const x = this.group(); return `sqrt(${x})`; }
      case "overline": case "bar": case "lnot": { if (n === "lnot") return "¬"; const x = this.group(); return this.mode === "sets" ? `(${x})'` : `¬(${x})`; }
      case "text": case "mathrm": case "operatorname": case "mathit": case "mathbf": case "textrm": { const x = this.group(); return x === "i" || x === "e" ? x : x; }
      case "mathbb": case "mathcal": return this.group();
      case "complement": return "'";
      case "sum": case "prod": { let lo = "", hi = ""; for (let r = 0; r < 2; r++) { this.skipSp(); if (this.peek() === "_") { this.i++; lo = this.group(); } else if (this.peek() === "^") { this.i++; hi = this.group(); } }
        const body = this.parseUntil("\u0001", true).trim(); const [v, a] = lo.split("="); return `${n}(${body}; ${(v ?? "k").trim() || "k"}; ${(a ?? "1").trim() || "1"}; ${hi.trim() || "10"})`; }
      default: break;
    }
    if (FUNCS.includes(n)) { return this.fnArg(n); }
    if (n in SYM) return SYM[n];
    return "";          // unknown command: ignore rather than inject text
  }
  fnArg(name: string): string {
    let j = this.i; while (this.s[j] === " ") j++; const rest = this.s.slice(j);
    if (/^(\\left\s*)?\(/.test(rest)) return name;      // parentheses follow: sin( … )
    const m = /^[A-Za-z0-9.]+/.exec(rest); if (m) { this.i = j + m[0].length; return `${name}(${m[0]})`; }
    if (rest.startsWith("\\")) { this.i = j; const x = this.command(); return `${name}(${x})`; }
    return name;
  }
  parseUntil(close: string, stop = false): string {
    let out = "", pd = 0;
    while (!this.eof()) {
      const c = this.peek();
      if (c === "(") pd++; else if (c === ")") pd--;
      if (stop && ((c === "}") || (pd <= 0 && out !== "" && (c === "+" || c === "-" || c === "=")))) return out;
      if (c === close) { this.i++; return out; }
      if (c === "\\") { out += this.command(); continue; }
      if (c === "{") { this.i++; out += this.parseUntil("}"); continue; }
      if (c === "}") { this.i++; continue; }
      if (c === "^") { this.i++; this.skipSp(); const g = this.group(); out += this.mode === "sets" && (g === "c" || g === "complement" || g === "'") ? "'" : `^${par(g)}`; continue; }
      if (c === "_") { this.i++; this.group(); continue; }
      if (c === "|" && this.mode === "logic") { this.i++; out += "∨"; continue; }
      if (c === "|" && this.mode === "expr") { this.i++; out += this.absOpen ? ")" : "abs("; this.absOpen = !this.absOpen; continue; }
      if (c === "'" ) { this.i++; out += this.mode === "sets" ? "'" : "'"; continue; }
      if (c === "~") { this.i++; out += " "; continue; }
      this.i++; out += c;
    }
    return out;
  }
}
export function latexToText(latex: string, mode: LatexMode = "expr"): string {
  if (latex.length > 4000) throw new Error("trop long");
  const s = latex.replace(/\{,\}/g, ".").replace(/\\left\s*\\?([(|\[])/g, (_m, b) => (b === "|" ? "\\lvert " : b)).replace(/\\right\s*\\?([)|\]])/g, (_m, b) => (b === "|" ? "\\rvert " : b)).replace(/\\left\s*\\?\./g, "").replace(/\\right\s*\\?\./g, "");
  const p = new P(s, mode); let out = p.parseUntil("\u0000");
  out = out.replace(/\s+/g, " ").trim(); return mode === "expr" ? out.split("=").map(x => stripOuter(x.trim())).join(" = ") : out;
}
/** Whether a field's text can be shown in the visual editor at all (conservative; otherwise the plain text input stays). */
export const visualSafe = (t: string) => t.length < 600;
