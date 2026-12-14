// textes/2SM-enonces.md|html : every statement of a class in one file.
import { textFiles } from "../../lib/textfiles";
const files = textFiles().filter(f => !f.path.includes("/"));
export function getStaticPaths() { return files.map(f => ({ params: { file: f.path }, props: { f } })); }
export function GET({ props }: { props: { f: ReturnType<typeof textFiles>[number] } }) {
  return new Response(props.f.body(), { headers: { "content-type": props.f.ext === "md" ? "text/markdown; charset=utf-8" : "text/html; charset=utf-8" } });
}
