import { describe, it, expect } from "vitest";
import { Q } from "../../src/tools/math/rational";
import { lineThrough, triangle } from "../../src/tools/math/tri";
const P = (x: number, y: number) => [Q.of(x), Q.of(y)];
describe("tri", () => {
  it("line equations", () => { expect(lineThrough(P(0, 0), P(1, 1)).text).toBe("x - y = 0"); expect(lineThrough(P(1, 2), P(3, 6)).text).toBe("2x - y = 0"); expect(lineThrough(P(0, 1), P(2, 1)).text).toBe("y - 1 = 0"); expect(lineThrough(P(2, 0), P(2, 5)).slope).toBeNull(); expect(lineThrough(P(1, 0), P(0, 3)).slope).toBe("y = -3·x + 3"); expect(() => lineThrough(P(1, 1), P(1, 1))).toThrow(); });
  it("3-4-5 triangle", () => { const t = triangle(P(0, 0), P(3, 0), P(0, 4)); expect(t.area.toString()).toBe("6"); expect(t.nature).toContain("rectangle en A"); expect(t.circumcenter.map(String)).toEqual(["3/2", "2"]); expect(t.circumradius.text).toBe("5/2"); expect(t.orthocenter.map(String)).toEqual(["0", "0"]); expect(t.perimeter.approx).toBeCloseTo(12, 12); });
  it("equilateral-like and degenerate", () => { expect(() => triangle(P(0, 0), P(1, 1), P(2, 2))).toThrow(); const t = triangle(P(0, 0), P(2, 0), P(1, 1)); expect(t.nature).toContain("isocèle en C"); expect(t.nature).toContain("rectangle en C"); });
  it("circumcenter equidistant, Euler line identity on random triangles", () => { let s = 7; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) % 21) - 10; for (let i = 0; i < 200; i++) { const A = P(r(), r()), B = P(r(), r()), C = P(r(), r()); let t; try { t = triangle(A, B, C); } catch { continue; } const d = (X: Q[]) => X.reduce((a, x, j) => a.add(x.sub(t.circumcenter[j]).mul(x.sub(t.circumcenter[j]))), Q.ZERO); expect(d(A).eq(d(B))).toBe(true); expect(d(B).eq(d(C))).toBe(true);
    // G = (2/3)... Euler: H - G = 2 (G - O)
    t.centroid.forEach((g, j) => expect(t.orthocenter[j].sub(g).eq(Q.of(2).mul(g.sub(t.circumcenter[j])))).toBe(true)); } });
});
