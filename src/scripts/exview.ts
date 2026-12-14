import { apply } from "./level";
import { parseQuery, applyFilters } from "../lib/filters";
import { sortExercises } from "../lib/order";
import { sameScope, scopeOf } from "../lib/classScope";
import { search } from "../lib/search";
import { loadData, loadSearch, lessonRankOf, BASE, IDX } from "./data";
import { openSheet } from "./dlsheet";
import { copyText } from "./copy";
import { placePill } from "./ui";
import { toast } from "./chrome";

const X = (window as any).__EX as { id: string; cls: string; tr: boolean; lesson: string; lv: string };
apply(scopeOf([X.cls]));
const id = X.id, tr = X.tr;
const qs = new URLSearchParams(location.search), from = qs.get("from") || "";
const originParams=new URLSearchParams(from);
const section=originParams.get("collection")||"";
const curated=["methodes","atlas","dictionnaire","defis","parcours"].includes(section);
function returnUrl(){
  const params=new URLSearchParams(originParams);
  params.delete("ids");params.delete("collection");
  if(X.cls==="2SM")params.set("c","2SM");else params.delete("c");
  const directory=curated?section+"/":section==="accueil"?"":"parcourir/";
  return BASE+directory+IDX+(params.size?"?"+params:"");
}
const sel = new Set((new URLSearchParams(location.hash.slice(1)).get("sel") || "").split(",").filter(Boolean));
const hash = () => (sel.size ? `#sel=${[...sel].join(",")}` : "");
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.getElementById(s) as T;
const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const WIDE = matchMedia("(min-width:1000px)"), PHONE = matchMedia("(max-width:760px)");
const txt = JSON.parse($("ex-text").textContent || "{}") as { md: string; plain: string };

