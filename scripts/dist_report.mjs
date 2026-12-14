// Deployment size report (Cloudflare Pages limits: 20,000 files on the free plan, 25 MiB per file).
//   node scripts/dist_report.mjs [dir]   → prints file count, total size, largest files; exit 1 over the limits.
import fs from "node:fs";
import path from "node:path";
export const MAX_FILES = 20000, MAX_BYTES = 25 * 1024 * 1024;
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
export function report(dir = "dist", log = console.log) {
  const files = walk(dir).map(f => ({ f, s: fs.statSync(f).size }));
  const total = files.reduce((a, b) => a + b.s, 0);
  const big = files.slice().sort((a, b) => b.s - a.s);
  const by = {};
  for (const x of files) { const k = path.relative(dir, x.f).split(path.sep)[0]; by[k] = (by[k] || 0) + 1; }
  log(`[dist] ${dir}: ${files.length} files (limit ${MAX_FILES}), ${(total / 1e6).toFixed(1)} MB total`);
  log(`[dist] largest: ${path.relative(dir, big[0].f)} = ${(big[0].s / 1048576).toFixed(2)} MiB (limit 25 MiB)`);
  log(`[dist] files per top folder: ` + Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k}:${n}`).join(" "));
  const over = big.filter(x => x.s > MAX_BYTES);
  return { files: files.length, total, largest: big[0], over, tooMany: files.length > MAX_FILES };
}
if (process.argv[1] && process.argv[1].endsWith("dist_report.mjs")) {
  const r = report(process.argv[2] || "dist");
  if (r.tooMany || r.over.length) { console.error("[dist] LIMIT EXCEEDED"); process.exit(1); }
}
