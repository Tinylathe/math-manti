import { h, s, formTool, R, ok } from "../kit";
import { parseElements, sunion } from "../../math/discrete";
import { parseMap, analyse, subsetOf, directImage, inverseImage, compose, type Pair, type Analysis } from "../../math/applications";
const set = (xs: string[]) => (xs.length ? `{${xs.join(" ; ")}}` : "∅");
const pairs = (p: Pair[]) => p.map(([x, y]) => `${x} → ${y}`).join(" ; ");
const PRESETS: Record<string, [string, string, string]> = {
  inj: ["1 ; 2 ; 3", "a ; b ; c ; d", "1→a ; 2→b ; 3→d"], surj: ["1 ; 2 ; 3 ; 4", "a ; b ; c", "1→a ; 2→b ; 3→c ; 4→a"],
  bij: ["1 ; 2 ; 3", "a ; b ; c", "1→b ; 2→c ; 3→a"], none: ["1 ; 2 ; 3 ; 4", "a ; b ; c ; d", "1→a ; 2→a ; 3→b ; 4→b"] };
export function mount(root: HTMLElement) {
  let t: ReturnType<typeof formTool>;
  t = formTool(root, { fields: [
    { id: "pre", label: "Exemple de départ", type: "select", options: [["bij", "Bijective"], ["inj", "Injective, non surjective"], ["surj", "Surjective, non injective"], ["none", "Ni injective ni surjective"]], value: "bij" },
    { id: "e", visual: false, label: "Ensemble de départ E", value: PRESETS.bij[0] }, { id: "f", visual: false, label: "Ensemble d'arrivée F", value: PRESETS.bij[1] },
    { id: "m", visual: false, label: "Application f : E → F (couples x → y séparés par « ; »)", value: PRESETS.bij[2] },
    { id: "a", visual: false, label: "Partie A de E (facultatif, pour f(A))", value: "1 ; 2" }, { id: "b", visual: false, label: "Partie B de F (facultatif, pour f⁻¹(B))", value: "a ; b" },
    { id: "g", visual: false, label: "Ensemble G (facultatif, pour g ∘ f)", value: "" }, { id: "mg", visual: false, label: "Application g : F → G (facultatif)", value: "" }],
    run: f => {
      const E = parseElements(f.get("e")), F = parseElements(f.get("f")), a = analyse(E, F, parseMap(f.get("m")));
      const rows = [R("f est une application", "Oui : chaque élément de E a exactement une image dans F.", "info"),
        R("Images", E.map(x => `f(${x}) = ${a.f.get(x)}`).join(" ; "), "info"), R("Antécédents", F.map(y => `${y} : ${set(a.pre.get(y)!)}`).join(" ; "), "info"), R("f(E)", set(a.image))];
      const inj = a.injective ? "Oui : deux éléments distincts de E ont toujours des images distinctes." : `Non : f(${a.collision![0]}) = f(${a.collision![1]}) = ${a.collision![2]} avec ${a.collision![0]} ≠ ${a.collision![1]}.`;
      const sur = a.surjective ? "Oui : tout élément de F a au moins un antécédent (f(E) = F)." : `Non : ${a.missing.join(", ")} n'a${a.missing.length > 1 ? "ont" : ""} aucun antécédent.`;
      rows.push(R("Injective ?", inj, "exact"), R("Surjective ?", sur, "exact"), R("Bijective ?", a.bijective ? "Oui : injective et surjective." : "Non.", "exact"));
      rows.push(R("Cardinaux", `|E| = ${E.length}, |F| = ${F.length}. ${E.length > F.length ? "|E| > |F| : aucune application de E vers F n'est injective." : E.length < F.length ? "|E| < |F| : aucune application de E vers F n'est surjective." : "|E| = |F| : pour une application entre ensembles finis de même cardinal, injective ⇔ surjective ⇔ bijective."}`, "info"));
      if (a.inverse) rows.push(R("Bijection réciproque f⁻¹ : F → E", pairs(a.inverse), "exact"));
      const A = parseElements(f.get("a")), B = parseElements(f.get("b"));
      if (A.length) rows.push(R(`Image directe f(${set(A)})`, set(directImage(a, subsetOf(A, E, "E"))), "exact"));
      if (B.length) rows.push(R(`Image réciproque f⁻¹(${set(B)})`, set(inverseImage(a, subsetOf(B, F, "F"))), "exact"));
      const mg = f.get("mg").trim(); let gdata: Pair[] | null = null;
      if (mg) { const G = parseElements(f.get("g")); const b2 = analyse(F, G, parseMap(mg)); gdata = compose(a, b2);
        rows.push(R("g ∘ f : E → G", pairs(gdata), "exact"));
        const gi = new Set(gdata.map(p => p[1])), ginj = gi.size === E.length, gsur = G.every(y => gi.has(y));
        rows.push(R("g ∘ f injective ?", ginj ? "Oui." : "Non.", "exact"), R("g ∘ f surjective ?", gsur ? "Oui." : "Non.", "exact"),
          R("Rappels", "g ∘ f injective ⇒ f injective ; g ∘ f surjective ⇒ g surjective ; la composée de deux bijections est une bijection de réciproque f⁻¹ ∘ g⁻¹.", "info"));
        if (b2.bijective && a.bijective) rows.push(R("(g ∘ f)⁻¹ = f⁻¹ ∘ g⁻¹", pairs(G.map(z => [z, a.inverse!.find(p => p[0] === b2.inverse!.find(q => q[0] === z)![1])![1]] as Pair)), "exact")); }
      return ok(rows, ["Ensembles finis uniquement. Le cas des fonctions de ℝ dans ℝ se traite avec la calculatrice graphique."], { data: { a } });
    },
    after: (res, out) => diagram((res as any).data.a as Analysis, out, t) });
  const sel = t.form.inputs.pre as HTMLSelectElement;
  sel.addEventListener("change", () => { const p = PRESETS[sel.value]; t.form.set("e", p[0]); t.form.set("f", p[1]); t.form.set("m", p[2]); t.form.set("g", ""); t.form.set("mg", ""); t.calc(); });
}
function diagram(a: Analysis, out: HTMLElement, t: { form: any; calc(): void }) {
  const n = Math.max(a.E.length, a.F.length); if (n > 12) { out.append(h("p", { class: "small" }, "Diagramme non affiché au-delà de 12 éléments.")); return; }
  const GAP = 46, H = n * GAP + 16, XL = 80, XR = 280, pos = (i: number, k: number, len: number) => 8 + GAP * (i + 0.5) + (n - len) * GAP / 2 + (k ? 0 : 0);
  const yE = (i: number) => pos(i, 0, a.E.length), yF = (j: number) => pos(j, 1, a.F.length);
  const svg = s("svg", { viewBox: `0 0 360 ${H}`, class: "ap-svg", role: "group", "aria-label": "Diagramme sagittal de f" });
  svg.append(s("defs", {}, s("marker", { id: "ap-arrow", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" }, s("path", { d: "M0 0L10 5L0 10z", fill: "currentColor" }))));
  svg.append(s("ellipse", { cx: XL, cy: H / 2, rx: 46, ry: H / 2 - 4, class: "ap-set" }), s("ellipse", { cx: XR, cy: H / 2, rx: 46, ry: H / 2 - 4, class: "ap-set" }), s("text", { x: XL, y: 12, class: "ap-cap", text: "E" }), s("text", { x: XR, y: 12, class: "ap-cap", text: "F" }));
  const arrows = new Map<string, SVGElement>(), nodes: [string, number, SVGElement][] = []; let sel: string | null = null;
  a.E.forEach((x, i) => { const y = a.f.get(x)!, j = a.F.indexOf(y); const l = s("line", { x1: XL + 18, y1: yE(i), x2: XR - 20, y2: yF(j), class: "ap-ar", "marker-end": "url(#ap-arrow)" }); arrows.set(x, l); svg.append(l); });
  const node = (lab: string, cx: number, cy: number, side: "E" | "F") => { const g = s("g", { class: "ap-node", tabindex: "0", role: "button", "aria-label": side === "E" ? `Élément ${lab} de E` : `Élément ${lab} de F` }, s("circle", { cx, cy, r: 17 }), s("text", { x: cx, y: cy + 5, text: lab.length > 4 ? lab.slice(0, 4) + "…" : lab })); return g; };
  const paint = () => { arrows.forEach((l, x) => { const y = a.f.get(x)!; const on = sel !== null && (sel === x || sel === "·" + y); l.classList.toggle("on", on); l.classList.toggle("dim", sel !== null && !on); });
    nodes.forEach(([k, , g]) => { const x = k[0] === "E" ? k.slice(1) : null, y = k[0] === "F" ? k.slice(1) : null; const hot = sel !== null && ((x !== null && (sel === x || sel === "·" + a.f.get(x))) || (y !== null && (sel === "·" + y || a.pre.get(y)!.includes(sel)))); g.classList.toggle("on", hot); }); };
  const act = (k: string) => { if (k[0] === "E") { const x = k.slice(1); sel = sel === x ? null : x; paint(); return; }
    const y = k.slice(1); if (sel && !sel.startsWith("·")) { const x = sel, cur = t.form.get("m"); const ps = cur.split(/[;\n]/).map(p => p.trim()).filter(p => p && p.split(/→|->|↦/)[0].trim() !== x); ps.push(`${x}→${y}`); t.form.set("m", ps.join(" ; ")); t.calc(); return; }
    sel = sel === "·" + y ? null : "·" + y; paint(); };
  a.E.forEach((x, i) => { const g = node(x, XL, yE(i), "E"); nodes.push(["E" + x, i, g]); svg.append(g); });
  a.F.forEach((y, j) => { const g = node(y, XR, yF(j), "F"); nodes.push(["F" + y, j, g]); svg.append(g); });
  nodes.forEach(([k, , g]) => { g.addEventListener("click", () => act(k)); g.addEventListener("keydown", (e: Event) => { const ke = e as KeyboardEvent; if (ke.key === "Enter" || ke.key === " ") { ke.preventDefault(); act(k); } }); });
  out.append(h("h3", { class: "vt-h" }, "Diagramme sagittal"), h("p", { class: "small" }, "Cliquez sur un élément pour suivre ses flèches. Pour modifier f : cliquez sur x dans E, puis sur y dans F pour définir f(x) = y."), h("div", { class: "ap-wrap" }, svg));
}
