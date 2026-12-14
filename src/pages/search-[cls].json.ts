// Search index of one class: loaded by the browser only when the visitor starts a search (see src/lib/search.ts).
// items: [id, lesson index (in meta.json lessons of the class), level index (simple = 0), document index, translated 1/0, plain text]
import { records, lessons } from "../lib/site";
import { toPlain } from "../lib/plain.js";

const CLASSES = ["1SM", "2SM"];
const LV = ["simple", "moyen", "difficile"];
export function getStaticPaths() { return CLASSES.map(cls => ({ params: { cls } })); }
export function GET({ params }: { params: { cls: string } }) {
  const cls = params.cls;
  const L = lessons.filter(l => l.class === cls).map(l => l.slug);
  const rows = records.filter(r => r.classes[0] === cls);
  const docs = [...new Set(rows.map(r => r.document))];
  const items = rows.map(r => [r.id, L.indexOf(r.lessons[0]), LV.indexOf(r.level), docs.indexOf(r.document), r.translated ? 1 : 0, toPlain(r.text)]);
  return new Response(JSON.stringify({ docs, items }), { headers: { "content-type": "application/json" } });
}
