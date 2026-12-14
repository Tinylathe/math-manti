import { describe, it, expect } from "vitest";
import { parseIneq, ineqText, absForm, absText, absIv, parseIntervals, ivText } from "../../src/tools/math/intervals";
import { Q } from "../../src/tools/math/rational";
describe("intervalles", () => {
  it("inégalité → intervalle", () => { expect(ivText(parseIneq("1 < x ≤ 5"))).toBe("]1 ; 5]"); expect(ivText(parseIneq("x ≥ 2 ou x < -1"))).toBe("]-∞ ; -1[ ∪ [2 ; +∞[");
    expect(ivText(parseIneq("x > 1 et x < 4"))).toBe("]1 ; 4["); expect(ivText(parseIneq("3 > x"))).toBe("]-∞ ; 3["); });
  it("valeur absolue", () => { expect(ivText(parseIneq("|x − 3| ≤ 2"))).toBe("[1 ; 5]"); expect(ivText(parseIneq("|x + 1| > 2"))).toBe("]-∞ ; -3[ ∪ ]1 ; +∞["); expect(ivText(parseIneq("|x| < 0"))).toBe("∅"); expect(ivText(parseIneq("|x| >= -1"))).toBe("]-∞ ; +∞["); });
  it("intervalle → inégalités et |x − c|", () => { const a = parseIntervals("]1 ; 5[ ∪ {7}"); expect(ineqText(a)).toBe("1 < x < 5  ou  x = 7"); const f = absForm(a[0])!; expect(absText(f.c, f.r, f.strict)).toBe("|x − 3| < 2"); expect(absForm(parseIntervals("[1 ; 5[")[0])).toBeNull(); });
  it("cas |x − c| = r et r = 0", () => { expect(ivText(parseIneq("|x - 2| = 3"))).toBe("{-1} ∪ {5}"); expect(ivText(absIv(Q.of(1), Q.ZERO, "≤"))).toBe("{1}"); });
  it("rejette", () => { expect(() => parseIneq("1 < x > 5")).toThrow(); expect(() => parseIneq("blabla")).toThrow(); });
});
