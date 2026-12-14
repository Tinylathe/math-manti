// Level selector (1ère / 2ème Bac SM). The choice lives in the URL only (`?c=2SM`; no `c` = 1SM). Nothing is stored.
import { SCOPES, scopeFromSearch, withScope, type Scope } from "../lib/classScope";
import { BASE, IDX } from "./data";

const aware = document.body.dataset.levelAware === "1";
const links = [...document.querySelectorAll<HTMLAnchorElement>("a[data-lvl]")];
const carry = [...document.querySelectorAll<HTMLAnchorElement>("a[data-lv]")];
carry.forEach(a => (a.dataset.h0 = a.getAttribute("href")!));

export function apply(s: Scope) {
  document.body.dataset.scope = s;
  document.title=document.title.replace(/(?:1ère|2ème) Bac SM/g,s==="2SM"?"2ème Bac SM":"1ère Bac SM");
  for (const a of links) {
    const l = a.dataset.lvl as Scope;
    if (l === s) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    // pages that cannot switch in place send the visitor to the home page of the chosen level
    a.href = aware ? withScope(location.pathname + location.search, l) : withScope(BASE + IDX, l);
  }
  for (const a of carry) a.setAttribute("href", withScope(a.dataset.h0!, s));
  document.querySelectorAll<HTMLElement>("[data-cls]").forEach(el => {
    const off = el.dataset.cls !== s;
    el.hidden = off;
    if (el instanceof HTMLFieldSetElement) el.disabled = off;
  });
}

const scope = scopeFromSearch(location.search);
apply(scope);
if (aware) for (const a of links) a.addEventListener("click", ev => {
  const l = a.dataset.lvl as Scope; if (!(SCOPES as readonly string[]).includes(l)) return;
  ev.preventDefault();
  // a level change starts a fresh view: only the level stays in the URL (the hand-picked selection hash is kept)
  history.replaceState(null, "", withScope(location.pathname, l) + location.hash);
  apply(l);
  window.dispatchEvent(new CustomEvent("levelchange", { detail: l }));
});
