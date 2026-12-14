// Markdown + KaTeX → HTML (used at build time by Astro and by scripts/render_md.mjs).
import katex from "katex";
import { marked } from "marked";
import { SUBQ, SUBQ_MID } from "./plain.js";

const MATH = /\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$])+?)\$/g;

const LINE = new RegExp(String.raw`^(\s{0,3})(${SUBQ}\s.*)$`);
const BULLET = new RegExp(String.raw`^\s{0,3}[-*+]\s+(${SUBQ}\s.*)$`), BARE_NUM = /^\s{0,3}\d+[.)]\s*$/;
/** Markdown with maths already masked: a sub-question that follows a sentence on the same line goes to a new line,
 *  and every line that starts with a), -a-, (i)… becomes a block (<span class="sq">), indented by the CSS. */
export function subq(md) {
  const lines = md.replace(SUBQ_MID, "$1\n").split("\n").map(l => l.replace(BULLET, " $1"));   // "- a) …" bullets become plain sub-questions
  const out = [];
  for (const l of lines) {
    const prev = out[out.length - 1];
    if (prev !== undefined && BARE_NUM.test(prev) && LINE.test(l)) { out[out.length - 1] = `${prev.trimEnd()} ${l.trim()}`; continue; }   // "1." alone + "a) …" → "1. a) …"
    out.push(l);
  }
  return out.map(l => { const m = l.match(LINE); return m ? `${m[1]}<span class="sq">${m[2]}</span>` : l; }).join("\n");
}
/** List items that start with a marker: no bullet, no extra indent for their own sub-questions. */
const ITEM = new RegExp(String.raw`<li>(?=(?:<p>)?(?:<span class="sq">)?${SUBQ}\s)`, "g");
export const markSubqItems = html => html.replace(ITEM, '<li class="sqs">');

export function renderMdMath(md) {
  const math = [];
  const text = md.replace(MATH, (_, disp, inl) => {
    math.push({ tex: disp ?? inl, display: disp !== undefined });
    return `@@M${math.length - 1}@@`;
  });
  let html = markSubqItems(marked.parse(subq(text), { async: false, breaks: false }));
  html = html.replace(/@@M(\d+)@@/g, (_, i) => {
    const m = math[+i];
    return katex.renderToString(m.tex, { displayMode: m.display, throwOnError: false, output: "html", strict: "ignore" });
  });
  return html.replace(/\[\?\]/g, '<mark class="doubt" title="Lecture incertaine de l\'original">[?]</mark>');
}

export function mathErrors(md) {
  const errs = [];
  md.replace(MATH, (_, disp, inl) => {
    try { katex.renderToString(disp ?? inl, { throwOnError: true, strict: "ignore" }); }
    catch (e) { errs.push(String(e.message).slice(0, 160)); }
    return "";
  });
  return errs;
}
