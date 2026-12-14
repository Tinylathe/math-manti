// Strict-order A4 layout: rows of two column items side by side, or one wide item. Never splits an item.
export interface Item { id: string; iw: number; ih: number; dpi: number; wide: boolean }
export interface Placement { id: string; index: number; x: number; y: number; w: number; h: number; capY: number }
export interface PageSpec { w: number; h: number; mx: number; mt: number; mb: number; gap: number; cap: number; rowGap: number }
export const A4: PageSpec = { w: 595.28, h: 841.89, mx: 28, mt: 30, mb: 38, gap: 16, cap: 11, rowGap: 9 };
const COL_SCALE = 0.85, WIDE_SCALE = 0.82, COL_MAX_NAT = 380;  // pt (≈134 mm)

export function sizeOf(it: Item, p: PageSpec = A4): { wide: boolean; w: number; h: number } {
  const colW = (p.w - 2 * p.mx - p.gap) / 2, fullW = p.w - 2 * p.mx, frameH = p.h - p.mt - p.mb;
  const nat = (it.iw * 72) / it.dpi;
  const wide = it.wide || nat > COL_MAX_NAT;
  let w = wide ? Math.min(fullW, nat * (it.wide ? 1 : WIDE_SCALE)) : Math.min(colW, nat * COL_SCALE);
  let h = (w * it.ih) / it.iw;
  const maxH = frameH - p.cap;                 // an item taller than a page is scaled down to fit one page
  if (h > maxH) { w = (w * maxH) / h; h = maxH; }
  return { wide, w, h };
}

export function layout(items: Item[], p: PageSpec = A4): Placement[][] {
  const colW = (p.w - 2 * p.mx - p.gap) / 2, frameH = p.h - p.mt - p.mb;
  const pages: Placement[][] = [];
  let page: Placement[] = [], y = 0;              // y = used height from the top of the frame
  let open: { y: number; h: number } | null = null; // two-column row with only its left cell filled
  const newPage = () => { if (page.length) pages.push(page); page = []; y = 0; open = null; };
  items.forEach((it, index) => {
    const s = sizeOf(it, p), blockH = s.h + p.cap;
    if (!s.wide && open && blockH <= frameH - open.y) {            // right cell of the open row
      page.push({ id: it.id, index, x: p.mx + colW + p.gap, y: p.mt + open.y + p.cap, w: s.w, h: s.h, capY: p.mt + open.y });
      y = Math.max(y, open.y + blockH + p.rowGap); open = null; return;
    }
    if (y + blockH > frameH && page.length) newPage();
    const top = y;
    page.push({ id: it.id, index, x: p.mx, y: p.mt + top + p.cap, w: s.w, h: s.h, capY: p.mt + top });
    y = top + blockH + p.rowGap;
    open = s.wide ? null : { y: top, h: blockH };
  });
  newPage();
  return pages;
}

export interface Sheet { heading:string[]; space:number; marks:Record<string,string> }
export function sheetSpec(sheet?:Sheet){
  return sheet ? {...A4, mt:A4.mt+sheet.heading.length*16, cap:22, rowGap:A4.rowGap+sheet.space, mb:A4.mb+sheet.space} : A4;
}
