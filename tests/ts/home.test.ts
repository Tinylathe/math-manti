import { expect, it } from "vitest";
import { buildHome } from "../../src/lib/home";

it("preserves daily ID order and search lesson indices without shipping full records", () => {
  const lessons = [
    { class: "1SM", slug: "a", label: "A" },
    { class: "2SM", slug: "b", label: "B" },
    { class: "1SM", slug: "c", label: "C" },
  ];
  const rows = [
    { id: "X10", c: ["1SM"], l: ["c", "a"], lv: "simple" as const, cr: "extra" },
    { id: "X2", c: ["1SM"], l: ["a"], lv: "moyen" as const },
    { id: "Y1", c: ["2SM"], l: ["b"], lv: "difficile" as const },
  ];
  const home = buildHome(rows, lessons);
  expect(home["1SM"].items).toEqual([["X2", 0, "moyen"], ["X10", 1, "simple"]]);
  expect(home["1SM"].chapters.map(l => l.label)).toEqual(["A", "C"]);
  expect(home["2SM"].items).toEqual([["Y1", 0, "difficile"]]);
  expect(buildHome([], lessons)["2SM"].items).toEqual([]);
  expect(rows[0].id).toBe("X10");
});
