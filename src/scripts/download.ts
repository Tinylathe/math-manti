// Per-exercise downloads: the image file as it is on the site, and a one-page A4 PDF built in the browser (no <canvas>, works from file://).
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Ex } from "../lib/types";
import { A4 } from "../lib/pdfLayout";
import { LEVEL_LABEL } from "../lib/levels";
import { docHasYear } from "../lib/docyear";
import { BASE, OFFLINE, lessonName, type Meta } from "./data";
import { safe, loadJpeg } from "./export";

function save(href: string, name: string) {
  const a = document.createElement("a"); a.href = href; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}
/** Online: the site's own {id}.webp. From file:// browsers ignore the download attribute for sibling files, so the JPEG shipped as a data script is saved instead ({id}.jpg). */
export async function downloadImage(e: Ex) {
  if (!OFFLINE) { const f = e.tr ? `${e.id}-ar.webp` : `${e.id}.webp`; save(`${BASE}ex/${f}`, f); (window as any).__lastDownload = { id: e.id, kind: "img", name: f }; return; }
  const bytes = await loadJpeg(e.id); if (!bytes) return;
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "image/jpeg" }));
  save(url, `${e.id}.jpg`); setTimeout(() => URL.revokeObjectURL(url), 60000);
  (window as any).__lastDownload = { id: e.id, kind: "img", name: `${e.id}.jpg` };
}

export async function downloadPdf(e: Ex, meta: Meta) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Exercice ${e.id}`); pdf.setCreator("Math Manti (export navigateur)");
  const font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const grey = rgb(0.33, 0.33, 0.36);
  const p = pdf.addPage([A4.w, A4.h]);
  const mx = 40; let y = A4.h - 50;
  const lesson = lessonName(meta, e.c[0], e.l[0]);
  p.drawText(safe(bold, `${e.id} · ${lesson} · ${LEVEL_LABEL[e.lv]}`), { x: mx, y, size: 13, font: bold }); y -= 17;
  const year = docHasYear(e.doc) ? "" : ` · ${e.yl ?? "Date inconnue"}`;
  p.drawText(safe(font, `${e.doc}${year}`).slice(0, 110), { x: mx, y, size: 9, font, color: grey }); y -= 12;
  if (e.cr) { p.drawText(safe(font, e.cr).slice(0, 110), { x: mx, y, size: 9, font, color: grey }); y -= 12; }
  y -= 10;
  const bytes = e.iw ? await loadJpeg(e.id) : null;
  if (bytes) {
    const img = await pdf.embedJpg(bytes);
    const maxW = A4.w - 2 * mx, maxH = y - 40;
    let w = Math.min(maxW, (e.iw * 72) / (e.dpi || 150)), h = (w * e.ih) / e.iw;
    if (h > maxH) { h = maxH; w = (h * e.iw) / e.ih; }
    p.drawImage(img, { x: mx, y: y - h, width: w, height: h });
  } else p.drawText("Image indisponible.", { x: mx, y: y - 14, size: 10, font, color: grey });
  const blob = new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  save(url, `${e.id}.pdf`);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  (window as any).__lastDownload = { id: e.id, kind: "pdf", size: blob.size };
}

/** Delegated click handler for buttons carrying data-dl="img|pdf" and data-id. */
export function bindDownloads(root: HTMLElement, find: (id: string) => Ex | undefined, meta: () => Meta) {
  root.addEventListener("click", async ev => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>("button[data-dl]");
    if (!b) return;
    const e = find(b.dataset.id!); if (!e) return;
    b.disabled = true;
    try { if (b.dataset.dl === "img") await downloadImage(e); else await downloadPdf(e, meta()); }
    finally { b.disabled = false; }
  });
}
