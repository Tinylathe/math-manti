import { describe, it, expect } from "vitest";
import { levelOf } from "../../src/lib/levels";
import { sortExercises, groupLabel } from "../../src/lib/order";
import { parseQuery, toQuery, applyFilters, defaults } from "../../src/lib/filters";
import { layout, A4 } from "../../src/lib/pdfLayout";
import type { Ex } from "../../src/lib/types";

const L = { simpleMax: 8.5, moyenMax: 12 };
const ex = (id: string, y: number | null, d: number, l = "suites", c = "1SM"): Ex => ({
  id, c: [c], l: [l], t: l, lv: levelOf(d, L), d, y, yl: y === null ? null : `${y}-${y + 1}`, doc: "Doc " + id, lab: "Ex", cr: "",
  src: "s", tr: false, db: false, w: false, iw: 900, ih: 400, dpi: 150, pdf: null, pg: null,
});

describe("levels", () => {
  it("boundaries 8.5/9 and 12/12.5", () => {
    expect(levelOf(8.5, L)).toBe("simple");
    expect(levelOf(9, L)).toBe("moyen");
    expect(levelOf(12, L)).toBe("moyen");
    expect(levelOf(12.5, L)).toBe("difficile");
  });
});

describe("date sorting", () => {
  const list = [ex("A", null, 14), ex("B", 2019, 9), ex("C", 2025, 10), ex("D", null, 7, "ensembles"), ex("E", 2019, 13), ex("F", 2010, 6)];
  const rank = new Map([["1SM:ensembles", 2], ["1SM:suites", 5]]);
  for (const o of ["recent", "ancien"] as const) {
    it(`no undated before a dated one (${o})`, () => {
      const s = sortExercises(list, o, rank);
      const firstUndated = s.findIndex(e => e.y === null);
      expect(s.slice(firstUndated).every(e => e.y === null)).toBe(true);
      expect(firstUndated).toBe(4);
    });
  }
  it("recent order, same year by difficulty desc, undated by lesson then difficulty", () => {
    expect(sortExercises(list, "recent", rank).map(e => e.id)).toEqual(["C", "E", "B", "F", "D", "A"]);
    expect(sortExercises(list, "ancien", rank).map(e => e.id)).toEqual(["F", "E", "B", "C", "D", "A"]);
  });
  it("group labels", () => {
    expect(groupLabel(ex("X", null, 9), "recent")).toBe("Date inconnue");
    expect(groupLabel(ex("X", 2025, 9), "ancien")).toBe("2025-2026");
    expect(groupLabel(ex("X", 2025, 9), "diffDesc")).toBe("");
  });
  it("random order is fixed by the seed", () => {
    const a = sortExercises(list, "random", new Map()).map(e => e.id);
    expect(sortExercises(list.slice().reverse(), "random", new Map()).map(e => e.id)).toEqual(a);
  });
});

describe("filters / query string", () => {
  const known = { classes: new Set(["1SM", "2SM"]), lessons: new Set(["suites", "ensembles"]), sources: new Set(["s"]) };
  it("ignores unknown slugs", () => {
    const f = parseQuery("?c=1SM,9ZZ&l=zzz,suites&n=difficile,extreme&o=bogus", known);
    expect(f.c).toEqual(["1SM"]); expect(f.l).toEqual(["suites"]); expect(f.n).toEqual(["difficile"]); expect(f.o).toBe("recent");
  });
  it("round-trips", () => {
    const q = "c=1SM&l=suites&n=moyen%2Cdifficile&max=10&o=diffDesc";
    expect(toQuery(parseQuery(q, known))).toBe(q);
  });
  it("filters by class, lesson, level, search", () => {
    const list = [ex("A", null, 14), ex("B", 2019, 9), ex("C", 2025, 13, "ensembles")];
    const f = { ...defaults(), l: ["suites"], n: ["difficile" as const] };
    expect(applyFilters(list, f).map(e => e.id)).toEqual(["A"]);
    expect(applyFilters(list, { ...defaults(), q: "doc c" }).map(e => e.id)).toEqual(["C"]);
  });
});

describe("chapter filter", () => {
  const A = { ...ex("A", 2019, 9, "suites"), l: ["suites", "limites"] } as any, B = { ...ex("B", 2019, 9, "limites"), l: ["limites"] } as any;
  it("uses the main chapter only", () => {
    expect(applyFilters([A, B], { ...defaults(), l: ["limites"] }).map(e => e.id)).toEqual(["B"]);
    expect(applyFilters([A, B], { ...defaults(), l: ["suites", "limites"] }).map(e => e.id)).toEqual(["A", "B"]);
  });
});

describe("pdf layout", () => {
  const items = Array.from({ length: 23 }, (_, i) => ({ id: "E" + i, iw: 600 + (i % 3) * 400, ih: 200 + (i % 5) * 180, dpi: 150, wide: i % 7 === 0 }));
  items.push({ id: "TALL", iw: 900, ih: 6000, dpi: 150, wide: true });
  const pages = layout(items);
  const flat = pages.flat();
  it("places every item exactly once, in order", () => {
    expect(flat.map(p => p.id)).toEqual(items.map(i => i.id));
  });
  it("never crosses the page bottom (no split)", () => {
    for (const pg of pages) for (const p of pg) expect(p.y + p.h).toBeLessThanOrEqual(A4.h - A4.mb + 0.01);
  });
  it("an item taller than a page is scaled to one page", () => {
    const t = flat.find(p => p.id === "TALL")!;
    expect(t.h).toBeLessThanOrEqual(A4.h - A4.mt - A4.mb);
  });
  it("wide items span the width; column items stay in a column", () => {
    const colW = (A4.w - 2 * A4.mx - A4.gap) / 2;
    for (const p of flat) if (p.x > A4.mx + 1) expect(p.w).toBeLessThanOrEqual(colW + 0.01);
  });
});
