// Composition de fonctions : substitution symbolique, forme développée (si polynomiale) et comparaison numérique.
import { type Node, toText, toTex } from "./expr";
import { toPoly, pText } from "./poly";
import { compile } from "./numeric";

/** Remplace chaque occurrence de la variable `name` dans `n` par le nœud `by`. */
export function substNode(n: Node, name: string, by: Node): Node {
  switch (n.t) {
    case "var": return n.n === name ? by : n;
    case "neg": return { t: "neg", a: substNode(n.a, name, by) };
    case "bin": return { ...n, sigma: undefined, a: substNode(n.a, name, by), b: substNode(n.b, name, by) };
    case "fn": return { ...n, a: n.a.map(x => substNode(x, name, by)) };
    default: return n;
  }
}
export interface Comp { node: Node; text: string; tex: string; expanded?: { text: string; tex: string }; F: (x: number) => number }
/** (outer ∘ inner)(x) = outer(inner(x)). */
export function compose(outer: Node, inner: Node): Comp {
  const node = substNode(outer, "x", inner);
  const c = compile(node, ["x"]); let expanded: Comp["expanded"];
  try { const P = toPoly(node); const text = pText(P), tex = pText(P, true); if (text !== toText(node)) expanded = { text, tex }; } catch { /* non polynomiale */ }
  return { node, text: toText(node), tex: toTex(node), expanded, F: x => c([x]) };
}
/** Égalité numérique de deux fonctions sur les points où elles sont toutes deux définies. */
export function sameFn(A: (x: number) => number, B: (x: number) => number): { equal: boolean; tested: number; diff?: number } {
  let tested = 0;
  for (const x of [-7.3, -3, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 3, 4.7, 7]) {
    const a = A(x), b = B(x); if (!Number.isFinite(a) || !Number.isFinite(b)) continue; tested++;
    if (Math.abs(a - b) > 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))) return { equal: false, tested, diff: x };
  }
  return { equal: tested >= 3, tested };
}
