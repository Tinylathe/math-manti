// Propositional logic (truth tables, equivalence) and sets / real intervals.
import { Q } from "./rational";
import { invalid, limit, unsupported } from "./result";

// ============================ propositional logic ============================
export type LNode = { t: "var"; n: string } | { t: "const"; v: boolean } | { t: "not"; a: LNode } | { t: "bin"; op: "and" | "or" | "xor" | "imp" | "iff"; a: LNode; b: LNode };
export const LOGIC_LIMITS = { maxVars: 8, maxLen: 300, maxDepth: 60 };
// precedence (high→low): ¬ , ∧ , ⊕ , ∨ , ⇒ (right assoc) , ⇔
function ltok(src: string): string[] {
  const s = src.replace(/<=>|<->/g, "⇔").replace(/=>|->/g, "⇒").replace(/\bXOR\b/gi, "⊕").replace(/\b(AND|ET)\b/gi, "∧").replace(/\b(OR|OU)\b/gi, "∨").replace(/\b(NON|NOT)\b/gi, "¬")
    .replace(/&&|&/g, "∧").replace(/\|\||\|/g, "∨").replace(/[!~]/g, "¬").replace(/[→]/g, "⇒").replace(/[↔]/g, "⇔").replace(/\^/g, "⊕");
  const out: string[] = [];
  for (const ch of s) {
    if (/\s/.test(ch)) continue;
    if ("¬∧∨⊕⇒⇔()".includes(ch)) out.push(ch);
    else if (/[A-Za-z]/.test(ch)) out.push(ch);
    else if (ch === "0" || ch === "1") out.push(ch);
    else throw invalid(`Caractère non pris en charge : « ${ch} ».`);
  }
  return out;
}
export function parseLogic(src: string): LNode {
  if (!src.trim()) throw invalid("Saisissez une proposition."); if (src.length > LOGIC_LIMITS.maxLen) throw invalid("Expression trop longue.");
  const t = ltok(src); let i = 0;
  const peek = () => t[i];
  const prim = (d: number): LNode => {
    if (d > LOGIC_LIMITS.maxDepth) throw invalid("Expression trop imbriquée.");
    const x = t[i++]; if (x === undefined) throw invalid();
    if (x === "¬") return { t: "not", a: prim(d + 1) };
    if (x === "(") { const e = iff(d + 1); if (t[i++] !== ")") throw invalid("Parenthèse fermante manquante."); return e; }
    if (x === "0" || x === "1") return { t: "const", v: x === "1" };
    if (/^[A-Za-z]$/.test(x)) { if (/^[A-Za-z]$/.test(peek() ?? "") || peek() === "(" || peek() === "¬") throw invalid("Saisie ambiguë : séparez les propositions par un connecteur."); return { t: "var", n: x }; }
    throw invalid();
  };
  const left = (next: (d: number) => LNode, ops: Record<string, "and" | "or" | "xor">) => (d: number): LNode => { let a = next(d + 1); while (ops[peek()]) { const op = ops[t[i++]]; a = { t: "bin", op, a, b: next(d + 1) }; } return a; };
  const and = left(prim, { "∧": "and" }), xor = left(and, { "⊕": "xor" }), or = left(xor, { "∨": "or" });
  const imp = (d: number): LNode => { const a = or(d + 1); if (peek() === "⇒") { i++; return { t: "bin", op: "imp", a, b: imp(d + 1) }; } return a; };
  const iff = (d: number): LNode => { let a = imp(d + 1); while (peek() === "⇔") { i++; a = { t: "bin", op: "iff", a, b: imp(d + 1) }; } return a; };
  const r = iff(0); if (i < t.length) throw invalid(peek() === ")" ? "Parenthèse fermante en trop." : "Expression invalide : vérifiez les connecteurs et les parenthèses."); return r;
}
export const lvars = (n: LNode, s = new Set<string>()): Set<string> => { if (n.t === "var") s.add(n.n); else if (n.t === "not") lvars(n.a, s); else if (n.t === "bin") { lvars(n.a, s); lvars(n.b, s); } return s; };
export function lEval(n: LNode, env: Record<string, boolean>): boolean {
  switch (n.t) { case "var": return env[n.n]; case "const": return n.v; case "not": return !lEval(n.a, env);
    case "bin": { const a = lEval(n.a, env), b = lEval(n.b, env); return n.op === "and" ? a && b : n.op === "or" ? a || b : n.op === "xor" ? a !== b : n.op === "imp" ? !a || b : a === b; } }
}
const SYM = { and: "∧", or: "∨", xor: "⊕", imp: "⇒", iff: "⇔" } as const;
const LP = { and: 3, xor: 2.5, or: 2, imp: 1, iff: 0.5 } as const;
export function lText(n: LNode, parent = 0): string {
  switch (n.t) {
    case "var": return n.n; case "const": return n.v ? "1" : "0"; case "not": return "¬" + lText(n.a, 9);
    case "bin": { const p = LP[n.op]; const s = `${lText(n.a, p + 0.01)} ${SYM[n.op]} ${lText(n.b, n.op === "imp" ? p : p + 0.01)}`; return p < parent ? `(${s})` : s; }
  }
}
export interface TruthTable { vars: string[]; cols: string[]; rows: { vals: boolean[]; out: boolean[] }[]; kind: "tautologie" | "contradiction" | "contingente"; ones: number }
export function truthTable(n: LNode): TruthTable {
  const vs = [...lvars(n)].sort(); if (vs.length > LOGIC_LIMITS.maxVars) throw limit(`Au plus ${LOGIC_LIMITS.maxVars} variables.`);
  const subs: LNode[] = [], seen = new Set<string>();
  const walk = (x: LNode) => { if (x.t === "bin") { walk(x.a); walk(x.b); } else if (x.t === "not") walk(x.a); if (x.t !== "var" && x.t !== "const") { const k = lText(x); if (!seen.has(k)) { seen.add(k); subs.push(x); } } };
  walk(n); if (!subs.length) subs.push(n);
  const rows = []; let ones = 0; const total = 1 << vs.length;
  for (let m = 0; m < total; m++) {
    const env: Record<string, boolean> = {}; vs.forEach((v, i) => { env[v] = !(m & (1 << (vs.length - 1 - i))); });   // first row: all true
    const out = subs.map(s => lEval(s, env)); if (lEval(n, env)) ones++; rows.push({ vals: vs.map(v => env[v]), out });
  }
  return { vars: vs, cols: subs.map(s => lText(s)), rows, kind: ones === total ? "tautologie" : ones === 0 ? "contradiction" : "contingente", ones };
}
export function equivalent(a: LNode, b: LNode): { equivalent: boolean; vars: string[]; counter: { env: Record<string, boolean>; a: boolean; b: boolean }[] } {
  const vs = [...new Set([...lvars(a), ...lvars(b)])].sort(); if (vs.length > LOGIC_LIMITS.maxVars) throw limit(`Au plus ${LOGIC_LIMITS.maxVars} variables.`);
  const counter = [];
  for (let m = 0; m < 1 << vs.length; m++) { const env: Record<string, boolean> = {}; vs.forEach((v, i) => { env[v] = !(m & (1 << (vs.length - 1 - i))); }); const x = lEval(a, env), y = lEval(b, env); if (x !== y) counter.push({ env, a: x, b: y }); }
  return { equivalent: counter.length === 0, vars: vs, counter };
}

