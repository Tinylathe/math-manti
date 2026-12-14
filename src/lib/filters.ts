import type { Ex, Level } from "./types";
import type { Order } from "./order";
import { DEFAULT_SCOPE } from "./classScope";

export interface Filters {
  c: string[]; l: string[]; n: Level[]; src: string[]; tr: "" | "1" | "0";
  q: string; limit: number; o: Order; seed: number;
}
export interface Known { classes: Set<string>; lessons: Set<string>; sources: Set<string> }
const LEVELS: Level[] = ["simple", "moyen", "difficile"];
const ORDERS: Order[] = ["recent", "ancien", "diffDesc", "diffAsc", "random"];

export function defaults(): Filters {
  return { c: [], l: [], n: [], src: [], tr: "", q: "", limit: 0, o: "recent", seed: 0 };
}

export function parseQuery(qs: string, known: Known): Filters {
  const p = new URLSearchParams(qs.startsWith("?") ? qs.slice(1) : qs);
  const list = (k: string) => p.getAll(k).flatMap(v => v.split(",")).map(v => v.trim()).filter(Boolean);
  const f = defaults();
  f.c = list("c").filter(v => known.classes.has(v));
  f.l = list("l").filter(v => known.lessons.has(v));
  f.n = list("n").filter((v): v is Level => (LEVELS as string[]).includes(v));
  f.src = list("src").filter(v => known.sources.has(v));
  const tr = p.get("tr"); f.tr = tr === "1" || tr === "0" ? tr : "";
  f.q = (p.get("q") || "").slice(0, 100);
  const lim = parseInt(p.get("max") || "0", 10); f.limit = Number.isFinite(lim) && lim > 0 ? Math.min(lim, 5000) : 0;
  const sd = parseInt(p.get("seed") || "0", 10); f.seed = Number.isFinite(sd) && sd > 0 ? sd : 0;
  const o = p.get("o") as Order; f.o = ORDERS.includes(o) ? o : "recent";
  return f;
}

export function toQuery(f: Filters): string {
  const p = new URLSearchParams();
  if (f.c.length) p.set("c", f.c.join(","));
  if (f.l.length) p.set("l", f.l.join(","));
  if (f.n.length) p.set("n", f.n.join(","));
  if (f.src.length) p.set("src", f.src.join(","));
  if (f.tr) p.set("tr", f.tr);
  if (f.q) p.set("q", f.q);
  if (f.limit) p.set("max", String(f.limit));
  if (f.o !== "recent") p.set("o", f.o);
  if (f.o === "random" && f.seed) p.set("seed", String(f.seed));
  return p.toString();
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Filters only (no ordering, no limit). Always scoped by class: no `c` means the default class (1SM). */
/** `hits` = ids found by the full-text search (src/lib/search.ts) for `f.q`; the id, document, label and credit of an exercise always match `q` as well. */
export function applyFilters(list: Ex[], f: Filters, hits?: Set<string>): Ex[] {
  const q = norm(f.q.trim());
  const cs = f.c.length ? f.c : [DEFAULT_SCOPE];
  return list.filter(e =>
    e.c.some(c => cs.includes(c)) &&
    (!f.l.length || f.l.includes(e.l[0])) &&
    (!f.n.length || f.n.includes(e.lv)) &&
    (!f.src.length || f.src.includes(e.src)) &&
    (f.tr === "" || (f.tr === "1") === e.tr) &&
    (!q || (hits ? hits.has(e.id) : false) || norm(e.id).includes(q) || norm(e.doc).includes(q) || norm(e.lab).includes(q) || norm(e.cr).includes(q)));
}
