import { h, buildForm, tex, renderResult, R, ok, table, invalidErr, type Form } from "../kit";
import { guard } from "../../math/result";
import { copyText } from "../../../scripts/copy";
import { parse, toText, exprWarnings, substIndex, type Node } from "../../math/expr";
import { Q } from "../../math/rational";
import { evalRad, quadText } from "../../math/calc";
import { humanTex } from "../../math/humantex";
import { compile } from "../../math/numeric";
import { findRoots, autoYRange, fmtNum, approx, type Fn1 } from "../../math/graphing";
import { domainRow } from "../domainrow";
import { createPlot, COLORS } from "../plot";
const NAMES = ["f", "g", "h", "k", "p", "q", "r", "s", "u", "v", "w"], MAX = 8, DEFAULT = "x^3 - 3x";
interface G { f: Fn1; txt: string; name: string; color: string; node: Node }
interface Pt { name: string; x: string; n: number }
interface Row { name: HTMLInputElement; form: Form; el: HTMLElement; sw: HTMLElement; rm: HTMLButtonElement }
export function mount(root: HTMLElement) {
  let plot: ReturnType<typeof createPlot> | null = null; const rows: Row[] = []; let timer = 0; const pts: Pt[] = []; let ptCount = 0; let cur: G[] = []; let marks: { x: number; y: number }[] = []; const ptsBox = h("div", { class: "ptsbox" });
  const list = h("div", { class: "fnlist" }), info = h("div", { class: "plot-info" }), legend = h("div", { class: "legend" }), out = h("div", { class: "out", "aria-live": "polite" }), msg = h("span", { class: "small", role: "status", "aria-live": "polite" });
  const win = buildForm([{ id: "xmin", label: "x min", value: "-4", width: "110px", pad: false }, { id: "xmax", label: "x max", value: "4", width: "110px", pad: false }], () => later(), () => calc());
  const later = () => { clearTimeout(timer); timer = window.setTimeout(calc, 300); };
  const freeName = () => NAMES.find(n => !rows.some(r => r.name.value.trim() === n)) ?? `f${rows.length + 1}`;
  function addRow(expr = "", focus = false) {
    if (rows.length >= MAX) { msg.textContent = `Maximum ${MAX} fonctions.`; return; }
    const i = rows.length, name = h("input", { type: "text", class: "fn-name", value: freeName(), maxlength: 6, "aria-label": `Nom de la fonction ${i + 1}`, autocomplete: "off", spellcheck: false }) as HTMLInputElement;
    const form = buildForm([{ id: "e", label: "Expression de la fonction", value: expr, placeholder: "ex. sin(x) + x^2 / 3", visual: "expr" }], later, () => calc());
    const sw = h("span", { class: "sw", "aria-hidden": "true" }), rm = h("button", { type: "button", class: "btn sm quiet rm", "aria-label": "Supprimer cette fonction", title: "Supprimer cette fonction" }, "×") as HTMLButtonElement;
    const el = h("div", { class: "fnrow" }, sw, name, h("span", { class: "fn-eq", "aria-hidden": "true" }, "(x) ="), form.el, rm); const row: Row = { name, form, el, sw, rm };
    name.addEventListener("input", later); rm.addEventListener("click", () => { rows.splice(rows.indexOf(row), 1); el.remove(); refresh(); calc(); });
    rows.push(row); list.append(el); refresh(); if (focus) setTimeout(() => (el.querySelector("math-field, input.fn-expr, input[name]:not(.fn-name)") as HTMLElement | null)?.focus(), 50);
  }
  function refresh() { rows.forEach((r, i) => { r.sw.style.background = COLORS[i % COLORS.length]; r.rm.hidden = rows.length < 2; }); add.disabled = rows.length >= MAX; }
  function read() {
    const fs: G[] = []; const used = new Set<string>(); const warn: string[] = [];
    rows.forEach((r, i) => { const src = r.form.get("e").trim(); if (!src) return; const name = r.name.value.trim() || NAMES[i];
      if (!/^[A-Za-zα-ωΑ-Ω][A-Za-z0-9α-ω]{0,5}$/.test(name) || name === "x") throw invalidErr(`Le nom « ${name} » n'est pas valide (lettres et chiffres, différent de x).`);
      if (used.has(name)) throw invalidErr(`Deux fonctions portent le même nom (« ${name} »).`); used.add(name);
      let node; try { node = parse(src, { vars: ["x"] }); } catch (e: any) { throw invalidErr(`${name}(x) : ${e?.message ?? "expression invalide"}`); }
      warn.push(...exprWarnings(src)); const fn = compile(node, ["x"]); fs.push({ f: x => fn([x]), txt: toText(node), name, color: COLORS[i % COLORS.length], node }); });
    if (!fs.length) throw invalidErr("Saisissez au moins une fonction."); const xmin = Number(win.get("xmin").replace(",", ".")), xmax = Number(win.get("xmax").replace(",", "."));
    if (!Number.isFinite(xmin) || !Number.isFinite(xmax) || xmin >= xmax) throw invalidErr("La fenêtre en x est invalide (x min < x max)."); if (xmax - xmin > 1e6) throw invalidErr("Fenêtre trop large.");
    return { fs, xmin, xmax, warn: [...new Set(warn)] };
  }
  const nextPt = () => { let n = pts.length + 1; while (pts.some(p => p.name === `a${n}`)) n++; return `a${n}`; };
  const xval = (s: string) => { try { const n = parse(s.trim()); return compile(n, [])([]); } catch { return NaN; } };
  function image(g: G, s: string): string {
    if (!s.trim()) return ""; const x = xval(s); if (!Number.isFinite(x)) return "x ?"; const y = g.f(x); if (!Number.isFinite(y)) return "∅";
    const q = Q.parse(s.trim()); if (q) { try { const ex = evalRad(substIndex(g.node, "x", q), { angle: "rad" }); if (ex) { const t = quadText(ex); if (t.length > 14) return approx(y); return /√/.test(t) || /\//.test(t) ? `${t} ≈ ${fmtNum(y)}` : t; } } catch { /* approx */ } }
    return approx(y);
  }
  function renderPts() {
    ptsBox.replaceChildren(); if (!cur.length) return;
    const cells: HTMLElement[][] = []; const head = h("tr", {}, h("th", { scope: "col" }, "Point"), h("th", { scope: "col" }, "x"), cur.map(g => h("th", { scope: "col" }, h("i", { class: "dot", style: `background:${g.color}` }), `${g.name}(x)`)), h("th", { scope: "col" }, h("span", { class: "sr" }, "Supprimer")));
    const body = h("tbody", {}); const fill = (i: number) => cur.forEach((g, k) => { { const tx = image(g, pts[i].x); cells[i][k].textContent = tx; cells[i][k].title = tx === "∅" ? `${pts[i].x} n'appartient pas au domaine de définition de ${g.name}` : ""; cells[i][k].classList.toggle("void", tx === "∅"); } });
    pts.forEach((p, i) => { cells[i] = cur.map(() => h("td", { class: "img" }));
      const nm = h("input", { type: "text", class: "pt-name", value: p.name, maxlength: 6, "aria-label": `Nom du point ${i + 1}`, spellcheck: false }) as HTMLInputElement; nm.addEventListener("input", () => { p.name = nm.value.trim() || `a${i + 1}`; });
      const xi = h("input", { type: "text", class: "pt-x", value: p.x, inputmode: "decimal", placeholder: "valeur de x", "aria-label": `x du point ${p.name}`, autocomplete: "off" }) as HTMLInputElement; xi.addEventListener("input", () => { p.x = xi.value; fill(i); });
      const rm = h("button", { type: "button", class: "btn sm quiet rm", "aria-label": `Supprimer le point ${p.name}`, onclick: () => { pts.splice(i, 1); renderPts(); } }, "×");
      const tr = h("tr", {}, h("td", {}, nm), h("td", {}, xi), cells[i], h("td", {}, rm)); body.append(tr); fill(i); });
    const addP = h("button", { type: "button", class: "btn quiet add-pt", onclick: () => { pts.push({ name: nextPt(), x: "", n: ptCount++ }); renderPts(); (ptsBox.querySelectorAll<HTMLInputElement>("input.pt-x")[pts.length - 1])?.focus(); } }, "+ Ajouter un point");
    ptsBox.append(h("h3", { class: "pts-h" }, "Points et images"), h("p", { class: "small" }, "Cliquez sur le graphique pour ajouter une valeur de x, ou saisissez-la : l'image par chaque fonction est calculée (rien n'est tracé). Le symbole ∅ signifie que x n'est pas dans le domaine de définition."),
      h("div", { class: "tbl" }, h("table", { class: "pts" }, h("thead", {}, head), body)), addP);
  }
  let lastText = "";
  function calc() {
    const res = guard(() => { const d = read(); return ok(d.fs.flatMap(g => [R(`${g.name}(x)`, g.txt), domainRow(g.f, g.name)]), ["Les tracés et les zéros sont des valeurs numériques approchées.", ...d.warn], { data: d }); });
    plot?.destroy(); plot = null; info.replaceChildren(); legend.replaceChildren(); renderResult(out, res);
    if (res.status !== "success") { lastText = ""; return; }
    const { fs, xmin, xmax } = (res as any).data as ReturnType<typeof read>; lastText = fs.map(g => `${g.name}(x) = ${g.txt}`).join("\n");
    const [ymin, ymax] = autoYRange(fs.map(g => g.f), xmin, xmax);
    cur = fs; const wd = xmax - xmin, lo = xmin - wd, hi = xmax + wd; marks = [];
    for (const g of fs) { for (const x of findRoots(g.f, lo, hi)) marks.push({ x, y: 0 }); const y0 = g.f(0); if (Number.isFinite(y0) && 0 >= lo && 0 <= hi) marks.push({ x: 0, y: y0 }); }
    for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) for (const x of findRoots(z => fs[i].f(z) - fs[j].f(z), lo, hi)) marks.push({ x, y: fs[i].f(x) });
    marks = marks.filter((m, i) => marks.findIndex(o => Math.abs(o.x - m.x) < wd * 1e-6 && Math.abs(o.y - m.y) < Math.abs(ymax - ymin) * 1e-6) === i);
    const P = (x: number, y: number) => `(${fmtNum(x)} ; ${fmtNum(y)})`;
    const update = () => { const v = plot!.getView(); const tr: string[][] = [];
      for (const g of fs) { const z = findRoots(g.f, v.xmin, v.xmax), y0 = g.f(0), inY = v.xmin <= 0 && v.xmax >= 0 && Number.isFinite(y0);
        tr.push([g.name, "avec l'axe des abscisses (y = 0)", z.length ? z.map(x => P(x, 0)).join("   ") : "aucun point dans la fenêtre"]); tr.push([g.name, "avec l'axe des ordonnées (x = 0)", inY ? P(0, y0) : "aucun point dans la fenêtre"]); }
      for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) { const z = findRoots(x => fs[i].f(x) - fs[j].f(x), v.xmin, v.xmax); tr.push([`${fs[i].name} et ${fs[j].name}`, "intersection des deux courbes", z.length ? z.map(x => P(x, fs[i].f(x))).join("   ") : "aucune dans la fenêtre"]); }
      info.replaceChildren(table(["Courbe", "Croisement", "Points (valeurs approchées)"], tr)); };
    const step = () => { const k = Math.max(0, Math.min(6, Math.ceil(-Math.log10((plot ? plot.getView().xmax - plot.getView().xmin : wd) / 200)))); return 10 ** k; };
    plot = createPlot({ view: { xmin, xmax, ymin, ymax }, onClick: x => { const s = step(); pts.push({ name: nextPt(), x: String(Math.round(x * s) / s), n: ptCount++ }); renderPts(); },
      layers: () => [...fs.map(g => ({ k: "fn" as const, f: g.f, color: g.color, name: g.name })), ...marks.map(m => ({ k: "pt" as const, x: m.x, y: m.y, color: "#6b6b6b", hollow: true }))],
      onView: () => { clearTimeout((update as any).t); (update as any).t = setTimeout(() => plot && update(), 250); } });
    fs.forEach(g => legend.append(h("span", { class: "lg" }, h("i", { style: `background:${g.color}` }), g.name)));
    renderPts();
    out.append(plot.el, legend, ptsBox, info);
  }
  const add = h("button", { type: "button", class: "btn quiet add-fn", onclick: () => { addRow("", true); } }, "+ Ajouter une fonction") as HTMLButtonElement;
  const reset = () => { pts.length = 0; ptCount = 0; rows.splice(0).forEach(r => r.el.remove()); addRow(DEFAULT); win.set("xmin", "-4"); win.set("xmax", "4"); calc(); };
  const bar = h("div", { class: "row-actions" }, h("button", { class: "btn primary", type: "button", onclick: calc }, "Tracer"), h("button", { class: "btn quiet", type: "button", onclick: reset }, "Réinitialiser"),
    h("button", { class: "btn quiet", type: "button", onclick: () => { if (!lastText) { msg.textContent = "Rien à copier."; return; } copyText(lastText, msg, "Fonctions copiées"); } }, "Copier les fonctions"), msg);
  root.append(h("p", { class: "small" }, "Ajoutez autant de fonctions que nécessaire avec « + » ; renommez-les librement (f, g, h…). Le graphique se met à jour pendant la frappe."), list, add, win.el, bar, out);
  addRow(DEFAULT); calc();
}
