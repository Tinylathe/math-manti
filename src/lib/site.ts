// Build-time data access (Astro frontmatter only).
import fs from "node:fs";
import path from "node:path";
import type { Ex } from "./types";

const ROOT = process.cwd();
const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
function readCsv(p: string): Record<string, string>[] {
  const [head, ...rows] = fs.readFileSync(path.join(ROOT, p), "utf8").trim().split(/\r?\n/);
  const cols = head.split(",");
  return rows.map(r => {
    const cells: string[] = []; let cur = "", q = false;
    for (const ch of r) { if (ch === '"') q = !q; else if (ch === "," && !q) { cells.push(cur); cur = ""; } else cur += ch; }
    cells.push(cur);
    return Object.fromEntries(cols.map((c, i) => [c, cells[i] ?? ""]));
  });
}

export const cfg = readJson("site.config.json");
if (process.env.SITE_VISIBILITY) cfg.SITE_VISIBILITY = process.env.SITE_VISIBILITY;
if (process.env.PERMISSION_NOTE !== undefined) cfg.PERMISSION_NOTE = process.env.PERMISSION_NOTE;   // tests / one-off builds
export const MODE: string = cfg.SITE_VISIBILITY;
if (!["private", "public", "unlisted"].includes(MODE)) throw new Error(`SITE_VISIBILITY must be private, public or unlisted (got "${MODE}")`);
if (MODE === "public" && !String(cfg.PERMISSION_NOTE || "").trim()) throw new Error("Public build refused: PERMISSION_NOTE is empty in site.config.json");
if (MODE === "unlisted" && !globalThis.__unlistedWarned) { (globalThis as any).__unlistedWarned = true; console.warn("[site] WARNING: unlisted mode — not indexed, but anyone with the link can open it."); }
export const isPublic = MODE === "public";
/** pages carry noindex unless the site is public */
export const noindex = !isPublic;
export const SITE_BRAND: string = cfg.siteName;
export const SITE_NAME: string = cfg.siteTitle;
export const SITE_SUBTITLE: string = cfg.siteSubtitle;
export const showDriveLinks: boolean = cfg.showDriveLinks === true;
export { docHasYear } from "./docyear";
export const REPORT_EMAIL: string = cfg.CONTACT;
export const siteUrl: string = (cfg.siteUrl || "").replace(/\/$/, "");
const INCLUDE_PDF = process.env.INCLUDE_PDF_COPIES !== "0";

export interface ClassInfo { class: string; space: string; label: string; short: string; order: number }
export const classes: ClassInfo[] = readCsv("config/classes.csv").map(r => ({ class: r.class, space: r.space, label: r.label, short: r.short, order: +r.order }))
  .sort((a, b) => a.order - b.order);
export const classMap = new Map(classes.map(c => [c.class, c]));
export interface LessonInfo { class: string; slug: string; label: string; order: number; group: string }
export const lessons: LessonInfo[] = readCsv("config/lessons.csv").map(r => ({ class: r.class, slug: r.slug, label: r.label, order: +r.order, group: r.group }));
export const lessonRank = new Map(lessons.map(l => [`${l.class}:${l.slug}`, l.order]));
export const lessonLabel = (cls: string, slug: string) => lessons.find(l => l.class === cls && l.slug === slug)?.label ?? slug;

export interface Rec {
  id: string; classes: string[]; space: string; topic: string; lessons: string[]; source: string; document: string; label: string;
  difficulty: number; level: "simple" | "moyen" | "difficile"; year: number | null; yearLabel: string | null; credit: string;
  driveLink: string; pdfLocal: string | null; pdfPage: number | null; image: string; original: string | null; translated: boolean;
  doubtful: boolean; hidePublic: boolean; wide: boolean; iw: number; ih: number; dpi: number; text: string; docId: string;
}
const dataFile = path.join(ROOT, "data/exercises.json");
/** Public build: exercises flagged hidePublic are left out; PDF copies can be switched off (INCLUDE_PDF_COPIES=0 → no local copies). */
export const records: Rec[] = (fs.existsSync(dataFile) ? (readJson("data/exercises.json") as Rec[]) : [])
  .filter(r => !(isPublic && r.hidePublic))
  .map(r => (INCLUDE_PDF ? r : { ...r, pdfLocal: null }));
