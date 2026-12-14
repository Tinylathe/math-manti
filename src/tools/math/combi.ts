// Combinatorics, binomial law, probability trees, seeded simulation. Exact BigInt/rational wherever possible.
import { Q, absB, bitLen, MAX_BITS } from "./rational";
import { invalid, limit, undef } from "./result";

export const COMBI_LIMITS = { maxN: 5000, maxPascalRow: 2000 };
const chk = (n: bigint, name = "n") => { if (n < 0n) throw invalid(`${name} doit être un entier positif ou nul.`); if (n > BigInt(COMBI_LIMITS.maxN)) throw limit(`${name} ≤ ${COMBI_LIMITS.maxN} (limite de calcul).`); return n; };
export function factorial(n: bigint): bigint { chk(n); let r = 1n; for (let i = 2n; i <= n; i++) r *= i; return r; }
export function multinomial(counts: bigint[]): { n: bigint; value: bigint } {
  counts.forEach(c => chk(c, "chaque effectif")); const n = counts.reduce((a, b) => a + b, 0n); chk(n, "n");
  let v = factorial(n); for (const c of counts) v /= factorial(c); return { n, value: v };
}
export function arrangement(n: bigint, p: bigint, repetition: boolean): bigint {
  chk(n); if (p < 0n) throw invalid("p doit être un entier positif ou nul.");
  if (repetition) { if (n === 0n && p === 0n) return 1n; if (BigInt(bitLen(n)) * p > BigInt(MAX_BITS)) throw limit(); return n ** p; }
  if (p > n) throw invalid("Sans répétition, il faut p ≤ n.");
  let r = 1n; for (let i = 0n; i < p; i++) r *= n - i; return r;
}
export function binom(n: bigint, k: bigint): bigint {
  if (n < 0n || k < 0n) throw invalid("n et k doivent être des entiers positifs ou nuls."); if (n > 1_000_000n) throw limit();
  if (k > n) return 0n; if (k > n - k) k = n - k; let r = 1n; for (let i = 1n; i <= k; i++) { r = r * (n - k + i) / i; } return r;
}
export function combination(n: bigint, k: bigint, repetition: boolean): bigint {
  if (n < 0n || k < 0n) throw invalid("n et k doivent être des entiers positifs ou nuls.");
  if (repetition) { if (n === 0n) return k === 0n ? 1n : 0n; return binom(n + k - 1n, k); }
  if (k > n) throw invalid("Sans répétition, il faut k ≤ n."); return binom(n, k);
}
export function pascalRow(r: number): bigint[] { if (r < 0 || r > COMBI_LIMITS.maxPascalRow) throw limit(); const row = [1n]; for (let k = 1; k <= r; k++) row.push(row[k - 1] * BigInt(r - k + 1) / BigInt(k)); return row; }

