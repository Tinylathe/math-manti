import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const out = path.join(path.resolve("out/tests"), "deploy-test");
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

describe("public deploy build", () => {
  fs.rmSync(out, { recursive: true, force: true });
  execFileSync(process.execPath, ["scripts/build_deploy.mjs", "--out", out], { env: { ...process.env, SITE_VISIBILITY: "public", PERMISSION_NOTE: "Exemples écrits pour les tests" }, stdio: "pipe" });
  const cfg = JSON.parse(fs.readFileSync("site.config.json", "utf8"));
  const html = walk(out).filter(f => f.endsWith(".html") && path.basename(f) !== "404.html").map(f => fs.readFileSync(f, "utf8")).join("\n").replace(/&#39;/g, "'");
  it("is indexable, with titles, descriptions, À propos and no footer remark", () => {
    expect(html).not.toContain("noindex");
    expect(html).not.toContain("Usage personnel");
    expect(html).not.toMatch(/Exercices issus des documents|<footer/);
    expect(fs.readFileSync(path.join(out, "robots.txt"), "utf8")).toContain("Allow: /");
    expect(fs.readFileSync(path.join(out, "sitemap.xml"), "utf8")).toContain("<urlset");
    const about = fs.readFileSync(path.join(out, "a-propos/index.html"), "utf8");
    expect(about).toContain("Exemples écrits pour les tests");
    const ex = fs.readFileSync(path.join(out, "ex/1SM-S001/index.html"), "utf8");
    expect(ex).toMatch(/<meta name="description" content="[^"]+"/);
    expect(ex).not.toMatch(/href="(?:https?:|mailto:)/);
  });
  it("404 page exists and stays noindex; cache headers are shipped", () => {
    expect(fs.readFileSync(path.join(out, "404.html"), "utf8")).toMatch(/noindex/);
    const h = fs.readFileSync(path.join(out, "_headers"), "utf8");
    expect(h).toMatch(/\/_astro\/\*\s+Cache-Control: public, max-age=31536000, immutable/);
    expect(h).toMatch(/\/ex\/\*\.webp\s+Cache-Control: public, max-age=86400, must-revalidate/);
    expect(h).not.toMatch(/ex.*immutable\s*$/m);
  });
  it("has no /progress page and no work data", () => {
    expect(fs.existsSync(path.join(out, "progress"))).toBe(false);
    expect(fs.existsSync(path.join(out, "progress.json"))).toBe(false);
    expect(walk(out).some(f => f.split(path.sep).includes("work") || f.endsWith("state.json"))).toBe(false);
  });
  it("shows the credit on every exercise page", () => {
    const idx = JSON.parse(fs.readFileSync(path.join(out, "index.json"), "utf8"));
    for (const e of idx) expect(fs.readFileSync(path.join(out, `ex/${e.id}/index.html`), "utf8")).toContain(e.cr);
  });
  it("ships only the sample images, with searchable text and working offline manifests", () => {
    const samples = JSON.parse(fs.readFileSync("data/exercises.json", "utf8"));
    const ids = samples.map((e: { id: string }) => e.id);
    for (const [dir, ext] of [["ex", ".webp"], ["ex-pdf", ".jpg"]]) {
      expect(fs.readdirSync(path.join(out, dir)).filter(f => f.endsWith(ext)).sort()).toEqual(ids.map((id: string) => id + ext).sort());
    }
    const json = (file: string) => JSON.parse(fs.readFileSync(path.join(out, file), "utf8"));
    expect(json("search-1SM.json").items.map((row: string[]) => row[0])).toEqual(ids);
    expect(json("search-2SM.json").items).toEqual([]);
    for (const url of [...json("site-manifest.json").core, ...json("tools-manifest.json").files]) {
      expect(fs.existsSync(path.join(out, url)), url).toBe(true);
    }
  });
  it("keeps the other classes accessible without empty downloads", () => {
    for (const cls of ["2sm", "1sc", "2pc"]) {
      expect(fs.readFileSync(path.join(out, cls, "index.html"), "utf8")).toContain("pas d’exercices pour ce niveau");
    }
    expect(fs.existsSync(path.join(out, "textes/2SM-enonces.md"))).toBe(false);
  });
  it("stays within host limits and PDF copies are only the referenced ones", () => {
    const files = walk(out);
    expect(files.length).toBeLessThan(20000);
    for (const f of files) expect(fs.statSync(f).size).toBeLessThanOrEqual(25 * 1024 * 1024);
    const idx = JSON.parse(fs.readFileSync(path.join(out, "index.json"), "utf8"));
    const used = new Set(idx.map((e: any) => e.pdf && path.basename(e.pdf)).filter(Boolean));
    if (fs.existsSync(path.join(out, "pdf"))) for (const f of fs.readdirSync(path.join(out, "pdf"))) expect(used.has(f)).toBe(true);
  });
});
