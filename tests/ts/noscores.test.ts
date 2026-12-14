import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const out = path.join(path.resolve("out/tests"), "noscores-dist");
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const text = (html: string) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ");

describe("no numeric difficulty marks on the site", () => {
  execFileSync(process.execPath, ["node_modules/astro/astro.js", "build", "--outDir", out], { env: { ...process.env, SITE_VISIBILITY: "private" }, stdio: "pipe" });
  const pages = walk(out).filter(f => f.endsWith(".html"));
  it("no score like 13/20 or 'Difficulté : 12.5' in any page text", () => {
    for (const f of pages) {
      const t = text(fs.readFileSync(f, "utf8"));
      expect(t, f).not.toMatch(/\b\d{1,2}([.,]5)?\s*\/\s*20\b/);
      expect(t, f).not.toMatch(/difficult[ée]\s*:?\s*\d/i);
    }
  });
  it("no difficulty slider, no ratings option in the export dialog", () => {
    for (const f of ["parcourir/index.html"]) {
      const h = fs.readFileSync(path.join(out, f), "utf8");
      expect(h).not.toMatch(/type="range"/);
      expect(h).not.toMatch(/Afficher le niveau|notes?\b.*(inclure|masquer)/i);
      for (const lv of ["Simple", "Moyen", "Difficile"]) expect(h).toContain(lv);
    }
  });
  it("browser data carries no mark: only integer ranks, no 'difficulty' key, no thresholds", () => {
    const idx = JSON.parse(fs.readFileSync(path.join(out, "index.json"), "utf8"));
    expect(idx.length).toBeGreaterThan(20);
    for (const e of idx) { expect(Number.isInteger(e.d)).toBe(true); expect(e).not.toHaveProperty("difficulty"); expect(["simple", "moyen", "difficile"]).toContain(e.lv); }
    expect(fs.readFileSync(path.join(out, "meta.json"), "utf8")).not.toMatch(/simpleMax|moyenMax|difficulty/);
  });
});

describe("PDF export preserves original exercise images", () => {
  it("export.ts embeds JPEG bytes directly (no <canvas>, no toBlob/getImageData)", () => {
    const src = fs.readFileSync("src/scripts/export.ts", "utf8");
    const statements = src.replace(/async function lineImage[\s\S]*?\n  }/, "");
    expect(statements).not.toMatch(/createElement\("canvas"\)|toBlob|getImageData|toDataURL/);
    expect(statements).toContain("embedJpg(bytes)");
  });
  it("captions carry number, ID, optional allocated points, lesson and level", () => {
    const src = fs.readFileSync("src/scripts/export.ts", "utf8");
    expect(src).toMatch(/const cap = \[`\$\{pl\.index \+ 1\}\.`, e\.id, \.\.\.\(o\.sheet\?\.marks\[e\.id\]\?\[o\.sheet\.marks\[e\.id\]\+" pts"\]:\[\]\), lesson, LEVEL_LABEL\[e\.lv\]\]/);
  });
});

describe("interface cleanup", () => {
  it("no Progression page or nav link, no status buttons, no source/year line under list rows, no subtitle on the PDF title page", () => {
    expect(fs.existsSync(path.join(out, "progression"))).toBe(false);
    expect(fs.readFileSync(path.join(out, "index.html"), "utf8")).not.toMatch(/Progression|À revoir/);
    const listing = fs.readFileSync("src/scripts/listing.ts", "utf8");
    expect(listing).not.toMatch(/À faire|En cours|data-st|Source :|e\.cr\b|e\.yl/);
    expect(fs.readFileSync("src/scripts/export.ts", "utf8")).not.toContain("Énoncés seuls");
  });
});

describe("stateless library: no training sessions, no stored activity", () => {
  it("no session page, link, timer or session code", () => {
    expect(fs.existsSync(path.join(out, "session"))).toBe(false);
    expect(fs.existsSync("src/pages/session.astro")).toBe(false);
    for (const f of walk(out).filter(x => x.endsWith(".html"))) { const h = fs.readFileSync(f, "utf8"); expect(h, f).not.toMatch(/href="[^"]*session\/|Session chronométrée|Minuteur|role="timer"/); }
  });
  it("nothing is written to localStorage / sessionStorage / cookies / IndexedDB by the site code", () => {
    const walkSrc = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walkSrc(path.join(d, e.name)) : [path.join(d, e.name)]));
    for (const f of walkSrc("src")) expect(fs.readFileSync(f, "utf8"), f).not.toMatch(/localStorage|sessionStorage|document\.cookie|indexedDB/);
  });
  it("the exercise list is paginated: the listing renders 30 rows at a time", () => {
    expect(fs.readFileSync("src/scripts/listing.ts", "utf8")).toMatch(/const PAGE = 30/);
  });
});