// the list this exercise came from (filters + hand-picked selection travel in the URL)
for (const a of $$<HTMLAnchorElement>("a[data-carry]")) {
  const u = new URL(a.getAttribute("href")!, location.href);
  a.addEventListener("click", () => { if (a.id === "back" || a.id === "crumb-list") a.href = returnUrl() + hash(); else a.href = u.href.split("#")[0] + hash(); });
}
// error report: add the page address to the mail body
if (document.getElementById("report")) { const r = $<HTMLAnchorElement>("report"); const u = new URL(r.href); const cleanUrl = location.href.split(/[?#]/)[0];
  u.searchParams.set("body", `Exercice : ${id}\nAdresse : ${cleanUrl}\n\nProblème constaté :\n`);
  r.href = u.href.replace(/\+/g, "%20"); }
$("copy").addEventListener("click", async () => { const ok = await copyText(location.href.split(/[?#]/)[0], $("copy-msg")); toast(ok ? "Lien copié" : "Copie impossible"); });   // clean address: no ?from=, no #sel

// version switch: Image / Texte (/ Côte à côte on wide screens); in the URL as ?v=orig|fr|both, never stored
const sw = $("vswitch"), kind = $("kind"), panes = $("panes");
const KIND: Record<string, string> = tr
  ? { orig: "Feuille d'origine (arabe)", fr: "Traduction de l'original arabe · l'original fait foi", both: "Original arabe et traduction, côte à côte" }
  : { orig: "Image de l’énoncé", fr: "Texte de l’énoncé", both: "Image et texte de l’énoncé, côte à côte" };
let prevHref: string | null = null, nextHref: string | null = null, view = "";
const withV = (h: string) => { const u = new URL(h, location.href); u.searchParams.set("v", view); return u.pathname + u.search; };
function show(v: string, animate: boolean) {
  view = v;
  $$("button", sw).forEach(b => b.setAttribute("aria-checked", String(b.dataset.v === v)));
  panes.classList.toggle("both", v === "both");
  $$(".pane").forEach(pn => { const on = v === "both" || pn.dataset.pane === v; pn.setAttribute("aria-hidden", String(!on)); (pn as any).inert = !on; });
  kind.textContent = KIND[v]; placePill(sw, animate);
  const u = new URL(location.href); u.searchParams.set("v", v); history.replaceState(null, "", u.pathname + u.search + u.hash);
  for (const [el, h] of [[$("prev"), prevHref], [$("next"), nextHref]] as [HTMLAnchorElement, string | null][]) if (h) el.setAttribute("href", withV(h));
}
const v0 = qs.get("v");
show(v0 === "orig" || v0 === "fr" || (v0 === "both" && WIDE.matches) ? v0 : WIDE.matches ? "both" : tr ? "fr" : "orig", false);
sw.addEventListener("click", ev => { const b = (ev.target as HTMLElement).closest<HTMLButtonElement>("button"); if (b) show(b.dataset.v!, true); });
sw.addEventListener("keydown", ev => {
  if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
  ev.preventDefault(); ev.stopPropagation();
  const bs = $$<HTMLButtonElement>("button", sw).filter(b => b.offsetParent), k = bs.findIndex(b => b.getAttribute("aria-checked") === "true");
  const b = bs[(k + (ev.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length]; show(b.dataset.v!, true); b.focus();
});
WIDE.addEventListener("change", () => { if (!WIDE.matches && view === "both") show(tr ? "fr" : "orig", false); else placePill(sw, false); });
window.addEventListener("resize", () => placePill(sw, false));
if ("ResizeObserver" in window) new ResizeObserver(() => placePill(sw, false)).observe(sw);   // layout changes (sticky bar, wide screens)
document.fonts?.ready.then(() => placePill(sw, false));

// slim sticky bar on phones: the bar becomes fixed when its place scrolls out; the place keeps its height (no jump)
{ const hold = $("vbhold"), vb = $("viewbar");
  new IntersectionObserver(([en]) => {
    const stuck = PHONE.matches && !en.isIntersecting && en.boundingClientRect.top < 0;
    if (stuck === vb.classList.contains("stuck")) return;
    hold.style.height = stuck ? hold.offsetHeight + "px" : "";
    vb.classList.toggle("stuck", stuck); placePill(sw, false); requestAnimationFrame(() => placePill(sw, false));
  }).observe(hold); }

// copy menu: the statement as plain text or as Markdown + LaTeX
{ const cbtn = $("copy-text"), wrap = cbtn.parentElement!;
  const closeMenu = () => { wrap.querySelector(".menu")?.remove(); cbtn.setAttribute("aria-expanded", "false"); };
  cbtn.addEventListener("click", ev => {
    ev.stopPropagation(); if (wrap.querySelector(".menu")) return closeMenu();
    wrap.insertAdjacentHTML("beforeend", `<div class="menu" role="menu"><button role="menuitem" type="button" data-c="plain">Texte simple<small>ℝ, √, ≤ en caractères ordinaires : message, document</small></button><button role="menuitem" type="button" data-c="md">Markdown + LaTeX<small>Formules en LaTeX : éditeur, Overleaf, Obsidian…</small></button></div>`);
    cbtn.setAttribute("aria-expanded", "true"); wrap.querySelector<HTMLElement>(".menu button")!.focus();
    wrap.querySelector(".menu")!.addEventListener("click", async ev2 => {
      const b = (ev2.target as HTMLElement).closest<HTMLButtonElement>("button"); if (!b) return;
      const t = `${b.dataset.c === "md" ? txt.md : txt.plain}\n\n(Math Manti · ${id} · ${X.lesson})\n`;
      const ok = await copyText(t,null); closeMenu(); cbtn.focus();
      toast(ok ? `Texte copié <b>(${b.dataset.c === "md" ? "Markdown + LaTeX" : "texte simple"})</b> · ${t.length.toLocaleString("fr-FR")} caractères` : "Copie impossible dans ce navigateur.");
    });
  });
  document.addEventListener("click", ev => { if (!wrap.contains(ev.target as Node)) closeMenu(); });
  wrap.addEventListener("keydown", ev => {
    if (ev.key === "Escape") { closeMenu(); cbtn.focus(); }
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { const items = $$("button", wrap.querySelector(".menu") ?? wrap).filter(b => b.closest(".menu")); if (!items.length) return; ev.preventDefault(); const k = items.indexOf(document.activeElement as HTMLElement); items[(k + (ev.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus(); }
  }); }

// « Ma feuille »: the picked exercises live in the URL hash
const add = $("add");
const paint = () => {
  const on = sel.has(id);
  add.textContent = on ? "Retirer de ma feuille" : "Ajouter à ma feuille"; add.classList.toggle("primary", !on); add.classList.toggle("quiet", on);
  $("sel-n").textContent = `${sel.size} exercice${sel.size > 1 ? "s" : ""} sur ma feuille`;
  window.dispatchEvent(new Event("selchange"));
};
add.addEventListener("click", () => { const was = sel.has(id); was ? sel.delete(id) : sel.add(id); history.replaceState(null, "", location.pathname + location.search + hash()); paint(); if (!was) toast(`Ajouté à <b>Ma feuille</b> (${sel.size})`); });
paint();

// zoom, reading mode
const zoom = () => {
  const img = document.getElementById("img") as HTMLImageElement | null; if (!img) return;
  const z = document.createElement("div"); z.className = "zoom"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Image agrandie");
  z.innerHTML = `<img src="${img.src}" alt="Énoncé agrandi">`;
  const close = () => { z.remove(); document.removeEventListener("keydown", esc); };
  const esc = (k: KeyboardEvent) => { if (k.key === "Escape") close(); };
  z.addEventListener("click", close); document.addEventListener("keydown", esc); document.body.appendChild(z);
};
document.getElementById("sheet")?.addEventListener("click", zoom);
$("zoom").addEventListener("click", () => (view !== "fr" ? zoom() : toast("Le texte s'agrandit avec le zoom du navigateur (pincer sur téléphone) sans perdre en netteté.")));
$("focus").addEventListener("click", () => document.body.classList.toggle("focus"));
document.addEventListener("keydown", e => { if (e.key === "Escape") document.body.classList.remove("focus"); });

// swipe left / right on the statement: next / previous exercise (not on a wide formula)
{ let sx = 0, sy = 0, st = 0, skip = false;
  panes.addEventListener("touchstart", ev => { const t = ev.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); skip = !!(ev.target as HTMLElement).closest(".katex-display"); }, { passive: true });
  panes.addEventListener("touchend", ev => {
    const t = ev.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (skip || Math.abs(dx) < 70 || Math.abs(dx) < 1.6 * Math.abs(dy) || Date.now() - st > 800) return;
    const h = dx < 0 ? nextHref : prevHref; if (h) location.href = withV(h) + hash();
  }, { passive: true }); }

loadData().then(async ([all, meta]) => {
  const me = all.find(e => e.id === id);
  $("dl").addEventListener("click", ev => openSheet({ all, meta, cls: X.cls, ex: me, picked: [...sel], opener: ev.currentTarget as HTMLElement }));
  const known = { classes: new Set(meta.classes.map(c => c.class)), lessons: new Set(meta.lessons.map(l => l.slug)), sources: new Set(meta.sources) };
  const f = parseQuery(from, known);
  let hits: Map<string, number> | null = null;
  if (f.q) { try { const S = await loadSearch(scopeOf(f.c)); hits = new Map(search(S, f.q).map((i, k) => [S.items[i][0] as string, k])); } catch { hits = null; } }
  let list = sortExercises(applyFilters(all, f, hits ? new Set(hits.keys()) : undefined), f.o, lessonRankOf(meta), f.seed || meta.seed);
  if (hits && f.o === "recent") list = list.sort((a, b) => hits!.get(a.id)! - hits!.get(b.id)!);
  if (f.limit) list = list.slice(0, f.limit);
  if(curated){
    const byId=new Map(sameScope(all,id).map(e=>[e.id,e]));
    list=[...new Set((originParams.get("ids")||"").split(","))].flatMap(key=>byId.get(key)??[]);
    $("back").textContent="Retour à la sélection";
  }else if(!from) list=sortExercises(sameScope(all,id),"recent",lessonRankOf(meta),meta.seed);
  let i = list.findIndex(e => e.id === id);
  if (i < 0) { list = sortExercises(sameScope(all, id), "recent", lessonRankOf(meta), meta.seed); i = list.findIndex(e => e.id === id); }   // no ?from=: stay inside the exercise's class
  const go = (j: number) => (j >= 0 && j < list.length ? `${BASE}ex/${list[j].id}/${IDX}${from ? "?from=" + encodeURIComponent(from) : ""}` : null);
  prevHref = go(i - 1); nextHref = go(i + 1);
  for (const [el, href] of [[$("prev"), prevHref], [$("next"), nextHref]] as [HTMLAnchorElement, string | null][]) {
    if (href) { el.href = withV(href); el.addEventListener("click", () => (el.href = withV(href) + hash())); } else { el.setAttribute("aria-disabled", "true"); el.removeAttribute("href"); }
  }
  $("pos").textContent = `${i + 1}/${list.length}`;
  document.addEventListener("keydown", e => {
    if ((e.target as HTMLElement).closest("input,select,textarea,[role=radiogroup]")) return;
    if (e.key === "ArrowLeft" && prevHref) location.href = withV(prevHref) + hash();
    if (e.key === "ArrowRight" && nextHref) location.href = withV(nextHref) + hash();
  });
}).catch(() => {});
