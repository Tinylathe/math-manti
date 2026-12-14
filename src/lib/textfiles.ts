// Which text files exist, and their contents (build time). Used by the /textes/ endpoints and by meta.json (sizes of the download sheet).
import fs from "node:fs";
import path from "node:path";
import { records, lessons, lessonLabel, toEx } from "./site";
import { sortExercises } from "./order";
import { LEVEL_LABEL } from "./levels";
import { mdDoc, htmlDoc } from "./textfile.js";

const CLASSES = ["1SM", "2SM"] as const;
const CLASS_NAME: Record<string, string> = { "1SM": "1ère Bac SM", "2SM": "2ème Bac SM" };
const rank = new Map(lessons.map(l => [`${l.class}:${l.slug}`, l.order]));
const ordered = (rs: typeof records) => { const ex = rs.map(toEx), by = new Map(rs.map(r => [r.id, r])); return sortExercises(ex, "recent", rank).map(e => by.get(e.id)!); };
const items = (rs: typeof records) => ordered(rs).map(r => ({ r, chapter: lessonLabel(r.classes[0], r.lessons[0]), level: LEVEL_LABEL[r.level] }));

export interface TextFile { path: string; ext: "md" | "html"; body: () => string }
/** every file under textes/: textes/{cls}/{slug}.{md,html} per chapter, textes/{cls}-enonces.{md,html} per class */
export function textFiles(): TextFile[] {
  const out: TextFile[] = [];
  for (const cls of CLASSES) {
    const rs = records.filter(r => r.classes[0] === cls);
    if (!rs.length) continue;
    const groups: [string, string, typeof rs][] = [[`${cls}-enonces`, `Énoncés de ${CLASS_NAME[cls]}`, rs]];
    for (const l of lessons.filter(l => l.class === cls)) { const c = rs.filter(r => r.lessons[0] === l.slug); if (c.length) groups.push([`${cls}/${l.slug}`, `${CLASS_NAME[cls]} · ${l.label}`, c]); }
    for (const [p, title, list] of groups) {
      out.push({ path: `${p}.md`, ext: "md", body: () => mdDoc(items(list), title) });
      out.push({ path: `${p}.html`, ext: "html", body: () => htmlDoc(items(list), title) });
    }
  }
  return out;
}
const sizeOf = (p: string) => { try { return fs.statSync(path.join(process.cwd(), "public", p)).size; } catch { return 0; } };
const cache = new Map<string, number>();
const textSize = (f: TextFile) => { let n = cache.get(f.path); if (n === undefined) { n = Buffer.byteLength(f.body()); cache.set(f.path, n); } return n; };
/** meta.json `dl`: per class and chapter, number of exercises and sizes in bytes (pdf = JPEGs used by the export + fixed overhead, md / html = exact file sizes) */
export function dlSizes() {
  const files = new Map(textFiles().map(f => [f.path, f]));
  const dl: Record<string, any> = {};
  for (const cls of CLASSES) {
    const rs = records.filter(r => r.classes[0] === cls);
    if (!rs.length) continue;
    const row = (list: typeof rs, key: string) => ({ n: list.length, pdf: list.reduce((a, r) => a + sizeOf(`ex-pdf/${r.id}.jpg`) + 900, 4000), md: textSize(files.get(`${key}.md`)!), html: textSize(files.get(`${key}.html`)!) });
    const D: any = { ...row(rs, `${cls}-enonces`), chapters: {} };
    for (const l of lessons.filter(l => l.class === cls)) { const c = rs.filter(r => r.lessons[0] === l.slug); if (c.length) D.chapters[l.slug] = row(c, `${cls}/${l.slug}`); }
    dl[cls] = D;
  }
  return dl;
}
