import { isPublic, siteUrl, base } from "../lib/site";
export function GET() {
  const body = isPublic ? `User-agent: *\nAllow: /\n${siteUrl ? `Sitemap: ${siteUrl}${base}sitemap.xml\n` : ""}` : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "content-type": "text/plain" } });
}
