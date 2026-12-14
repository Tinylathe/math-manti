// Offline build: dist-offline/ + manti-1bac-sm-offline.zip, works from file:// with no server and no network.
//   node scripts/build_offline.mjs        (runs `astro build` first in private mode)
import fs from "node:fs";
import { pruneDist } from "./prune_dist.mjs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath as __f2p } from "node:url";
// Astro's JS entry run with the current Node: works on Windows too (npx is npx.cmd there).
const ASTRO = __f2p(new URL("../node_modules/astro/astro.js", import.meta.url));
import * as esbuild from "esbuild";
const root = process.cwd();
const dist = path.join(root, "dist"), out = path.join(root, "dist-offline");
const cfg = JSON.parse(fs.readFileSync("site.config.json", "utf8"));
const vis = process.env.SITE_VISIBILITY || cfg.SITE_VISIBILITY;
process.env.SITE_VISIBILITY = vis;
process.env.INCLUDE_PDF_COPIES = "0";
if (!process.argv.includes("--no-build")) execFileSync(process.execPath, [ASTRO, "build"], { stdio: "inherit", env: process.env });
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(dist, out, { recursive: true, filter: p => !p.startsWith(path.join(dist, "pdf")) && p !== path.join(dist, "progress") && !p.startsWith(path.join(dist, "progress") + path.sep) && p !== path.join(dist, "progress.json") });
fs.rmSync(path.join(out, "progress"), { recursive: true, force: true });
pruneDist(out);
for (const f of ["progress.json", "robots.txt", "sitemap.xml", "_headers"]) fs.rmSync(path.join(out, f), { force: true });

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const index = JSON.parse(fs.readFileSync(path.join(out, "index.json"), "utf8"));
const meta = JSON.parse(fs.readFileSync(path.join(out, "meta.json"), "utf8"));
const search = {};
for (const f of fs.readdirSync(out)) { const m = f.match(/^search-(.+)\.json$/); if (m) { search[m[1]] = JSON.parse(fs.readFileSync(path.join(out, f), "utf8")); fs.rmSync(path.join(out, f)); } }
fs.writeFileSync(path.join(out, "offline-data.js"), `window.__INDEX__=${JSON.stringify(index)};window.__META__=${JSON.stringify(meta)};window.__SEARCH__=${JSON.stringify(search)};`);
fs.rmSync(path.join(out, "index.json")); fs.rmSync(path.join(out, "meta.json"));
// JPEG images as data-URL scripts (the PDF export embeds their bytes; no canvas, no fetch of file://)
fs.mkdirSync(path.join(out, "ex-js"), { recursive: true });
for (const e of index) {
  const f = path.join(out, "ex-pdf", e.id + ".jpg");
  if (fs.existsSync(f)) fs.writeFileSync(path.join(out, "ex-js", e.id + ".js"), `(window.__IMG=window.__IMG||{})[${JSON.stringify(e.id)}]="data:image/jpeg;base64,${fs.readFileSync(f).toString("base64")}";`);
}
fs.rmSync(path.join(out, "ex-pdf"), { recursive: true, force: true });
// Tools need a browser service worker and are downloaded separately.
for (const d of ["outils", "tools-assets"]) fs.rmSync(path.join(out, d), { recursive: true, force: true });
for (const f of ["tools-sw.js", "tools-manifest.json", "site-manifest.json"]) fs.rmSync(path.join(out, f), { force: true });   // the maths tools have their own offline mechanism (service worker)
const bundled = new Set();
let n = 0;
for (const file of walk(out).filter(f => f.endsWith(".html"))) {
  const rel = path.relative(out, path.dirname(file));
  const depth = rel ? rel.split(path.sep).length : 0;
  const pre = depth ? "../".repeat(depth) : "./";
  let h = fs.readFileSync(file, "utf8");
  h = h.replace(/\s*<a [^>]*href="[^"]*outils\/"[^>]*>[\s\S]*?<\/a>/g, "").replace(/<p class="small"><\/p>/g, "");
  h = h.replace(/<a [^>]*href="[^"]*outils\/[^"]*"[^>]*>[\s\S]*?<\/a>/g, "");
  // 1. module scripts -> classic IIFE bundles (file:// blocks module scripts)
  const mods = [...h.matchAll(/<script type="module" src="([^"]+)"[^>]*><\/script>/g)];
  for (const m of mods) {
    const entry = path.join(out, m[1].replace(/^\//, ""));
    const name = `_astro/off-${path.basename(entry, ".js")}.iife.js`;
    if (!bundled.has(entry)) {
      const res = esbuild.buildSync({ entryPoints: [entry], bundle: true, format: "iife", write: false, minify: true, target: "es2019" });
      fs.writeFileSync(path.join(out, name), res.outputFiles[0].text);
      bundled.add(entry);
    }
    h = h.replace(m[0], `<script defer src="${pre}${name}"></script>`);
  }
  // inline module scripts (Astro hoists tiny ones)
  h = h.replace(/<script type="module">([\s\S]*?)<\/script>/g, (_, code) => {
    const res = esbuild.buildSync({ stdin: { contents: code, resolveDir: path.join(out, "_astro"), loader: "js" }, bundle: true, format: "iife", write: false, minify: true });
    return `<script>${res.outputFiles[0].text}</script>`;
  });
  // 2. data before the other scripts
  h = h.replace("</head>", `<script src="${pre}offline-data.js"></script></head>`);
  h = h.replace("</body>", `<script>if(!window.__INDEX__){document.body.insertAdjacentHTML("afterbegin",'<p style="background:#fde7b0;color:#111;padding:14px;margin:0;font:16px/1.4 sans-serif;border-bottom:3px solid #b3261e"><b>Dossier incomplet.</b> Décompressez <u>tout</u> le fichier ZIP (clic droit → « Extraire tout… ») dans un dossier, puis ouvrez <code>index.html</code> depuis ce dossier. Ouvrir <code>index.html</code> directement depuis l’aperçu du ZIP ne charge ni le style ni les exercices.</p>')}</script></body>`);
  // 3. hrefs/srcs: absolute -> relative; directory links -> index.html
  h = h.replace(/(href|src|poster)="(\/[^"]*)"/g, (all, attr, url) => {
    if (url.startsWith("//")) return all;
    let [p, q = ""] = url.split(/(?=[?#])/);
    p = p.replace(/^\//, "");
    if (p === "" ) p = "index.html"; else if (p.endsWith("/")) p += "index.html";
    return `${attr}="${pre}${p}${q}"`;
  });
  h = h.replace(/(href|src)="(\.\.\/[^"?#]*\/)(["?#])/g, (a, attr, p, tail) => `${attr}="${p}index.html${tail === '"' ? '"' : tail}`);
  h = h.replace(/href="(\.\.\/[^"?#]*\/)\?/g, (a, p) => `href="${p}index.html?`);
  h = h.replace(/url\(\/_astro\//g, `url(${pre}_astro/`);
  h = h.replace(/<body data-base="[^"]*"/, `<body data-base="${pre}" data-offline="1"`);
  // local PDF copies are not shipped
  h = h.replace(/<a class="btn" href="[^"]*pdf\/[^"]*">[^<]*<\/a>/g, "");
  fs.writeFileSync(file, h); n++;
}
for (const css of walk(path.join(out, "_astro")).filter(f => f.endsWith(".css"))) {
  fs.writeFileSync(css, fs.readFileSync(css, "utf8").replace(/url\(\/_astro\//g, "url(./").replace(/url\(\/([^)\/][^)]*)\)/g, "url(../$1)"));
}
// remove module bundles that are no longer referenced
const used = walk(out).filter(f => f.endsWith(".html")).map(f => fs.readFileSync(f, "utf8")).join("\n");
for (const j of walk(path.join(out, "_astro")).filter(f => f.endsWith(".js") && !f.includes(".iife.")))
  if (!used.includes(path.basename(j))) fs.rmSync(j);
fs.writeFileSync(path.join(out, "LISEZMOI.txt"), `Version hors ligne : décompressez tout le dossier, puis ouvrez index.html (double-clic, ou depuis le téléphone). Aucune connexion nécessaire.\n`);
console.log(`${n} pages processed`);
fs.rmSync(path.join(root, "manti-1bac-sm-offline.zip"), { force: true });
if (process.platform === "win32") execFileSync("tar.exe", ["-a", "-cf", path.join(root, "manti-1bac-sm-offline.zip"), "."], { cwd: out });
else execFileSync("zip", ["-qr", path.join(root, "manti-1bac-sm-offline.zip"), "."], { cwd: out });
console.log("zip:", (fs.statSync(path.join(root, "manti-1bac-sm-offline.zip")).size / 1e6).toFixed(1), "MB");
