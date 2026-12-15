// Home: search in all the statements of the chosen level, entry cards (exercise of the day, random, hardest). State lives in the URL (?q=), nothing is stored.
import "./level";
import { BASE, IDX, OFFLINE, loadData, loadSearch, esc } from "./data";
import { buildHome, type Home } from "../lib/home";
import { parseQuery, search, snippet, exactId } from "../lib/search";
import { areaOf } from "../lib/areas";
import { LEVEL_LABEL } from "../lib/levels";
import { withScope, type Scope } from "../lib/classScope";

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const input = $<HTMLInputElement>("#q"), res = $("#results"), browse = $("#browse"), kbd = $("#sform kbd"), clear = $("#sform .clear"), hero = $("#hero");
const LV = ["simple", "moyen", "difficile"] as const;
const CLSS: Record<string, string> = { "1SM": "1ère Bac", "2SM": "2ème Bac" };
const nf = (n: number) => n.toLocaleString("fr-FR");
const scope = (): Scope => (document.body.dataset.scope as Scope) || "1SM";
const other = (c: string): Scope => (c === "1SM" ? "2SM" : "1SM");
const href = (id: string) => `${BASE}ex/${id}/${IDX}`;
const urlFor = (q: string, cls: string) => { const p = new URLSearchParams(); if (cls !== "1SM") p.set("c", cls); if (q) p.set("q", q); return location.pathname + (p.size ? "?" + p : ""); };

async function loadHome(): Promise<Home> {
  if (!OFFLINE) {
    try {
      const response = await fetch(BASE + "home.json");
      if (response.ok) return await response.json();
    } catch { /* An older offline cache may only have index.json and meta.json. */ }
  }
  const [all, meta] = await loadData();
  return buildHome(all, meta.lessons);
}
const home = loadHome();

