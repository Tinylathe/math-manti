// Turns sample/exercises.md into what the site reads: data/exercises.json, public/ex/*.webp and public/ex-pdf/*.jpg.
// The result is committed. To rebuild after editing, run npx playwright install chromium and npm run sample.
// To use the Chrome you already have instead: BROWSER=chrome npm run sample
import fs from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { renderMdMath } from "../src/lib/mdmath.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const cfg = JSON.parse(fs.readFileSync("site.config.json", "utf8"));
const topics = Object.fromEntries(fs.readFileSync("config/lessons.csv", "utf8").split(/\r?\n/).filter(l => l.startsWith("1SM,"))
  .map(l => l.split(",")).map(c => [c[1], c[2]]));
const DPI = 150;

const items = fs.readFileSync("sample/exercises.md", "utf8").split(/^## /m).slice(1).map((block, i) => {
  const [head, ...body] = block.split(/\r?\n/);
  const [lessons, difficulty, year] = head.split("|").map(s => s.trim());
  return { id: `1SM-S${String(i + 1).padStart(3, "0")}`, n: i + 1, lessons: lessons.split(/,\s*/), difficulty: +difficulty,
    year: year === "-" ? null : +year, md: body.join("\n").trim() };
});
for (const x of items) for (const l of x.lessons) if (!topics[l]) throw new Error(`${x.id}: unknown chapter "${l}"`);

for (const d of ["public/ex", "public/ex-pdf"]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${pathToFileURL("node_modules/katex/dist/katex.min.css")}">
<style>body{margin:0}#ex{width:500px;padding:8px 10px;background:#fff;color:#111;font:14px/1.55 Georgia,serif}
#ex p{margin:.35em 0}#ex ol{margin:.35em 0;padding-left:1.6em}#ex li{margin:.35em 0}.katex{font-size:1.1em}</style><div id="ex"></div>`;
fs.mkdirSync("out", { recursive: true });
fs.writeFileSync("out/sample.html", html);
const browser = await chromium.launch({ channel: process.env.BROWSER });
const page = await browser.newPage({ deviceScaleFactor: 2 });
await page.goto(String(pathToFileURL("out/sample.html")));

const records = [];
for (const x of items) {
  await page.evaluate(async h => { document.getElementById("ex").innerHTML = h; await document.fonts.ready; },
    `<p><b>Exercice ${x.n}</b></p>` + renderMdMath(x.md));
  const jpg = await page.locator("#ex").screenshot({ type: "jpeg", quality: 88 });
  const png = await page.locator("#ex").screenshot();
  const r = await page.evaluate(async b64 => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; c.getContext("2d").drawImage(img, 0, 0);
    return { w: img.width, h: img.height, webp: c.toDataURL("image/webp", 0.85).split(",")[1] };
  }, png.toString("base64"));
  fs.writeFileSync(`public/ex-pdf/${x.id}.jpg`, jpg);
  fs.writeFileSync(`public/ex/${x.id}.webp`, Buffer.from(r.webp, "base64"));
  records.push({ id: x.id, classes: ["1SM"], space: "SM", topic: topics[x.lessons[0]], lessons: x.lessons, source: "Exemples",
    document: "Exercices d'exemple", label: `Exercice ${x.n}`, difficulty: x.difficulty,
    level: x.difficulty <= cfg.LEVELS.simpleMax ? "simple" : x.difficulty <= cfg.LEVELS.moyenMax ? "moyen" : "difficile",
    year: x.year, yearLabel: x.year && `${x.year}-${x.year + 1}`, credit: "Exemple", driveLink: "", pdfLocal: null, pdfPage: null,
    image: `ex/${x.id}.webp`, original: null, translated: false, text: x.md, doubtful: false, hidePublic: false, wide: true,
    iw: r.w, ih: r.h, dpi: DPI, docId: "exemples" });
}
await browser.close();
fs.mkdirSync("data", { recursive: true });
fs.writeFileSync("data/exercises.json", JSON.stringify(records, null, 1) + "\n");
console.log(records.length, "exercises");
