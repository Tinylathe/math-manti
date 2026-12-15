import type { Ex } from "./types";
import type { Scope } from "./classScope";

type Lesson = { class: string; slug: string; label: string };
type Row = Pick<Ex, "id" | "c" | "l" | "lv">;

/** Same lesson order as search-[cls].json, same numeric ID order as the daily draw. */
export function buildHome(rows: Row[], lessons: Lesson[]) {
  const order = new Intl.Collator("fr", { numeric: true });
  function forClass(cls: Scope) {
    const chapters = lessons.filter(l => l.class === cls).map(({ slug, label }) => ({ slug, label }));
    const items = rows.filter(e => e.c[0] === cls)
      .sort((a, b) => order.compare(a.id, b.id))
      .map(e => [e.id, chapters.findIndex(l => l.slug === e.l[0]), e.lv] as const);
    return { chapters, items };
  }
  return { "1SM": forClass("1SM"), "2SM": forClass("2SM") };
}

export type Home = ReturnType<typeof buildHome>;
