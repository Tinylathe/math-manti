import { isPublic, siteUrl, records, classes, inClass, base } from "../lib/site";
export function GET() {
  if (!isPublic) return new Response("Not found", { status: 404 });
  const u = siteUrl + base.replace(/\/$/, "");
  const urls = ["", "serie/", "parcourir/", "a-propos/", ...classes.filter(c=>inClass(c.class).length).map(c => c.class.toLowerCase() + "/"), ...records.map(r => `ex/${r.id}/`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(p => `<url><loc>${u}/${p}</loc></url>`).join("")}</urlset>`, { headers: { "content-type": "application/xml" } });
}
