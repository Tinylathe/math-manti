// Small interactive SVG plot: pan (drag / arrows), zoom (wheel / +/- / pinch), trace readout. No dependency.
import { h, s } from "./kit";
import { samplePath, niceStep, fmtNum, type Fn1, type Pt } from "../math/graphing";
export const COLORS = ["#B4533A", "#2F6B3D", "#3A5FB4", "#8A5A00", "#7A3A9C", "#9C2B2B"];
export type Layer =
  | { k: "fn"; f: Fn1; color: string; dash?: boolean; name?: string }
  | { k: "pt"; x: number; y: number; color: string; label?: string; hollow?: boolean; key?: string; face?: string }
  | { k: "poly"; pts: Pt[]; color: string; dash?: boolean }
  | { k: "vline"; x: number; color: string }
  | { k: "hline"; y: number; color: string }
  | { k: "glider"; f: Fn1; x: number; color: string; label?: string; tangent?: string; onMove?: (x: number) => void; onEnd?: (x: number) => void };
export interface View { xmin: number; xmax: number; ymin: number; ymax: number }
export interface PlotOpts { view: View; layers: () => Layer[]; w?: number; h?: number; equal?: boolean; onView?: (v: View) => void; label?: string; trace?: boolean; cursor?: boolean; onClick?: (x: number, y: number) => void }
export function createPlot(o: PlotOpts) {
  const W = o.w ?? 560, H = o.h ?? 400; let v: View = { ...o.view }; let labeled: any[] = []; const byKey = new Map<string, any[]>(); let board: any = null, base = new Set<any>(), dead = false, cursorEl: any[] = [];
  const box = h("div", { class: "jxgbox plot-jxg", tabindex: 0, role: "application", "aria-label": o.label ?? "Graphique interactif. Glisser pour déplacer, molette pour zoomer." }); box.style.aspectRatio = `${W} / ${H}`;
  const readout = h("p", { class: "small plot-read", role: "status", "aria-live": "off" }, "Survolez la courbe pour lire les coordonnées d'un point.");
  const bbox = (): [number, number, number, number] => [v.xmin, v.ymax, v.xmax, v.ymin];
  let J: typeof import("./jsx") | null = null;
  const safe = (f: Fn1) => (x: number) => { try { const y = f(x); return Number.isFinite(y) ? y : NaN; } catch { return NaN; } };
  function build() {
    if (!board) return; for (const e of [...board.objectsList].reverse()) { if (base.has(e)) continue; try { board.removeObject(e); } catch { /* ignore */ } }
    cursorEl = []; labeled = []; byKey.clear(); const { text } = J!.theme(); const layers = o.layers(), fns: { f: Fn1; color: string; i: number }[] = [];
    layers.forEach((L, i) => {
      if (L.k === "fn") { const g = safe(L.f); board.create("functiongraph", [g], { strokeColor: L.color, strokeWidth: 2.4, dash: L.dash ? 2 : 0, highlight: false, fixed: true, numberPointsHigh: 1600 }); if (!L.dash) fns.push({ f: g, color: L.color, i: fns.length, name: L.name ?? `f${fns.length + 1}` }); }
      else if (L.k === "poly") board.create("curve", [L.pts.map(p => p[0]), L.pts.map(p => p[1])], { strokeColor: L.color, strokeWidth: 2, dash: L.dash ? 2 : 0, highlight: false, fixed: true });
      else if (L.k === "vline") board.create("line", [[L.x, 0], [L.x, 1]], { strokeColor: L.color, dash: 2, strokeWidth: 1.5, highlight: false, fixed: true });
      else if (L.k === "hline") board.create("line", [[0, L.y], [1, L.y]], { strokeColor: L.color, dash: 2, strokeWidth: 1.5, highlight: false, fixed: true });
      else if (L.k === "pt") { if (Number.isFinite(L.x) && Number.isFinite(L.y)) { const pp = board.create("point", [L.x, L.y], { name: L.label ?? "", withLabel: !!L.label, size: L.face ? 6 : 4, face: L.face ?? "o", strokeWidth: L.face ? 2.6 : 2, strokeColor: L.color, fillColor: L.hollow ? "#ffffff" : L.color, fixed: true, highlight: false, showInfobox: false, label: { offset: [-6, 14], strokeColor: text, cssClass: "plot-tag", highlightCssClass: "plot-tag" } }); if (L.label) labeled.push(pp); if (L.key) byKey.set(L.key, [...(byKey.get(L.key) ?? []), pp]); } }
      else if (L.k === "glider") { const g = safe(L.f); const c = board.create("functiongraph", [g], { visible: false }); const p = board.create("glider", [L.x, g(L.x) || 0, c], { name: L.label ?? "", size: 7, strokeColor: L.color, fillColor: L.color, highlightFillColor: L.color, withLabel: !!L.label, showInfobox: false, label: { offset: [10, 10], strokeColor: text } });
        if (L.tangent) board.create("tangent", [p], { strokeColor: L.tangent, strokeWidth: 2.2, dash: 0, highlight: false, fixed: true }); p.on("drag", () => L.onMove?.(p.X())); p.on("up", () => L.onEnd?.(p.X())); }
    });
    if (o.cursor !== false && o.trace !== false && fns.length) {
      const dot = board.create("point", [0, 0], { visible: false, size: 5, fixed: true, strokeColor: text, fillColor: "#ffffff", name: "", withLabel: true, highlight: false, showInfobox: false, label: { offset: [10, -14], strokeColor: text, fontSize: 12, cssClass: "plot-tag" } });
      const hx = board.create("segment", [[0, 0], [0, 0]], { visible: false, dash: 2, strokeColor: text, strokeWidth: 1, fixed: true, highlight: false }), hy = board.create("segment", [[0, 0], [0, 0]], { visible: false, dash: 2, strokeColor: text, strokeWidth: 1, fixed: true, highlight: false });
      cursorEl = [dot, hx, hy];
      const at = (e: PointerEvent) => { const c = board.getUsrCoordsOfMouse(e), x = c[0], y = c[1]; let best: { y: number; color: string; d: number; i: number; name: string } | null = null; const pxY = (u: number) => (board.getBoundingBox()[1] - u) / (board.getBoundingBox()[1] - board.getBoundingBox()[3]);
        for (const g of fns) { const yy = g.f(x); if (!Number.isFinite(yy)) continue; const d = Math.abs(pxY(yy) - pxY(y)) * board.canvasHeight; if (d < 30 && (!best || d < best.d)) best = { y: yy, color: g.color, d, i: g.i, name: g.name }; }
        if (best) { dot.moveTo([x, best.y]); dot.setAttribute({ visible: true, strokeColor: best.color, name: `(${fmtNum(x)} ; ${fmtNum(best.y)})` }); hx.setAttribute({ visible: true }); hy.setAttribute({ visible: true }); hx.point1.moveTo([x, 0]); hx.point2.moveTo([x, best.y]); hy.point1.moveTo([0, best.y]); hy.point2.moveTo([x, best.y]);
          readout.textContent = `${best.name} : x = ${fmtNum(x)}   y = ${fmtNum(best.y)}`; }
        else { dot.setAttribute({ visible: false }); hx.setAttribute({ visible: false }); hy.setAttribute({ visible: false }); readout.textContent = `x = ${fmtNum(x)}   y = ${fmtNum(y)}`; } board.update(); };
      box.onpointermove = e => { if (e.pointerType !== "touch" && e.buttons === 0) at(e); }; box.onpointerdown = e => { if (e.pointerType === "touch") at(e); };
      box.onpointerleave = () => { dot.setAttribute({ visible: false }); hx.setAttribute({ visible: false }); hy.setAttribute({ visible: false }); board.update(); };
    }
    board.update(); declutter();
  }
  function highlight(key: string | null) { if (!board) return; for (const [k, ps] of byKey) for (const p of ps) { const on = k === key; try { const f = p.visProp.face; p.setAttribute({ size: on ? 10 : (f && f !== "o" && f !== "circle" ? 6 : 4) }); if (on && p.label) p.label.setAttribute({ visible: true }); } catch { /* ignore */ } } if (!key) declutter(); else board.update(); }
  // hide point labels that would overlap an earlier one (they come back when zooming in)
  function declutter() { if (!board) return; const kept: [number, number][] = [];
    for (const p of labeled) { const sx = p.coords.scrCoords[1], sy = p.coords.scrCoords[2]; const clash = kept.some(k => Math.abs(k[0] - sx) < 38 && Math.abs(k[1] - sy) < 20); if (!clash) kept.push([sx, sy]); try { p.label?.setAttribute({ visible: !clash }); } catch { /* ignore */ } }
    board.update(); }
  import("./jsx").then(m => { if (dead) return; J = m; board = m.initBoard(box, bbox(), { keepAspectRatio: !!o.equal }); base = new Set(board.objectsList);
    board.on("boundingbox", () => { declutter(); const b = board.getBoundingBox(); v = { xmin: b[0], ymax: b[1], xmax: b[2], ymin: b[3] }; o.onView?.({ ...v }); });
    box.addEventListener("keydown", e => { const b = board.getBoundingBox(), dx = (b[2] - b[0]) * 0.1, dy = (b[1] - b[3]) * 0.1; let nb: number[] | null = null;
      if (e.key === "ArrowLeft") nb = [b[0] - dx, b[1], b[2] - dx, b[3]]; else if (e.key === "ArrowRight") nb = [b[0] + dx, b[1], b[2] + dx, b[3]]; else if (e.key === "ArrowUp") nb = [b[0], b[1] + dy, b[2], b[3] + dy]; else if (e.key === "ArrowDown") nb = [b[0], b[1] - dy, b[2], b[3] - dy];
      else if (e.key === "+" || e.key === "=") { board.zoomIn(); e.preventDefault(); return; } else if (e.key === "-") { board.zoomOut(); e.preventDefault(); return; }
      if (nb) { board.setBoundingBox(nb, !!o.equal); e.preventDefault(); } });
    let down: [number, number, number] | null = null;
    box.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY, Date.now()]; });
    box.addEventListener("pointerup", e => { const d0 = down; down = null; if (!d0 || !o.onClick || !board || (e.target as Element).closest?.(".JXG_navigation")) return; if (Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) < 6 && Date.now() - d0[2] < 600) { const c = board.getUsrCoordsOfMouse(e); o.onClick(c[0], c[1]); } });
    build(); o.onView?.({ ...v }); });
  const home = { ...o.view };
  const fsBtnLabel = document.createTextNode("Plein écran");
  const root = h("div", { class: "plotbox" }) as HTMLElement;
  let fs = false;
  const toggleFs = (on = !fs) => { fs = on; root.classList.toggle("pfs", on); document.documentElement.classList.toggle("pfs-lock", on); fsBtnLabel.textContent = on ? "Quitter le plein écran" : "Plein écran"; requestAnimationFrame(() => { box.style.width = ""; box.style.height = ""; try { board?.resizeContainer(box.clientWidth, box.clientHeight, false, true); board?.update(); } catch { /* ignore */ } }); };
  try { new ResizeObserver(() => { if (fs) { box.style.width = ""; box.style.height = ""; try { board?.resizeContainer(box.clientWidth, box.clientHeight, false, true); } catch { /* ignore */ } } }).observe(box); } catch { /* ignore */ }
  const xBtn = h("button", { type: "button", class: "btn sm pfs-x", "aria-label": "Quitter le plein écran", onclick: () => toggleFs(false) }, "✕ Fermer");
  document.addEventListener("keydown", e => { if (e.key === "Escape" && fs) toggleFs(false); });
  const bar = h("div", { class: "row-actions plot-bar" }, h("button", { type: "button", class: "btn sm quiet", onclick: () => { v = { ...home }; board?.setBoundingBox(bbox(), !!o.equal); o.onView?.({ ...v }); } }, "Recentrer"), h("button", { type: "button", class: "btn sm quiet", onclick: () => toggleFs() }, fsBtnLabel), h("span", { class: "small" }, "Glisser pour déplacer, molette ou pincement pour zoomer."));
  root.append(box, bar, readout, xBtn);
  return { el: root, setView: (nv: Partial<View>) => { v = { ...v, ...nv }; board?.setBoundingBox(bbox(), !!o.equal); }, getView: () => ({ ...v }), redraw: () => build(), highlight, destroy: () => { if (fs) toggleFs(false); dead = true; if (board && J) J.free(board); board = null; } };
}
