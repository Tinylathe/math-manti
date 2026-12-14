// Header behaviour: "Plus" menu, « Ma feuille » badge, selection carried between pages, toast. Nothing is stored (the selection lives in the URL hash only).
const $ = (s: string, r: ParentNode = document) => r.querySelector<HTMLElement>(s);
const sel = () => (new URLSearchParams(location.hash.slice(1)).get("sel") || "").split(",").filter(Boolean);
const scopeIsTwo = () => document.body.dataset.scope === "2SM";
/** Selected exercises of the current level (class IDs are prefixed: 2SM-…; older IDs are all 1SM). */
export const selSize = () => sel().filter(id => id.startsWith("2SM-") === scopeIsTwo()).length;
export function refreshBadge() {
  const n = selSize();
  document.querySelectorAll<HTMLElement>(".badge").forEach(b => { b.dataset.n = String(n); b.textContent = n ? String(n) : ""; });
}
refreshBadge();
window.addEventListener("selchange", refreshBadge); window.addEventListener("hashchange", refreshBadge); window.addEventListener("levelchange", refreshBadge); window.addEventListener("pageshow", refreshBadge);
// the picked exercises travel to the next page in the URL
document.querySelectorAll<HTMLAnchorElement>("a[data-sel], nav.main a[data-lv], nav.tabbar a[data-lv], .brand").forEach(a => a.addEventListener("click", () => {
  const s = sel(); const u = new URL(a.href, location.href); u.hash = s.length ? `sel=${s.join(",")}` : ""; a.href = u.href;
}));
// "Plus" menu
const btn = $("#morebtn") as HTMLButtonElement | null, menu = $("#moremenu");
if (btn && menu) {
  const close = () => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", ev => { ev.stopPropagation(); const open = menu.hidden; menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); if (open) menu.querySelector<HTMLElement>("a:not([hidden])")?.focus(); });
  document.addEventListener("click", ev => { if (!menu.hidden && !menu.contains(ev.target as Node)) close(); });
  document.addEventListener("keydown", ev => { if (ev.key === "Escape" && !menu.hidden) { close(); btn.focus(); } });
  menu.addEventListener("click", ev => { if ((ev.target as HTMLElement).closest("a")) close(); });
}
// maths tools: the phone tab bar steps aside while a field has focus, so it never covers the keyboard
document.addEventListener("focusin", e => { if ((e.target as HTMLElement).closest?.("input,textarea,math-field,select")) document.body.classList.add("typing"); });
document.addEventListener("focusout", () => document.body.classList.remove("typing"));
// toast
let t = 0;
export function toast(html: string, ms = 3200) { const el = $("#toast"); if (!el) return; el.innerHTML = html; el.classList.add("on"); clearTimeout(t); t = window.setTimeout(() => el.classList.remove("on"), ms); }
