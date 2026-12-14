import { describe, it, expect } from "vitest";
import { findRoots, samplePath, autoYRange, niceStep } from "../../src/tools/math/graphing";
describe("graphing", () => {
  it("roots of x^2-2 and sin", () => { const r = findRoots(x => x * x - 2, -5, 5); expect(r.length).toBe(2); expect(r[1]).toBeCloseTo(Math.SQRT2, 12); const s = findRoots(Math.sin, -10, 10); expect(s.length).toBe(7); s.forEach((v, i) => expect(v).toBeCloseTo((i - 3) * Math.PI, 9)); });
  it("double root and rejects poles", () => { expect(findRoots(x => (x - 1) ** 2, -3, 3).map(v => +v.toFixed(5))).toEqual([1]); expect(findRoots(x => 1 / x, -5, 5)).toEqual([]); expect(findRoots(x => Math.tan(x), -1.4, 1.4).length).toBe(1); });
  it("no roots for x^2+1, exact zero at sample", () => { expect(findRoots(x => x * x + 1, -5, 5)).toEqual([]); expect(findRoots(x => x, -1, 1)).toEqual([0]); });
  it("path breaks at asymptote and at NaN", () => { const p = samplePath(x => 1 / x, -2, 2, -5, 5, 400); expect(p.length).toBe(2); const q = samplePath(Math.sqrt, -2, 2, -2, 2, 400); expect(q.length).toBe(1); expect(q[0][0][0]).toBeGreaterThanOrEqual(0); });
  it("auto range finite and contains 0", () => { const [a, b] = autoYRange([x => 1 / x], -5, 5); expect(a).toBeLessThan(0); expect(b).toBeGreaterThan(0); expect(Number.isFinite(a + b)).toBe(true); expect(niceStep(10)).toBe(1); });
});