// ============================ finite sets / Venn ============================
export type SNode = { t: "set"; n: string } | { t: "all" } | { t: "empty" } | { t: "not"; a: SNode } | { t: "bin"; op: "u" | "i" | "d" | "s"; a: SNode; b: SNode };
function stok(src: string): string[] {
  const s = src.replace(/\\/g, "∖").replace(/Δ/g, "△").replace(/ᶜ/g, "'").replace(/[|]|\bU\b/g, "∪").replace(/&/g, "∩").replace(/\^/g, "△").replace(/[¬!~]/g, "¬").replace(/∅/g, "0");
  const o: string[] = []; for (const ch of s) { if (/\s/.test(ch)) continue; if ("∪∩∖△¬()'".includes(ch)) o.push(ch); else if (/[A-C]/.test(ch) || ch === "0") o.push(ch); else throw invalid(`Caractère non pris en charge : « ${ch} ». Ensembles disponibles : A, B, C.`); } return o;
}
export function parseSetExpr(src: string): SNode {
  if (!src.trim()) throw invalid("Saisissez une expression d'ensembles."); const t = stok(src); let i = 0; const peek = () => t[i];
  const prim = (d: number): SNode => { if (d > 50) throw invalid(); const x = t[i++]; let n: SNode;
    if (x === "¬") return { t: "not", a: prim(d + 1) };
    if (x === "(") { n = un(d + 1); if (t[i++] !== ")") throw invalid("Parenthèse fermante manquante."); }
    else if (x === "0") n = { t: "empty" }; else if (x && /[A-C]/.test(x)) n = { t: "set", n: x }; else throw invalid();
    while (peek() === "'") { i++; n = { t: "not", a: n }; } return n; };
  const inter = (d: number): SNode => { let a = prim(d + 1); while (peek() === "∩") { i++; a = { t: "bin", op: "i", a, b: prim(d + 1) }; } return a; };
  const un = (d: number): SNode => { let a = inter(d + 1); while (peek() === "∪" || peek() === "∖" || peek() === "△") { const o = t[i++]; a = { t: "bin", op: o === "∪" ? "u" : o === "∖" ? "d" : "s", a, b: inter(d + 1) }; } return a; };
  const r = un(0); if (i < t.length) throw invalid(); return r;
}
export const sText = (n: SNode, parent = 0): string => { switch (n.t) { case "set": return n.n; case "all": return "E"; case "empty": return "∅"; case "not": return `${sText(n.a, 9)}ᶜ`;
  case "bin": { const sym = { u: "∪", i: "∩", d: "∖", s: "△" }[n.op]; const p = n.op === "i" ? 2 : 1; const s = `${sText(n.a, p)} ${sym} ${sText(n.b, p + 0.1)}`; return p < parent ? `(${s})` : s; } } };
