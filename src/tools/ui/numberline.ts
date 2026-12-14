// Interactive real number line: shaded intervals, open/closed endpoints, a movable test point (click, drag, arrow keys).
import { h, s } from "./kit";
import { type Iv, ivContains } from "../math/discrete";
import { Q } from "../math/rational";
export interface Line { name: string; ivs: Iv[] }
export function numberLine(lines: Line[], host: HTMLElement) {
  const nums: number[] = []; for (const l of lines) for (const i of l.ivs) for (const e of [i.lo, i.hi]) if (e.v) nums.push(Number(e.v.n) / Number(e.v.d));
  let lo = nums.length ? Math.min(...nums) : -3, hi = nums.length ? Math.max(...nums) : 3; if (hi - lo < 2) { lo -= 1; hi += 1; } const pad = (hi - lo) * 0.35; lo -= pad; hi += pad;
  const W = 360, L = 22, R = W - 22, ROW = 54, H = 22 + lines.length * ROW + 30, X = (v: number) => L + ((v - lo) / (hi - lo)) * (R - L), V = (x: number) => lo + ((x - L) / (R - L)) * (hi - lo);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "nl-svg", role: "application", tabindex: "0", "aria-label": "Droite réelle : cliquez ou utilisez les flèches pour placer un point" });
  const span = hi - lo, step = [1, 2, 5, 10, 20, 50, 100, 200, 500].map(k => k).find(k => span / k <= 9) ?? Math.ceil(span / 8);
  const yAxis = H - 26; svg.append(s("line", { x1: L - 8, y1: yAxis, x2: R + 8, y2: yAxis, class: "nl-axis" }));
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) svg.append(s("line", { x1: X(t), y1: yAxis - 4, x2: X(t), y2: yAxis + 4, class: "nl-axis" }), s("text", { x: X(t), y: yAxis + 16, class: "nl-t", text: String(t) }));
  const val = (e: { v: Q | null; inf: number }) => (e.v ? Number(e.v.n) / Number(e.v.d) : e.inf < 0 ? lo - 50 : hi + 50);
  lines.forEach((l, k) => { const y = 24 + k * ROW; svg.append(s("text", { x: L, y: y - 10, class: "nl-n", text: l.name }));
    for (const i of l.ivs) { const a = Math.max(L, X(val(i.lo))), b = Math.min(R, X(val(i.hi))); svg.append(s("rect", { x: a, y: y - 4, width: Math.max(b - a, 0.1), height: 8, rx: 3, class: `nl-seg nl-s${k % 3}` }));
      for (const [e, side] of [[i.lo, -1], [i.hi, 1]] as const) if (e.v) svg.append(s("circle", { cx: X(val(e)), cy: y, r: 5.5, class: `nl-pt nl-s${k % 3}${e.closed ? " c" : ""}` })); else svg.append(s("path", { d: `M${side < 0 ? L + 9 : R - 9} ${y - 7}L${side < 0 ? L : R} ${y}L${side < 0 ? L + 9 : R - 9} ${y + 7}`, class: "nl-arrow" })); } });
  let x = Math.round((lo + hi) / 2 * 2) / 2; const mark = s("line", { y1: 12, y2: yAxis, class: "nl-mark" }), knob = s("circle", { cy: yAxis, r: 6, class: "nl-knob" }); svg.append(mark, knob);
  const out = h("p", { class: "nl-out", role: "status", "aria-live": "polite" });
  const q = (v: number) => Q.parse(String(Math.round(v * 100) / 100))!;
  const set = (v: number) => { x = Math.max(lo, Math.min(hi, Math.round(v * 100) / 100)); mark.setAttribute("x1", String(X(x))); mark.setAttribute("x2", String(X(x))); knob.setAttribute("cx", String(X(x)));
    out.textContent = `x = ${String(x).replace(".", ",")} : ` + lines.map(l => `${ivContains(l.ivs, q(x)) ? "∈" : "∉"} ${l.name}`).join(" ; "); };
  const at = (e: PointerEvent) => { const r = svg.getBoundingClientRect(); set(V(((e.clientX - r.left) / r.width) * W)); };
  let drag = false; svg.addEventListener("pointerdown", e => { drag = true; svg.setPointerCapture(e.pointerId); at(e); }); svg.addEventListener("pointermove", e => { if (drag) at(e); }); svg.addEventListener("pointerup", () => (drag = false));
  svg.addEventListener("keydown", e => { const d = e.shiftKey ? 0.01 : 0.1; if (e.key === "ArrowLeft") { set(x - d); e.preventDefault(); } else if (e.key === "ArrowRight") { set(x + d); e.preventDefault(); } });
  set(x); host.append(h("h3", { class: "vt-h" }, "Droite réelle"), h("p", { class: "small" }, "Cliquez ou faites glisser sur la droite (ou flèches ← →) pour tester l'appartenance d'un réel."), h("div", { class: "nl-wrap" }, svg), out);
}
