import { defineConfig } from "astro/config";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { writeToolsManifest } from "./scripts/tools_manifest.mjs";
import { writeSiteManifest } from "./scripts/site_manifest.mjs";

const cfg = JSON.parse(fs.readFileSync(new URL("./site.config.json", import.meta.url), "utf8"));
const mode = process.env.SITE_VISIBILITY || cfg.SITE_VISIBILITY;
// sitemap.xml only exists in public builds
const noSitemap = { name: "no-sitemap", hooks: { "astro:build:done": ({ dir }) => { if (mode !== "public") fs.rmSync(new URL("sitemap.xml", dir), { force: true }); } } };
// offline manifest of the mathematical tools (pages + chunks + workers + fonts)
const toolsManifest = { name: "tools-manifest", hooks: { "astro:build:done": ({ dir }) => { const r = writeToolsManifest(fileURLToPath(dir).replace(/\/$/, ""), cfg.basePath || "/"); console.log(`[outils] manifest ${r.version}: ${r.count} fichiers, ${(r.bytes / 1048576).toFixed(2)} Mo`); } } };
// offline manifest of the whole site (core files + image lists); must run after the tools manifest and sitemap clean-up
const siteManifest = { name: "site-manifest", hooks: { "astro:build:done": ({ dir }) => { const r = writeSiteManifest(fileURLToPath(dir).replace(/\/$/, ""), cfg.basePath || "/"); console.log(`[hors ligne] site ${r.version}: ${r.core} entrées, ${(r.coreBytes / 1048576).toFixed(1)} Mo ; images ${r.images} (${(r.imagesBytes / 1048576).toFixed(1)} Mo) ; images PDF ${r.pdfImages} (${(r.pdfImagesBytes / 1048576).toFixed(1)} Mo)`); } } };
export default defineConfig({
  integrations: [noSitemap, toolsManifest, siteManifest],
  site: cfg.siteUrl || undefined,
  base: cfg.basePath || "/",
  build: { format: "directory", inlineStylesheets: "auto" },
  vite: { build: { assetsInlineLimit: 0 }, resolve: { alias: { "jsxgraph-core": fileURLToPath(new URL("./node_modules/jsxgraph/distrib/jsxgraphcore.mjs", import.meta.url)), "jsxgraph-css": fileURLToPath(new URL("./node_modules/jsxgraph/distrib/jsxgraph.css", import.meta.url)) } } },
  devToolbar: { enabled: false },
});
