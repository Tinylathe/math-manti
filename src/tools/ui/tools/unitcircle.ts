import { h, formTool, R, ok, invalidErr } from "../kit";
import { parse } from "../../math/expr";
import { Q } from "../../math/rational";
import { niceText } from "../../math/nice";
import { piMultiple, degToPi, piToDeg, fracPi, normalizeAngle, referenceAngle, quadrant, exactTrig, exText, exNum } from "../../math/trig";
const STD = [0, 1/6, 1/4, 1/3, 1/2, 2/3, 3/4, 5/6, 1, 7/6, 5/4, 4/3, 3/2, 5/3, 7/4, 11/6];
const lab = (t: number) => (t === 0 ? "0" : fracPi(Q.of(Math.round(t * 12), 12)));
export function mount(root: HTMLElement) {
  let api: CircleApi = { setAngle: () => {}, setUnit: () => {} }; let tool: ReturnType<typeof formTool>;
  tool = formTool(root, { live: true, extra: () => board(a => api = a, (unit, text) => { tool.form.set("u", unit); tool.form.set("a", text); setTimeout(() => tool.calc(), 60); }, u => { sel.value = u; sel.dispatchEvent(new Event("change")); }, () => tool.form.get("u") as "rad" | "deg"), fields: [{ id: "a", label: "Angle (ex. 7pi/6, -pi/4, 2pi/3 + 4pi, ou 135 en degrés)", value: "7pi/6" }, { id: "u", label: "Unité", type: "select", options: [["rad", "Radians (multiple de π)"], ["deg", "Degrés"]], width: "180px" }],
    run: f => { const src = f.get("a"); if (!src.trim()) throw invalidErr("Saisissez un angle."); let t: Q | null;
      if (f.get("u") === "deg") { t = Q.parse(src.trim().replace("°", "")); if (!t) throw invalidErr("En degrés, saisissez un nombre rationnel."); t = degToPi(t); } else { t = piMultiple(parse(src)); if (!t) throw invalidErr("En radians, l'angle doit être un multiple rationnel de π (ex. 5pi/12)."); }
      const nm = normalizeAngle(t); const rows = [R("Angle", `${fracPi(t)} rad = ${piToDeg(t).toString()}°`), R("Mesure principale dans [0 ; 2π[", `${fracPi(nm.principal)} (${piToDeg(nm.principal)}°)`, "exact"), R("Mesure dans ]−π ; π]", `${fracPi(nm.signed)} (${piToDeg(nm.signed)}°)`, "exact"), R("Nombre de tours retirés", nm.turns.toString()), R("Quadrant", quadrant(t)), R("Angle de référence (dans [0 ; π/2])", fracPi(referenceAngle(t)), "exact")];
      const th = t.toNumber() * Math.PI; for (const fn of ["cos", "sin", "tan"] as const) { const e = exactTrig(fn, t); rows.push(e === "undefined" ? R(fn, "non définie", "exact") : e ? R(`${fn}`, `${exText(e)}   ≈ ${exNum(e).toPrecision(8)}`, "exact", exText(e, true)) : R(fn, `≈ ${(fn === "cos" ? Math.cos(th) : fn === "sin" ? Math.sin(th) : Math.tan(th)).toPrecision(8)}`, "approx")); }
      return ok(rows, exactTrig("cos", t) ? [] : ["Angle hors de la liste des angles remarquables (multiples de π/6, π/4, π/3) : valeurs approchées."], { data: th, copy: rows.map(r => `${r.label} : ${r.value}`).join("\n") }); },
    after: (res) => { api.setAngle((res as any).data as number); } });
  // switching the unit converts the typed angle (7π/6 rad <-> 210°) instead of reinterpreting the old text
  let prev = tool.form.get("u"); const sel = tool.form.inputs["u"] as HTMLSelectElement;
  sel.addEventListener("change", () => { const to = tool.form.get("u"), src = tool.form.get("a").trim(); let th: Q | null = null;
    try { th = prev === "deg" ? (Q.parse(src.replace("°", "")) ? degToPi(Q.parse(src.replace("°", ""))!) : null) : piMultiple(parse(src)); } catch { th = null; }
    if (th && to !== prev) { const v = to === "deg" ? piToDeg(th).toString() : th.isZero() ? "0" : fracPi(th).replace(/π/g, "pi"); tool.form.set("a", v); }
    prev = to; api.setUnit(to as "rad" | "deg"); tool.calc(); });
}
interface CircleApi { setAngle(th: number): void; setUnit(u: "rad" | "deg"): void }
const TAU = 2 * Math.PI, QL = ["1er quadrant", "2e quadrant", "3e quadrant", "4e quadrant"];
const f6 = (x: number) => (Math.abs(x) < 5e-7 ? "0" : String(Math.round(x * 1e6) / 1e6).replace(".", ","));
const f4 = (x: number) => niceText(x)?.replace("-", "−") ?? (Math.abs(x) < 5e-5 ? "0" : String(Math.round(x * 1e4) / 1e4).replace(".", ",").replace("-", "−"));
const lab12 = (k: number) => (k === 0 ? "0" : fracPi(Q.of(k, 12)));
const STEP = Math.PI / 12, SNAP = 0.07;
function board(register: (a: CircleApi) => void, release: (unit: "rad" | "deg", text: string) => void, switchUnit: (u: "rad" | "deg") => void, getUnit: () => "rad" | "deg"): HTMLElement {
  let unit: "rad" | "deg" = "rad";
  const box = h("div", { class: "jxgbox circ-jxg", role: "application", "aria-label": "Cercle trigonométrique : faites glisser le point M sur le cercle." }); box.style.aspectRatio = "1 / 1";
  const live = h("div", { class: "circ-live", role: "status", "aria-live": "off" });
  const snap = h("input", { type: "checkbox", checked: true, id: "snap" }) as HTMLInputElement;
  const seg = ["rad", "deg"].map(u => h("button", { type: "button", class: "seg-b", "aria-pressed": "false", onclick: () => switchUnit(u as "rad" | "deg") }, u === "rad" ? "Radians" : "Degrés")) as HTMLButtonElement[];
  const paintSeg = () => seg.forEach((b, i) => b.setAttribute("aria-pressed", String(["rad", "deg"][i] === unit)));
  const el = h("div", { class: "plotbox circ-box" }, h("div", { class: "circ-head" }, h("div", { class: "seg", role: "group", "aria-label": "Unité d'angle" }, seg), h("p", { class: "small" }, "Faites glisser le point M (souris, doigt ou flèches du clavier).")), box,
    h("label", { class: "opt small", for: "snap" }, snap, " Aimanter aux angles remarquables (multiples de 15° = π/12)"), live);
  let say: () => void = () => {}, place: (a: number) => void = () => {}, relabel: () => void = () => {}; let pending: number | null = null;
  register({ setAngle: th => { if (pending === null) pending = th; place(th); }, setUnit: u => { unit = u; paintSeg(); relabel(); say(); } });
  import("../jsx").then(({ initBoard, theme }) => {
    unit = getUnit(); paintSeg();
    const th0 = theme(), bd = initBoard(box, [-1.8, 1.8, 1.8, -1.8], { keepAspectRatio: true, grid: false, showNavigation: false, pan: { enabled: false }, zoom: { wheel: false, pinch: false }, defaultAxes: { x: { ticks: { visible: false } }, y: { ticks: { visible: false } } } });
    const O = bd.create("point", [0, 0], { visible: false, fixed: true }), X1 = bd.create("point", [1, 0], { visible: false, fixed: true });
    // faint quadrant tints with their numbers
    const tints = ["#B4533A", "#3A5FB4", "#2F6B3D", "#8A5A00"], P = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 0]];
    for (let q = 0; q < 4; q++) { bd.create("sector", [O, bd.create("point", P[q], { visible: false, fixed: true }), bd.create("point", P[q + 1], { visible: false, fixed: true })], { fillColor: tints[q], fillOpacity: 0.07, strokeColor: "none", highlight: false, fixed: true, withLabel: false });
      bd.create("text", [q === 0 || q === 3 ? 0.52 : -0.6, q < 2 ? 0.5 : -0.5, ["I", "II", "III", "IV"][q]], { fontSize: 20, strokeColor: tints[q], strokeOpacity: 0.35, fixed: true, highlight: false }); }
    for (const [a, b, c, d] of [[-1.7, 0, 1.7, 0], [0, -1.7, 0, 1.7]]) bd.create("arrow", [[a, b], [c, d]], { strokeColor: th0.muted, strokeWidth: 1.4, highlight: false, fixed: true, lastArrow: { type: 2, size: 5 }, firstArrow: false });
    const circle = bd.create("circle", [O, 1], { strokeColor: th0.text, strokeWidth: 2.4, fillColor: "none", highlight: false, fixed: true });
    const texts: { k: number; t: any }[] = [];
    for (const k of [0, 1/6, 1/4, 1/3, 1/2, 2/3, 3/4, 5/6, 1, 7/6, 5/4, 4/3, 3/2, 5/3, 7/4, 11/6]) { const a = k * Math.PI; bd.create("point", [Math.cos(a), Math.sin(a)], { size: 2.5, fillColor: th0.muted, strokeColor: th0.muted, withLabel: false, fixed: true, highlight: false });
      const r = k === 0 ? 1.16 : 1.2; texts.push({ k, t: bd.create("text", [r * Math.cos(a) - (k === 0 ? 0 : 0.11), r * Math.sin(a) - 0.04, ""], { fontSize: 13, strokeColor: th0.muted, fixed: true, highlight: false }) }); }
    relabel = () => { for (const { k, t } of texts) t.setText(unit === "deg" ? `${Math.round(k * 180)}°` : k === 0 ? "0" : lab12(Math.round(k * 12))); bd.update(); }; relabel();
    const M = bd.create("glider", [Math.cos(pending ?? 0.7), Math.sin(pending ?? 0.7), circle], { name: "M", size: 9, strokeColor: "#fff", strokeWidth: 2, fillColor: "#B4533A", highlightFillColor: "#B4533A", highlightStrokeColor: "#fff", showInfobox: false, label: { offset: [12, 12], strokeColor: th0.text, fontSize: 15 } });
    const mx = () => M.X(), my = () => M.Y();
    bd.create("segment", [O, M], { strokeColor: "#B4533A", strokeWidth: 2.8, highlight: false, fixed: true });
    bd.create("angle", [X1, O, M], { radius: 0.3, fillColor: "#B4533A", fillOpacity: 0.22, strokeColor: "#B4533A", strokeWidth: 1.6, name: "", withLabel: false, highlight: false, fixed: true });
    bd.create("text", [() => 0.42 * Math.cos(ang() / 2) - 0.05, () => 0.42 * Math.sin(ang() / 2) - 0.04, "θ"], { fontSize: 16, strokeColor: "#B4533A", fixed: true, highlight: false });
    const Cp = bd.create("point", [mx, () => 0], { size: 3.5, name: "", strokeColor: "#3A5FB4", fillColor: "#3A5FB4", fixed: true, highlight: false });
    const Sp = bd.create("point", [() => 0, my], { size: 3.5, name: "", strokeColor: "#2F6B3D", fillColor: "#2F6B3D", fixed: true, highlight: false });
    bd.create("segment", [M, Cp], { strokeColor: "#2F6B3D", strokeWidth: 2, dash: 2, highlight: false, fixed: true }); bd.create("segment", [M, Sp], { strokeColor: "#3A5FB4", strokeWidth: 2, dash: 2, highlight: false, fixed: true });
    bd.create("segment", [O, Cp], { strokeColor: "#3A5FB4", strokeWidth: 5, highlight: false, fixed: true }); bd.create("segment", [O, Sp], { strokeColor: "#2F6B3D", strokeWidth: 5, highlight: false, fixed: true });
    bd.create("text", [() => mx() - 0.3, () => (my() >= 0 ? -0.15 : 0.1), () => `cos = ${f4(mx())}`], { fontSize: 13, strokeColor: "#3A5FB4", fixed: true, highlight: false });
    bd.create("text", [() => (mx() >= 0 ? -0.78 : 0.06), () => my() - 0.04, () => `sin = ${f4(my())}`], { fontSize: 13, strokeColor: "#2F6B3D", fixed: true, highlight: false });
    bd.create("line", [[1, 0], [1, 1]], { strokeColor: "#8A5A00", strokeWidth: 1.2, dash: 2, highlight: false, fixed: true });
    const tn = () => { const c = mx(); return Math.abs(c) < 1e-9 ? NaN : my() / c; };
    bd.create("segment", [[1, 0], [() => 1, () => { const v = tn(); return Number.isFinite(v) ? Math.max(-1.7, Math.min(1.7, v)) : 0; }]], { strokeColor: "#8A5A00", strokeWidth: 5, highlight: false, fixed: true });
    bd.create("line", [O, M], { strokeColor: "#8A5A00", strokeWidth: 1, dash: 2, highlight: false, fixed: true, straightFirst: false });
    bd.create("point", [() => 1, () => { const v = tn(); return Number.isFinite(v) && Math.abs(v) <= 1.7 ? v : 99; }], { size: 3.5, name: "", strokeColor: "#8A5A00", fillColor: "#8A5A00", fixed: true, highlight: false });
    bd.create("text", [() => 1.06, () => { const v = tn(); return Number.isFinite(v) && Math.abs(v) <= 1.7 ? v - 0.04 : 99; }, () => `tan = ${f4(tn())}`], { fontSize: 13, strokeColor: "#8A5A00", fixed: true, highlight: false });
    function ang() { let a = Math.atan2(my(), mx()); if (a < 0) a += TAU; return a; }
    const onGrid = (a: number) => { const k = Math.round(a / STEP); return { k, on: Math.abs(a - k * STEP) < 1e-6 }; };
    const card = (cls: string, label: string, val: string) => h("div", { class: `cc-card ${cls}` }, h("small", {}, label), h("b", {}, val));
    say = () => { const a = ang(), c = mx(), sn = my(), tv = tn(), g = onGrid(a), deg = a * 180 / Math.PI, q = Math.abs(sn) < 1e-9 || Math.abs(c) < 1e-9 ? "sur un axe" : QL[(c > 0 ? (sn > 0 ? 0 : 3) : sn > 0 ? 1 : 2)];
      const main = unit === "deg" ? `${f6(Math.round(deg * 100) / 100)}°` : g.on ? `${lab12(g.k % 24)} rad` : `${f4(a)} rad`;
      const sub = unit === "deg" ? (g.on ? `= ${lab12(g.k % 24)} rad` : `≈ ${f4(a)} rad`) : `= ${f6(Math.round(deg * 100) / 100)}°`;
      const dec = (x: number) => (Math.abs(x) < 5e-5 ? "0" : String(Math.round(x * 1e4) / 1e4).replace(".", ",").replace("-", "−"));
      const big = (cls: string, name: string, x: number) => { const ex = f4(x), d = dec(x); return h("div", { class: `cc-big ${cls}` }, h("small", {}, name), h("b", {}, ex), h("span", {}, ex === d ? "\u00a0" : `≈ ${d}`)); };
      live.replaceChildren(big("cc", "cos θ", c), big("cs", "sin θ", sn), card("ct", "tan θ", Number.isFinite(tv) ? f4(tv) : "non définie"), h("div", { class: "cc-card ca" }, h("small", {}, "Angle θ"), h("b", {}, main), h("span", {}, sub)), h("div", { class: "cc-card cq" }, h("small", {}, "Position"), h("b", {}, q))); };
    place = a => { M.moveTo([Math.cos(a), Math.sin(a)]); bd.update(); say(); };
    place(pending ?? 0.7);
    const snapA = (a: number) => { const g = onGrid(a); return snap.checked && Math.abs(a - g.k * STEP) < SNAP ? { a: g.k * STEP, k: g.k, on: true } : { a, k: g.k, on: false }; };
    const commit = (a: number) => { const s = snapA(a); if (unit === "deg") release("deg", String(s.on ? (s.k % 24) * 15 : Math.round(a * 1800 / Math.PI) / 10)); else release("rad", s.on ? lab12(s.k % 24).replace(/π/g, "pi") : `${Math.round(a / Math.PI * 1000) / 1000}pi`); };
    M.on("drag", () => { const s = snapA(ang()); M.moveTo([Math.cos(s.a), Math.sin(s.a)]); say(); });
    M.on("up", () => commit(ang()));
    box.tabIndex = 0; box.addEventListener("keydown", e => { const d = e.shiftKey ? Math.PI / 180 : STEP; if (e.key === "ArrowLeft" || e.key === "ArrowDown") { place((ang() - d + TAU) % TAU); e.preventDefault(); } else if (e.key === "ArrowRight" || e.key === "ArrowUp") { place((ang() + d) % TAU); e.preventDefault(); } else if (e.key === "Enter") commit(ang()); });
  });
  return el;
}
