// "Utiliser le site hors connexion": explicit, user-triggered downloads into Cache Storage (no other storage is used).
// Core (pages, scripts, data) is versioned; statement images are added incrementally and never re-downloaded.
const BASE = (document.body?.dataset.base || "/").replace(/\/?$/, "/");
const SITE = "manti-site-", IMG = "manti-img", MARK = `${BASE}__site_ready__`;
interface Cls { images: string[]; imagesBytes: number; pdfImages: string[]; pdfImagesBytes: number }
interface Man { version: string; core: string[]; coreBytes: number; classes: Record<string, Cls> }
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const mo = (b: number) => (b / 1048576 >= 10 ? Math.round(b / 1048576) : (b / 1048576).toFixed(1)).toString().replace(".", ",") + " Mo";
let man: Man | null = null;
async function manifest(): Promise<Man> { const r = await fetch(`${BASE}site-manifest.json`, { cache: "no-store" }); if (!r.ok) throw new Error("manifest"); return (man = await r.json()); }
const supported = () => "caches" in window && "serviceWorker" in navigator && location.protocol !== "file:";
async function siteCacheName() { for (const k of await caches.keys()) if (k.startsWith(SITE) && (await (await caches.open(k)).match(MARK))) return k; return null; }
async function countIn(list: string[]) { const c = await caches.open(IMG); let n = 0; for (const u of list) if (await c.match(u)) n++; return n; }
async function fetchAll(cache: Cache, urls: string[], onProgress: (n: number) => void, signal: { stop: boolean }) {
  const q = urls.slice(); let done = 0;
  const worker = async () => { for (;;) { if (signal.stop) return; const u = q.shift(); if (!u) return; const r = await fetch(u, { cache: "reload" }); if (!r.ok) throw new Error(`HTTP ${r.status} ${u}`); await cache.put(u, r); onProgress(++done); } };
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
}
const quotaMsg = (e: any) => (e?.name === "QuotaExceededError" || /quota/i.test(String(e?.message)) ? "Espace de stockage insuffisant : libérez de la place puis réessayez." : "Téléchargement interrompu (connexion ?). Ce qui est déjà téléchargé est conservé : relancez pour continuer.");
const sum = (m: Man, ks: string[], k: "images" | "pdfImages") => ks.flatMap(c => m.classes[c][k]);
const sumB = (m: Man, ks: string[], k: "imagesBytes" | "pdfImagesBytes") => ks.reduce((a, c) => a + m.classes[c][k], 0);
async function init() {
  const state = $("hl-state"), siteBtn = $<HTMLButtonElement>("hl-site"), imgBtn = $<HTMLButtonElement>("hl-img"), pdfBtn = $<HTMLButtonElement>("hl-pdf"), rm = $<HTMLButtonElement>("hl-rm"), steps = $("hl-steps"), seg = $("offcls");
  const place = (animate: boolean) => { const on = seg.querySelector<HTMLElement>('[aria-pressed="true"]'); if (!on) return; if (!animate) seg.classList.add("no-anim"); seg.style.setProperty("--x", on.offsetLeft + "px"); seg.style.setProperty("--w", on.offsetWidth + "px"); if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => seg.classList.remove("no-anim"))); };
  place(false); document.fonts?.ready.then(() => place(false));
  const stepEl = (id: string) => ({ box: $(`st-${id}`), state: $(`state-${id}`), bar: $(`st-${id}`).querySelector(".bar i") as HTMLElement });
  const S = { site: stepEl("site"), img: stepEl("img"), pdf: stepEl("pdf") };
  const paintStep = (k: keyof typeof S, ready: boolean, label: string) => { S[k].box.classList.toggle("ready", ready); S[k].state.textContent = label; };
  const hideAll = (msg: string) => { state.textContent = msg; steps.hidden = true; };
  if (import.meta.env.DEV) return hideAll("Le téléchargement hors ligne est disponible après la compilation du site.");
  if (location.protocol === "file:") return hideAll("Vous utilisez déjà la copie hors connexion : rien à télécharger.");
  if (!supported()) return hideAll("Ce navigateur ne permet pas l'utilisation hors connexion (service worker ou stockage indisponibles). La copie hors connexion (zip) reste possible.");
  try { await navigator.serviceWorker.register(`${BASE}tools-sw.js`, { scope: BASE }); } catch { /* ignore */ }
  let m: Man; try { m = await manifest(); } catch { return hideAll("Connexion indisponible : impossible de vérifier l'état pour le moment."); }
  const kept = () => { const k = seg.querySelector<HTMLElement>('[aria-pressed="true"]')!.dataset.k!; return k === "all" ? Object.keys(m.classes) : [k]; };
  const busyEl = (on: boolean, k?: keyof typeof S) => { for (const b of [siteBtn, imgBtn, pdfBtn, rm]) b.disabled = on; seg.querySelectorAll("button").forEach(b => ((b as HTMLButtonElement).disabled = on)); if (k) { S[k].box.classList.toggle("busy", on); if (!on) S[k].bar.style.width = "0%"; } };
  async function refresh() {
    const name = await siteCacheName(), ready = !!name, outdated = ready && name !== SITE + m.version, ks = kept();
    const im = sum(m, ks, "images"), pf = sum(m, ks, "pdfImages"), n1 = await countIn(im), n2 = await countIn(pf);
    $("sz-site").textContent = `${mo(m.coreBytes)} à télécharger`;
    paintStep("site", ready && !outdated, !ready ? "Non téléchargé" : outdated ? "Mise à jour disponible" : "Prêt hors connexion");
    siteBtn.textContent = !ready ? "Télécharger" : outdated ? "Mettre à jour" : "Revérifier";
    $("sz-img").textContent = `${n1} / ${im.length} · ${mo(sumB(m, ks, "imagesBytes"))} au total`; $("sz-pdf").textContent = `${n2} / ${pf.length} · ${mo(sumB(m, ks, "pdfImagesBytes"))} au total`;
    paintStep("img", n1 === im.length, n1 === im.length ? "Prêt hors connexion" : n1 ? "Partiel" : "Non téléchargé"); paintStep("pdf", n2 === pf.length, n2 === pf.length ? "Prêt hors connexion" : n2 ? "Partiel" : "Non téléchargé");
    imgBtn.textContent = n1 === im.length ? "À jour" : "Télécharger"; pdfBtn.textContent = n2 === pf.length ? "À jour" : "Télécharger";
    imgBtn.disabled = !ready || n1 === im.length; pdfBtn.disabled = !ready || n2 === pf.length;
    rm.hidden = !(ready || n1 || n2);
    state.textContent = !ready ? "Téléchargez d'abord le site (étape 1), puis les images si vous en avez besoin hors connexion." : "Le site est utilisable sans connexion ; les énoncés en image ne s'affichent que pour les images déjà téléchargées.";
  }
  seg.addEventListener("click", ev => { const b = (ev.target as HTMLElement).closest("button"); if (!b) return; seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); place(true); refresh(); });
  siteBtn.addEventListener("click", async () => {
    busyEl(true, "site"); const stop = { stop: false };
    try {
      m = await manifest(); const nm = SITE + m.version; await caches.delete(nm); const cache = await caches.open(nm);
      await fetchAll(cache, m.core, n => { S.site.bar.style.width = `${Math.round(100 * n / m.core.length)}%`; state.textContent = `Téléchargement du site : ${n} / ${m.core.length} fichiers…`; }, stop);
      await cache.put(MARK, new Response("ok"));
      for (const k of await caches.keys()) if (k.startsWith(SITE) && k !== nm) await caches.delete(k);
      try { await navigator.storage?.persist?.(); } catch { /* optional */ }
    } catch (e) { try { await caches.delete(SITE + (man?.version ?? "")); } catch { /* ignore */ } state.textContent = quotaMsg(e); }
    busyEl(false, "site"); await refresh();
  });
  const getImages = (k: "img" | "pdf") => async () => {
    busyEl(true, k); const cache = await caches.open(IMG), stop = { stop: false };
    try {
      const todo: string[] = []; for (const u of sum(m, kept(), k === "img" ? "images" : "pdfImages")) if (!(await cache.match(u))) todo.push(u);
      await fetchAll(cache, todo, n => { S[k].bar.style.width = `${Math.round(100 * n / todo.length)}%`; state.textContent = `Téléchargement des images : ${n} / ${todo.length}…`; }, stop);
    } catch (e) { state.textContent = quotaMsg(e); }
    busyEl(false, k); await refresh();
  };
  imgBtn.addEventListener("click", getImages("img")); pdfBtn.addEventListener("click", getImages("pdf"));
  rm.addEventListener("click", async () => { busyEl(true); for (const k of await caches.keys()) if (k.startsWith(SITE) || k === IMG || k.startsWith("manti-outils-")) await caches.delete(k); busyEl(false); await refresh(); });
  await refresh();
}
init();
