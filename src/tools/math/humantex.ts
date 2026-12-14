// Turns the linear text a tool prints (x^2 / 3, sqrt(12), 7π/6 …) into LaTeX for display, when it is clearly a formula.
// Conservative: anything that looks like prose, a list of words or a decimal number stays plain text (returns null).
import { parse, toTex } from "./expr";
const FN = /(arcsin|arccos|arctan|sqrt|cbrt|root|abs|exp|ln|log|sin|cos|tan|fact|conj|sum|prod|pi)/g;
const REL: Record<string, string> = { "=": "=", "≠": "\\neq", "≤": "\\leq", "≥": "\\geq", "<": "<", ">": ">", "<=": "\\leq", ">=": "\\geq" };
export function humanTex(raw: string): string | null {
  const v = raw.trim(); if (!v || v.length > 300 || /\n/.test(v)) return null;
  if (/\d[.,]\d/.test(v)) return null;                                     // decimals: never rewrite as fractions
  if (!/[\^\/√π·*]|\bpi\b|sqrt|sum|prod|Σ|\w\(|=|≠|≤|≥|[a-z]\d|\d[a-z]/.test(v)) return null;   // not obviously a formula
  const letters = v.replace(FN, "").replace(/[Σ∏]/g, "").match(/[A-Za-zΑ-Ωα-ω]+/g) ?? []; if (letters.some(w => w.length > 1)) return null;
  // split at top-level relations and ";" (list separator)
  const parts: string[] = [], seps: string[] = []; let depth = 0, cur = "";
  for (let i = 0; i < v.length; i++) { const c = v[i];
    if (c === "(") depth++; else if (c === ")") depth--;
    if (depth === 0) { const two = v.slice(i, i + 2); if (two === "<=" || two === ">=") { parts.push(cur); seps.push(REL[two]); cur = ""; i++; continue; }
      if (c in REL || c === ";") { parts.push(cur); seps.push(c === ";" ? ";\\;" : REL[c]); cur = ""; continue; } }
    cur += c; }
  parts.push(cur); if (depth !== 0) return null;
  const out: string[] = [];
  for (const p of parts) { const q = p.trim(); if (!q) return null; try { out.push(toTex(parse(q))); } catch { return null; } }
  return out.map((s, i) => s + (i < seps.length ? ` ${seps[i]} ` : "")).join("");
}
