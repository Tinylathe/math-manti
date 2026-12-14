// Lazy JSXGraph loader (GeoGebra-like geometry engine, bundled and served offline: no CDN).
import "jsxgraph-css";
// @ts-ignore alias to node_modules/jsxgraph/distrib/jsxgraphcore.mjs
import JXG from "jsxgraph-core";
export { JXG };
export interface Theme { text: string; muted: string; rule: string; bg: string; accent: string; dark: boolean }
// The board always sits on the light "paper" background (as exercise images do), so its colours are fixed dark-on-light, also in dark mode.
export function theme(): Theme {
  return { text: "#1B1B1F", muted: "#4A4843", rule: "#D6D0C2", bg: "#FFFFFF", accent: "#B4533A", dark: false };
}
let configured = false;
export function configure() {
  if (configured) return; configured = true; const th = theme(), O = JXG.Options;
  O.text.fontSize = 13; O.text.strokeColor = th.text; O.label.strokeColor = th.text; O.label.fontSize = 13;
  O.axis.strokeColor = th.muted; O.axis.highlightStrokeColor = th.muted; O.axis.strokeWidth = 1.4; O.axis.ticks.strokeColor = th.muted; O.axis.ticks.label.strokeColor = th.text; O.axis.ticks.label.fontSize = 11; O.axis.ticks.drawZero = false;
  O.grid.strokeColor = th.rule; O.grid.strokeOpacity = 1; O.grid.strokeWidth = 1; O.grid.gridX = 0; O.grid.gridY = 0;
  O.navbar.strokeColor = th.muted; O.navbar.fillColor = "none"; O.navbar.highlightFillColor = th.rule; O.navbar.symbolsColor = th.text;
}
export function initBoard(box: HTMLElement, bb: [number, number, number, number], opts: Record<string, any> = {}) {
  configure();
  return JXG.JSXGraph.initBoard(box, { boundingbox: bb, axis: true, grid: true, showCopyright: false, showNavigation: false, keepAspectRatio: false, showInfobox: false, pan: { enabled: true, needTwoFingers: false, needShift: false }, zoom: { wheel: true, pinch: true, needShift: false, factorX: 1.15, factorY: 1.15 }, ...opts });
}
export function free(board: any) { try { JXG.JSXGraph.freeBoard(board); } catch { /* already freed */ } }
