// Shared helpers for the geometry tools.
import { h, s, type Form } from "./kit";
import { parseV, type V } from "../math/geom";
import type { View } from "./plot";
export const pv = (f: Form, id: string, dim?: number): V => { const v = parseV(f.get(id)); if (dim && v.length !== dim) throw new (class extends Error {})() as never; return v; };
export function bbox(pts: [number, number][], padFrac = 0.25): View {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); let x0 = Math.min(...xs, 0), x1 = Math.max(...xs, 0), y0 = Math.min(...ys, 0), y1 = Math.max(...ys, 0);
  const w = Math.max(x1 - x0, y1 - y0, 2), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = (w * (1 + padFrac)) / 2; return { xmin: cx - r, xmax: cx + r, ymin: cy - r, ymax: cy + r };
}
/** Simple orthographic 3D viewer (yaw/pitch sliders) for points and segments. */
export function view3d(points: { name: string; p: [number, number, number]; color?: string }[], segs: [[number, number, number], [number, number, number]][], planes: [number, number, number][][] = []) {
  const W = 420, H = 340; let yaw = 0.6, pitch = 0.45; const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "plot", role: "img", "aria-label": "Représentation en perspective (orthographique)" });
  const all = [...points.map(p => p.p), ...segs.flat(), ...planes.flat()]; const ext = Math.max(1, ...all.flatMap(p => p.map(Math.abs))); const k = 130 / ext;
  const proj = (p: [number, number, number]): [number, number] => { const [x, y, z] = p; const x1 = x * Math.cos(yaw) - y * Math.sin(yaw), y1 = x * Math.sin(yaw) + y * Math.cos(yaw); const y2 = y1 * Math.sin(pitch) + z * Math.cos(pitch); return [W / 2 + x1 * k, H / 2 - y2 * k]; };
  const line = (a: [number, number, number], b: [number, number, number], cls: string, extra: Record<string, any> = {}) => { const [x1, y1] = proj(a), [x2, y2] = proj(b); return s("line", { x1, y1, x2, y2, class: cls, ...extra }); };
  function draw() { svg.replaceChildren(s("rect", { x: 0, y: 0, width: W, height: H, class: "ax-bg" }));
    const L = ext * 1.2; const O: [number, number, number] = [0, 0, 0]; for (const [ax, nm] of [[[L, 0, 0], "x"], [[0, L, 0], "y"], [[0, 0, L], "z"]] as const) { svg.append(line(O, ax as any, "ax")); const [tx, ty] = proj(ax as any); svg.append(s("text", { x: tx + 4, y: ty - 4, class: "ax-t", text: nm })); }
    for (const poly of planes) svg.append(s("polygon", { points: poly.map(p => proj(p).join(",")).join(" "), fill: "var(--accent)", opacity: 0.18, stroke: "var(--accent)" }));
    for (const [a, b] of segs) svg.append(line(a, b, "seg3", { stroke: "var(--text)", "stroke-width": 1.6 }));
    for (const pt of points) { const [x, y] = proj(pt.p); svg.append(s("circle", { cx: x, cy: y, r: 4, fill: pt.color ?? "#B4533A" }), s("text", { x: x + 6, y: y - 6, class: "ax-n", fill: pt.color ?? "#B4533A", text: pt.name })); } }
  const slider = (label: string, min: number, max: number, val: number, on: (v: number) => void) => { const id = `s3${Math.random().toString(36).slice(2, 7)}`; const inp = h("input", { id, type: "range", min, max, step: 0.05, value: val }); inp.addEventListener("input", () => { on(Number(inp.value)); draw(); }); return h("label", { class: "slid", for: id }, label, " ", inp); };
  draw(); return h("div", { class: "plotbox" }, svg, h("div", { class: "row-actions" }, slider("Rotation", -3.14, 3.14, yaw, v => (yaw = v)), slider("Inclinaison", -1.5, 1.5, pitch, v => (pitch = v))));
}
