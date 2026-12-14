import { describe, it, expect } from "vitest";
import { niceText } from "../../src/tools/math/nice";
import { analyseAll } from "../../src/tools/math/variation";

describe("niceText", () => {
  it("fraction seulement si le décimal est périodique", () => {
    expect(niceText(1 / 3)).toBe("1/3");
    expect(niceText(0.25)).toBeNull();
  });
  it("racines, π, e, ln", () => {
    expect(niceText(Math.SQRT2)).toBe("√2");
    expect(niceText(Math.PI / 2)).toBe("π/2");
    expect(niceText(Math.E)).toBe("e");
    expect(niceText(Math.log(2))).toBe("ln 2");
  });
});

describe("analyseAll", () => {
  it("ln(x)/x : étude sur tout le domaine, borne 0 ouverte", () => {
    const F = (x: number) => Math.log(x) / x, D = (x: number) => (1 - Math.log(x)) / (x * x);
    const w = analyseAll(F, D);
    expect(w.cols.length).toBeGreaterThan(2);
    expect(w.cols[0].val).toBeNull();
  });
});
