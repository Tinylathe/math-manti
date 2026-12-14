// Exercise browser: filters, compact list (30 at a time), hand-picked selection, PDF export. State lives in the URL only.
import type { Ex } from "../lib/types";
import { parseQuery, toQuery, applyFilters, defaults, type Filters } from "../lib/filters";
import { sortExercises, groupLabel, type Order } from "../lib/order";
import { LEVEL_LABEL } from "../lib/levels";
import { loadData, loadSearch, lessonRankOf, esc, BASE, IDX, OFFLINE, type Meta } from "./data";
import { search, parseQuery as parseTokens, snippet, type Prepared, type Tok } from "../lib/search";
import { exportPdf } from "./export";
import { bindDownloads } from "./download";
import { copyText } from "./copy";
import "./level";   // evaluated first: sets the level (?c=) and the visible parts of the page
import { scopeOf, scopeParam, SCOPE_LABEL, type Scope } from "../lib/classScope";

const PAGE = 30;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>("filters"), listEl = $("list"), chipsEl = $("chips"), bk = $("basket"), drawer = $<HTMLDetailsElement>("fdrawer");

// hand-picked exercises (any chapter, any level): in memory and in the URL hash, nothing is stored in the browser
const basket = new Set<string>((new URLSearchParams(location.hash.slice(1)).get("sel") || "").split(",").filter(Boolean));
let viewBasket = false, exportBasket = false, seed = 0;
let all: Ex[] = [], meta: Meta, rank: Map<string, number>, current: Ex[] = [], shown = 0;
let cls: Scope = scopeOf([]);   // current level: 1SM unless the URL says c=2SM
const open = new Set<string>();
/** full-text search state for the current `q` (class index loaded on demand): rank by id, index into the plain texts, tokens */
let hit: { q: string; cls: string; S: Prepared; toks: Tok[]; rank: Map<string, number>; at: Map<string, number> } | null = null;
let otherLine = "";
const CLSS: Record<string, string> = { "1SM": "1ère Bac", "2SM": "2ème Bac" };
async function ensureHits(q: string) {
  if (!q) { hit = null; otherLine = ""; return; }
  if (hit && hit.q === q && hit.cls === cls) return;
  const S = await loadSearch(cls), idxs = search(S, q);
  hit = { q, cls, S, toks: parseTokens(q), rank: new Map(idxs.map((i, k) => [S.items[i][0] as string, k])), at: new Map(idxs.map(i => [S.items[i][0] as string, i])) };
}

