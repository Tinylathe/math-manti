// Download sheet: bottom sheet on phones, centred dialog on larger screens. PDFs are made in the browser, text files are prepared on the site (textes/).
import type { Ex } from "../lib/types";
import { defaults, type Filters } from "../lib/filters";
import { sortExercises } from "../lib/order";
import { BASE, IDX, OFFLINE, esc, lessonRankOf, lessonName, type Meta } from "./data";
import { exportPdf } from "./export";
import { downloadPdf, downloadImage } from "./download";
import { toast } from "./chrome";

const MiB = 1048576;
const size = (b: number) => (b < MiB ? `${Math.max(1, Math.round(b / 1024))} Ko` : `${(b / MiB >= 10 ? Math.round(b / MiB) : (b / MiB).toFixed(1)).toString().replace(".", ",")} Mo`);
const nf = (n: number) => n.toLocaleString("fr-FR");
const PBAR = `<style>.pbar{position:sticky;top:0;background:#fff;padding:10px 0;margin-bottom:8px;border-bottom:1px solid #ccc;font:14px system-ui,sans-serif;display:flex;gap:12px;align-items:center;flex-wrap:wrap}.pbar button{font:600 15px system-ui,sans-serif;min-height:44px;padding:0 18px;border:0;border-radius:10px;background:#B4533A;color:#fff}@media print{.pbar{display:none}}</style><div class="pbar"><button type="button" onclick="print()">Enregistrer en PDF</button><span>Choisissez « Enregistrer en PDF » dans la fenêtre d'impression.</span></div>`;
const CLS: Record<string, string> = { "1SM": "1ère Bac SM", "2SM": "2ème Bac SM" };

export interface SheetCtx { all: Ex[]; meta: Meta; cls: string; ex?: Ex; picked: string[]; opener?: HTMLElement | null }

