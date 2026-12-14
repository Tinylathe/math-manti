// Downloadable text files (build time): Markdown + LaTeX, and « Texte à imprimer » = HTML with MathML (no font, no script).
import katex from "katex";
import { marked } from "marked";

const MATH = /\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$])+?)\$/g;
export function mathml(md) {
  const m = [];
  const t = md.replace(MATH, (_, a, b) => { m.push({ tex: a ?? b, display: a !== undefined }); return `@@M${m.length - 1}@@`; });
  return marked.parse(t, { async: false }).replace(/@@M(\d+)@@/g, (_, i) => katex.renderToString(m[+i].tex, { displayMode: m[+i].display, throwOnError: false, output: "mathml", strict: "ignore" }));
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const credit = r => [r.document, r.yearLabel, r.credit, r.translated ? "traduit de l'arabe" : ""].filter(Boolean).join(" · ");
/** items: [{ r, chapter, level }] already ordered. */
export function mdDoc(items, title) {
  return `# ${title}\n\n` + items.map(({ r, chapter, level }) => `## ${r.id} · ${chapter} · ${level}\n\n${r.text.trim()}\n\n_${credit(r)}_\n`).join("\n---\n\n");
}
const CSS = "body{font:16px/1.55 Georgia,'Times New Roman',serif;max-width:46em;margin:2em auto;padding:0 1em;color:#111}h1{font-size:1.6em}h2{font:600 .95em system-ui,sans-serif;margin:2em 0 .4em;padding-top:1em;border-top:1px solid #bbb}.src{font:.8em system-ui,sans-serif;color:#555}article{break-inside:avoid-page}math{font-size:1.08em}ol ol,ul ol{list-style-type:lower-alpha}@media print{body{margin:0}}";
export function htmlDoc(items, title) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${CSS}</style></head><body><h1>${esc(title)}</h1>\n`
    + items.map(({ r, chapter, level }) => `<article id="${esc(r.id)}"><h2>${esc(r.id)} · ${esc(chapter)} · ${esc(level)}</h2>${mathml(r.text)}<p class="src">${esc(credit(r))}</p></article>`).join("\n") + "\n</body></html>\n";
}