function readForm(): Filters {
  const fd = new FormData(form), f = defaults();
  f.l = fd.getAll("l") as string[]; f.n = fd.getAll("n") as Filters["n"]; f.src = fd.getAll("src") as string[];
  f.c = cls === "1SM" ? [] : [cls];
  f.tr = ((fd.get("tr") as string) || "") as Filters["tr"]; f.q = ((fd.get("q") as string) || "").trim();
  f.limit = fd.get("lim") ? Math.max(1, parseInt(fd.get("max") as string, 10) || 10) : 0;
  f.o = (fd.get("o") as Order) || "recent"; f.seed = f.o === "random" ? seed : 0;
  return f;
}
function writeForm(f: Filters) {
  const set = (name: string, vals: string[]) => form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:not(:disabled)`).forEach(i => (i.checked = vals.includes(i.value)));
  set("l", f.l); set("n", f.n); set("src", f.src);
  form.querySelectorAll<HTMLInputElement>('input[name="tr"]').forEach(i => (i.checked = i.value === f.tr));
  (form.querySelector('input[name="q"]') as HTMLInputElement).value = f.q;
  (form.querySelector('select[name="o"]') as HTMLSelectElement).value = f.o;
  $<HTMLInputElement>("lim").checked = f.limit > 0; if (f.limit) $<HTMLInputElement>("max").value = String(f.limit);
  seed = f.seed;
}

/** Current selection: filtered, ordered, limited — exactly what is shown and exported. */
export function selection(f: Filters): Ex[] {
  const h = f.q && hit && hit.q === f.q && hit.cls === cls ? hit : null;
  let ordered = sortExercises(applyFilters(all, f, h ? new Set(h.rank.keys()) : undefined), f.o, rank, f.seed || meta.seed);
  if (h && f.o === "recent") ordered = ordered.sort((a, b) => (h.rank.get(a.id) ?? 1e9) - (h.rank.get(b.id) ?? 1e9));   // a search with no explicit order: best match first
  return f.limit ? ordered.slice(0, f.limit) : ordered;
}
const inScope = (e: Ex) => e.c.includes(cls);
/** hand-picked exercises of the current level (the #sel hash keeps the other level's picks untouched) */
const basketList = (o: Order) => sortExercises(all.filter(e => basket.has(e.id) && inScope(e)), o, rank, meta.seed);
const basketSize = () => (cls === "1SM" ? basket.size : all.filter(e => basket.has(e.id) && inScope(e)).length);

const snip = (id: string) => { const i = hit?.at.get(id); return i === undefined ? "" : `<p class="snip">${snippet(hit!.S.items[i][5] as string, hit!.toks)}</p>`; };
function rowHtml(e: Ex): string {
  const lesson = meta.lessons.find(l => l.class === e.c[0] && l.slug === e.l[0])?.label ?? e.t;
  const href = `${BASE}ex/${e.id}/${IDX}?from=${encodeURIComponent(location.search)}`;
  const note = [esc(e.doc), e.tr ? "traduit de l'arabe" : "", e.db ? "⚠ passage douteux [?]" : ""].filter(Boolean).join(" · ");
  const h = e.iw ? Math.round((e.ih * Math.min(e.iw, 760)) / e.iw) : 0;
  const prev = !open.has(e.id) ? "" : `<div class="preview">${e.iw
    ? `<img src="${BASE}${e.tr ? "ex-pdf/" + e.id + ".jpg" : "ex/" + e.id + ".webp"}" width="${Math.min(e.iw, 760)}" height="${h}" alt="Énoncé de l'exercice ${e.id} (${esc(lesson)})" decoding="async">
       <div class="row-actions"><button type="button" class="btn sm quiet" data-dl="img" data-id="${e.id}">Image</button><button type="button" class="btn sm quiet" data-dl="pdf" data-id="${e.id}">PDF</button></div>`
    : `<p class="small">Image de l'énoncé indisponible : ouvrir la fiche.</p>`}</div>`;
  return `<li id="r-${e.id}"><div class="item${basket.has(e.id) ? " sel" : ""}">
    <label class="pick"><input type="checkbox" data-pick="${e.id}" ${basket.has(e.id) ? "checked" : ""} aria-label="Sélectionner l'exercice ${e.id}"></label>
    <a class="open" href="${href}"><span class="id">${e.id}</span><span class="what"><b>${esc(lesson)}</b><small>${note}</small>${snip(e.id)}</span></a>
    <span class="right"><span class="lv lv-${e.lv}">${LEVEL_LABEL[e.lv]}</span><button type="button" class="peek" data-peek="${e.id}" aria-expanded="${open.has(e.id)}">${open.has(e.id) ? "Masquer" : "Aperçu"}</button></span></div>${prev}</li>`;
}

function chipsHtml(f: Filters): string {
  const lab = (slug: string) => meta.lessons.find(l => l.class === cls && l.slug === slug)?.label ?? meta.lessons.find(l => l.slug === slug)?.label ?? slug;
  const out: [string, string, string][] = [];
  f.l.forEach(v => out.push(["l", v, lab(v)])); f.n.forEach(v => out.push(["n", v, LEVEL_LABEL[v]])); f.src.forEach(v => out.push(["src", v, v]));
  if (f.tr) out.push(["tr", f.tr, f.tr === "1" ? "Traduits de l'arabe" : "Français d'origine"]);
  if (f.q) out.push(["q", f.q, `« ${f.q} »`]); if (f.limit) out.push(["lim", "", `Limite : ${f.limit}`]);
  $("fcount").textContent = out.length ? `(${out.length})` : "";
  return out.length ? out.map(([k, v, t]) => `<button type="button" data-rm="${k}" data-v="${esc(v)}" aria-label="Retirer le filtre ${esc(t)}">${esc(t)}</button>`).join("") + `<button type="button" class="reset" id="reset-chip">Réinitialiser</button>` : "";
}

function renderMore() {
  const o = readForm().o;
  let html = "", prevGroup = shown ? groupLabel(current[shown - 1], o) : null;
  const end = Math.min(current.length, shown + PAGE);
  for (let i = shown; i < end; i++) {
    const g = groupLabel(current[i], o);
    if (g && g !== prevGroup) html += `<li class="group-h">${esc(g)}</li>`;
    prevGroup = g; html += rowHtml(current[i]);
  }
  document.getElementById("more")?.remove();
  listEl.insertAdjacentHTML("beforeend", html);
  shown = end;
  if (io) { io.unobserve(sentinel); io.observe(sentinel); }
  if (shown < current.length)
    $("sentinel").insertAdjacentHTML("beforebegin", `<button type="button" class="btn more" id="more">Afficher ${Math.min(PAGE, current.length - shown)} de plus (${current.length - shown} restants)</button>`);
}

function syncBasket() {
  const n = basketSize();
  history.replaceState(null, "", location.pathname + location.search + (n ? `#sel=${[...basket].join(",")}` : ""));
  bk.classList.toggle("on", n > 0 || viewBasket); (bk as any).inert = !(n > 0 || viewBasket);
  $("bk-n").textContent = `${n} exercice${n > 1 ? "s" : ""} sur ma feuille`;
  const sh = document.getElementById("bk-sheet") as HTMLAnchorElement | null; if (sh) sh.href = `${BASE}feuille/${IDX}${location.search.includes("c=2SM") ? "?c=2SM" : ""}${n ? `#sel=${[...basket].join(",")}` : ""}`;
  $<HTMLButtonElement>("bk-export").disabled = n === 0;
  $("bk-view").textContent = viewBasket ? "Revenir à la liste" : "Voir ma feuille";
  $<HTMLButtonElement>("pick-all").disabled = current.length === 0 || viewBasket;
}

