import { s } from "./kit";
export interface Series { name: string; values: number[]; color: string }
/** Grouped bar chart (SVG). Labels thinned automatically when there are many bars. */
export function barChart(labels: string[], series: Series[], o: { w?: number; h?: number; yLabel?: string; aria?: string } = {}) {
  const W = o.w ?? 560, H = o.h ?? 300, ml = 46, mb = 34, mt = 10, mr = 8; const n = labels.length; const max = Math.max(1e-12, ...series.flatMap(x => x.values)); const top = max * 1.08;
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "plot chart", role: "img", "aria-label": o.aria ?? "Diagramme en barres" });
  svg.append(s("rect", { x: 0, y: 0, width: W, height: H, class: "ax-bg" }));
  for (let i = 0; i <= 4; i++) { const v = (top * i) / 4, y = H - mb - ((H - mb - mt) * i) / 4; svg.append(s("line", { x1: ml, y1: y, x2: W - mr, y2: y, class: "ax-grid" }), s("text", { x: ml - 4, y: y + 4, class: "ax-t", "text-anchor": "end", text: String(+v.toPrecision(2)) })); }
  const bw = (W - ml - mr) / n, gw = bw * 0.8, sw = gw / series.length; const every = Math.max(1, Math.ceil(n / 14));
  labels.forEach((lab, i) => { const x0 = ml + i * bw + (bw - gw) / 2; series.forEach((se, j) => { const hgt = ((H - mb - mt) * se.values[i]) / top; svg.append(s("rect", { x: x0 + j * sw, y: H - mb - hgt, width: Math.max(1, sw - 1), height: hgt, fill: se.color, opacity: 0.9 })); });
    if (i % every === 0) svg.append(s("text", { x: ml + i * bw + bw / 2, y: H - mb + 14, class: "ax-t", "text-anchor": "middle", text: lab.length > 8 ? lab.slice(0, 7) + "…" : lab })); });
  svg.append(s("line", { x1: ml, y1: H - mb, x2: W - mr, y2: H - mb, class: "ax" }));
  series.forEach((se, j) => { svg.append(s("rect", { x: ml + 8 + j * 130, y: mt + 2, width: 10, height: 10, fill: se.color }), s("text", { x: ml + 24 + j * 130, y: mt + 11, class: "ax-t", text: se.name })); });
  return svg;
}
