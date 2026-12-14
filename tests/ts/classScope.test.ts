import { describe, it, expect } from "vitest";
import { applyFilters, defaults, parseQuery, toQuery } from "../../src/lib/filters";
import { scopeOf, scopeFromSearch, withScope, scopeParam, sameScope } from "../../src/lib/classScope";
import { lessons, chapterRows, records, recordsOf } from "../../src/lib/site";
import type { Ex } from "../../src/lib/types";

const ex = (id: string, c: string, l: string): Ex => ({ id, c: [c], l: [l], t: l, lv: "moyen", d: 1, y: null, yl: null, doc: "Doc " + id, lab: "Ex", cr: "", src: "s", tr: false, db: false, w: false, iw: 1, ih: 1, dpi: 1, pdf: null, pg: null });
const list = [ex("A", "1SM", "suites"), ex("B", "1SM", "limites"), ex("C", "2SM", "suites")];
const known = { classes: new Set(["1SM", "2SM"]), lessons: new Set(["suites", "limites"]), sources: new Set(["s"]) };

describe("class scope in filters", () => {
  it("no c = 1SM only (every existing URL keeps its result)", () => {
    expect(applyFilters(list, defaults()).map(e => e.id)).toEqual(["A", "B"]);
    expect(applyFilters(list, parseQuery("?l=suites", known)).map(e => e.id)).toEqual(["A"]);
    expect(applyFilters(list, parseQuery("?c=1SM", known)).map(e => e.id)).toEqual(["A", "B"]);
  });
  it("c=2SM selects 2SM only, chapters included", () => {
    expect(applyFilters(list, parseQuery("?c=2SM", known)).map(e => e.id)).toEqual(["C"]);
    expect(applyFilters(list, parseQuery("?c=2SM&l=suites", known)).map(e => e.id)).toEqual(["C"]);
    expect(applyFilters(list, parseQuery("?c=2SM&l=limites", known)).map(e => e.id)).toEqual([]);
  });
  it("search is scoped by class too", () => {
    expect(applyFilters(list, { ...defaults(), q: "doc c" }).map(e => e.id)).toEqual([]);
    expect(applyFilters(list, { ...defaults(), c: ["2SM"], q: "doc c" }).map(e => e.id)).toEqual(["C"]);
  });
  it("toQuery leaves 1SM URLs unchanged and writes c for 2SM", () => {
    expect(toQuery({ ...defaults(), l: ["suites"] })).toBe("l=suites");
    expect(toQuery({ ...defaults(), c: ["2SM"], l: ["suites"] })).toBe("c=2SM&l=suites");
  });
});

describe("scope helpers", () => {
  it("scopeOf / scopeFromSearch default to 1SM and ignore unsupported classes", () => {
    expect(scopeOf([])).toBe("1SM"); expect(scopeOf(["2SM"])).toBe("2SM"); expect(scopeOf(["2PC"])).toBe("1SM");
    expect(scopeFromSearch("?l=suites")).toBe("1SM"); expect(scopeFromSearch("?c=2SM&l=x")).toBe("2SM");
    expect(scopeParam("1SM")).toBe(""); expect(scopeParam("2SM")).toBe("2SM");
  });
  it("withScope adds or removes c and keeps the rest", () => {
    expect(withScope("/parcourir/?l=suites#sel=A", "2SM")).toBe("/parcourir/?c=2SM&l=suites#sel=A");
    expect(withScope("/parcourir/?c=2SM&l=suites", "1SM")).toBe("/parcourir/?l=suites");
    expect(withScope("/", "1SM")).toBe("/"); expect(withScope("/chapitres/", "2SM")).toBe("/chapitres/?c=2SM");
  });
});

describe("2SM chapters", () => {
  it("15 chapters in config/lessons.csv, 1SM rows untouched (16)", () => {
    expect(lessons.filter(l => l.class === "2SM")).toHaveLength(15);
    expect(lessons.filter(l => l.class === "1SM")).toHaveLength(16);
  });
  it("2SM counts come from the 2SM records only; 1SM keeps the 24 examples (no class leaks into the other)", () => {
    const rows = chapterRows("2SM").flatMap(g => g.rows);
    expect(rows).toHaveLength(15);
    expect(rows.reduce((n, r) => n + r.main, 0)).toBe(recordsOf("2SM").length);   // every 2SM exercise sits in one chapter
    expect(recordsOf("1SM").length).toBe(24);
    expect(recordsOf("2SM")).toHaveLength(0);
    expect(recordsOf("1SM").every(r => !r.classes.includes("2SM"))).toBe(true);
    expect(recordsOf("2SM").every(r => r.classes.length === 1 && r.lessons.every(l => lessons.some(x => x.class === "2SM" && x.slug === l)))).toBe(true);
    expect(chapterRows("1SM").flatMap(g => g.rows).reduce((n, r) => n + r.main, 0)).toBe(recordsOf("1SM").length);
    expect(records).toHaveLength(recordsOf("1SM").length + recordsOf("2SM").length);
  });
});

describe("prev/next without ?from=", () => {
  it("stays inside the class of the exercise (a 2SM page does not count the 1SM bank)", () => {
    const all = [ex("A", "1SM", "suites"), ex("B", "1SM", "limites"), ex("C", "2SM", "suites"), ex("D", "2SM", "limites")];
    expect(sameScope(all, "C").map(e => e.id)).toEqual(["C", "D"]);
    expect(sameScope(all, "A").map(e => e.id)).toEqual(["A", "B"]);
    expect(sameScope(all, "nope")).toHaveLength(4);
  });
});
