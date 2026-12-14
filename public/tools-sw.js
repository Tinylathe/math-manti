// Service worker of Math Manti (file name kept so existing installations update in place).
// It does NOTHING until the visitor has downloaded something for offline use ("Utiliser hors connexion"):
//   caches "manti-outils-*" (maths tools), "manti-site-*" (pages, scripts, data), "manti-img" (statement images).
// Pages and data files go network-first (always fresh when online, cached copy when offline);
// hashed assets and images go cache-first. Nothing is ever written here without an explicit download.
const BASE = new URL("./", self.location).pathname;                      // directory of this script
const OURS = ["manti-outils-", "manti-site-", "manti-img"];
const isOurs = k => OURS.some(p => k.startsWith(p));
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
async function lookup(req, p) {
  const keys = (await caches.keys()).filter(isOurs); if (!keys.length) return null;
  const tries = [req]; if (!/\.[a-z0-9]+$/i.test(p)) tries.push(p.endsWith("/") ? p : p + "/");
  // A static host can send Vary: Origin. Font and module requests include Origin, unlike the download.
  for (const t of tries) for (const cacheName of keys) {
    const hit = await caches.match(t, { cacheName, ignoreSearch: true, ignoreVary: true });
    if (hit) return hit;
  }
  return null;
}
self.addEventListener("fetch", event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const p = url.pathname, rel = p.startsWith(BASE) ? p.slice(BASE.length) : p;
  if (/^(tools-sw\.js|tools-manifest\.json|site-manifest\.json|__)/.test(rel) || rel.startsWith("pdf/")) return;
  const fresh = req.mode === "navigate" || /(^|\/)(index|meta)\.json$/.test(rel) || rel === "" || /\.html$/.test(rel);
  event.respondWith((async () => {
    if (!(await caches.keys()).some(isOurs)) return fetch(req);   // nothing downloaded: behave as if there were no service worker
    if (!fresh) { const hit = await lookup(req, p); if (hit) return hit; return fetch(req); }
    try {
      const net = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 6000))]);
      if (net && (net.ok || net.status === 404)) return net;
      throw new Error("bad");
    } catch (err) {
      const hit = await lookup(req, p); if (hit) return hit;
      if (req.mode === "navigate") { const home = (await lookup(new Request(BASE + (rel.startsWith("outils/") ? "outils/" : "")), BASE + (rel.startsWith("outils/") ? "outils/" : ""))); if (home) return home; }
      return fetch(req);   // let the browser show its own offline error
    }
  })());
});
