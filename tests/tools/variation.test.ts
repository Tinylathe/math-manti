import { test, expect } from "vitest";
import { analyse, simpleRational } from "../../src/tools/math/variation";
test("cubic: max at -1, min at 1", () => {
  const A = analyse(x => x ** 3 - 3 * x, x => 3 * x * x - 3, -3, 3);
  expect(A.cols.map(c => c.kind)).toEqual(["edge", "crit", "crit", "edge"]); expect(A.segs.map(s => s.sign)).toEqual([1, -1, 1]);
  expect(A.cols[1].x).toBeCloseTo(-1, 6); expect(A.cols[2].val).toBeCloseTo(-2, 6);
});
test("pole of 1/(x-1) and domain edge of sqrt", () => {
  const B = analyse(x => 1 / (x - 1), x => -1 / (x - 1) ** 2, -3, 3); expect(B.cols[1].kind).toBe("pole"); expect(B.segs.map(s => s.sign)).toEqual([-1, -1]);
  const C = analyse(Math.sqrt, x => 0.5 / Math.sqrt(x), -2, 4); expect(C.segs[0].defined).toBe(false); expect(C.segs[1].sign).toBe(1);
});
test("x^3 has no extremum and 1/x^2 blows up", () => {
  expect(analyse(x => x ** 3, x => 3 * x * x, -2, 2).cols.length).toBe(2);
  const E = analyse(x => 1 / (x * x), x => -2 / x ** 3, -2, 2); expect(E.segs.map(s => s.sign)).toEqual([1, -1]);
});
test("simpleRational", () => { expect(simpleRational(0.5)).toEqual([1, 2]); expect(simpleRational(Math.SQRT2)).toBeNull(); });