function save(href: string, name: string) { const a = document.createElement("a"); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
export function saveBlob(blob: Blob, name: string) { const url = URL.createObjectURL(blob); save(url, name); setTimeout(() => URL.revokeObjectURL(url), 60000); (window as any).__lastDownload = { kind: name.split(".").pop(), name, size: blob.size }; }

/** the statements of `ids` taken out of the chapter files already prepared on the site (md: `## ID · …` blocks, html: `<article id>`) */
async function textFor(all: Ex[], ids: string[], kind: "md" | "html", title: string): Promise<Blob> {
  const by = new Map(all.map(e => [e.id, e])), files = new Map<string, string>(), parts = new Map<string, string>();
  let head = "";
  for (const id of ids) {
    const e = by.get(id)!, p = `${e.c[0]}/${e.l[0]}.${kind}`;
    if (!files.has(p)) files.set(p, await fetch(`${BASE}textes/${p}`).then(r => r.text()));
    const t = files.get(p)!;
    if (kind === "md") { const m = t.split("\n---\n\n"); for (const b of m) { const k = b.replace(/^# [^\n]*\n\n/, "").match(/^## (\S+) · /)?.[1]; if (k) parts.set(k, b.replace(/^# [^\n]*\n\n/, "")); } }
    else { head ||= t.slice(0, t.indexOf("<body>") + 6); for (const m of t.matchAll(/<article id="([^"]+)">[\s\S]*?<\/article>/g)) parts.set(m[1], m[0]); }
  }
  const blocks = ids.map(i => parts.get(i)).filter(Boolean) as string[];
  if(blocks.length!==ids.length) throw Error("Texte incomplet. Utilisez le PDF image.");
  const body = kind === "md" ? `# ${title}\n\n${blocks.join("\n---\n\n")}` : `${head.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)}<h1>${esc(title)}</h1>\n${blocks.join("\n")}\n</body></html>\n`;
  return new Blob([body], { type: kind === "md" ? "text/markdown;charset=utf-8" : "text/html;charset=utf-8" });
}

/** One PDF of a whole chapter (page de titre, ordre « récents »). */
export async function chapterPdf(all: Ex[], meta: Meta, cls: string, slug: string): Promise<Blob> {
  const l = sortExercises(all.filter(e => e.c[0] === cls && e.l[0] === slug), "recent", lessonRankOf(meta), meta.seed);
  const f: Filters = { ...defaults(), c: cls === "1SM" ? [] : [cls], l: [slug], n: [...new Set(l.map(e => e.lv))] };
  return exportPdf(l, meta, { titlePage: true, order: "recent", filters: f, title: `${CLS[cls]} · ${lessonName(meta, cls, slug)}` }, () => {});
}
export { save };

export function openSheet(c: SheetCtx) {
  const { all, meta, cls, ex } = c, S = meta.dl?.[cls], rank = lessonRankOf(meta), recent = (l: Ex[]) => sortExercises(l, "recent", rank, meta.seed);
  const picked = c.picked.map(id => all.find(e => e.id === id)).filter((e): e is Ex => !!e && e.c[0] === cls);
  const slug = ex ? ex.l[0] : null, C = slug ? S?.chapters[slug] : null, chap = slug ? lessonName(meta, cls, slug) : "";
  const btn = (label: string, act: string, off = false, cls = "") => `<button class="btn sm${cls}" type="button" data-act="${act}"${off ? " disabled" : ""}>${label}</button>`;
  const noText = (scope:string) => OFFLINE || (scope==="sel" ? picked : scope==="ex" ? [ex!] : all.filter(e=>e.c[0]===cls&&(scope==="cls"||e.l[0]===slug))).some(e=>e.scanOnly);   // text files are fetched from the site: not available from a file:// copy
  /** one PDF row (Texte = printable text with real formulas, Image = the sheet's images) + the other formats folded away */
  const block = (scope: string, sub: string, more: string) =>
    `<div class="dl-row"><div class="what"><b>PDF</b><small>${sub}</small></div><span class="dl-pair">${btn("Texte", `${scope}-print`, noText(scope))}${btn("Image", `${scope}-pdf`, false, " quiet")}</span></div>`
    + `<details class="dl-more"><summary>Autres formats</summary><div class="dl-alt">${more}${btn("HTML", `${scope}-html`, noText(scope), " quiet")}${btn("Markdown", `${scope}-md`, noText(scope), " quiet")}</div></details>`;
  const sec = (h: string, rows: string) => `<section class="dl-sec"><h3>${h}</h3>${rows}</section>`;
  const sz = (d: any) => (d ? ` (${size(d.pdf)})` : "");
  let h = `<div class="grip" aria-hidden="true"></div><button class="x" type="button" aria-label="Fermer">×</button><h2>Télécharger</h2>`;
  if (ex) h += sec(`Cet exercice <span class="id">${ex.id}</span>`, block("ex", ex.tr ? "Texte traduit, ou image de la traduction" : "Texte net, ou image de la feuille", btn(ex.tr ? "Image (arabe)" : "Image", "ex-img", false, " quiet")));
  if (picked.length) h += sec(`Ma feuille <span class="n">${nf(picked.length)} exercice${picked.length > 1 ? "s" : ""}</span>`, block("sel", "Formats sans barème ni en-tête personnalisé · page de titre en option", ""));
  if (C) h += sec(`Tout le chapitre · ${esc(chap)} <span class="n">${nf(C.n)} ex.</span>`, block("ch", `Texte, ou image${sz(C)} · page de titre`, ""));
  const nChap = S ? Object.keys(S.chapters).length : 0;
  h += sec(`Toute la ${CLS[cls]} <span class="n">${S ? nf(S.n) : ""} ex.</span>`, block("cls", `Texte, ou image${sz(S)} en ${nChap} fichiers`, ""));
  h += `<p class="dl-hint">Texte : dans la fenêtre d'impression, choisissez « Enregistrer en PDF ». Sans connexion : <a href="${BASE}hors-ligne/${IDX}">hors ligne</a>.</p>`;

  const scrim = document.createElement("div"); scrim.className = "scrim";
  const box = document.createElement("section"); box.className = "dl"; box.id = "dlsheet"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Télécharger"); box.innerHTML = h;
  const close = () => { scrim.remove(); box.remove(); document.removeEventListener("keydown", key); document.body.style.overflow = ""; if (c.opener?.isConnected) c.opener.focus(); };
  const key = (ev: KeyboardEvent) => {
    if (ev.key === "Escape") close();
    if (ev.key === "Tab") { const f = [...box.querySelectorAll<HTMLElement>("button:not([disabled]),a[href]")]; if (!f.length) return;
      if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); } }
  };
  scrim.addEventListener("click", close); box.querySelector(".x")!.addEventListener("click", close);

  const filtersOf = (l: Ex[]): Filters => ({ ...defaults(), c: cls === "1SM" ? [] : [cls], l: [...new Set(l.map(e => e.l[0]))], n: [...new Set(l.map(e => e.lv))] });
  const pdfOf = (l: Ex[], title: string, prog?: (i: number, n: number) => void) => exportPdf(l, meta, { titlePage: true, order: "recent", filters: filtersOf(l), title }, prog ?? (() => {}));
  const inChap = (s: string) => recent(all.filter(e => e.c[0] === cls && e.l[0] === s));
  /** the printable text (HTML + MathML) of a scope, as a string */
  async function htmlOf(scope: string): Promise<string> {
    if (scope === "ex") return (await textFor(all, [ex!.id], "html", `Exercice ${ex!.id}`)).text();
    if (scope === "sel") return (await textFor(all, recent(picked).map(e => e.id), "html", "Ma feuille")).text();
    return fetch(scope === "ch" ? `${BASE}textes/${cls}/${slug}.html` : `${BASE}textes/${cls}-enonces.html`).then(r => r.text());
  }
  async function act(a: string, w?: Window | null) {
    const [scope, kind] = a.split("-"), title = (n: string) => `${CLS[cls]} · ${n}`;
    if (kind === "print") {
      const html = await htmlOf(scope);
      if (!w || w.closed) return void saveBlob(new Blob([html], { type: "text/html;charset=utf-8" }), `${scope === "ex" ? ex!.id : scope === "sel" ? "ma-feuille" : scope === "ch" ? `${cls}-${slug}` : `${cls}-enonces`}.html`);
      w.document.open(); w.document.write(html.replace("<body>", `<body>${PBAR}`)); w.document.close();
      (window as any).__lastDownload = { kind: "print", name: "PDF texte", size: html.length };
      w.focus(); setTimeout(() => { try { w.print(); } catch {} }, 500); return;
    }
    if (a === "ex-pdf") return void (await downloadPdf(ex!, meta));
    if (a === "ex-img") return void (await downloadImage(ex!));
    if (scope === "ex") return void saveBlob(await textFor(all, [ex!.id], kind as any, `Exercice ${ex!.id}`), `${ex!.id}.${kind}`);
    if (scope === "sel") {
      const l = recent(picked);
      if (kind === "pdf") return void saveBlob(await pdfOf(l, "Ma feuille"), `ma-feuille-${l.length}ex.pdf`);
      return void saveBlob(await textFor(all, l.map(e => e.id), kind as any, "Ma feuille"), `ma-feuille.${kind}`);
    }
    if (scope === "ch") {
      if (kind === "pdf") return void saveBlob(await pdfOf(inChap(slug!), title(chap)), `${cls}-${slug}.pdf`);
      return void save(`${BASE}textes/${cls}/${slug}.${kind}`, `${cls}-${slug}.${kind}`);
    }
    if (scope === "cls") {
      if (kind !== "pdf") return void save(`${BASE}textes/${cls}-enonces.${kind}`, `${cls}-enonces.${kind}`);
      const slugs = Object.keys(S!.chapters), btn = box.querySelector<HTMLElement>('[data-act="cls-pdf"]')!;
      for (let i = 0; i < slugs.length; i++) {
        btn.textContent = `${i + 1} / ${slugs.length} chapitres`;
        saveBlob(await pdfOf(inChap(slugs[i]), title(lessonName(meta, cls, slugs[i]))), `${cls}-${slugs[i]}.pdf`);
        await new Promise(r => setTimeout(r, 450));   // browsers accept a series of downloads when they are spaced out
      }
    }
  }
  box.addEventListener("click", async ev => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>("button[data-act]"); if (!b || b.classList.contains("busy")) return;
    // the print window must be opened inside the tap itself, or the browser blocks it
    const w = b.dataset.act!.endsWith("-print") ? window.open("", "_blank") : null;
    if (w) w.document.write('<p style="font:16px system-ui;padding:2em">Préparation du texte…</p>');
    const label = b.textContent; b.classList.add("busy"); b.setAttribute("aria-busy", "true");
    try { await act(b.dataset.act!, w); toast(`Fichier prêt : <b>${(window as any).__lastDownload?.name ?? ""}</b>`); }
    catch (e) { toast("Échec : " + esc((e as Error).message)); }
    finally { b.classList.remove("busy"); b.removeAttribute("aria-busy"); if (b.dataset.act !== "cls-pdf" || label) b.textContent = b.dataset.act === "cls-pdf" ? "PDF" : label; }
  });
  document.addEventListener("keydown", key); document.body.style.overflow = "hidden";
  document.body.append(scrim, box); box.querySelector<HTMLElement>(".x")!.focus();
}
