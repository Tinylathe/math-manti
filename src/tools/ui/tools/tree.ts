import { s, h, formTool, R, ok, table, invalidErr } from "../kit";
import { Q } from "../../math/rational";
import { validateTree, paths, probEvent, probBoth, conditional, TREE_LIMITS, type TNode } from "../../math/combi";
const SAMPLE = "A : 2/5\n  B : 3/4\n  B̄ : 1/4\nĀ : 3/5\n  B : 1/3\n  B̄ : 2/3";
function parseTree(src: string): TNode {
  const root: TNode = { id: "0", label: "Ω", p: Q.ONE, children: [] }; const stack: { n: TNode; ind: number }[] = [{ n: root, ind: -1 }]; let k = 0;
  for (const raw of src.split("\n")) { if (!raw.trim()) continue; if (/\t/.test(raw)) throw invalidErr("Indentez avec des espaces (pas de tabulations)."); const ind = raw.length - raw.trimStart().length; const m = /^(.+?)\s*:\s*(.+)$/.exec(raw.trim()); if (!m) throw invalidErr(`Ligne « ${raw.trim()} » : écrivez « événement : probabilité ».`);
    const p = Q.parse(m[2].trim()); if (!p) throw invalidErr(`Probabilité invalide : « ${m[2].trim()} » (entier, fraction ou décimal).`); while (stack.length > 1 && stack[stack.length - 1].ind >= ind) stack.pop(); const top = stack[stack.length - 1];
    if (ind > top.ind + 8) throw invalidErr("Indentation excessive."); const n: TNode = { id: String(++k), label: m[1].trim(), p, children: [] }; top.n.children.push(n); stack.push({ n, ind }); if (k > TREE_LIMITS.maxNodes) throw invalidErr("Arbre trop grand."); }
  if (!root.children.length) throw invalidErr("Saisissez au moins une branche."); return root;
}
const ids = (root: TNode, label: string): Set<string> => { const out = new Set<string>(); const go = (n: TNode) => { if (n !== root && n.label === label) out.add(n.id); n.children.forEach(go); }; go(root); return out; };
const labels = (root: TNode) => { const o = new Set<string>(); const go = (n: TNode) => { if (n !== root) o.add(n.label); n.children.forEach(go); }; go(root); return o; };
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "t", label: "Arbre : une branche par ligne « événement : probabilité » ; indentez de 2 espaces pour le niveau suivant", type: "textarea", rows: 8, value: SAMPLE, pad: false },
    { id: "e1", label: "Événement E (nom d'un nœud)", value: "B", width: "180px", pad: false }, { id: "e2", label: "Événement F (facultatif)", value: "A", width: "180px", pad: false }],
    run: f => { const T = parseTree(f.get("t")); validateTree(T); const ps = paths(T); const total = ps.reduce((a, p) => a.add(p.p), Q.ZERO); const rows = [R("Chemins complets", String(ps.length)), R("Somme des probabilités des chemins", total.toString() + (total.eq(Q.ONE) ? "  ✔" : "  ✘"))];
      const known = labels(T); const e1 = f.get("e1").trim(), e2 = f.get("e2").trim(); const chk = (e: string) => { if (!known.has(e)) throw invalidErr(`« ${e} » n'est pas un nœud de l'arbre (nœuds : ${[...known].join(", ")}).`); };
      const fmt = (q: Q) => `${q}${q.isInt() ? "" : `  ≈ ${q.decimal(8).text}`}`;
      if (e1) { chk(e1); const E = ids(T, e1); rows.push(R(`P(${e1})  (formule des probabilités totales)`, fmt(probEvent(ps, E)), "exact")); if (e2) { chk(e2); const F = ids(T, e2); rows.push(R(`P(${e2})`, fmt(probEvent(ps, F)), "exact"), R(`P(${e1} ∩ ${e2})`, fmt(probBoth(ps, E, F)), "exact"));
        try { rows.push(R(`P(${e1} | ${e2})`, fmt(conditional(ps, E, F)), "exact")); } catch (e) { rows.push(R(`P(${e1} | ${e2})`, "non définie (P(F) = 0)")); } try { rows.push(R(`P(${e2} | ${e1})`, fmt(conditional(ps, F, E)), "exact")); } catch { rows.push(R(`P(${e2} | ${e1})`, "non définie (P(E) = 0)")); }
        const pe = probEvent(ps, E), pf = probEvent(ps, F), pb = probBoth(ps, E, F); rows.push(R("E et F indépendants ?", pb.eq(pe.mul(pf)) ? "oui : P(E ∩ F) = P(E)·P(F)" : "non : P(E ∩ F) ≠ P(E)·P(F)")); } }
      return ok(rows, ["Un événement est identifié par le nom d'un nœud : tous les nœuds portant ce nom sont réunis."], { data: { T, ps }, copy: rows.map(r => `${r.label} : ${r.value}`).join("\n") }); },
    after: (res, out) => { const { T, ps } = (res as any).data as { T: TNode; ps: ReturnType<typeof paths> }; const depth = (n: TNode): number => 1 + Math.max(0, ...n.children.map(depth)); const D = depth(T); const leaves = ps.length; const W = 120 * D + 40, H = Math.max(120, leaves * 34 + 20);
      const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "plot tree", role: "img", "aria-label": "Arbre de probabilités", style: `max-width:${Math.min(W, 700)}px` }); svg.append(s("rect", { x: 0, y: 0, width: W, height: H, class: "ax-bg" })); let leaf = 0;
      const place = (n: TNode, lvl: number): number => { const x = 20 + lvl * 120; if (!n.children.length) { const y = 20 + leaf++ * 34 + 12; draw(n, x, y, lvl); return y; } const ys = n.children.map(c => place(c, lvl + 1)); const y = (ys[0] + ys[ys.length - 1]) / 2; n.children.forEach((c, i) => { svg.insertBefore(s("line", { x1: x + 14, y1: y, x2: x + 106, y2: ys[i], stroke: "var(--field)", "stroke-width": 1.5 }), svg.children[1] ?? null); svg.append(s("text", { x: x + 62, y: (y + ys[i]) / 2 - 4, class: "ax-t", "text-anchor": "middle", text: c.p.toString() })); }); draw(n, x, y, lvl); return y; };
      function draw(n: TNode, x: number, y: number, _l: number) { svg.append(s("circle", { cx: x + 8, cy: y, r: 8, fill: n === T ? "var(--muted)" : "var(--accent)" }), s("text", { x: x + 8, y: y - 12, class: "ax-n", "text-anchor": "middle", fill: "var(--text)", text: n === T ? "" : n.label })); }
      place(T, 0); out.append(svg, table(["Chemin", "Probabilité"], ps.map(p => [p.nodes.map(n => n.label).join(" ∩ "), `${p.p}${p.p.isInt() ? "" : `  ≈ ${p.p.decimal(6).text}`}`]), "Probabilité d'un chemin = produit des probabilités de ses branches.")); void h; } });
}
