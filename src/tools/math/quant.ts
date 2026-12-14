// Negation of quantified propositions (1ère Bac SM, chapitre « Logique »). Structured input: quantifier rows + a body built from
// atoms (one relation each), ¬ ∧ ∨ ⇒ ⇔ and parentheses. No natural-language parsing.
import { invalid } from "./result";
export type N = { t: "atom"; s: string } | { t: "not"; a: N } | { t: "and" | "or" | "imp" | "iff"; a: N; b: N };
export interface Q { q: "∀" | "∃"; v: string; dom: string }
const REL = /<=|>=|!=|≠|≤|≥|∉|∈|⊄|⊂|=|<|>/g;
const NEG: Record<string, string> = { "=": "≠", "≠": "=", "<": "≥", "≥": "<", ">": "≤", "≤": ">", "∈": "∉", "∉": "∈", "⊂": "⊄", "⊄": "⊂" };
const norm = (r: string) => (r === "<=" ? "≤" : r === ">=" ? "≥" : r === "!=" ? "≠" : r);
/** "0 ≤ x ≤ 1" means "0 ≤ x ∧ x ≤ 1": chains of order relations are expanded. */
function atom(src: string): N {
  const s = src.trim(); if (!s) throw invalid("Une partie de la proposition est vide.");
  const rels = [...s.matchAll(REL)]; if (rels.length > 1 && rels.every(m => /^(<=|>=|≤|≥|<|>|=)$/.test(m[0]))) {
    const parts: string[] = []; let last = 0; for (const m of rels) { parts.push(s.slice(last, m.index).trim()); last = m.index! + m[0].length; } parts.push(s.slice(last).trim());
    if (parts.some(p => !p)) throw invalid(`« ${s} » : il manque un membre dans la relation.`);
    return rels.slice(1).reduce<N>((acc, m, i) => ({ t: "and", a: acc, b: { t: "atom", s: `${parts[i + 1]} ${norm(m[0])} ${parts[i + 2]}` } }), { t: "atom", s: `${parts[0]} ${norm(rels[0][0])} ${parts[1]}` });
  }
  return { t: "atom", s: s.replace(REL, m => ` ${norm(m)} `).replace(/\s+/g, " ").trim() };
}
export function parseBody(src: string): N {
  const toks = src.replace(/&&|\bet\b/g, "∧").replace(/\|\||\bou\b/g, "∨").replace(/=>|→/g, "⇒").replace(/<=>|↔/g, "⇔").match(/[¬∧∨⇒⇔()]|[^¬∧∨⇒⇔()]+/g) ?? []; let i = 0;
  const peek = () => toks[i], eat = () => toks[i++];
  const prim = (): N => { const t = peek(); if (t === "¬") { eat(); return { t: "not", a: prim() }; } if (t === "(") { eat(); const e = iff(); if (eat() !== ")") throw invalid("Parenthèse fermante manquante."); return e; }
    if (!t || /^[∧∨⇒⇔)]$/.test(t)) throw invalid("Proposition incomplète : un connecteur n'a pas de second membre."); eat(); return atom(t); };
  const bin = (next: () => N, op: string, k: "and" | "or"): (() => N) => () => { let l = next(); while (peek() === op) { eat(); l = { t: k, a: l, b: next() }; } return l; };
  const and = bin(prim, "∧", "and"), or = bin(and, "∨", "or");
  const imp = (): N => { const l = or(); if (peek() === "⇒") { eat(); return { t: "imp", a: l, b: imp() }; } return l; };
  const iff = (): N => { const l = imp(); if (peek() === "⇔") { eat(); return { t: "iff", a: l, b: imp() }; } return l; };
  const r = iff(); if (i < toks.length) throw invalid("Parenthèses ou connecteurs mal placés dans la proposition."); return r;
}
const PREC = { iff: 0, imp: 1, or: 2, and: 3, not: 4, atom: 5 } as const; const cp = (c: N, n: N, right: boolean) => (c.t === "atom" || c.t === "not" ? -1 : c.t === n.t && (n.t === "and" || n.t === "or" || (n.t === "imp" && right)) ? -1 : 99);
const SYM = { and: "∧", or: "∨", imp: "⇒", iff: "⇔" } as const;
export function show(n: N, parent = -1): string {
  if (n.t === "atom") return n.s; if (n.t === "not") return "¬" + (n.a.t === "atom" ? `(${n.a.s})` : show(n.a, 0));
  const s = `${show(n.a, cp(n.a, n, false))} ${SYM[n.t]} ${show(n.b, cp(n.b, n, true))}`; return parent >= 0 ? `(${s})` : s;
}
/** One-step negation of the body with the law used (null law = nothing to apply). */
export function negate(n: N, laws: string[]): N {
  switch (n.t) {
    case "atom": { const m = [...n.s.matchAll(REL)]; if (m.length === 1) { const r = m[0][0], neg = NEG[r]; laws.push(`non(${n.s}) : le contraire de « ${r} » est « ${neg} ».`); return { t: "atom", s: n.s.replace(r, neg) }; } laws.push(`non(${n.s}) : aucune relation reconnue, la négation reste écrite ¬(${n.s}).`); return { t: "not", a: n }; }
    case "not": laws.push("¬¬P ≡ P (double négation)."); return n.a;
    case "and": laws.push("Loi de De Morgan : ¬(P ∧ Q) ≡ ¬P ∨ ¬Q."); return { t: "or", a: negate(n.a, laws), b: negate(n.b, laws) };
    case "or": laws.push("Loi de De Morgan : ¬(P ∨ Q) ≡ ¬P ∧ ¬Q."); return { t: "and", a: negate(n.a, laws), b: negate(n.b, laws) };
    case "imp": laws.push("Négation d'une implication : ¬(P ⇒ Q) ≡ P ∧ ¬Q (P vraie et Q fausse)."); return { t: "and", a: n.a, b: negate(n.b, laws) };
    case "iff": laws.push("¬(P ⇔ Q) ≡ (P ∧ ¬Q) ∨ (Q ∧ ¬P)."); return { t: "or", a: { t: "and", a: n.a, b: negate(n.b, laws) }, b: { t: "and", a: n.b, b: negate(n.a, laws) } };
  }
}
export const qText = (qs: Q[]) => qs.map(q => `${q.q} ${q.v}${q.dom ? " ∈ " + q.dom : ""}`).join(" , ");
const full = (qs: Q[], body: string) => (qs.length ? qText(qs) + " , " : "") + body;
export interface Steps { statement: string; flips: string[]; laws: string[]; result: string; qs: Q[]; body: N; nbody: N }
export function negation(qs: Q[], body: N): Steps {
  const laws: string[] = [], nbody = negate(body, laws), flips: string[] = [];
  const flip = (q: Q): Q => ({ ...q, q: q.q === "∀" ? "∃" : "∀" });
  for (let k = 0; k < qs.length; k++) flips.push(`${qText(qs.slice(0, k + 1).map(flip))} , ¬(${full(qs.slice(k + 1), show(body))})`);
  return { statement: full(qs, show(body)), flips, laws, result: full(qs.map(q => ({ ...q, q: q.q === "∀" ? "∃" : "∀" } as Q)), show(nbody)), qs, body, nbody };
}
// ---- LaTeX ----
const DOM = (d: string) => d.replace(/ℝ/g, "\\mathbb{R}").replace(/ℕ/g, "\\mathbb{N}").replace(/ℤ/g, "\\mathbb{Z}").replace(/ℚ/g, "\\mathbb{Q}").replace(/ℂ/g, "\\mathbb{C}").replace(/₊|\+(?!\*)/g, "_{+}").replace(/\*/g, "^{*}").replace(/∞/g, "\\infty");
const REL_TEX: Record<string, string> = { "≠": "\\neq", "≤": "\\leq", "≥": "\\geq", "∉": "\\notin", "∈": "\\in", "⊄": "\\not\\subset", "⊂": "\\subset" };
export function texOf(n: N, side: (s: string) => string, parent = -1): string {
  if (n.t === "atom") return n.s.split(/ ([≠≤≥∉∈⊄⊂=<>]) /).map((p, i) => (i % 2 ? REL_TEX[p] ?? p : side(p))).join(" ");
  if (n.t === "not") return "\\neg " + (n.a.t === "atom" ? `(${texOf(n.a, side)})` : texOf(n.a, side, 0));
  const T = { and: "\\land", or: "\\lor", imp: "\\Rightarrow", iff: "\\Leftrightarrow" }; const s = `${texOf(n.a, side, cp(n.a, n, false))} ${T[n.t]} ${texOf(n.b, side, cp(n.b, n, true))}`; return parent >= 0 ? `(${s})` : s;
}
export const texQ = (qs: Q[]) => qs.map(q => `${q.q === "∀" ? "\\forall" : "\\exists"}\\,${q.v}${q.dom ? "\\in " + DOM(q.dom) : ""}`).join(",\\ ");
