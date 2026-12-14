// Markdown + LaTeX → readable plain text with Unicode maths (search index, snippets, "Copier : texte simple").
// Pure function, no dependency. Phase 2 copies this file to src/lib/plain.js unchanged.
const SYM = {
  infty: "∞", leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", ne: "≠", in: "∈", notin: "∉", ni: "∋",
  subset: "⊂", subseteq: "⊆", supset: "⊃", cup: "∪", cap: "∩", bigcup: "∪", bigcap: "∩", setminus: "∖",
  forall: "∀", exists: "∃", nexists: "∄", Rightarrow: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔", iff: "⇔", implies: "⇒",
  to: "→", rightarrow: "→", longrightarrow: "→", leftarrow: "←", mapsto: "↦", longmapsto: "↦",
  times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", approx: "≈", equiv: "≡", sim: "∼", simeq: "≃", cong: "≅",
  int: "∫", iint: "∬", sum: "∑", prod: "∏", circ: "∘", emptyset: "∅", varnothing: "∅", partial: "∂", nabla: "∇",
  perp: "⊥", parallel: "∥", angle: "∠", wedge: "∧", vee: "∨", neg: "¬", lnot: "¬", star: "⋆", ast: "∗",
  ldots: "…", cdots: "⋯", dots: "…", vdots: "⋮", prime: "′", mid: "|", vert: "|", lVert: "‖", rVert: "‖", Vert: "‖",
  langle: "⟨", rangle: "⟩", lfloor: "⌊", rfloor: "⌋", lbrace: "{", rbrace: "}", backslash: "∖", oplus: "⊕", otimes: "⊗",
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", vartheta: "θ",
  iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ",
  phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω", Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π",
  Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
};
const BB = { R: "ℝ", N: "ℕ", Z: "ℤ", Q: "ℚ", C: "ℂ", K: "𝕂", D: "𝔻", P: "ℙ", U: "𝕌" };
const FUN = new Set(["ln", "log", "exp", "lim", "sin", "cos", "tan", "cot", "arctan", "arcsin", "arccos", "sh", "ch", "th", "sinh", "cosh", "tanh",
  "arg", "det", "max", "min", "sup", "inf", "gcd", "deg", "dim", "ker", "Im", "Re", "card", "pgcd", "ppcm", "mod", "bmod", "pmod", "limsup", "liminf"]);
const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "+": "⁺", "-": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", i: "ⁱ", "*": "*", "′": "′" };
const SUB = { 0: "₀", 1: "₁", 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇", 8: "₈", 9: "₉", "+": "₊", "-": "₋", "=": "₌", "(": "₍", ")": "₎",
  a: "ₐ", e: "ₑ", o: "ₒ", x: "ₓ", h: "ₕ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", p: "ₚ", s: "ₛ", t: "ₜ", i: "ᵢ", j: "ⱼ", r: "ᵣ", u: "ᵤ", v: "ᵥ" };
const script = (s, map, mark) => { const t = s.trim(); if (t && [...t].every(c => map[c])) return [...t].map(c => map[c]).join(""); return t.length === 1 ? mark + t : `${mark}(${t})`; };
// subscripts that Unicode cannot write: an index condition (n∈ℕ, x→1⁺, k≥0) goes in brackets after a space; one letter is written plainly (D_f → Df)
const COND = /\\(?:in|notin|geq?|leq?|neq?|to|rightarrow|longrightarrow|mapsto)(?![a-zA-Z])|[<>≤≥∈→]/;
function sub(s) {
  const t = s.trim();
  if (t && [...t].every(c => SUB[c])) return [...t].map(c => SUB[c]).join("");
  if (COND.test(t)) return ` (${t}) `;
  return [...t].length === 1 ? t : `[${t}]`;
}
const OPS = { int: "∫", sum: "∑", prod: "∏", bigcup: "∪", bigcap: "∩" };
const G = "([^{}]*)";   // innermost brace group
const atom = a => /^(\\[a-zA-Z]+|[\w.]+|[^\x00-\x7F])$/.test(a);
const par = a => (atom(a.trim()) ? a.trim() : `(${a.trim()})`);

