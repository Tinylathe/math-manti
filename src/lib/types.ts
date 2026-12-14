// Compact exercise record shipped to the browser (public index.json), built from data/exercises.json.
export type Level = "simple" | "moyen" | "difficile";
export interface Ex {
  id: string;
  c: string[];        // classes, e.g. ["1SM"]
  l: string[];        // lesson slugs, first = main
  t: string;          // main lesson label
  lv: Level;
  d: number;          // internal sort rank (0 = easiest); NOT a mark, never displayed
  y: number | null;   // school-year start
  yl: string | null;  // year label
  doc: string;        // document title
  lab: string;        // exercise label on the sheet
  cr: string;         // credit line
  src: string;        // source site
  tr: boolean;        // translated from Arabic
  scanOnly?: boolean;
  db: boolean;        // doubtful passage "[?]"
  w: boolean;         // wide / handwritten: full width in PDF
  iw: number; ih: number; dpi: number; // image size in px and its resolution
  pdf: string | null; pg: number | null;
}
