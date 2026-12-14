import { records, toEx } from "../lib/site";
export function GET() {
  return new Response(JSON.stringify(records.map(toEx)), { headers: { "content-type": "application/json" } });
}
