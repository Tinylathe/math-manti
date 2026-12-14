// Writes dist/site-manifest.json: what "Utiliser le site hors connexion" downloads.
//   core   = every page, script, style, font, data file (small, one tap)
//   classes[cls].images = ex/*.webp (statement scans) and .pdfImages = ex-pdf/*.jpg (export PDF) per class, fetched separately and on demand
// Hosted source PDFs (pdf/) are never offered offline.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { keepSets } from "./prune_dist.mjs";
export function writeSiteManifest(dist, base = "/") {
  base = base.replace(/\/?$/, "/");
  const walk = d => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
  const rel = f => path.relative(dist, f).split(path.sep).join("/");
  const skip = /^(ex|ex-pdf|pdf)\/|^textes\/.*\.html$/;   // texte à imprimer (HTML): downloads only, not part of the offline copy
  const SKIP_ROOT = new Set(["tools-sw.js", "tools-manifest.json", "site-manifest.json", "robots.txt", "sitemap.xml", "_headers", "_redirects", "_routes.json"]);
  const hash = crypto.createHash("sha1");
  const core = []; let coreBytes = 0;
  for (const f of walk(dist).sort()) {
    const r = rel(f); if ((skip.test(r) && !(/^ex\//.test(r) && r.endsWith("/index.html"))) || SKIP_ROOT.has(r)) continue;
    const st = fs.statSync(f); coreBytes += st.size;
    hash.update(r).update(String(st.size)); if (/\.(html|json)$/.test(r)) hash.update(fs.readFileSync(f));
    core.push(base + r); if (r === "index.html" || r.endsWith("/index.html")) core.push(base + r.slice(0, -"index.html".length));
  }
  const { ex, pdf } = keepSets(dist);   // the same files the deploy build keeps (no orphans in the lists)
  const cls = n => (n.startsWith("2SM-") ? "2SM" : "1SM");
  const classes = { "1SM": { images: [], imagesBytes: 0, pdfImages: [], pdfImagesBytes: 0 }, "2SM": { images: [], imagesBytes: 0, pdfImages: [], pdfImagesBytes: 0 } };
  const add = (dir, keep, k) => { for (const f of walk(path.join(dist, dir)).sort()) { const n = path.basename(f); if (!keep.has(n)) continue; const C = classes[cls(n)]; C[k].push(base + rel(f)); C[k + "Bytes"] += fs.statSync(f).size; } };
  add("ex", ex, "images"); add("ex-pdf", pdf, "pdfImages");
  const version = hash.digest("hex").slice(0, 12);
  fs.writeFileSync(path.join(dist, "site-manifest.json"), JSON.stringify({ version, core, coreBytes, classes }));
  const sum = k => Object.values(classes).reduce((a, c) => a + c[k], 0), cnt = k => Object.values(classes).reduce((a, c) => a + c[k].length, 0);
  return { version, core: core.length, coreBytes, images: cnt("images"), imagesBytes: sum("imagesBytes"), pdfImages: cnt("pdfImages"), pdfImagesBytes: sum("pdfImagesBytes") };
}
