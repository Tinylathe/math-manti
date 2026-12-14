// Shared UI helpers for the tools (DOM only, no framework).
import type { Res } from "../math/result";
import { guard, MSG } from "../math/result";
import { copyText } from "../../scripts/copy";
import { exprWarnings } from "../math/expr";
import { attachVisual, type Visual } from "./mathfield";

export type Child = Node | string | null | undefined | false;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, any> = {}, ...kids: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (v === undefined || v === null || v === false) continue; if (k === "class") el.className = v; else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v); else if (k === "text") el.textContent = v; else el.setAttribute(k, v === true ? "" : String(v)); }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) el.append(c as any);
  return el;
}
export const svgNS = "http://www.w3.org/2000/svg";
export function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, any> = {}, ...kids: (Child | Child[])[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS(svgNS, tag);
  for (const [k, v] of Object.entries(attrs)) { if (v === undefined || v === null || v === false) continue; if (k === "text") el.textContent = v; else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v); else el.setAttribute(k, String(v)); }
  for (const c of kids.flat()) if (c) el.append(c as any);
  return el;
}
let uid = 0; export const nextId = (p = "f") => `${p}${++uid}`;

// -------- math keyboard (symbol palette that inserts text at the caret of the focused field) --------
const PAD: [string, [string, string][]][] = [
  ["Fonctions", [["√", "sqrt("], ["racine n", "root(;)"], ["|x|", "abs("], ["exp", "exp("], ["ln", "ln("], ["log", "log("], ["sin", "sin("], ["cos", "cos("], ["tan", "tan("], ["arcsin", "arcsin("], ["arccos", "arccos("], ["arctan", "arctan("], ["n!", "!"], ["xⁿ", "^"], ["x²", "^2"], ["Σ", "sum(k^2; k; 1; 10)"], ["Π", "prod(k; k; 1; 5)"], ["π", "π"], ["e", "e"], ["i", "i"], ["conj", "conj("]]],
  ["Opérateurs", [["+", "+"], ["−", "-"], ["×", "×"], ["÷", "/"], ["(", "("], [")", ")"], [";", ";"], ["=", "="], ["|", "|"], [".", "."], ["E", "E"]]],
  ["Logique", [["¬", "¬"], ["∧", "∧"], ["∨", "∨"], ["⊕", "⊕"], ["⇒", "⇒"], ["⇔", "⇔"], ["∪", "∪"], ["∩", "∩"], ["∖", "∖"], ["△", "△"], ["∅", "∅"], ["ᶜ", "'"], ["∞", "∞"]]],
];
let pad: HTMLElement | null = null, padTarget: HTMLInputElement | HTMLTextAreaElement | null = null;
function insertAtCaret(el: HTMLInputElement | HTMLTextAreaElement, text: string) {
  const a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? a; el.setRangeText(text, a, b, "end");
  const back = text.endsWith("(;)") ? 2 : 0; if (back) el.setSelectionRange(el.selectionStart! - back, el.selectionStart! - back);
  el.dispatchEvent(new Event("input", { bubbles: true })); el.focus();
}
function openPad(target: HTMLInputElement | HTMLTextAreaElement, anchor: HTMLElement) {
  padTarget = target;
  if (!pad) {
    pad = h("div", { class: "mathpad", role: "group", "aria-label": "Clavier mathématique" });
    for (const [title, keys] of PAD) {
      pad.append(h("div", { class: "mp-sec" }, h("span", { class: "mp-h", text: title }), keys.map(([label, ins]) => h("button", { type: "button", class: "mp-k", "aria-label": `Insérer ${label}`, onmousedown: (e: Event) => e.preventDefault(), onclick: () => { if (padTarget) insertAtCaret(padTarget, ins); } }, label))));
    }
    pad.append(h("div", { class: "mp-sec" }, h("button", { type: "button", class: "mp-k wide", onmousedown: (e: Event) => e.preventDefault(), onclick: () => { if (padTarget) { const a = padTarget.selectionStart ?? 0; if (a > 0) { padTarget.setRangeText("", a - 1, a, "end"); padTarget.dispatchEvent(new Event("input", { bubbles: true })); } padTarget.focus(); } } }, "⌫ Effacer"),
      h("button", { type: "button", class: "mp-k wide", onclick: () => pad?.remove() }, "Fermer")));
  }
  anchor.closest(".fld")?.append(pad);
}
// -------- fields --------
export interface FieldSpec { id: string; label: string; type?: "text" | "math" | "number" | "select" | "checkbox" | "textarea" | "radio"; value?: string | boolean; placeholder?: string; options?: [string, string][]; hint?: string; rows?: number; min?: number; max?: number; step?: number; width?: string; pad?: boolean; visual?: "expr" | "logic" | "sets" | false; sigma?: boolean }
export interface Form { el: HTMLElement; get(id: string): string; bool(id: string): boolean; set(id: string, v: string | boolean): void; inputs: Record<string, HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> }
export function buildForm(specs: FieldSpec[], onChange: () => void, onEnter: () => void): Form {
  const inputs: Form["inputs"] = {}; const visuals: Record<string, Visual> = {}; const el = h("div", { class: "tf" });
  for (const f of specs) {
    const id = nextId("in"); let input: any; const t = f.type ?? "text";
    if (t === "select") input = h("select", { id, name: f.id }, (f.options ?? []).map(([v, l]) => h("option", { value: v }, l)));
    else if (t === "textarea") input = h("textarea", { id, name: f.id, rows: f.rows ?? 4, spellcheck: "false", autocomplete: "off", placeholder: f.placeholder });
    else if (t === "checkbox") input = h("input", { id, name: f.id, type: "checkbox" });
    else if (t === "number") input = h("input", { id, name: f.id, type: "number", inputmode: "decimal", min: f.min, max: f.max, step: f.step ?? "any", placeholder: f.placeholder });
    else input = h("input", { id, name: f.id, type: "text", inputmode: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", placeholder: f.placeholder });
    if (t === "checkbox") input.checked = !!f.value; else if (f.value !== undefined) input.value = String(f.value);
    input.addEventListener(t === "select" || t === "checkbox" ? "change" : "input", onChange);
    if (t === "text" || t === "math" || t === "number") input.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); onEnter(); } });
    inputs[f.id] = input;
    const wantsPad = (t === "text" || t === "math" || t === "textarea") && f.pad !== false;
    const label = h("label", { for: id }, f.label);
    const row = t === "checkbox" ? h("div", { class: "fld chk", style: f.width ? `flex:0 0 ${f.width}` : undefined }, h("label", { class: "ck" }, input, " ", f.label))
      : h("div", { class: "fld", style: f.width ? `flex:1 1 ${f.width}` : undefined }, label, h("div", { class: "fr" }, input, wantsPad && h("button", { type: "button", class: "btn sm quiet kbd", "aria-label": `Clavier mathématique pour « ${f.label} »`, onclick: () => (pad && pad.parentElement && padTarget === input ? pad.remove() : openPad(input, row)) }, "⌨")), f.hint && h("span", { class: "small", text: f.hint }));
    const vis = f.visual === false ? null : f.visual ?? (wantsPad && t !== "textarea" ? "expr" : null);
    if (vis && t !== "textarea") { const kb = row.querySelector("button.kbd") as HTMLElement | null; visuals[f.id] = attachVisual(input, vis, row, f.label, onEnter, kb, { sigma: f.sigma }); }
    el.append(row);
  }
  return { el, inputs, get: id => (inputs[id] as any).value as string, bool: id => (inputs[id] as HTMLInputElement).checked, set: (id, v) => { const i = inputs[id] as any; if (typeof v === "boolean") i.checked = v; else { i.value = v; visuals[id]?.set(v); } } };
}
// -------- KaTeX (lazy) --------
let katexP: Promise<any> | null = null;
export const loadKatex = () => (katexP ??= import("katex").then(m => m.default ?? m));
export async function tex(el: HTMLElement, latex: string, display = false) { try { const k = await loadKatex(); k.render(latex, el, { throwOnError: false, displayMode: display, output: "html", trust: false, strict: "ignore" }); } catch { el.textContent = latex; } }
// -------- results --------
export function renderResult(box: HTMLElement, res: Res | null) {
  box.replaceChildren(); if (!res) return;
  if (res.status !== "success") {
    box.append(h("p", { class: `res-msg st-${res.status}`, role: "alert" }, res.message || MSG.invalid));
    if (res.rows.length) box.append(rowsDl(res.rows)); return;
  }
  if (res.message) box.append(h("p", { class: "res-msg ok" }, res.message));
  const dl = rowsDl(res.rows); if (dl.querySelector(".has-tx")) { const lin = h("button", { type: "button", class: "btn sm quiet lin-toggle", "aria-pressed": "false", onclick: () => { const on = box.classList.toggle("lin"); lin.setAttribute("aria-pressed", String(on)); lin.textContent = on ? "Afficher en écriture mathématique" : "Afficher en écriture linéaire (texte)"; } }, "Afficher en écriture linéaire (texte)"); box.classList.remove("lin"); box.append(lin); }
  box.append(dl); for (const w of res.warnings) box.append(h("p", { class: "res-warn" }, "⚠ " + w));
}
function rowsDl(rows: Res["rows"]) {
  const dl = h("dl", { class: "res" });
  for (const r of rows) { const dd = h("dd", {}); const latex = r.tex ?? (r.kind === "info" || /[A-Za-zÀ-ÿ]{4,}/.test(r.value) ? null : humanTex(r.value));
    if (latex) { const sp = h("span", { class: "tx", "aria-hidden": "true" }); dd.append(sp); tex(sp, latex, /\\frac|\\sum|\\prod|\\sqrt\[/.test(latex)); dd.append(h("span", { class: "sr", text: r.value }), h("span", { class: "lin", text: r.value })); dd.classList.add("has-tx"); } else dd.append(r.value);
    if (r.kind === "approx") dd.append(h("span", { class: "tag ap" }, "valeur approchée")); else if (r.kind === "exact") dd.append(h("span", { class: "tag ex" }, "exact")); else if (r.kind === "info") dd.classList.add("info");
    dl.append(h("dt", { text: r.label }), dd); }
  return dl;
}
export const resultText = (res: Res | null) => !res ? "" : res.status !== "success" ? (res.message || MSG.invalid) : res.copy ?? res.rows.map(r => `${r.label} : ${r.value}`).join("\n");

const texEsc = (s: string) => s.replace(/[\\{}$&#%_^~]/g, m => (m === "\\" ? "\\textbackslash{}" : m === "^" || m === "~" ? `\\text${m === "^" ? "asciicircum" : "asciitilde"}{}` : "\\" + m));
export const resultLatex = (res: Res | null) => !res || res.status !== "success" ? "" : res.rows.map(r => `\\text{${texEsc(r.label)} : }\\quad ${r.tex ?? (r.kind === "info" || /[A-Za-zÀ-ÿ]{4,}/.test(r.value) ? null : humanTex(r.value)) ?? `\\text{${texEsc(r.value)}}`}`).join(" \\\\\n");
export interface ToolSpec { fields: FieldSpec[]; expr?: string[]; run: (f: Form) => Res; live?: boolean; calcLabel?: string; extra?: (form: Form, api: { recalc(): void }) => HTMLElement | null; after?: (res: Res, out: HTMLElement) => void }
/** standard "inputs → results" tool */
export function formTool(root: HTMLElement, spec: ToolSpec) {
  let res: Res | null = null; const out = h("div", { class: "out", "aria-live": "polite" }), msg = h("span", { class: "small", role: "status", "aria-live": "polite" });
  let timer = 0;
  const calc = () => { res = guard(() => spec.run(form)); if (res.status === "success" && spec.expr) { const extra = spec.expr.flatMap(id => exprWarnings(form.get(id))); if (extra.length) res = { ...res, warnings: [...new Set([...res.warnings, ...extra])] }; } renderResult(out, res); if (res.status === "success") spec.after?.(res, out); };
  const form = buildForm(spec.fields, () => { if (spec.live) { clearTimeout(timer); timer = window.setTimeout(calc, 180); } }, calc);
  const defaults = Object.fromEntries(spec.fields.map(f => [f.id, f.value ?? (f.type === "checkbox" ? false : "")]));
  const reset = () => { for (const [k, v] of Object.entries(defaults)) form.set(k, v as any); res = null; out.replaceChildren(); };
  const bar = h("div", { class: "row-actions" }, h("button", { class: "btn primary", type: "button", onclick: calc }, spec.calcLabel ?? "Calculer"), h("button", { class: "btn quiet", type: "button", onclick: reset }, "Réinitialiser"),
    h("button", { class: "btn quiet", type: "button", onclick: () => { const t = resultLatex(res); if (!t) { msg.textContent = "Rien à copier."; return; } copyText(t, msg, "LaTeX copié"); } }, "Copier le LaTeX"),
    h("button", { class: "btn quiet", type: "button", onclick: () => { const t = resultText(res); if (!t) { msg.textContent = "Rien à copier."; return; } copyText(t, msg, "Résultat copié"); } }, "Copier le résultat"), msg);
  root.append(form.el, spec.extra?.(form, { recalc: calc }) ?? "", bar, out); if (spec.live) calc();
  return { form, calc, reset };
}
export const num = (v: string) => v;
export function table(head: string[], rows: (string | number)[][], caption?: string) {
  return h("div", { class: "tbl" }, h("table", {}, caption && h("caption", { class: "small", text: caption }), h("thead", {}, h("tr", {}, head.map(x => h("th", { scope: "col", text: x })))), h("tbody", {}, rows.map(r => h("tr", {}, r.map(c => h("td", { text: String(c) })))))));
}
export const R = (label: string, value: string, kind?: "exact" | "approx" | "info", tex?: string) => ({ label, value, kind, tex });
import { ok as okRes, ToolError, invalid as invalidErr } from "../math/result";
export { okRes as ok, ToolError, invalidErr };
import { humanTex } from "../math/humantex";
import { parseIntStrict } from "../math/rational";
export const BI = (f: Form, id: string, what = "entier") => parseIntStrict(f.get(id), what);
export const BIs = (src: string, what = "entier") => { const parts = src.split(/[;,\s]+/).filter(Boolean); if (!parts.length) throw invalidErr("Saisissez au moins un entier."); if (parts.length > 100) throw new ToolError("resource_limit", "Au plus 100 valeurs."); return parts.map(x => parseIntStrict(x, what)); };
// ---- workers (cancellable, time-bounded) ----
export interface Job<T> { promise: Promise<T>; cancel(): void }
export function runWorker<T>(task: string, payload: any, timeoutMs = 20000): Job<T> {
  const w = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" }); let done = false;
  const promise = new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => { if (!done) { done = true; w.terminate(); reject(new ToolError("timeout", "Limite de calcul atteinte.")); } }, timeoutMs);
    w.onmessage = e => { if (done) return; done = true; clearTimeout(t); w.terminate(); e.data.error ? reject(new ToolError(e.data.error.status ?? "invalid_input", e.data.error.message)) : resolve(e.data.result); };
    w.onerror = () => { if (done) return; done = true; clearTimeout(t); w.terminate(); reject(new ToolError("invalid_input", "Expression invalide.")); };
    w.postMessage({ task, payload });
  });
  return { promise, cancel() { if (!done) { done = true; w.terminate(); } } };
}