let upTok = 0;
async function update(push = true) {
  const f = readForm(), my = ++upTok;
  try { await ensureHits(f.q); } catch { hit = null; }
  if (my !== upTok) return;
  form.querySelectorAll<HTMLElement>(".opt").forEach(() => {});
  current = viewBasket ? basketList(f.o) : selection(f);
  const qs = toQuery(f);
  if (push) history.replaceState(null, "", (qs ? `?${qs}` : location.pathname) + (basket.size ? `#sel=${[...basket].join(",")}` : ""));
  $("count").textContent = String(current.length);
  $("count-label").textContent = viewBasket ? (current.length > 1 ? "exercices sélectionnés" : "exercice sélectionné") : current.length > 1 ? "exercices" : "exercice";
  chipsEl.innerHTML = chipsHtml(f);
  $<HTMLButtonElement>("export-btn").disabled = current.length === 0 || viewBasket;
  const prep = cls !== "1SM" && !all.some(inScope);
  listEl.innerHTML = current.length ? "" : prep ? `<li class="empty">Aucun exemple pour ce niveau.</li>` : `<li class="empty"><b>Aucun exercice ne correspond.</b>Retirez un filtre ou <a href="#" id="reset-link">réinitialisez la recherche</a>.<span id="other-line"></span></li>`;
  shown = 0; if (current.length) renderMore(); else if (f.q && !prep) otherClass(f.q, my);
  syncBasket();
}

