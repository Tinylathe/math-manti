import { describe, it, expect } from "vitest";
import { parseMap, analyse, directImage, inverseImage, compose } from "../../src/tools/math/applications";
const A = (E: string, F: string, m: string) => analyse(E.split(" "), F.split(" "), parseMap(m));
describe("applications", () => {
  it("bijection et réciproque", () => { const a = A("1 2 3", "a b c", "1→b;2→c;3→a"); expect(a.bijective).toBe(true); expect(a.inverse).toEqual([["a", "3"], ["b", "1"], ["c", "2"]]); });
  it("injective non surjective", () => { const a = A("1 2", "a b c", "1→a;2→b"); expect([a.injective, a.surjective, a.missing]).toEqual([true, false, ["c"]]); });
  it("surjective non injective avec contre-exemple", () => { const a = A("1 2 3", "a b", "1→a;2→b;3→a"); expect([a.injective, a.surjective, a.collision]).toEqual([false, true, ["1", "3", "a"]]); });
  it("images directe et réciproque", () => { const a = A("1 2 3 4", "a b c", "1→a;2→a;3→b;4→b"); expect(directImage(a, ["1", "3"])).toEqual(["a", "b"]); expect(inverseImage(a, ["b"])).toEqual(["3", "4"]); expect(inverseImage(a, ["c"])).toEqual([]); });
  it("composition", () => { const f = A("1 2", "a b", "1→b;2→a"), g = A("a b", "x y z", "a→x;b→z"); expect(compose(f, g)).toEqual([["1", "z"], ["2", "x"]]); });
  it("rejette les non-applications", () => { expect(() => A("1 2", "a b", "1→a")).toThrow(); expect(() => A("1 2", "a b", "1→a;1→b;2→a")).toThrow(); expect(() => A("1", "a", "1→z")).toThrow(); });
});