/** regions are bitmasks over sets A=1,B=2,C=4 : region r is inside set X iff bit set. Returns membership of region r. */
export function inRegion(n: SNode, r: number): boolean {
  switch (n.t) { case "set": return !!(r & (n.n === "A" ? 1 : n.n === "B" ? 2 : 4)); case "all": return true; case "empty": return false; case "not": return !inRegion(n.a, r);
    case "bin": { const a = inRegion(n.a, r), b = inRegion(n.b, r); return n.op === "u" ? a || b : n.op === "i" ? a && b : n.op === "d" ? a && !b : a !== b; } }
}

// ============================ finite set operations on elements ============================
export function parseElements(src: string): string[] {
  const s = src.trim().replace(/^[{(\[]|[})\]]$/g, ""); if (!s.trim()) return [];
  const els = s.split(/[;,]/).map(x => x.trim().replace(/\s+/g, " ")).filter(x => x.length); if (els.length > 500) throw limit();
  const seen = new Set<string>(), out: string[] = [];
  for (const e of els) { const q = /^[+-]?[\d.,]+(\/\d+)?$/.test(e) ? Q.parse(e) : null; const k = q ? q.toString() : e; if (!seen.has(k)) { seen.add(k); out.push(k); } }
  return out;
}
export const sortEls = (xs: string[]) => xs.slice().sort((a, b) => { const qa = /^-?\d+(\/\d+)?$/.test(a) ? Q.parse(a) : null, qb = /^-?\d+(\/\d+)?$/.test(b) ? Q.parse(b) : null; return qa && qb ? qa.cmp(qb) : qa ? -1 : qb ? 1 : a.localeCompare(b, "fr"); });
export const sunion = (a: string[], b: string[]) => sortEls([...new Set([...a, ...b])]);
export const sinter = (a: string[], b: string[]) => sortEls(a.filter(x => b.includes(x)));
export const sdiff = (a: string[], b: string[]) => sortEls(a.filter(x => !b.includes(x)));
export const ssym = (a: string[], b: string[]) => sunion(sdiff(a, b), sdiff(b, a));
export const subset = (a: string[], b: string[]) => a.every(x => b.includes(x));
export const cartesian = (a: string[], b: string[]) => { if (a.length * b.length > 2000) throw limit(); return a.flatMap(x => b.map(y => `(${x} ; ${y})`)); };

