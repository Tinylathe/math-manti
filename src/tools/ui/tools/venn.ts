import { h, s, formTool, R, ok, table } from "../kit";
import { parseSetExpr, sText, sFull, setWarnings, inRegion } from "../../math/discrete";
const uses = (n: any, c: string): boolean => (n.t === "set" ? n.n === c : n.t === "not" ? uses(n.a, c) : n.t === "bin" ? uses(n.a, c) || uses(n.b, c) : false);
const names = (r: number) => (r === 0 ? "hors de A, B, C" : ["A", "B", "C"].filter((_, i) => r & (1 << i)).join(" ∩ ") + ["A", "B", "C"].filter((_, i) => !(r & (1 << i))).map(x => ` ∩ ${x}ᶜ`).join(""));
function draw(three: boolean) {
  const W = 360, H = three ? 300 : 220; const C: [number, number][] = three ? [[140, 120], [220, 120], [180, 188]] : [[140, 110], [220, 110]]; const Rr = three ? 72 : 76; const n = three ? 3 : 2;
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "venn", role: "img", "aria-label": "Diagramme de Venn" }); const defs = s("defs", {}); svg.append(defs);
  C.forEach(([x, y], i) => defs.append(s("clipPath", { id: `vc${i}` }, s("circle", { cx: x, cy: y, r: Rr }))));
  const frame = s("rect", { x: 2, y: 2, width: W - 4, height: H - 4, class: "venn-frame", rx: 6 }); svg.append(frame);
  return { svg, defs, C, Rr, n, W, H };
}
export function mount(root: HTMLElement) {
  formTool(root, { fields: [{ id: "e", visual: "sets", label: "Expression (ensembles A, B, C ; ∪ ∩ ∖ △ et complémentaire ᶜ ou ¬)", value: "(A ∪ B) ∖ C" }, { id: "e2", visual: "sets", label: "Expression à comparer (facultatif)", value: "" }],
    run: f => { const a = parseSetExpr(f.get("e")); const b = f.get("e2").trim() ? parseSetExpr(f.get("e2")) : null; const three = uses(a, "C") || (!!b && uses(b, "C")); const total = three ? 8 : 4; const regs: number[] = [];
      for (let r = 0; r < total; r++) if (inRegion(a, r)) regs.push(r);
      const rows = [R("Lecture avec parenthèses complètes", sFull(a), "info"), R("Régions sélectionnées", regs.length ? regs.map(names).join("  ;  ") : "aucune (ensemble vide)")];
      if (b) { const same = Array.from({ length: total }, (_, r) => inRegion(a, r) === inRegion(b, r)).every(Boolean); rows.push(R("Comparaison", same ? `${sFull(a)} = ${sFull(b)} (mêmes régions)` : `${sFull(a)} ≠ ${sFull(b)}`, "exact")); }
      return ok(rows, [...setWarnings(f.get("e")), ...(b ? setWarnings(f.get("e2")) : [])], { data: { a, three, total } }); },
    after: (res, out) => { const { a, three, total } = (res as any).data; const g = draw(three); const { svg, defs, C, Rr, n, W, H } = g;
      for (let r = 0; r < total; r++) { if (!inRegion(a, r)) continue; const mid = `vm${r}`;
        const mask = s("mask", { id: mid }, s("rect", { x: 0, y: 0, width: W, height: H, fill: "#fff" })); defs.append(mask);
        for (let i = 0; i < n; i++) if (r & (1 << i)) {} else mask.append(s("circle", { cx: C[i][0], cy: C[i][1], r: Rr, fill: "#000" }));
        let inner: SVGElement = s("rect", { x: 0, y: 0, width: W, height: H, class: "venn-fill" }); const ins = [...Array(n).keys()].filter(i => r & (1 << i));
        for (const i of ins.reverse()) inner = s("g", { "clip-path": `url(#vc${i})` }, inner);
        svg.append(s("g", { mask: `url(#${mid})` }, inner)); }
      C.forEach(([x, y], i) => { svg.append(s("circle", { cx: x, cy: y, r: Rr, class: "venn-c" }), s("text", { x: x + (i === 0 ? -Rr * 0.62 : i === 1 ? Rr * 0.62 : 0), y: y + (i === 2 ? Rr * 0.78 : -Rr * 0.62), class: "venn-l", "text-anchor": "middle", text: "ABC"[i] })); });
      out.append(svg, table(["Région", "Dans l'expression"], Array.from({ length: total }, (_, r) => [names(r), inRegion(a, r) ? "oui" : "non"]))); } });
}
