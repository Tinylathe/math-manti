// In-browser PDF export with pdf-lib: exactly the given list, in its order, A4, never split.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { Ex } from "../lib/types";
import type { Filters } from "../lib/filters";
import { layout, A4, sheetSpec, type Sheet } from "../lib/pdfLayout";
import { LEVEL_LABEL } from "../lib/levels";
import { ORDER_LABEL, type Order } from "../lib/order";
import { BASE, OFFLINE, lessonName, classShort, type Meta } from "./data";

export interface ExportOpts { sheet?:Sheet; titlePage: boolean; order: Order; filters: Filters; title?: string; subtitle?: string }

const DEFAULT_TITLE = "Série d'exercices – Bac maths";
/** Greedy word wrap with the given font (text must already be safe() for that font). */
function wrap(font: PDFFont, text: string, size: number, maxW: number): string[] {
  const lines: string[] = []; let line = "";
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const t = line ? line + " " + w : w;
    if (font.widthOfTextAtSize(t, size) <= maxW || !line) line = t; else { lines.push(line); line = w; }
  }
  if (line) lines.push(line); return lines;
}

export function safe(font: PDFFont, s: string): string {
  const ok = new Set(font.getCharacterSet());
  return Array.from(s.replace(/[’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/[→⟶]/g, "->").replace(/[↓]/g, "v").replace(/[↑]/g, "^"))
    .map(ch => (ok.has(ch.codePointAt(0)!) ? ch : "?")).join("");
}
function fit(font: PDFFont, s: string, size: number, maxW: number): string {
  let t = safe(font, s);
  if (font.widthOfTextAtSize(t, size) <= maxW) return t;
  while (t.length > 3 && font.widthOfTextAtSize(t + "…", size) > maxW) t = t.slice(0, -1);
  return t + "…";
}

/** JPEG bytes straight from the server (ex-pdf/ID.jpg) — no <canvas>: privacy-hardened browsers randomise canvas pixels, which broke exported images. */
export async function loadJpeg(id: string): Promise<Uint8Array | null> {
  try {
    if (OFFLINE) {   // file:// cannot fetch local files: images ship as data-URL scripts (ex-js/ID.js)
      const w = window as any; w.__IMG ??= {};
      if (!w.__IMG[id]) await new Promise<void>(res => { const sc = document.createElement("script"); sc.src = `${BASE}ex-js/${id}.js`; sc.onload = () => res(); sc.onerror = () => res(); document.head.appendChild(sc); });
      const d: string | undefined = w.__IMG[id];
      if (!d) return null;
      const bin = atob(d.slice(d.indexOf(",") + 1)); const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    const r = await fetch(`${BASE}ex-pdf/${id}.jpg`);
    return r.ok ? new Uint8Array(await r.arrayBuffer()) : null;
  } catch { return null; }
}

export async function exportPdf(list: Ex[], meta: Meta, o: ExportOpts, progress: (i: number, n: number) => void): Promise<Blob> {
  const pdf = await PDFDocument.create();
  const docTitle = o.titlePage ? (o.title ?? "").replace(/\s+/g, " ").trim().slice(0, 80) : "";
  const docSub = o.titlePage ? (o.subtitle ?? "").replace(/\s+/g, " ").trim().slice(0, 120) : "";
  pdf.setTitle(docTitle || DEFAULT_TITLE); pdf.setCreator("Math Manti (export navigateur)");
  const font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const grey = rgb(0.33, 0.33, 0.36);
  const pages: PDFPage[] = [];
  const addPage = () => { const p = pdf.addPage([A4.w, A4.h]); pages.push(p); return p; };

  // Shape multilingual header text locally. Statement JPEGs remain byte-for-byte intact.
  async function lineImage(text:string,size:number,width:number){
    const canvas=document.createElement("canvas");
    canvas.width=Math.ceil(width*3);canvas.height=size*5;
    const ctx=canvas.getContext("2d")!;
    ctx.scale(3,3);ctx.font="600 "+size+"px sans-serif";
    ctx.direction=/^[\u0600-\u06ff]/.test(text)?"rtl":"ltr";
    ctx.fillText(text,ctx.direction==="rtl"?width:0,size,width);
    return pdf.embedPng(canvas.toDataURL());
  }
  const headers=await Promise.all((o.sheet?.heading??[]).map(t=>lineImage(t,10,A4.w-2*A4.mx)));
  // images first (sizes come from the files themselves)
  const imgs: { bytes: Uint8Array | null; w: number; h: number }[] = [];
  for (let i = 0; i < list.length; i++) {
    const bytes = await loadJpeg(list[i].id);
    if(!bytes && o.sheet) throw Error("Image indisponible : "+list[i].id);
    imgs.push({ bytes, w: bytes ? list[i].iw : 700, h: bytes ? list[i].ih : 60 });
    progress(i + 1, list.length);
  }
  if(o.titlePage && o.sheet){
    const page=addPage();
    const lines=[docTitle||"Feuille d'exercices",docSub,[...new Set(list.map(e=>lessonName(meta,e.c[0],e.l[0])))].join(" · "),[...new Set(list.map(e=>LEVEL_LABEL[e.lv]))].join(" · ")+" · "+list.length+" ex."];
    let y=610;
    for(const [i,line] of lines.entries()){
      const size=i===0?24:13;
      for(const part of line.match(i===0?/.{1,34}/gu:/.{1,60}/gu)??[]){
        const img=await lineImage(part,size,475);
        page.drawImage(img,{x:60,y,width:475,height:img.height/3});
        y-=size*1.7;
      }
      y-=10;
    }
  }else if (o.titlePage) {
    const p = addPage();
    const f = o.filters;
    const cls = f.c.length ? f.c.map(c => classShort(meta, c)).join(", ") : "Toutes";
    const les = f.l.length ? [...new Set(f.l.map(l => lessonName(meta, f.c[0] || list[0]?.c[0] || "", l)))].join(", ") : "Toutes";
    const lv = f.n.length ? f.n.map(n => LEVEL_LABEL[n]).join(", ") : "Tous";
    let y = A4.h - 200;
    const tl = wrap(bold, safe(bold, docTitle || DEFAULT_TITLE), 24, A4.w - 120);   // empty field = the usual single line
    tl.forEach((ln, k) => { p.drawText(ln, { x: 60, y, size: 24, font: bold }); y -= k < tl.length - 1 ? 28 : 44; });
    if (docSub) { wrap(font, safe(font, docSub), 13, A4.w - 120).forEach(ln => { p.drawText(ln, { x: 60, y, size: 13, font, color: grey }); y -= 17; }); y -= 18; }
    for (const [k, v] of [["Classes", cls], ["Leçons", les], ["Niveaux", lv], ["Ordre", ORDER_LABEL[o.order]],
      ["Exercices", String(list.length)], ["Date", new Date().toLocaleDateString("fr-FR")]] as [string, string][]) {
      p.drawText(safe(bold, k + " :"), { x: 60, y, size: 12, font: bold });
      const words = safe(font, v).split(" "); let line = "", yy = y;
      for (const w of words) {
        if (font.widthOfTextAtSize(line + " " + w, 12) > 360) { p.drawText(line, { x: 160, y: yy, size: 12, font }); yy -= 16; line = w; }
        else line = line ? line + " " + w : w;
      }
      p.drawText(line, { x: 160, y: yy, size: 12, font }); y = yy - 24;
    }
  }
  const placed = layout(list.map((e, i) => ({ id: e.id, iw: imgs[i].w, ih: imgs[i].h, dpi: e.dpi, wide: e.w })),sheetSpec(o.sheet));
  const colW = (A4.w - 2 * A4.mx - A4.gap) / 2;
  for (const pagePl of placed) {
    const p = addPage();
    headers.forEach((img,i)=>p.drawImage(img,{x:A4.mx,y:A4.h-42-i*16,width:A4.w-2*A4.mx,height:img.height/3}));
    for (const pl of pagePl) {
      const e = list[pl.index];
      const bytes = imgs[pl.index].bytes;
      if (bytes) p.drawImage(await pdf.embedJpg(bytes), { x: pl.x, y: A4.h - pl.y - pl.h, width: pl.w, height: pl.h });
      else p.drawText(safe(font, `Énoncé ${e.id} : image indisponible, voir le PDF source`), { x: pl.x, y: A4.h - pl.y - 20, size: 9, font, color: grey });
      const lesson = lessonName(meta, e.c[0], e.l[0]);
      const cap = [`${pl.index + 1}.`, e.id, ...(o.sheet?.marks[e.id]?[o.sheet.marks[e.id]+" pts"]:[]), lesson, LEVEL_LABEL[e.lv]].join(" · ");
      const capW = Math.max(pl.w, e.w || pl.w > colW ? A4.w - 2 * A4.mx : colW);
      if(o.sheet) p.drawText(fit(font,e.cr,7,capW),{x:pl.x,y:A4.h-pl.capY-17,size:7,font,color:grey});
      p.drawText(fit(font, cap, 6.8, capW), { x: pl.x, y: A4.h - pl.capY - 8, size: 6.8, font, color: grey });
    }
  }
  pages.forEach((p, i) => {
    const t = `${i + 1} / ${pages.length}`;
    p.drawText(t, { x: A4.w - A4.mx - font.widthOfTextAtSize(t, 8), y: 16, size: 8, font, color: grey });
  });
  const bytes = await pdf.save();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}


export function loadOfflinePreviews(root:HTMLElement){
  if(!OFFLINE)return;
  root.querySelectorAll<HTMLImageElement>("img[data-jpeg]").forEach(async img=>{
    const id=img.dataset.jpeg!;
    if(await loadJpeg(id))img.src=(window as any).__IMG[id];
    else img.alt="Énoncé indisponible · "+id;
  });
}
export const previewSource=(id:string)=>OFFLINE?`data-jpeg="${id}"`:`src="${BASE}ex-pdf/${id}.jpg"`;
