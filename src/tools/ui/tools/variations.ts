import { h, s, formTool, R, ok, invalidErr } from "../kit";
import { parse, toText, toTex, substIndex, type Node } from "../../math/expr";
import { diff, domainConds, condText } from "../../math/diff";
import { compile } from "../../math/numeric";
import { evalRad, quadText } from "../../math/calc";
import { Q } from "../../math/rational";
import { fmtNum, approx, autoYRange } from "../../math/graphing";
import { analyseAll, simpleRational, type Whole, type Col } from "../../math/variation";
import { domainRow } from "../domainrow";
import { createPlot, COLORS } from "../plot";
const MINUS = (t: string) => t.replace(/-/g, "−");
export function mount(root: HTMLElement) {
  let plot: ReturnType<typeof createPlot> | null = null;
  formTool(root, { expr: ["f"], fields: [{ id: "f", label: "Fonction f(x) — l'étude porte sur tout son domaine de définition", value: "x^3 - 3x" }], calcLabel: "Étudier les variations",
    run: f => {
      const src = f.get("f"); if (!src.trim()) throw invalidErr("Saisissez une fonction.");
      const node = parse(src, { vars: ["x"] }); const F0 = compile(node, ["x"]); let D: (x: number) => number, dn: Node | null = null;
      try { dn = diff(node, "x"); const D0 = compile(dn, ["x"]); D = x => D0([x]); } catch { D = x => { const hh = 1e-6 * Math.max(1, Math.abs(x)); return (F0([x + hh]) - F0([x - hh])) / (2 * hh); }; }
      const F = (x: number) => F0([x]), V = analyseAll(F, D);
      const dc = domainConds(node).map(condText);
      const exactOf = (x: number): string | null => { const r = simpleRational(x); if (!r) return null; try { const ex = evalRad(substIndex(node, "x", Q.of(r[0], r[1])), { angle: "rad" }); const t = ex ? quadText(ex) : null; return t && t.length <= 16 ? t : null; } catch { return null; } };
      const xTxt = (c: Col) => c.inf ? (c.inf < 0 ? "−∞" : "+∞") : MINUS(fmtNum(c.x));
      const vTxt = (c: Col, v: number | null, exact = true) => v === null ? "∅" : Math.abs(v) > 1e5 ? (v > 0 ? "+∞" : "−∞") : MINUS((exact && !c.inf ? exactOf(c.x) : null) ?? approx(v));
      const rows = [R("Fonction", toText(node), undefined, toTex(node))]; if (dn) rows.push(R("Dérivée f′", toText(dn), "exact", toTex(dn)));
      rows.push(domainRow(F, "f")); rows.push(R("Conditions d'existence", dc.length ? dc.join(" ; ") : "aucune condition particulière"));
      const br = (c: Col, side: "l" | "r") => (c.val !== null && !c.inf ? (side === "l" ? "[" : "]") : (side === "l" ? "]" : "["));
      const phrases: string[] = [];
      V.segs.forEach((sg, i) => { if (!sg.defined || sg.sign === 0) return; const c0 = V.cols[i], c1 = V.cols[i + 1]; phrases.push(`f est ${sg.sign > 0 ? "croissante" : "décroissante"} sur ${br(c0, "l")}${xTxt(c0)} ; ${xTxt(c1)}${br(c1, "r")}`); });
      if (phrases.length) rows.push(R("Sens de variation", phrases.join("\n")));
      const ext: string[] = []; V.cols.forEach((c, i) => { if (c.kind !== "crit" || i === 0 || i === V.cols.length - 1) return; const l = V.segs[i - 1], r = V.segs[i]; if (!l.defined || !r.defined) return;
        ext.push(`${l.sign > 0 && r.sign < 0 ? "Maximum local" : "Minimum local"} en x = ${xTxt(c)} : f(${xTxt(c)}) = ${vTxt(c, c.val)}`); });
      rows.push(R("Extremums locaux", ext.length ? ext.join("\n") : "aucun"));
      const warn = ["Étude numérique (échantillonnage et dichotomie) : les valeurs exactes sont écrites en fractions ou radicaux quand elles sont reconnues, sinon approchées avec ≈. Justifiez toujours avec le signe de f′."];
      if (V.limited) warn.push(`Cette fonction a beaucoup d'extremums (fonction périodique ?) : le tableau est limité à [${fmtNum(V.limited[0])} ; ${fmtNum(V.limited[1])}].`);
      if (!dn) warn.push("La dérivée formelle n'a pas pu être calculée : le sens de variation vient d'un calcul numérique.");
      return ok(rows, warn, { data: { F, V, xTxt, vTxt }, copy: rows.map(r => `${r.label} : ${r.value}`).join("\n") });
    },
    after: (res, out) => { const d = (res as any).data as { F: (x: number) => number; V: Whole; xTxt: (c: Col) => string; vTxt: (c: Col, v: number | null, e?: boolean) => string };
      plot?.destroy(); out.append(h("h3", { class: "vt-h" }, "Tableau de variations"), h("div", { class: "vt-wrap", tabindex: 0, role: "region", "aria-label": "Tableau de variations (défilement horizontal)" }, table(d.V, d.xTxt, d.vTxt)));
      const fx = d.V.cols.filter(c => !c.inf).map(c => c.x); let lo = fx.length ? Math.min(...fx) : -5, hi = fx.length ? Math.max(...fx) : 5; const pad = Math.max(2, (hi - lo) * 0.5); lo -= pad; hi += pad; if (d.V.limited) { lo = d.V.limited[0]; hi = d.V.limited[1]; }
      const [ymin, ymax] = autoYRange([d.F], lo, hi);
      plot = createPlot({ view: { xmin: lo, xmax: hi, ymin, ymax }, layers: () => [{ k: "fn", f: d.F, color: COLORS[0], name: "f" }, ...d.V.cols.filter(c => c.kind === "crit" && c.val !== null).map(c => ({ k: "pt" as const, x: c.x, y: c.val!, color: "#6b6b6b", hollow: true }))] });
      out.append(plot.el); } });
}
interface Anchor { col: number; side: "l" | "c" | "r"; text: string; lvl: -1 | 0 | 1 }
function table(V: Whole, xTxt: (c: Col) => string, vTxt: (c: Col, v: number | null, e?: boolean) => string): SVGElement {
  const m = V.cols.length, poleLike = (c: Col) => c.val === null && (c.leftDefined || c.rightDefined);
  const A: Anchor[] = []; const sgIn = (i: number) => (i > 0 && V.segs[i - 1].defined ? V.segs[i - 1].sign : 0), sgOut = (i: number) => (i < V.segs.length && V.segs[i].defined ? V.segs[i].sign : 0);
  const lvlC = (i: number): -1 | 0 | 1 => { const a = sgIn(i), o = sgOut(i); if (a > 0 && o < 0) return 1; if (a < 0 && o > 0) return -1; if (a === 0 && o !== 0) return o > 0 ? -1 : 1; if (o === 0 && a !== 0) return a > 0 ? 1 : -1; return 0; };
  V.cols.forEach((c, i) => { if (poleLike(c)) { if (c.leftDefined) A.push({ col: i, side: "l", text: vTxt(c, c.left, false), lvl: sgIn(i) >= 0 ? 1 : -1 }); if (c.rightDefined) A.push({ col: i, side: "r", text: vTxt(c, c.right, false), lvl: sgOut(i) > 0 ? -1 : 1 }); }
    else if (c.val !== null) A.push({ col: i, side: "c", text: vTxt(c, c.val), lvl: lvlC(i) });
    else { const v = i === 0 ? c.right : c.left; if (v !== null) A.push({ col: i, side: "c", text: vTxt(c, v, false), lvl: lvlC(i) }); } });
  const wOf = (t: string) => 8.6 * t.length + 8, maxW = Math.max(60, ...A.map(a => wOf(a.text)), ...V.cols.map(c => wOf(xTxt(c))));
  const LW = 84, STEP = Math.max(150, maxW + 92), PAD = Math.max(56, maxW / 2 + 20), YX = 24, YD = 66, YT = 122, YM = 156, YB = 190, H = 218, W = LW + PAD + (m - 1) * STEP + PAD;
  const X = (i: number) => LW + PAD + i * STEP, Y = (a: Anchor) => (a.lvl > 0 ? YT : a.lvl < 0 ? YB : YM);
  const svg = s("svg", { class: "vt", viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img", "aria-label": "Tableau de variations" });
  svg.append(s("defs", {}, s("marker", { id: "vt-arr", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, s("path", { d: "M0 1 L10 5 L0 9 z", class: "vt-head" })),
    s("pattern", { id: "vt-hatch", width: 8, height: 8, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, s("line", { x1: 0, y1: 0, x2: 0, y2: 8, class: "vt-hatch" }))));
  svg.append(s("rect", { x: 0.5, y: 0.5, width: W - 1, height: H - 1, class: "vt-frame", rx: 6 }), s("line", { x1: 0, y1: 44, x2: W, y2: 44, class: "vt-line" }), s("line", { x1: 0, y1: 88, x2: W, y2: 88, class: "vt-line" }), s("line", { x1: LW, y1: 0, x2: LW, y2: H, class: "vt-line" }));
  const lab = (t: string, y: number) => s("text", { x: 14, y: y + 5, class: "vt-lab" }, t); svg.append(lab("x", YX), lab("f′(x)", YD), lab("f", 154));
  V.segs.forEach((sg, i) => { if (!sg.defined) svg.append(s("rect", { x: X(i), y: 44, width: X(i + 1) - X(i), height: H - 44, fill: "url(#vt-hatch)", class: "vt-void" })); });
  V.cols.forEach((c, i) => { svg.append(s("text", { x: X(i), y: YX + 5, class: "vt-x", "text-anchor": "middle" }, xTxt(c)));
    if (poleLike(c)) for (const dx of [-2.5, 2.5]) svg.append(s("line", { x1: X(i) + dx, y1: 44, x2: X(i) + dx, y2: H, class: "vt-bar" }));
    else if (c.kind === "crit") svg.append(s("text", { x: X(i), y: YD + 5, class: "vt-s", "text-anchor": "middle" }, "0"));
    else if (c.kind === "bound") svg.append(s("line", { x1: X(i), y1: 44, x2: X(i), y2: H, class: "vt-bar" })); });
  V.segs.forEach((sg, i) => { if (sg.defined && sg.sign !== 0) svg.append(s("text", { x: (X(i) + X(i + 1)) / 2, y: YD + 6, class: "vt-s vt-sg", "text-anchor": "middle" }, sg.sign > 0 ? "+" : "−")); });
  const left = (a: Anchor) => (a.side === "c" ? X(a.col) - wOf(a.text) / 2 : a.side === "l" ? X(a.col) - 9 - wOf(a.text) : X(a.col) + 9), right = (a: Anchor) => (a.side === "c" ? X(a.col) + wOf(a.text) / 2 : a.side === "r" ? X(a.col) + 9 + wOf(a.text) : X(a.col) - 9);
  for (const a of A) svg.append(s("text", { x: a.side === "c" ? X(a.col) : a.side === "l" ? X(a.col) - 9 : X(a.col) + 9, y: Y(a) + 5, class: "vt-v", "text-anchor": a.side === "c" ? "middle" : a.side === "l" ? "end" : "start" }, a.text));
  // arrows: always 45°, centred between the two values, not to scale
  V.segs.forEach((sg, i) => { if (!sg.defined || sg.sign === 0) return; const from = [...A].reverse().find(a => a.col === i), to = A.find(a => a.col === i + 1); if (!from || !to) return;
    const gap = left(to) - right(from), cx = (right(from) + left(to)) / 2, cy = (Y(from) + Y(to)) / 2, dy = Math.abs(Y(from) - Y(to)) || 68, half = Math.max(8, Math.min(dy / 2, gap / 2 - 5)), up = sg.sign > 0;
    svg.append(s("line", { x1: cx - half, y1: cy + (up ? half : -half), x2: cx + half, y2: cy + (up ? -half : half), class: "vt-arrow", "marker-end": "url(#vt-arr)" })); });
  return svg;
}
