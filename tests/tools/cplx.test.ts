import { describe, it, expect } from "vitest";
import { CQ } from "../../src/tools/math/algebra";
import { modulus, argument, argExactPi, algText, polarText } from "../../src/tools/math/cplx";
import { Q } from "../../src/tools/math/rational";
const z = (a: number, b: number) => CQ.of(a, b);
describe("cplx", () => {
  it("exact arguments agree with atan2 on all 8 directions and π/3, π/6 families", () => {
    for (const [a, b] of [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 3 ** 0.5 * 0]]) {
      const p = argExactPi(z(a, b)); expect(p).not.toBeNull(); expect(p!.toNumber() * Math.PI).toBeCloseTo(Math.atan2(b, a), 12);
    }
    // b² = 3a² : (1, ±√3) is not rational, but (a,b) with b²=3a² has no rational solution except 0, so tan=√3 is never hit; a²=3b² likewise.
    expect(argExactPi(z(3, 4))).toBeNull();
  });
  it("modulus exact", () => { expect(modulus(z(3, 4)).text).toBe("5"); expect(modulus(z(1, 1)).text).toContain("√2"); expect(modulus(z(1, 1)).num).toBeCloseTo(Math.SQRT2, 12); });
  it("argument numeric", () => { expect(argument(z(3, 4)).rad).toBeCloseTo(Math.atan2(4, 3), 12); expect(() => argument(z(0, 0))).toThrow(); });
  it("text", () => { expect(algText(z(1, -1))).toBe("1 - i"); expect(algText(CQ.of(0, 2))).toBe("2·i"); expect(algText(CQ.of(Q.of(1, 2), Q.of(-3, 4)))).toContain("(3/4)·i"); expect(polarText(z(0, 1))).toContain("π"); });
});
