// Offline installation of the tools only (service worker + versioned Cache Storage). Never touches exercise data.
const BASE = (document.body?.dataset.base || "/").replace(/\/?$/, "/");
const PREFIX = "manti-outils-"; export const MARKER = `${BASE}__outils_ready__`;
export async function registerOfflineWorker() {
  if (import.meta.env.DEV || !("serviceWorker" in navigator)) return;
  try { await navigator.serviceWorker.register(`${BASE}tools-sw.js`, { scope: BASE }); } catch { /* unsupported context (e.g. file://) */ }
}
interface Manifest { version: string; files: string[] }
async function fetchManifest(): Promise<Manifest> { const r = await fetch(`${BASE}tools-manifest.json`, { cache: "no-store" }); if (!r.ok) throw new Error("manifest"); return r.json(); }
export type Status = { kind: "unsupported" } | { kind: "none" } | { kind: "ready"; version: string; sizeMB?: string } | { kind: "outdated"; version: string };
export async function offlineStatus(): Promise<Status> {
  if (!("caches" in window) || !("serviceWorker" in navigator)) return { kind: "unsupported" };
  const keys = (await caches.keys()).filter(k => k.startsWith(PREFIX)); let ready: string | null = null;
  for (const k of keys) { const c = await caches.open(k); if (await c.match(MARKER)) ready = k; }
  if (!ready) return { kind: "none" };
  let size: string | undefined; try { const e = await navigator.storage?.estimate?.(); if (e?.usage) size = (e.usage / 1048576).toFixed(1); } catch { /* optional */ }
  // verify the cache is still complete (browsers may evict entries)
  const c = await caches.open(ready); let man: Manifest | null = null; try { man = await fetchManifest(); } catch { /* offline: trust the marker */ }
  if (man) { if (ready !== PREFIX + man.version) return { kind: "outdated", version: ready }; for (const f of man.files) if (!(await c.match(f))) return { kind: "none" }; }
  return { kind: "ready", version: ready, sizeMB: size };
}
export async function downloadTools(progress: (done: number, total: number) => void): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!("caches" in window)) return { ok: false, message: "Ce navigateur ne permet pas le stockage hors connexion." };
  let man: Manifest; try { man = await fetchManifest(); } catch { return { ok: false, message: "Téléchargement impossible : connexion indisponible. Réessayez." }; }
  const name = PREFIX + man.version; await caches.delete(name); const cache = await caches.open(name); let done = 0;
  try {
    const queue = man.files.slice(); const worker = async () => { for (;;) { const f = queue.shift(); if (!f) return; const r = await fetch(f, { cache: "reload" }); if (!r.ok) throw new Error(`HTTP ${r.status} ${f}`); await cache.put(f, r); progress(++done, man.files.length); } };
    await Promise.all([worker(), worker(), worker(), worker()]);
    for (const f of man.files) if (!(await cache.match(f))) throw new Error("verify");        // verification before announcing readiness
    await cache.put(MARKER, new Response("ok"));
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== name) await caches.delete(k);
    (await navigator.serviceWorker.getRegistration(BASE))?.active?.postMessage("refresh");
    return { ok: true };
  } catch (e: any) {
    await caches.delete(name);
    const quota = e?.name === "QuotaExceededError" || /quota/i.test(String(e?.message));
    return { ok: false, message: quota ? "Espace de stockage insuffisant : libérez de la place puis réessayez." : "Le téléchargement a été interrompu : aucun fichier incomplet n'est conservé. Réessayez." };
  }
}
export async function removeTools() { for (const k of await caches.keys()) if (k.startsWith(PREFIX)) await caches.delete(k); }
