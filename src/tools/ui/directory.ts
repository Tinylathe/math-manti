import { TOOLS } from "../registry";
import { registerOfflineWorker, offlineStatus, downloadTools, removeTools } from "./offline";
const q = document.getElementById("tool-q") as HTMLInputElement, count = document.getElementById("tool-count")!, none = document.getElementById("tool-none")!;
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const items = [...document.querySelectorAll<HTMLElement>(".tgrid li")];
let cat = ""; const chips = [...document.querySelectorAll<HTMLButtonElement>(".cchip")], feat = document.getElementById("featured");
chips.forEach(c => c.addEventListener("click", () => { cat = c.dataset.c || ""; chips.forEach(x => x.setAttribute("aria-pressed", String(x === c))); filter(); }));
function filter() { const t = norm(q.value.trim()); let n = 0; if (feat) feat.hidden = !!t || !!cat; for (const li of items) { const show = !t || t.split(/\s+/).every(w => norm(li.dataset.q || "").includes(w)); li.hidden = !show; if (show) n++; }
  document.querySelectorAll<HTMLElement>(".tcat").forEach(c => { if (cat && c.dataset.name !== cat) { c.hidden = true; c.querySelectorAll("li").forEach(li => { if (!(li as HTMLElement).hidden) n--; }); return; } c.hidden = !c.querySelector("li:not([hidden])"); }); count.textContent = `${n} outil${n > 1 ? "s" : ""}`; none.hidden = n > 0; }
q.addEventListener("input", filter); filter();
registerOfflineWorker();
const state = document.getElementById("off-state")!, dl = document.getElementById("off-dl") as HTMLButtonElement, rm = document.getElementById("off-rm") as HTMLButtonElement, bar = document.getElementById("off-bar")!, fill = bar.querySelector("i") as HTMLElement;
async function refresh() {
  if (import.meta.env.DEV) { document.getElementById("offline")!.hidden = true; return; }
  const st = await offlineStatus();
  if (st.kind === "unsupported") { state.textContent = "Ce navigateur ne permet pas l'utilisation hors connexion (service worker ou stockage indisponible)."; dl.disabled = true; rm.hidden = true; return; }
  if (st.kind === "ready") { state.textContent = `Prêt hors connexion${st.sizeMB ? ` (${st.sizeMB} Mo téléchargés)` : ""} : les ${TOOLS.length} outils fonctionnent sans connexion.`; dl.textContent = "Mettre à jour les outils hors connexion"; rm.hidden = false; }
  else if (st.kind === "outdated") { state.textContent = "Une version plus récente des outils est disponible : mettez à jour pour rester cohérent."; dl.textContent = "Mettre à jour les outils hors connexion"; rm.hidden = false; }
  else { state.textContent = "Non téléchargé : les outils ont besoin d'une connexion tant que le téléchargement n'est pas fait."; dl.textContent = "Télécharger les outils hors connexion"; rm.hidden = true; }
  dl.disabled = false;
}
dl.addEventListener("click", async () => {
  dl.disabled = true; rm.disabled = true; bar.hidden = false; fill.style.width = "0%";
  const r = await downloadTools((done, total) => { fill.style.width = `${Math.round(100 * done / total)}%`; state.textContent = `Téléchargement : ${done} / ${total} fichiers…`; });
  bar.hidden = true; rm.disabled = false;
  if (!r.ok) { state.textContent = r.message; dl.textContent = "Réessayer le téléchargement"; dl.disabled = false; return; }
  await refresh();
});
rm.addEventListener("click", async () => { rm.disabled = true; await removeTools(); rm.disabled = false; await refresh(); });
refresh();
