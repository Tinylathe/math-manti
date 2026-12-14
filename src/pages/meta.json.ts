// Labels used by the client (classes, lessons, sources, config).
import { classes, lessons, records, cfg } from "../lib/site";
import { dlSizes } from "../lib/textfiles";
export function GET() {
  const sources = [...new Set(records.map(r => r.source))].filter(Boolean).sort();
  return new Response(JSON.stringify({ classes, lessons, sources, seed: cfg.SEED, dl: dlSizes() }),
    { headers: { "content-type": "application/json" } });
}