// ============================ real intervals ============================
export type End = { v: Q | null; inf: -1 | 1 | 0; closed: boolean };           // v null => infinite endpoint
export interface Iv { lo: End; hi: End }
const NEG: End = { v: null, inf: -1, closed: false }, POS: End = { v: null, inf: 1, closed: false };
const cmpV = (a: End, b: End): number => { if (a.v === null && b.v === null) return a.inf - b.inf; if (a.v === null) return a.inf; if (b.v === null) return -b.inf; return a.v.cmp(b.v); };
function isEmpty(i: Iv) { const c = cmpV(i.lo, i.hi); return c > 0 || (c === 0 && !(i.lo.closed && i.hi.closed)); }
export function normalizeIvs(list: Iv[]): Iv[] {
  const xs = list.filter(i => !isEmpty(i)).sort((a, b) => cmpV(a.lo, b.lo) || (a.lo.closed === b.lo.closed ? 0 : a.lo.closed ? -1 : 1));
  const out: Iv[] = [];
  for (const i of xs) {
    const last = out[out.length - 1];
    if (last) { const c = cmpV(i.lo, last.hi); if (c < 0 || (c === 0 && (i.lo.closed || last.hi.closed))) { const h = cmpV(i.hi, last.hi); if (h > 0 || (h === 0 && i.hi.closed)) last.hi = i.hi; continue; } }
    out.push({ lo: { ...i.lo }, hi: { ...i.hi } });
  }
  return out;
}
export const ivUnion = (a: Iv[], b: Iv[]) => normalizeIvs([...a, ...b]);
export function ivInter(a: Iv[], b: Iv[]): Iv[] {
  const r: Iv[] = [];
  for (const x of a) for (const y of b) {
    const c1 = cmpV(x.lo, y.lo); const lo = c1 > 0 ? x.lo : c1 < 0 ? y.lo : { ...x.lo, closed: x.lo.closed && y.lo.closed };
    const c2 = cmpV(x.hi, y.hi); const hi = c2 < 0 ? x.hi : c2 > 0 ? y.hi : { ...x.hi, closed: x.hi.closed && y.hi.closed };
    r.push({ lo, hi });
  }
  return normalizeIvs(r);
}
export function ivComplement(a: Iv[]): Iv[] {
  const xs = normalizeIvs(a); const r: Iv[] = []; let cur: End = NEG, curClosed = false; let first = true;
  for (const i of xs) {
    const lo: End = first ? NEG : { v: cur.v, inf: cur.inf, closed: curClosed };
    const hi: End = { ...i.lo, closed: !i.lo.closed }; if (!(i.lo.v === null && i.lo.inf === -1)) r.push({ lo, hi });
    cur = i.hi; curClosed = !i.hi.closed; first = false;
  }
  if (first) return [{ lo: NEG, hi: POS }];
  if (!(cur.v === null && cur.inf === 1)) r.push({ lo: { v: cur.v, inf: 0, closed: curClosed }, hi: POS });
  return normalizeIvs(r);
}
export const ivDiff = (a: Iv[], b: Iv[]) => ivInter(a, ivComplement(b));
export const ivSym = (a: Iv[], b: Iv[]) => ivUnion(ivDiff(a, b), ivDiff(b, a));
export const ivEqual = (a: Iv[], b: Iv[]) => ivSym(a, b).length === 0;
export const ivSubset = (a: Iv[], b: Iv[]) => ivDiff(a, b).length === 0;
export function ivContains(a: Iv[], x: Q): boolean {
  return a.some(i => { const l = i.lo.v === null ? -1 : x.cmp(i.lo.v) , h = i.hi.v === null ? -1 : x.cmp(i.hi.v);
    const okLo = i.lo.v === null ? true : (l > 0 || (l === 0 && i.lo.closed)); const okHi = i.hi.v === null ? true : (h < 0 || (h === 0 && i.hi.closed)); return okLo && okHi; });
}
const showEnd = (e: End) => (e.v === null ? (e.inf < 0 ? "-∞" : "+∞") : e.v.toString());
export function ivText(a: Iv[]): string {
  if (!a.length) return "∅";
  return a.map(i => { if (i.lo.v !== null && i.hi.v !== null && i.lo.v.eq(i.hi.v)) return `{${i.lo.v}}`; return `${i.lo.closed ? "[" : "]"}${showEnd(i.lo)} ; ${showEnd(i.hi)}${i.hi.closed ? "]" : "["}`; }).join(" ∪ ");
}
/** Parse a union of intervals: ]a;b[ , [a;b] , [a;b[ , ]-inf;3] , (1,2) , {5} */
export function parseIntervals(src: string): Iv[] {
  const s0 = src.replace(/∪|\bU\b|\|/g, "∪").replace(/∅/g, "").replace(/−/g, "-").replace(/\s+/g, " ").trim(); if (!s0) return [];
  const parts: string[] = []; { let cur = "", depth = 0; for (const ch of s0) { if (ch === "∪" && depth === 0) { parts.push(cur); cur = ""; continue; } cur += ch; if ("[](){}".includes(ch)) { /* bracket nesting is irrelevant: intervals end with their own bracket */ } } parts.push(cur); }
  const endv = (t: string, side: -1 | 1): End => {
    const x = t.trim().replace(/\+/g, "").replace(/\s/g, ""); if (/^(-?)(∞|inf|infini)$/i.test(x)) { const sg = x.startsWith("-") ? -1 : 1; if (sg !== side) throw invalid("Borne infinie mal placée."); return { v: null, inf: sg as -1 | 1, closed: false }; }
    if (/^-?∞$/.test(t.trim())) throw invalid();
    const q = Q.parse(t.trim()); if (!q) throw invalid(`Borne invalide : « ${t.trim()} ».`); return { v: q, inf: 0, closed: true };
  };
  const out: Iv[] = [];
  for (const p0 of parts) {
    const p = p0.trim(); if (!p) throw invalid();
    const single = /^\{\s*([^;{}]+)\s*\}$/.exec(p); if (single) { const q = Q.parse(single[1]); if (!q) throw invalid(); out.push({ lo: { v: q, inf: 0, closed: true }, hi: { v: q, inf: 0, closed: true } }); continue; }
    const m = /^([\[\]\(])\s*([^;,\]\[\)]+?)\s*[;,]\s*([^;,\]\[\)]+?)\s*([\[\]\)])$/.exec(p.replace(/(\d),(\d)/g, "$1.$2").replace(/;/g, ";"));
    if (!m) throw invalid(`Intervalle invalide : « ${p} ».`);
    const lo = endv(m[2], -1), hi = endv(m[3], 1); lo.closed = m[1] === "[" && lo.v !== null; hi.closed = m[4] === "]" && hi.v !== null;
    if (lo.v === null && m[1] === "[" ) throw invalid("Une borne infinie est toujours ouverte."); if (hi.v === null && m[4] === "]") throw invalid("Une borne infinie est toujours ouverte.");
    if (lo.v === null && lo.inf === -1 && hi.v === null && hi.inf === -1) throw invalid();
    out.push({ lo, hi });
  }
  return normalizeIvs(out);
}
export { unsupported };

