import { describe, it, expect } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function build(mode: string, out: string, extra: Record<string, string> = {}) {
  fs.rmSync(out, { recursive: true, force: true });
  return spawnSync(process.execPath, ["node_modules/astro/astro.js", "build", "--outDir", out], { env: { ...process.env, SITE_VISIBILITY: mode, ...extra }, encoding: "utf8" });
}
const NO_FOOTER = /Exercices issus des documents|Usage personnel|usage personnel|ne pas diffuser|<footer/;

describe("visibility modes", () => {
  it("default config is private", () => {
    expect(JSON.parse(fs.readFileSync("site.config.json", "utf8")).SITE_VISIBILITY).toBe("private");
  });
  it("private: noindex, robots disallow all, no sitemap, no footer remark", () => {
    expect(build("private", path.join(path.resolve("out/tests"), "vis-private")).status).toBe(0);
    const home = fs.readFileSync(path.join(path.resolve("out/tests"), "vis-private/index.html"), "utf8");
    expect(home).toContain('<meta name="robots" content="noindex,nofollow"');
    expect(home).not.toMatch(NO_FOOTER);
    expect(fs.readFileSync(path.join(path.resolve("out/tests"), "vis-private/robots.txt"), "utf8")).toContain("Disallow: /");
    expect(fs.existsSync(path.join(path.resolve("out/tests"), "vis-private/sitemap.xml"))).toBe(false);
    expect(home).not.toMatch(/googletagmanager|google-analytics/);
  }, 180000);
  it("unlisted: noindex, no sitemap, prints a warning", () => {
    const r = build("unlisted", path.join(path.resolve("out/tests"), "vis-unlisted"));
    expect(r.status).toBe(0);
    expect(r.stdout + r.stderr).toMatch(/unlisted/);
    expect(fs.readFileSync(path.join(path.resolve("out/tests"), "vis-unlisted/index.html"), "utf8")).toContain("noindex");
    expect(fs.existsSync(path.join(path.resolve("out/tests"), "vis-unlisted/sitemap.xml"))).toBe(false);
  }, 180000);
  it("public: indexable with sitemap, still no footer remark", () => {
    expect(build("public", path.join(path.resolve("out/tests"), "vis-public"), { PERMISSION_NOTE: "Exemples" }).status).toBe(0);
    const home = fs.readFileSync(path.join(path.resolve("out/tests"), "vis-public/index.html"), "utf8");
    expect(home).not.toContain("noindex");
    expect(home).not.toMatch(NO_FOOTER);
    expect(fs.readFileSync(path.join(path.resolve("out/tests"), "vis-public/robots.txt"), "utf8")).toContain("Allow: /");
    expect(fs.readFileSync(path.join(path.resolve("out/tests"), "vis-public/sitemap.xml"), "utf8")).toContain("<urlset");
  }, 180000);
  it("public build fails when PERMISSION_NOTE is empty", () => {
    const r = build("public", path.join(path.resolve("out/tests"), "vis-public-fail"), { PERMISSION_NOTE: "" });
    expect(r.status).not.toBe(0);
    expect(r.stdout + r.stderr).toMatch(/PERMISSION_NOTE/);
  }, 180000);
});
