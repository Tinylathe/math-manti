// Deploy build (static, host-agnostic):  npm run build:deploy   [--out dist]
// Checks the visibility config, builds, strips private/work files, prunes PDF copies, enforces host limits.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath as __f2p } from "node:url";
// Astro's JS entry run with the current Node: works on Windows too (npx is npx.cmd there).
const ASTRO = __f2p(new URL("../node_modules/astro/astro.js", import.meta.url));
import { report } from "./dist_report.mjs";
import { pruneDist } from "./prune_dist.mjs";

const out = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : "dist";
const cfg = JSON.parse(fs.readFileSync("site.config.json", "utf8"));
if (process.env.PERMISSION_NOTE !== undefined) cfg.PERMISSION_NOTE = process.env.PERMISSION_NOTE;
const vis = process.env.SITE_VISIBILITY || cfg.SITE_VISIBILITY;
if (!["public", "private", "unlisted"].includes(vis)) { console.error(`SITE_VISIBILITY doit valoir public, private ou unlisted (reçu : ${vis}).`); process.exit(1); }
if (vis === "public" && !String(cfg.PERMISSION_NOTE || "").trim()) {
  console.error("Build public refusé : PERMISSION_NOTE est vide dans site.config.json (qui a donné son accord, et quand)."); process.exit(1);
}
if (vis === "public") {
  if (!cfg.siteUrl) console.warn("[deploy] siteUrl est vide : robots.txt sans ligne Sitemap, sitemap en chemins relatifs. Renseignez siteUrl dans site.config.json.");
  if (!cfg.CONTACT) console.warn("[deploy] CONTACT est vide : la page À propos n'a pas d'adresse pour les demandes de retrait.");
}
const env = { ...process.env, SITE_VISIBILITY: vis };
const sh = (cmd, args, e = env) => execFileSync(cmd, args, { stdio: "inherit", env: e });

function build() {
  sh(process.execPath, [ASTRO, "build", "--outDir", out], { ...env, INCLUDE_PDF_COPIES: "1" });
  if (vis === "public") for (const p of ["progress", "progress.json", "work"]) fs.rmSync(path.join(out, p), { recursive: true, force: true });
  const pdfDir = path.join(out, "pdf");
  if (fs.existsSync(pdfDir)) {   // keep only PDF copies that an exercise page links to
    const idx = JSON.parse(fs.readFileSync(path.join(out, "index.json"), "utf8"));
    const used = new Set(idx.map(e => e.pdf && path.basename(e.pdf)).filter(Boolean));
    let removed = 0;
    for (const f of fs.readdirSync(pdfDir)) if (!used.has(f)) { fs.rmSync(path.join(pdfDir, f)); removed++; }
    console.log(`[deploy] PDF copies: ${used.size} kept, ${removed} unreferenced removed`);
  }
  const pr = pruneDist(out);   // images never used by a page (French copy of a translated exercise, Arabic scan duplicates)
  console.log(`[deploy] images: ${pr.ex} in ex/, ${pr.pdf} in ex-pdf/ unused files removed`);
  return report(out);
}
const r = build();
if (r.tooMany || r.over.length) {
  console.error(`[deploy] Limites Cloudflare dépassées : rien n'est publié (${r.files} fichiers).`);
  for (const o of r.over) console.error(`  > 25 MiB : ${path.relative(out, o.f)} (${(o.s / 1048576).toFixed(2)} MiB)`);
  process.exit(1);
}
fs.writeFileSync(path.join(out, "build-info.txt"), `mode=${vis}\nfiles=${r.files}\nlargest=${path.relative(out, r.largest.f)} ${(r.largest.s / 1048576).toFixed(2)}MiB\n`);
console.log(`[deploy] OK → ${out}/ (${vis}), ${r.files} fichiers`);