function tex(t) {
  let s = t.replace(/\\\\(\[[^\]]*\])?/g, " ; ");   // line break of an array or cases
  s = s.replace(/\\(?:left|right|big|Big|bigg|Bigg)(?=[^a-zA-Z])\.?/g, "").replace(/\\(?:displaystyle|textstyle|limits|nolimits)\b/g, "")
    .replace(/\\(?:,|;|:|!|quad|qquad)/g, " ").replace(/\\ /g, " ").replace(/~/g, " ")
    .replace(/\\\{/g, "⦃").replace(/\\\}/g, "⦄").replace(/\\\|/g, "‖").replace(/\\%/g, "%").replace(/\\&/g, "&").replace(/\\#/g, "#").replace(/\\_/g, "_");
  s = s.replace(/\\mathbb\s*\{\s*([A-Z])\s*\}/g, (_, c) => BB[c] ?? c).replace(/\\mathbb\s*([A-Z])/g, (_, c) => BB[c] ?? c);   // braces only in pairs
  // protect literal braces produced above by turning them into look-alike brackets
  s = s.replace(/\\(?:lbrace)/g, "⦃").replace(/\\(?:rbrace)/g, "⦄");
  for (let k = 0; k < 8; k++) {
    const before = s;
    s = s.replace(new RegExp(`\\\\[dt]?frac\\s*\\{${G}\\}\\s*\\{${G}\\}`, "g"), (_, a, b) => `${par(a)}/${par(b)}`)
      .replace(/\\[dt]?frac\s*(\w)\s*(\w)/g, "$1/$2")
      .replace(new RegExp(`\\\\binom\\s*\\{${G}\\}\\s*\\{${G}\\}`, "g"), "C($1, $2)")
      .replace(new RegExp(`\\\\sqrt\\s*\\[${"([^\\]]*)"}\\]\\s*\\{${G}\\}`, "g"), (_, n, a) => `${script(n, SUP, "^")}√(${a.trim()})`)
      .replace(new RegExp(`\\\\sqrt\\s*\\{${G}\\}`, "g"), (_, a) => (a.trim().length > 1 ? `√(${a.trim()})` : `√${a.trim()}`))
      .replace(/\\sqrt\s*(\w)/g, "√$1")
      .replace(new RegExp(`\\\\(?:overrightarrow|vec)\\s*\\{${G}\\}`, "g"), (_, a) => `${a.trim()}⃗`).replace(/\\vec\s*(\w)/g, "$1⃗")
      .replace(new RegExp(`\\\\(?:overline|bar)\\s*\\{${G}\\}`, "g"), (_, a) => `${a.trim()}̅`).replace(/\\bar\s*(\w)/g, "$1̅")
      .replace(new RegExp(`\\\\(?:widehat|hat)\\s*\\{${G}\\}`, "g"), (_, a) => `${a.trim()}̂`)
      .replace(new RegExp(`\\\\(?:text|textbf|textit|mathrm|mathbf|mathit|mathcal|mathscr|mathsf|operatorname|boldsymbol|textrm|mbox|underline|overbrace|underbrace|substack)\\s*\\*?\\{${G}\\}`, "g"), "$1")
      .replace(new RegExp(`\\\\(int|sum|prod|bigcup|bigcap)\\s*_\\s*(?:\\{${G}\\}|(\\\\[a-zA-Z]+|\\w))\\s*\\^\\s*(?:\\{${G}\\}|(\\\\[a-zA-Z]+|\\w))`, "g"), (m, op, a, a1, b, c) => {
        const sym = x => x.trim().replace(/\\([a-zA-Z]+)/g, (_, w) => SYM[w] ?? w);
        const lo = sym(a ?? a1), hi = sym(b ?? c);
        return [...lo].every(x => SUB[x]) && [...hi].every(x => SUP[x]) ? m : `${OPS[op]}(${lo} → ${hi}) `; })
      .replace(new RegExp(`\\^\\s*\\{${G}\\}`, "g"), (_, a) => script(a, SUP, "^"))
      .replace(new RegExp(`_\\s*\\{${G}\\}`, "g"), (_, a) => sub(a));
    if (s === before) break;
  }
  s = s.replace(/\^\s*(\\?\w|[*′+-])/g, (_, a) => (a.startsWith("\\") ? "^" + a : script(a, SUP, "^"))).replace(/_\s*\\([a-zA-Z]+)/g, (_, w) => SYM[w] ?? w).replace(/_\s*(\w|[+\-*])/g, (_, a) => sub(a));
  s = s.replace(/\\begin\{[a-z*]+\}(\{[^}]*\})?|\\end\{[a-z*]+\}/g, " ").replace(/\\\\/g, " ; ").replace(/&/g, " ").replace(/\\hline/g, " ");
  s = s.replace(/\\([a-zA-Z]+)/g, (m, w) => (SYM[w] ?? (FUN.has(w) ? ` ${w} ` : " ")));
  return s.replace(/[{}]/g, "").replace(/⦃/g, "{").replace(/⦄/g, "}").replace(/\s+/g, " ").replace(/\s*([,;)])/g, "$1").replace(/\(\s+/g, "(").replace(/ ([_^])/g, "$1").replace(/\\/g, "").replace(/\s+\)/g, ")").replace(/\s{2,}/g, " ").trim();
}

