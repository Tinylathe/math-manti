// Intervals ↔ inequalities ↔ |x − c| (1ère Bac SM). Exact rational bounds.
import { Q } from "./rational";
import { type Iv, type End, parseIntervals, ivInter, ivUnion, ivComplement, ivText } from "./discrete";
import { invalid } from "./result";
const fin = (v: Q, closed: boolean): End => ({ v, inf: 0, closed }), NEGINF: End = { v: null, inf: -1, closed: false }, POSINF: End = { v: null, inf: 1, closed: false };
export const ALL: Iv[] = [{ lo: NEGINF, hi: POSINF }];
const num = (s: string): Q => { const q = Q.parse(s.trim().replace(/−/g, "-").replace(/\s+/g, "")); if (!q) throw invalid(`« ${s.trim()} » n'est pas un nombre rationnel.`); return q; };
const q = (x: Q) => x.toString();
/** Inequality(ies) in x describing one interval. */
export function ineqOf(i: Iv): string {
  const { lo, hi } = i; if (lo.v && hi.v && lo.v.eq(hi.v)) return `x = ${q(lo.v)}`;
  if (!lo.v && !hi.v) return "x ∈ ℝ"; if (!lo.v) return `x ${hi.closed ? "≤" : "<"} ${q(hi.v!)}`; if (!hi.v) return `x ${lo.closed ? "≥" : ">"} ${q(lo.v)}`;
  return `${q(lo.v)} ${lo.closed ? "≤" : "<"} x ${hi.closed ? "≤" : "<"} ${q(hi.v)}`;
}
export const ineqText = (a: Iv[]) => (a.length ? a.map(ineqOf).join("  ou  ") : "aucun réel (∅)");
/** |x − c| ≤ r form of a bounded interval with both bounds closed (≤) or both open (<); null otherwise. */
export function absForm(i: Iv): { c: Q; r: Q; strict: boolean } | null {
  if (!i.lo.v || !i.hi.v || i.lo.closed !== i.hi.closed || i.lo.v.eq(i.hi.v)) return null;
  const c = i.lo.v.add(i.hi.v).div(Q.of(2)), r = i.hi.v.sub(i.lo.v).div(Q.of(2)); return { c, r, strict: !i.lo.closed };
}
export const absText = (c: Q, r: Q, strict: boolean) => `|x ${c.n === 0n ? "" : c.n > 0n ? "− " + q(c) : "+ " + q(c.neg())}| ${strict ? "<" : "≤"} ${q(r)}`.replace("|x |", "|x|");
/** Solution set of |x − c| ⋈ r. */
export function absIv(c: Q, r: Q, op: "<" | "≤" | ">" | "≥"): Iv[] {
  const inside = op === "<" || op === "≤", closed = inside ? op === "≤" : op === ">";
  if (r.n < 0n) return inside ? [] : ALL;
  if (r.n === 0n) { const pt: Iv[] = [{ lo: fin(c, true), hi: fin(c, true) }]; return op === "≤" ? pt : op === "<" ? [] : op === "≥" ? ALL : ivComplement(pt); }
  const seg: Iv[] = [{ lo: fin(c.sub(r), closed), hi: fin(c.add(r), closed) }]; return inside ? seg : ivComplement(seg);
}
/** Parses "1 < x ≤ 5", "x ≥ 2 ou x < -1", "|x - 3| ≤ 2", "x > 1 et x < 4". */
export function parseIneq(src: string): Iv[] {
  const s = src.replace(/−/g, "-").replace(/<=/g, "≤").replace(/>=/g, "≥").replace(/\bet\b|&&|∧/g, "∧").replace(/\bou\b|\|\||∨|∪/g, "∨").trim(); if (!s) throw invalid("Saisissez une inégalité.");
  const alt = (t: string): Iv[] => t.split("∨").map(u => u.split("∧").map(one).reduce((a, b) => ivInter(a, b))).reduce((a, b) => ivUnion(a, b));
  return alt(s);
}
function one(t0: string): Iv[] {
  const t = t0.trim(); let m = /^\|\s*x\s*(?:([+-])\s*([^|]+?))?\s*\|\s*(<|≤|>|≥|=)\s*(.+)$/.exec(t);
  if (m) { const c = m[1] ? (m[1] === "-" ? num(m[2]) : num(m[2]).neg()) : Q.ZERO, r = num(m[4]); if (m[3] === "=") return r.n < 0n ? [] : r.n === 0n ? [{ lo: fin(c, true), hi: fin(c, true) }] : [{ lo: fin(c.sub(r), true), hi: fin(c.sub(r), true) }, { lo: fin(c.add(r), true), hi: fin(c.add(r), true) }]; return absIv(c, r, m[3] as any); }
  const parts = t.split(/(≤|≥|<|>|=)/).map(x => x.trim()); // [a, rel, b] or [a, rel, x, rel, b]
  if (parts.length === 3) { const [a, rel, b] = parts; if (b === "x") return ineqToIv("x", flip(rel), a); if (a === "x") return ineqToIv("x", rel, b); }
  if (parts.length === 5 && parts[2] === "x") { const [a, r1, , r2, b] = parts; if (!(/[<≤]/.test(r1) && /[<≤]/.test(r2)) && !(/[>≥]/.test(r1) && /[>≥]/.test(r2))) throw invalid(`« ${t} » : les deux inégalités doivent aller dans le même sens.`); return ivInter(ineqToIv("x", flip(r1), a), ineqToIv("x", r2, b)); }
  throw invalid(`Inégalité non reconnue : « ${t} ». Écrivez par exemple 1 < x ≤ 5, x ≥ 2, |x − 3| < 2.`);
}
const flip = (r: string) => ({ "<": ">", "≤": "≥", ">": "<", "≥": "≤", "=": "=" } as Record<string, string>)[r];
function ineqToIv(_x: string, rel: string, b: string): Iv[] { const v = num(b); switch (rel) {
  case "<": return [{ lo: NEGINF, hi: fin(v, false) }]; case "≤": return [{ lo: NEGINF, hi: fin(v, true) }]; case ">": return [{ lo: fin(v, false), hi: POSINF }]; case "≥": return [{ lo: fin(v, true), hi: POSINF }];
  default: return [{ lo: fin(v, true), hi: fin(v, true) }]; } }
export { parseIntervals, ivText };
