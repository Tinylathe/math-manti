import { h, formTool, R, ok, invalidErr } from "../kit";
import { calculate } from "../../math/calc";
import { parse, toTextFull } from "../../math/expr";
export function mount(root: HTMLElement) {
  let ans: string | undefined;
  const hist = h("ol", { class: "hist", "aria-label": "Historique de la session" });
  const box = h("details", { class: "hist-box", hidden: true }, h("summary", {}, "Historique (cette page seulement, rien n'est conservé)"), hist);
  formTool(root, { expr: ["e"], fields: [
    { id: "e", sigma: true, label: "Expression (√, puissances, !, sin cos tan, ln, log, exp, π, e, Σ somme ; « Rép » = résultat précédent)", value: "", placeholder: "sqrt(12)+2*sqrt(3)" },
    { id: "angle", label: "Angles", type: "select", options: [["rad", "Radians"], ["deg", "Degrés"]], width: "150px" },
    { id: "dig", label: "Chiffres significatifs", type: "number", value: "10", min: 2, max: 15, step: 1, width: "150px" },
    { id: "cx", label: "Mode complexe (i)", type: "checkbox" }],
    run: f => {
      const src = f.get("e").trim(); if (!src) throw invalidErr("Saisissez une expression.");
      const o = calculate(src, { angle: f.get("angle") as "rad" | "deg", digits: Number(f.get("dig")) || 10, complex: f.bool("cx"), ans });
      const rows = []; try { rows.push(R("Lu comme", toTextFull(parse(src.replace(/\b(Ans|Rép)\b/g, "Ans"))), "info")); } catch { /* shown by calculate */ }
      if (o.exact !== undefined && o.exact !== "") rows.push(R("Valeur exacte", o.exact, "exact", o.exactTex));
      if (o.approx !== undefined) rows.push(R(o.mode === "exact" ? "Valeur approchée" : "Résultat", o.approx, "approx"));
      ans = o.prevText; hist.prepend(h("li", {}, h("code", { text: src }), " = ", o.exact || o.approx || ""));
      box.hidden = false; return ok(rows, o.note ? [o.note] : [], { copy: `${src} = ${o.exact || o.approx}` });
    } });
  root.append(box);
}