/** Sub-question markers: a) b) c), -a-, (i) (ii). SUBQ_MID finds one that follows the end of a sentence on the same line. Shared with render.mjs. */
export const SUBQ = String.raw`(?:[a-h]\)|-\s?[a-h]\s?-|\((?:i|ii|iii|iv|v|vi|vii|viii)\))`;
export const SUBQ_START = new RegExp(String.raw`^${SUBQ}\s`);
export const SUBQ_MID = new RegExp(String.raw`(?<!^[ \t]*\d+)([.?!])[ \t]+(?=(?:[b-h]\)|-\s?[b-h]\s?-|\((?:ii|iii|iv|v|vi|vii|viii)\))\s)`, "gm");

/** Markdown + $…$ LaTeX → one line of readable text (paragraph breaks become " · " when `oneLine`, newlines otherwise). */
export function toPlain(md, oneLine = true) {
  const MATH = /\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$])+?)\$/g;
  let s = md.replace(MATH, (_, a, b) => ` ${tex(a ?? b)} `);
  s = s.replace(/\*\*|__|`|^#+\s*|^>\s*/gm, "").replace(/(^|\s)\*(\S)/g, "$1$2").replace(/(\S)\*(\s|$)/g, "$1$2").replace(/\\\$/g, "$").replace(/\\[a-zA-Z]+/g, " ")
    .replace(/^\s*\|?[-: |]+\|\s*$/gm, "").replace(/\|/g, " ");
  s = s.replace(/([A-Za-z)])_\{?([A-Za-z0-9\u03b1-\u03c9]{1,3})\}?/g, (_, a, b) => a + sub(b));   // C_f written outside $…$
  s = s.replace(/\s+([.,])(?=\s|$)/g, "$1").replace(/\\/g, "");
  s = s.replace(SUBQ_MID, "$1\n");
  const paras = s.split(/\n\s*\n|\n(?=\s*(?:\d+[.)]|[a-z][.)]|-|\((?:i|ii|iii|iv|v|vi|vii|viii)\))\s)/).map(p => p.replace(/\s+/g, " ").trim().replace(/^[-•] /, "")).filter(Boolean);
  const merged = [];   // a bare list marker ("1.", "2)") joins the paragraph that follows it
  for (const p of paras) { const last = merged[merged.length - 1]; if (last !== undefined && /^(\d+|[a-z]|[IVX]+)[.)]$/.test(last)) merged[merged.length - 1] = `${last} ${p}`; else merged.push(p); }
  return oneLine ? merged.join(" · ") : merged.map(p => (SUBQ_START.test(p) ? "   " + p : p)).join("\n");
}

/** Search normalisation, length-preserving (index i of the result = index i of the input): lower case, no accents, sub/superscripts → base characters. */
const BACK = {}; for (const [k, v] of Object.entries(SUP)) BACK[v] = k; for (const [k, v] of Object.entries(SUB)) BACK[v] = k;
export function fold(s) {
  let out = "";
  for (const ch of s) {
    let c = BACK[ch] ?? ch.normalize("NFD")[0].toLowerCase();
    if (c.length !== ch.length) c = ch.length === 2 ? "  " : " ";   // keep alignment for astral characters (𝕂…)
    out += c;
  }
  return out;
}
