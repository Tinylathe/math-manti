import { buildHome } from "../lib/home";
import { lessons, records, toEx } from "../lib/site";

export function GET() {
  return Response.json(buildHome(records.map(toEx), lessons));
}
