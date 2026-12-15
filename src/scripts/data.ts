// Shared client data loading.
import type { Ex } from "../lib/types";
import { prepare, type Prepared, type SearchIndex } from "../lib/search";
export const BASE = document.body.dataset.base || "/";
export const OFFLINE = document.body.dataset.offline === "1";
/** "index.html" suffix for directory links when opened from file:// (offline build). */
export const IDX = OFFLINE ? "index.html" : "";
export interface Meta {
  classes: { class: string; short: string; label: string }[];
  lessons: { class: string; slug: string; label: string; order: number; group: string }[];
  sources: string[]; seed: number;
  dl?: Record<string, { n: number; pdf: number; md: number; html: number; chapters: Record<string, { n: number; pdf: number; md: number; html: number }> }>;
}
let cache: Promise<[Ex[], Meta]> | null = null;
export function loadData(): Promise<[Ex[], Meta]> {
  const w = window as any;
  cache ??= w.__INDEX__ && w.__META__ ? Promise.resolve([w.__INDEX__, w.__META__] as [Ex[], Meta])
    : Promise.all([fetch(BASE + "index.json").then(r => r.json()), fetch(BASE + "meta.json").then(r => r.json())]);
  return cache;
}
export const lessonRankOf = (m: Meta) => new Map(m.lessons.map(l => [`${l.class}:${l.slug}`, l.order]));
export const lessonName = (m: Meta, cls: string, slug: string) => m.lessons.find(l => l.class === cls && l.slug === slug)?.label ?? slug;
export const classShort = (m: Meta, cls: string) => m.classes.find(c => c.class === cls)?.short ?? cls;
export const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const searchCache = new Map<string, Promise<Prepared>>();
/** Search index of one class, fetched once on the first search (offline build: window.__SEARCH__[cls]). */
export function loadSearch(cls: string, chapters?: { label: string }[]): Promise<Prepared> {
  let p = searchCache.get(cls);
  if (!p) {
    const w = window as any;
    const raw: Promise<SearchIndex> = w.__SEARCH__?.[cls] ? Promise.resolve(w.__SEARCH__[cls]) : fetch(`${BASE}search-${cls}.json`).then(r => r.json());
    const labels = chapters ?? loadData().then(([, meta]) => meta.lessons.filter(l => l.class === cls));
    p = Promise.all([raw, labels]).then(([S, lessons]) => prepare(S, lessons));
    searchCache.set(cls, p);
  }
  return p;
}