/** nothing found in this level: say how many exercises the other level holds for the same words */
async function otherClass(q: string, my: number) {
  const oc = cls === "1SM" ? "2SM" : "1SM";
  try {
    const n = search(await loadSearch(oc), q).length; const el = document.getElementById("other-line");
    if (!el || my !== upTok || !n) return;
    el.innerHTML = `<br><br>0 exercice en ${CLSS[cls]} · <a href="${BASE}parcourir/${IDX}?${new URLSearchParams({ c: oc, q })}">${n.toLocaleString("fr-FR")} exercice${n > 1 ? "s" : ""} en ${CLSS[oc]} →</a>`;
  } catch { /* the line is optional */ }
}
// incremental loading: the next 30 when the end of the list comes into view (the button stays as a fallback)
const sentinel = $("sentinel");
const io = "IntersectionObserver" in window ? new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && document.getElementById("more")) renderMore(); }, { rootMargin: "600px" }) : null;
io?.observe(sentinel);

// level switched in the header: fresh filters for that level (the hand-picked selection is kept in the URL)
window.addEventListener("levelchange", ev => {
  if (!meta) return;
  cls = (ev as CustomEvent<Scope>).detail; seed = 0; viewBasket = false; writeForm(defaults()); update(false);
  history.replaceState(null, "", location.pathname + (scopeParam(cls) ? `?c=${scopeParam(cls)}` : "") + (basket.size ? `#sel=${[...basket].join(",")}` : ""));
});
const reset = () => { seed = 0; writeForm(defaults()); viewBasket = false; update(); };
listEl.addEventListener("change", ev => {
  const i = (ev.target as HTMLElement).closest<HTMLInputElement>("input[data-pick]"); if (!i) return;
  if (i.checked) basket.add(i.dataset.pick!); else basket.delete(i.dataset.pick!);
  i.closest(".item")!.classList.toggle("sel", i.checked);
  if (viewBasket && !i.checked) { update(false); return; }
  syncBasket();
});
listEl.addEventListener("click", ev => {
  const t = ev.target as HTMLElement;
  const a = t.closest<HTMLAnchorElement>("a.open");
  if (a) { a.href = a.href.split("#")[0] + (basket.size ? `#sel=${[...basket].join(",")}` : ""); return; }
  const pk = t.closest<HTMLElement>("[data-peek]");
  if (pk) { const id = pk.dataset.peek!; open.has(id) ? open.delete(id) : open.add(id); const li = $("r-" + id); const e = all.find(x => x.id === id)!; li.outerHTML = rowHtml(e); return; }
  if (t.id === "more") renderMore(); if (t.id === "reset-link") { ev.preventDefault(); reset(); }
});
chipsEl.addEventListener("click", ev => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>("button"); if (!b) return;
  if (b.id === "reset-chip") { reset(); return; }
  const k = b.dataset.rm!, v = b.dataset.v!;
  if (k === "l" || k === "n" || k === "src") form.querySelectorAll<HTMLInputElement>(`input[name="${k}"]`).forEach(i => { if (i.value === v) i.checked = false; });
  else if (k === "tr") form.querySelectorAll<HTMLInputElement>('input[name="tr"]').forEach(i => (i.checked = i.value === ""));
  else if (k === "q") (form.querySelector('input[name="q"]') as HTMLInputElement).value = "";
  else if (k === "lim") $<HTMLInputElement>("lim").checked = false;
  update();
});
form.querySelectorAll<HTMLButtonElement>("button[data-all]").forEach(btn => btn.addEventListener("click", () => {
  const boxes = [...form.querySelectorAll<HTMLInputElement>(`input[name="${btn.dataset.all}"]`)];
  const every = boxes.every(i => i.checked); boxes.forEach(i => (i.checked = !every)); update();
}));
let timer = 0;
form.addEventListener("input", () => { clearTimeout(timer); timer = window.setTimeout(() => { if (viewBasket) viewBasket = false; update(); }, 140); });
$("reset").addEventListener("click", reset);
$("pick-all").addEventListener("click", () => {
  current.forEach(e => basket.add(e.id));
  listEl.querySelectorAll<HTMLInputElement>("input[data-pick]").forEach(i => { i.checked = basket.has(i.dataset.pick!); i.closest(".item")!.classList.toggle("sel", i.checked); });
  syncBasket();
});
// copy links: current filters (no selection) / filters + hand-picked selection
$("copy-filter").addEventListener("click", () => copyText(location.href.split("#")[0], $("copy-msg")));
$("bk-copy").addEventListener("click", () => copyText(location.href, $("copy-msg2")));
$("bk-clear").addEventListener("click", () => { basket.clear(); viewBasket = false; update(false); });
$("bk-view").addEventListener("click", () => { viewBasket = !viewBasket; update(false); });
bindDownloads(listEl, id => all.find(e => e.id === id), () => meta);

