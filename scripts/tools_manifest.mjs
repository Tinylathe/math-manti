// Writes dist/tools-manifest.json: every file the tools need offline (pages, JS chunks, workers, CSS, fonts, assets).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
export function writeToolsManifest(dist, base = "/") {
  base = base.replace(/\/?$/, "/");
  const toUrl = f => base + path.relative(dist, f).split(path.sep).join("/");
  const walk = d => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
  const files = new Set(), queue = [];
  const addUrl = (u, from) => { // resolve a reference found inside a file served at `from`
    u = u.split("#")[0].split("?")[0]; if (!u || /^(https?:|data:|mailto:)/.test(u)) return;
    const abs = u.startsWith("/") ? path.join(dist, u.slice(base.length > 1 && u.startsWith(base) ? base.length : 1)) : path.resolve(path.dirname(from), u);
    let f = abs; if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    if (!f.startsWith(dist) || !fs.existsSync(f) || files.has(f)) return; files.add(f); queue.push(f);
  };
  for (const f of walk(path.join(dist, "outils")).filter(f => f.endsWith(".html"))) { files.add(f); queue.push(f); }
  addUrl(base + "favicon.svg", dist + "/x");
  for (const f of walk(path.join(dist, "tools-assets"))) { files.add(f); }
  while (queue.length) {
    const f = queue.pop(), txt = fs.readFileSync(f, "utf8"), ext = path.extname(f);
    if (ext === ".html") for (const m of txt.matchAll(/(?:href|src)="([^"#]+)"/g)) { if (/\.(css|js|svg|woff2?|wasm|json)$/.test(m[1].split("?")[0]) && !/^\/?(ex|ex-pdf|pdf)\//.test(m[1].replace(base, "")) ) addUrl(m[1], f); }
    else if (ext === ".js") for (const m of txt.matchAll(/["'`]((?:\.{1,2}\/|\/)[\w@.\-/]+\.(?:js|css|woff2?|wasm|json))["'`]/g)) addUrl(m[1], f);
    else if (ext === ".css") for (const m of txt.matchAll(/url\(["']?([^"')]+)["']?\)/g)) addUrl(m[1], f);
  }
  // Vite worker / asset references written as new URL("x.js", import.meta.url)
  for (const f of [...files].filter(f => f.endsWith(".js"))) for (const m of fs.readFileSync(f, "utf8").matchAll(/new URL\(["']([^"']+)["'],\s*import\.meta\.url\)/g)) addUrl(m[1], f);
  const list = [...files].map(toUrl).sort();
  const dirs = list.filter(u => u.endsWith("/index.html")).map(u => u.slice(0, -"index.html".length)); for (const d of dirs) list.push(d);
  const uniq = [...new Set(list)].filter(u => !/^\/?(ex|ex-pdf|pdf)\//.test(u.replace(base, "")));
  const hash = crypto.createHash("sha1"); for (const u of uniq) { const f = path.join(dist, u.slice(base.length)); try { hash.update(u).update(fs.statSync(f.endsWith("/") ? path.join(f, "index.html") : f).size.toString()); hash.update(fs.readFileSync(f.endsWith("/") ? path.join(f, "index.html") : f)); } catch { hash.update(u); } }
  const version = hash.digest("hex").slice(0, 12);
  const bytes = uniq.reduce((a, u) => { try { const f = path.join(dist, u.slice(base.length)); return a + fs.statSync(f.endsWith("/") ? path.join(f, "index.html") : f).size; } catch { return a; } }, 0);
  fs.writeFileSync(path.join(dist, "tools-manifest.json"), JSON.stringify({ version, bytes, files: uniq }));
  return { version, count: uniq.length, bytes };
}