export const recById = new Map(records.map(r => [r.id, r]));

/** Internal sort key only: position in the global difficulty order. The numeric score itself never reaches the browser. */
const diffRank = new Map([...records].sort((a, b) => a.difficulty - b.difficulty || a.id.localeCompare(b.id, "fr", { numeric: true })).map((r, i) => [r.id, i]));

export function toEx(r: Rec): Ex {
  const e: Ex = { id: r.id, c: r.classes, l: r.lessons, t: r.topic, lv: r.level, d: diffRank.get(r.id) ?? 0, y: r.year, yl: r.yearLabel,
    doc: r.document, lab: r.label, cr: r.credit, src: r.source, tr: r.translated, db: r.doubtful, ...(!r.text?.trim()?{scanOnly:true}:{}), w: r.wide,
    iw: r.iw, ih: r.ih, dpi: r.dpi, pdf: r.pdfLocal, pg: r.pdfPage };
  return e;
}

/** exercises whose main class is `cls` and main lesson `slug` (counts use the main class/lesson). */
export const inLesson = (cls: string, slug: string) => records.filter(r => r.classes.includes(cls) && r.lessons[0] === slug);
export const inClass = (cls: string) => records.filter(r => r.classes.includes(cls));
export const base = (import.meta.env.BASE_URL || "/").replace(/\/?$/, "/");

/** Display grouping of the 1SM chapters (labels only: no exercise is reclassified). */
export const DOMAINS: [string, string[]][] = [
  ["Algèbre et logique", ["logique", "ensembles", "applications", "ordre"]],
  ["Analyse", ["fonctions", "suites", "limites", "derivation", "etude-fonctions"]],
  ["Géométrie", ["trigonometrie", "barycentre", "produit-scalaire", "rotation", "espace"]],
  ["Arithmétique et dénombrement", ["arithmetique", "denombrement"]],
];
/** Display groups of the other classes come from the `group` column of config/lessons.csv. */
const GROUP_LABEL: Record<string, string> = { algebre: "Algèbre", analyse: "Analyse", geometrie: "Géométrie", "arithmetique-denombrement": "Arithmétique, dénombrement et probabilités" };
/** total = every exercise tagged with the chapter (same rule as the filter); main = exercises whose main chapter it is. */
export function chapterRows(cls: string) {
  const L = lessons.filter(l => l.class === cls);
  const row = (slug: string) => { const l = L.find(x => x.slug === slug)!; return { slug, label: l.label, total: records.filter(r => r.classes.includes(cls) && r.lessons.includes(slug)).length, main: records.filter(r => r.classes.includes(cls) && r.lessons[0] === slug).length }; };
  if (cls !== "1SM") {
    const order = [...new Set([...L].sort((a, b) => a.order - b.order).map(l => l.group))];
    return order.map(g => ({ name: GROUP_LABEL[g] ?? g, rows: [...L].filter(l => l.group === g).sort((a, b) => a.order - b.order).map(l => row(l.slug)) }));
  }
  return DOMAINS.map(([name, slugs]) => ({ name, rows: slugs.filter(s => L.some(l => l.slug === s)).map(row) }));
}
/** Exercises counted per class (level counts, sources). */
export const recordsOf = (cls: string) => records.filter(r => r.classes.includes(cls));

/** Width and height of a WebP file (VP8, VP8L or VP8X header), build time only. */
export function webpSize(rel: string): { w: number; h: number } | null {
  try {
    const fd = fs.openSync(path.join(ROOT, "public", rel), "r"); const b = Buffer.alloc(32); fs.readSync(fd, b, 0, 32, 0); fs.closeSync(fd);
    const t = b.toString("ascii", 12, 16);
    if (t === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (t === "VP8L") { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
    return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  } catch { return null; }
}