// phone: the filter panel starts collapsed
const mq = matchMedia("(max-width:860px)");
drawer.open = !mq.matches; mq.addEventListener("change", m => { drawer.open = !m.matches; });

// export (the same engine for the results and for the hand-picked exercises)
const dlg = $<HTMLDialogElement>("export-dlg");
function openExport(basketMode: boolean) {
  exportBasket = basketMode;
  const n = basketMode ? basketSize() : current.length;
  if (n === 0) return;
  $<HTMLSelectElement>("export-order").value = readForm().o;
  $("export-count").textContent = basketMode ? `${n} exercice${n > 1 ? "s" : ""} sélectionné${n > 1 ? "s" : ""} à la main.` : `${n} exercice${n > 1 ? "s" : ""} dans les résultats.` + (n > 400 ? " Plus de 400 exercices : la génération peut être longue." : "");
  $("export-msg").textContent = ""; dlg.showModal();
}
$("export-btn").addEventListener("click", () => openExport(false));
$("bk-export").addEventListener("click", () => openExport(true));
dlg.addEventListener("close", () => { exportBasket = false; });
$("export-go").addEventListener("click", async () => {
  const fd = new FormData($("export-form") as HTMLFormElement);
  const f0 = { ...readForm(), o: fd.get("order") as Order };
  const list = exportBasket ? basketList(f0.o) : selection(f0);
  const f = exportBasket ? { ...f0, l: [...new Set(list.map(e => e.l[0]))], n: [...new Set(list.map(e => e.lv))] } : f0;
  const bar = $("export-bar"), msg = $("export-msg"), go = $<HTMLButtonElement>("export-go");
  go.disabled = true; bar.hidden = false; msg.textContent = "Préparation…";
  try {
    const blob = await exportPdf(list, meta, { titlePage: !!fd.get("title"), order: f.o, filters: f, title: String(fd.get("doc-title") || ""), subtitle: String(fd.get("doc-subtitle") || "") },
      (i, n) => { (bar.firstElementChild as HTMLElement).style.width = `${(100 * i) / n}%`; msg.textContent = `Images : ${i} / ${n}`; });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `serie-bac-maths-${list.length}ex.pdf`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    msg.textContent = `PDF prêt : ${list.length} exercices.`;
    (window as any).__lastExport = { ids: list.map(e => e.id), size: blob.size };
  } catch (e) { msg.textContent = "Échec de la génération : " + (e as Error).message; }
  finally { go.disabled = false; }
});

loadData().then(([ex, m]) => {
  all = ex; meta = m; rank = lessonRankOf(m);
  const known = { classes: new Set(m.classes.map(c => c.class)), lessons: new Set(m.lessons.map(l => l.slug)), sources: new Set(m.sources) };
  const f0 = parseQuery(location.search, known); cls = scopeOf(f0.c);
  writeForm(f0);
  update(false);
}).catch(() => { listEl.innerHTML = '<li class="empty">Impossible de charger les données (index.json).</li>'; });
