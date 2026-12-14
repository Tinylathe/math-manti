import { describe, it, expect } from "vitest";
import { prepare, search, parseQuery, snippet, exactId } from "../../src/lib/search";

const lessons = [{ label: "Suites numériques" }, { label: "Limites et continuité" }, { label: "Dérivation" }];
const items: (string | number)[][] = [
  ["A1", 2, 0, 0, 0, "Soit uₙ₊₁ = 2uₙ + 1. La suite u est une progression arithmético-géométrique."],
  ["A2", 1, 1, 0, 0, "Calculer la limite de f en +∞ : √(x²+1) − x."],
  ["A3", 2, 1, 1, 0, "Montrer que f est dérivable sur ℝ et calculer sa dérivée."],
  ["A4", 2, 2, 1, 1, "Le film n'est pas ilnot ; la fonction ln est définie sur ]0,+∞[."],
  ["A5", 1, 0, 1, 0, "Étudier les limites aux bornes. La suite géométrique de raison q converge si |q| < 1 ; une suite géométrique est simple."],
];
const S = prepare({ docs: ["Série 1", "Série 2"], items }, lessons);
const ids = (q: string) => search(S, q).map(i => items[i][0]);

describe("search", () => {
  it("ignores accents and case", () => { expect(ids("DERIVEE")).toContain("A3"); expect(ids("géométrique")).toEqual(ids("geometrique")); });
  it("u_n+1 finds uₙ₊₁", () => { expect(ids("u_n+1")).toEqual(["A1"]); });
  it("racine finds √", () => { expect(ids("racine")).toEqual(["A2"]); });
  it("ln is a whole word, not ilnot", () => { expect(ids("ln")).toEqual(["A4"]); });
  it("dérivée finds dérivable (word family)", () => { expect(ids("dérivée")[0]).toBe("A3"); expect(ids("dérivable")).toContain("A3"); });
  it("limite finds limites", () => { expect(ids("limite")).toEqual(expect.arrayContaining(["A2", "A5"])); });
  it("a chapter match ranks first", () => { expect(ids("limites")[0]).toBe("A5"); });
  it("a phrase beats scattered words", () => { expect(ids("suite géométrique")[0]).toBe("A5"); });
  it("exact ID", () => {
    expect(exactId("a3", ["A1", "A3", "A30"])?.unique).toBe(false);
    expect(exactId(" A1 ", ["A1", "A3"])).toEqual({ id: "A1", unique: true });
    expect(exactId("A9", ["A1"])).toBeNull();
  });
  it("snippet marks matches", () => { expect(snippet(items[2][5] as string, parseQuery("dérivée"))).toContain("<mark>dérivable</mark>"); });
});

import { applyFilters, defaults } from "../../src/lib/filters";
describe("applyFilters with search hits", () => {
  const e = (id: string, c = "1SM") => ({ id, c: [c], l: ["suites"], t: "", lv: "moyen", d: 1, y: null, yl: null, doc: "Doc", lab: "Ex", cr: "", src: "s", tr: false, db: false, w: false, iw: 1, ih: 1, dpi: 1, pdf: null, pg: null }) as any;
  it("keeps only the hits when given, and falls back to metadata without them", () => {
    const list = [e("A"), e("B")];
    expect(applyFilters(list, { ...defaults(), q: "zzz" }, new Set(["B"])).map(x => x.id)).toEqual(["B"]);
    expect(applyFilters(list, { ...defaults(), q: "a" }).map(x => x.id)).toEqual(["A"]);
  });
});