let raf = 0, lastRun = 0;
async function run(typed: boolean) {
  if (!input.isConnected) return;
  const q = input.value.trim(), cls = scope(), my = ++lastRun;
  history.replaceState(null, "", urlFor(q, cls) + location.hash);
  kbd.hidden = !!input.value; clear.hidden = !input.value; browse.hidden = !!q; hero.classList.toggle("searching", !!q);
  if (!q) { res.innerHTML = ""; return; }
  const data = await home;
  if (!input.isConnected || my !== lastRun) return;
  const { items, chapters: L } = data[cls];
  const ex = exactId(q, items.map(([id]) => id));
  if (typed && ex?.unique) { location.href = href(ex.id)+location.hash; return; }   // an exact ID opens the exercise (never on page load: Back must not loop)
  res.setAttribute("aria-busy", "true");
  res.innerHTML = `<div class="rhead"><span class="small">Chargement de l'index de recherche (une seule fois)…</span></div>${'<div class="skel"></div>'.repeat(3)}`;
  const S = await loadSearch(cls, L);
  res.setAttribute("aria-busy", "false");
  if (!input.isConnected || my !== lastRun) return;
  const hits = search(S, q), toks = parseQuery(q);
  if (hits.length) {
    const row = (i: number, k: number) => {
      const [id, li, lv, , tr, text] = S.items[i] as [string, number, number, number, number, string];
      const l = L[li], a = areaOf(l?.slug ?? "");
      return `<li style="--i:${k}"><a class="hit a-${a}" href="${href(id)}?from=${encodeURIComponent(location.search+"&collection=accueil")}${esc(location.hash)}"><div class="meta"><span class="id">${id}</span><b class="ch">${esc(l?.label ?? "")}</b><span class="lv lv-${LV[lv]}">${LEVEL_LABEL[LV[lv]]}</span>${tr ? '<span class="xtag ar">Traduit de l\'arabe</span>' : ""}<span class="go">Ouvrir →</span></div><p class="snip">${snippet(text, toks)}</p></a></li>`;
    };
    const more = hits.length > 8 ? `<a class="btn quiet more" href="${BASE}parcourir/${IDX}?${new URLSearchParams({ ...(cls !== "1SM" ? { c: cls } : {}), q })}">Voir les ${nf(hits.length)} résultats</a>` : "";
    res.innerHTML = `<div class="rhead"><span class="count">${nf(hits.length)}</span><span>exercice${hits.length > 1 ? "s contiennent" : " contient"} « ${esc(q)} »</span><span class="small sp">${CLSS[cls]}</span></div><ol class="list reveal">${hits.slice(0, 8).map(row).join("")}</ol>${more}`;
    const moreLink=res.querySelector<HTMLAnchorElement>("a.more");
    if(moreLink)moreLink.hash=location.hash;
    return;
  }
  const oc = other(cls);
  res.innerHTML = `<div class="rhead"><span class="count">0</span><span>exercice en ${CLSS[cls]}</span><span class="small sp">${CLSS[oc]} : recherche…</span></div>`;
  const n2 = search(await loadSearch(oc, data[oc].chapters), q).length;
  if (!input.isConnected || my !== lastRun) return;
  const h2 = `${location.pathname}?${new URLSearchParams({ ...(oc !== "1SM" ? { c: oc } : {}), q })}`;
  res.innerHTML = `<div class="rhead"><span class="count">0</span><span>exercice en ${CLSS[cls]}</span>${n2 ? `<span class="sep">·</span><a class="other" href="${h2}">${nf(n2)} exercice${n2 > 1 ? "s" : ""} en ${CLSS[oc]} →</a>` : ""}</div>
    <div class="empty"><b>Aucun énoncé de ${CLSS[cls]} ne contient « ${esc(q)} ».</b>${n2 ? `Cette notion est au programme de ${CLSS[oc]} : <a href="${h2}">voir les ${nf(n2)} résultats</a>.` : "Essayez un mot plus court ou le début du mot (« dériv »)."}</div>`;
}
input.addEventListener("input", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => run(true)); });
$("#sform").addEventListener("submit", async ev => {
  ev.preventDefault();
  const data = await home;
  const ex = exactId(input.value, data[scope()].items.map(([id]) => id));
  if (ex) { location.href = href(ex.id)+location.hash; return; }
  input.blur(); run(false);
});
clear.addEventListener("click", () => { input.value = ""; run(false); input.focus(); });
document.querySelectorAll<HTMLButtonElement>(".sugg button").forEach(b => b.addEventListener("click", () => { input.value = b.textContent!; run(false); }));
document.addEventListener("keydown", e => { if (e.key === "/" && !(e.target as HTMLElement).closest("input,textarea,select")) { e.preventDefault(); input.focus(); } });

// entry cards: exercise of the day (hash of the local date over the numerically sorted ids of the level), counts of the level
async function entries() {
  const data = await home;
  const cls = scope(), box = $("#entries"), { items, chapters } = data[cls];
  const d = new Date(), key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  let h = 2166136261; for (const c of key) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const daily = $<HTMLAnchorElement>("#daily");
  if (!items.length) { daily.hidden = true; } else {
    daily.hidden = false; const [id, lesson, level] = items[h % items.length];
    daily.href = withScope(href(id), cls).replace(/\?c=1SM$/, "");
    $("#daily-id").textContent = id; $("#daily-sub").textContent = `${chapters[lesson]?.label ?? ""} · ${LEVEL_LABEL[level]}`;
  }
  const hard = +(box.dataset[cls === "1SM" ? "hard1" : "hard2"] || 0), n = +(box.dataset[cls === "1SM" ? "n1" : "n2"] || 0);
  $("#hard-n").textContent = `Les ${nf(hard)} plus difficiles`; $("#all-n").textContent = `${nf(n)} exercices`;
  $("#hardest").hidden = !hard; $("#random").hidden = !n; $("#all").hidden = !n;
}
$("#random").addEventListener("click", e => { const a = e.currentTarget as HTMLAnchorElement; a.href = a.href.split("&seed=")[0] + "&seed=" + Math.floor(Math.random() * 1e9); });
entries().catch(() => ($("#daily").hidden = true));
window.addEventListener("levelchange", () => { entries().catch(() => {}); if (input.value.trim()) run(false); });
// a ?q= in the address fills the field (never redirects on load)
const q0 = new URLSearchParams(location.search).get("q");
if (q0) { input.value = q0.slice(0, 100); run(false); }