// ---------------- binomial law ----------------
export interface BinomInput { n: number; p: Q | number }
const lgam = (z: number): number => { // Lanczos (g=7), |error| ~ 1e-15
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * z))) - lgam(1 - z);
  z -= 1; let x = c[0]; for (let i = 1; i < 9; i++) x += c[i] / (z + i); const t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
};
export const lnBinom = (n: number, k: number) => (k < 0 || k > n ? -Infinity : k === 0 || k === n ? 0 : lgam(n + 1) - lgam(k + 1) - lgam(n - k + 1));
export interface Binom { n: number; p: Q | null; pf: number; exact: boolean }
export function makeBinom(n: bigint, p: Q): Binom {
  if (n < 0n) throw invalid("n doit être un entier positif ou nul."); if (n > 1_000_000n) throw limit("n ≤ 1 000 000 (limite de calcul).");
  if (p.sign() < 0 || p.cmp(Q.ONE) > 0) throw invalid("La probabilité p doit appartenir à [0 ; 1].");
  return { n: Number(n), p, pf: p.toNumber(), exact: n <= 600n };
}
/** exact pmf as a rational when n ≤ 600 (arbitrary-size BigInt), otherwise a double computed in log space. */
export function pmfExact(b: Binom, k: number): Q {
  if (k < 0 || k > b.n) return Q.ZERO; const p = b.p!, q1 = Q.ONE.sub(p);
  if (p.isZero()) return k === 0 ? Q.ONE : Q.ZERO; if (p.eq(Q.ONE)) return k === b.n ? Q.ONE : Q.ZERO;
  return Q.of(binom(BigInt(b.n), BigInt(k))).mul(p.pow(BigInt(k))).mul(q1.pow(BigInt(b.n - k)));
}
export function pmf(b: Binom, k: number): number {
  if (k < 0 || k > b.n) return 0; const p = b.pf; if (p === 0) return k === 0 ? 1 : 0; if (p === 1) return k === b.n ? 1 : 0;
  return Math.exp(lnBinom(b.n, k) + k * Math.log(p) + (b.n - k) * Math.log1p(-p));
}
/** P(lo ≤ X ≤ hi). Exact rational when b.exact, else a double summed over the shorter tail (no 1 − cdf cancellation). */
export function probRange(b: Binom, lo: number, hi: number): { exact?: Q; approx: number } {
  lo = Math.max(0, lo); hi = Math.min(b.n, hi); if (lo > hi) return { exact: Q.ZERO, approx: 0 };
  if (b.exact) { let s = Q.ZERO; for (let k = lo; k <= hi; k++) s = s.add(pmfExact(b, k)); return { exact: s, approx: s.toNumber() }; }
  let s = 0; for (let k = lo; k <= hi; k++) s += pmf(b, k); return { approx: Math.min(1, s) };
}
export const binomStats = (b: Binom) => ({ mean: b.n * b.pf, variance: b.n * b.pf * (1 - b.pf), sd: Math.sqrt(b.n * b.pf * (1 - b.pf)), meanQ: b.p ? b.p.mul(Q.of(b.n)) : null, varQ: b.p ? b.p.mul(Q.ONE.sub(b.p)).mul(Q.of(b.n)) : null });

// ---------------- probability tree ----------------
export interface TNode { id: string; label: string; p: Q; children: TNode[] }
export const TREE_LIMITS = { maxNodes: 200, maxDepth: 8 };
export function validateTree(root: TNode): void {
  let count = 0;
  const go = (n: TNode, d: number) => {
    if (++count > TREE_LIMITS.maxNodes) throw limit("Arbre trop grand."); if (d > TREE_LIMITS.maxDepth) throw limit("Arbre trop profond.");
    if (n.p.sign() < 0 || n.p.cmp(Q.ONE) > 0) throw invalid(`La probabilité de « ${n.label} » doit appartenir à [0 ; 1].`);
    if (n.children.length) { const s = n.children.reduce((a, c) => a.add(c.p), Q.ZERO); if (!s.eq(Q.ONE)) throw invalid(`Les branches issues de « ${n.label} » ont pour somme ${s.toString()} au lieu de 1.`); n.children.forEach(c => go(c, d + 1)); }
  };
  go(root, 0);
}
export interface Path { nodes: TNode[]; p: Q }
export function paths(root: TNode): Path[] {
  const out: Path[] = []; const go = (n: TNode, acc: TNode[], p: Q) => { const a = [...acc, n], pp = n === root ? Q.ONE : p.mul(n.p); if (!n.children.length) out.push({ nodes: a.slice(1), p: pp }); else n.children.forEach(c => go(c, a, pp)); }; go(root, [], Q.ONE); return out;
}
/** probability that a path passes through at least one node of the event */
export function probEvent(ps: Path[], ev: Set<string>): Q { return ps.filter(p => p.nodes.some(n => ev.has(n.id))).reduce((a, p) => a.add(p.p), Q.ZERO); }
export function probBoth(ps: Path[], a: Set<string>, b: Set<string>): Q { return ps.filter(p => p.nodes.some(n => a.has(n.id)) && p.nodes.some(n => b.has(n.id))).reduce((s, p) => s.add(p.p), Q.ZERO); }
export function conditional(ps: Path[], a: Set<string>, given: Set<string>): Q { const d = probEvent(ps, given); if (d.isZero()) throw undef("Probabilité conditionnelle non définie : l'événement conditionnant est impossible."); return probBoth(ps, a, given).div(d); }

