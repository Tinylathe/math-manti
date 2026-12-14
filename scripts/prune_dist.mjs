// What the deployed site keeps of the generated images (P4): the French statement scan `ex/ID.webp` for exercises in French, the Arabic original
// `ex/ID-ar.webp` for translated ones, `ex-pdf/ID.jpg` for every exercise of index.json (PDF export and list preview). Everything else in
// ex/ and ex-pdf/ is an orphan (rendered translations, files of hidden exercises) and is removed by pruneDist.
import fs from "node:fs";
import path from "node:path";

export function keepSets(dist) {
  const idx = JSON.parse(fs.readFileSync(path.join(dist, "index.json"), "utf8"));
  const ex = new Set(), pdf = new Set();
  for (const e of idx) { ex.add(e.tr ? `${e.id}-ar.webp` : `${e.id}.webp`); pdf.add(`${e.id}.jpg`); }
  return { ex, pdf };
}
/** Removes the orphan files; returns how many of each. The per-exercise HTML pages (ex/ID/index.html) are directories and stay. */
export function pruneDist(dist) {
  const { ex, pdf } = keepSets(dist); let a = 0, b = 0;
  const exDir = path.join(dist, "ex"), pdfDir = path.join(dist, "ex-pdf");
  if (fs.existsSync(exDir)) for (const f of fs.readdirSync(exDir, { withFileTypes: true })) if (f.isFile() && /\.(webp|jpg|png)$/.test(f.name) && !ex.has(f.name)) { fs.rmSync(path.join(exDir, f.name)); a++; }
  if (fs.existsSync(pdfDir)) for (const f of fs.readdirSync(pdfDir, { withFileTypes: true })) if (f.isFile() && !pdf.has(f.name)) { fs.rmSync(path.join(pdfDir, f.name)); b++; }
  return { ex: a, pdf: b };
}