// ---- explicit parenthesisation + ambiguity warnings (so students see exactly how a formula was read) ----
const SYM_L = { and: "∧", or: "∨", xor: "⊕", imp: "⇒", iff: "⇔" } as const;
/** every binary sub-formula parenthesised (outermost excluded) */
export function lFull(n: LNode, top = true): string {
  switch (n.t) { case "var": return n.n; case "const": return n.v ? "1" : "0"; case "not": return "¬" + lFull(n.a, false);
    case "bin": { const s = `${lFull(n.a, false)} ${SYM_L[n.op]} ${lFull(n.b, false)}`; return top ? s : `(${s})`; } }
}
export function sFull(n: SNode, top = true): string {
  switch (n.t) { case "set": return n.n; case "all": return "E"; case "empty": return "∅"; case "not": return `${sFull(n.a, false)}ᶜ`;
    case "bin": { const sym = { u: "∪", i: "∩", d: "∖", s: "△" }[n.op]; const s = `${sFull(n.a, false)} ${sym} ${sFull(n.b, false)}`; return top ? s : `(${s})`; } }
}
function scan(tokens: string[], ops: string[]): Map<number, string[]> { const out = new Map<number, string[]>(); const stack: number[] = [0]; let id = 0;
  for (const t of tokens) { if (t === "(") { stack.push(++id); continue; } if (t === ")") { stack.pop(); continue; } if (ops.includes(t)) { const g = stack[stack.length - 1]; out.set(g, [...(out.get(g) ?? []), t]); } } return out; }
export function logicWarnings(src: string): string[] {
  const g = scan(ltok(src), ["∧", "∨", "⊕", "⇒", "⇔"]); let mixed = false, chain = false; for (const ops of g.values()) { if (new Set(ops).size > 1) mixed = true; if (ops.filter(o => o === "⇒").length > 1) chain = true; }
  const w: string[] = []; if (mixed) w.push("Connecteurs différents sans parenthèses : la formule est lue selon la priorité ¬ > ∧ > ⊕ > ∨ > ⇒ > ⇔. Vérifiez le parenthésage affiché, ou ajoutez des parenthèses."); if (chain) w.push("Plusieurs ⇒ à la suite : p ⇒ q ⇒ r est lu p ⇒ (q ⇒ r). Ajoutez des parenthèses pour lever le doute."); return w;
}
export function setWarnings(src: string): string[] {
  const g = scan(stok(src), ["∪", "∩", "∖", "△"]); let mixed = false, chain = false; for (const ops of g.values()) { if (new Set(ops).size > 1) mixed = true; if (ops.filter(o => o === "∖").length > 1) chain = true; }
  const w: string[] = []; if (mixed) w.push("Opérations différentes sans parenthèses : ∩ est prioritaire sur ∪, ∖ et △ (ceux-ci se lisent de gauche à droite). Vérifiez le parenthésage affiché."); if (chain) w.push("Plusieurs ∖ à la suite : A ∖ B ∖ C est lu (A ∖ B) ∖ C."); return w;
}