// ---------------- seeded random generator ----------------
export function rng(seed: number) { let a = seed >>> 0 || 0x9e3779b9; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const SIM_MAX = 5_000_000;
export type SimSpec = { kind: "pile-face"; p: Q } | { kind: "dés"; faces: number; count: number } | { kind: "bernoulli"; p: Q } | { kind: "boules"; counts: number[]; draws: number; replace: boolean } | { kind: "discrète"; values: string[]; probs: Q[] };
export function simulate(spec: SimSpec, trials: number, seed: number, shouldStop: () => boolean = () => false): { counts: Map<string, number>; done: number; series: number[] } {
  if (!Number.isInteger(trials) || trials < 1) throw invalid("Le nombre d'essais doit être un entier ≥ 1."); if (trials > SIM_MAX) throw limit(`Au plus ${SIM_MAX.toLocaleString("fr-FR")} essais.`);
  const r = rng(seed), counts = new Map<string, number>(), series: number[] = []; const add = (k: string) => counts.set(k, (counts.get(k) ?? 0) + 1);
  let cum: number[] = [], vals: string[] = [];
  if (spec.kind === "discrète") { let s = 0; for (const p of spec.probs) { s = s + p.toNumber(); cum.push(s); } vals = spec.values; }
  if (spec.kind === "boules") { if (spec.counts.some(c => !Number.isInteger(c) || c < 0)) throw invalid(); const tot = spec.counts.reduce((a, b) => a + b, 0); if (!spec.replace && spec.draws > tot) throw invalid("Sans remise, on ne peut pas tirer plus de boules qu'il n'y en a."); if (tot < 1) throw invalid(); }
  const step = Math.max(1, Math.floor(trials / 200)); let done = 0;
  for (; done < trials; done++) {
    if ((done & 0x3fff) === 0 && shouldStop()) break;
    switch (spec.kind) {
      case "pile-face": add(r() < spec.p.toNumber() ? "Pile" : "Face"); break;
      case "bernoulli": add(r() < spec.p.toNumber() ? "Succès (1)" : "Échec (0)"); break;
      case "dés": { let s = 0; for (let i = 0; i < spec.count; i++) s += 1 + Math.floor(r() * spec.faces); add(String(s)); break; }
      case "discrète": { const u = r(); let i = 0; while (i < cum.length - 1 && u >= cum[i]) i++; add(vals[i]); break; }
      case "boules": {
        const pool = spec.counts.slice(); let total = pool.reduce((a, b) => a + b, 0); const got = new Array(pool.length).fill(0);
        for (let d = 0; d < spec.draws; d++) { let u = Math.floor(r() * total), i = 0; while (u >= pool[i]) { u -= pool[i]; i++; } got[i]++; if (!spec.replace) { pool[i]--; total--; } }
        add(got.map((g, i) => `${g}×c${i + 1}`).join(" ")); break;
      }
    }
    if ((done + 1) % step === 0) series.push(0);
  }
  return { counts, done, series };
}
export { absB };

/** Rebuild a SimSpec from its structured-clone form (probabilities as strings), used by the worker. */
export function reviveSpec(w: any): SimSpec {
  const q = (x: string) => { const v = Q.parse(String(x)); if (!v || v.sign() < 0 || v.cmp(Q.ONE) > 0) throw invalid("Probabilité invalide."); return v; };
  switch (w?.kind) {
    case "pile-face": case "bernoulli": return { kind: w.kind, p: q(w.p) };
    case "dés": return { kind: "dés", faces: Number(w.faces), count: Number(w.count) };
    case "boules": return { kind: "boules", counts: (w.counts as number[]).map(Number), draws: Number(w.draws), replace: !!w.replace };
    case "discrète": { const probs = (w.probs as string[]).map(q); if (!probs.reduce((a, b) => a.add(b), Q.ZERO).eq(Q.ONE)) throw invalid("La somme des probabilités doit valoir 1."); return { kind: "discrète", values: (w.values as string[]).map(String), probs }; }
    default: throw invalid("Expérience inconnue.");
  }
}
