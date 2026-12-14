// Applications between finite sets (1ère Bac SM): injectivity, surjectivity, bijection, direct/inverse images, composition.
import { parseElements } from "./discrete";
import { invalid } from "./result";
export type Pair = [string, string];
export const parseMap = (src: string): Pair[] => src.split(/[;\n]/).map(s => s.trim()).filter(Boolean).map(p => {
  const t = p.split(/\s*(?:→|->|↦|\|->)\s*/); if (t.length !== 2 || !t[0] || !t[1]) throw invalid(`« ${p} » : écrivez chaque couple sous la forme x → y, séparé par des points-virgules.`);
  return [parseElements(t[0])[0], parseElements(t[1])[0]] as Pair; });
export interface Analysis {
  E: string[]; F: string[]; f: Map<string, string>; pre: Map<string, string[]>; image: string[];
  injective: boolean; collision: [string, string, string] | null; surjective: boolean; missing: string[]; bijective: boolean; inverse: Pair[] | null;
}
/** Validates that `pairs` is an application E → F (every x has exactly one image in F) and analyses it. */
export function analyse(E: string[], F: string[], pairs: Pair[]): Analysis {
  if (!E.length || !F.length) throw invalid("E et F doivent contenir au moins un élément.");
  const f = new Map<string, string>(), inE = new Set(E), inF = new Set(F);
  for (const [x, y] of pairs) {
    if (!inE.has(x)) throw invalid(`${x} n'appartient pas à E : f n'est pas définie sur ${x}.`);
    if (!inF.has(y)) throw invalid(`f(${x}) = ${y}, mais ${y} n'appartient pas à F : ce n'est pas une application de E vers F.`);
    if (f.has(x) && f.get(x) !== y) throw invalid(`${x} a deux images (${f.get(x)} et ${y}) : ce n'est pas une application.`);
    f.set(x, y);
  }
  const undef = E.filter(x => !f.has(x)); if (undef.length) throw invalid(`f n'est pas définie en ${undef.join(", ")} : chaque élément de E doit avoir exactement une image.`);
  const pre = new Map<string, string[]>(F.map(y => [y, []])); for (const x of E) pre.get(f.get(x)!)!.push(x);
  let collision: Analysis["collision"] = null; for (const [y, xs] of pre) if (xs.length > 1 && !collision) collision = [xs[0], xs[1], y];
  const missing = F.filter(y => !pre.get(y)!.length), injective = !collision, surjective = !missing.length;
  return { E, F, f, pre, image: F.filter(y => pre.get(y)!.length), injective, collision, surjective, missing, bijective: injective && surjective, inverse: injective && surjective ? F.map(y => [y, pre.get(y)![0]] as Pair) : null };
}
export const subsetOf = (A: string[], S: string[], name: string) => { const s = new Set(S); const bad = A.filter(x => !s.has(x)); if (bad.length) throw invalid(`${bad.join(", ")} n'appartien${bad.length > 1 ? "nent" : "t"} pas à ${name}.`); return A; };
export const directImage = (a: Analysis, A: string[]) => a.F.filter(y => A.some(x => a.f.get(x) === y));
export const inverseImage = (a: Analysis, B: string[]) => a.E.filter(x => B.includes(a.f.get(x)!));
/** g∘f for f: E → F and g: F → G. */
export function compose(a: Analysis, b: Analysis) { if (a.F.join("\u0000") !== b.E.join("\u0000")) throw invalid("Pour composer, l'ensemble d'arrivée de f doit être l'ensemble de départ de g (F)."); return a.E.map(x => [x, b.f.get(a.f.get(x)!)!] as Pair); }
