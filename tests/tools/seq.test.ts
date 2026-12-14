import { describe, it, expect } from "vitest";
import { explicitTerms, recurrenceTerms, analyse, partialSum } from "../../src/tools/math/seq";
describe("seq", () => {
  it("explicit exact", () => { const t = explicitTerms("n^2 + 1", 0, 5); expect(t.map(x => x.exact!.toString())).toEqual(["1", "2", "5", "10", "17"]); const a = analyse(t); expect(a.monotone).toBe("strictement croissante"); expect(a.arithmetic).toBeNull(); });
  it("arithmetic and geometric detection", () => { expect(analyse(explicitTerms("3n+2", 0, 10)).arithmetic!.toString()).toBe("3"); expect(analyse(explicitTerms("2*3^n", 0, 10)).geometric!.toString()).toBe("3"); });
  it("recurrence exact then converges", () => { const { terms } = recurrenceTerms("u/2 + 1", "0", 0, 60); expect(terms[3].exact!.toString()).toBe("7/4"); expect(analyse(terms).limit).toContain("≈ 2"); });
  it("recurrence falls back to floats", () => { const { terms } = recurrenceTerms("sqrt(u+1)", "1", 0, 40); expect(terms[39].val).toBeCloseTo((1 + Math.sqrt(5)) / 2, 10); expect(terms[39].exact).toBeNull(); });
  it("divergence and sum", () => { expect(analyse(recurrenceTerms("2u", "1", 0, 100).terms).limit).toContain("+∞"); expect(partialSum(explicitTerms("n", 1, 100)).exact!.toString()).toBe("5050"); });
  it("rejects bad input", () => { expect(() => explicitTerms("n", -1, 3)).toThrow(); expect(() => explicitTerms("n", 0, 100000)).toThrow(); expect(() => recurrenceTerms("u", "x", 0, 3)).toThrow(); });
});
describe("undefined terms", () => {
  it("explicit formula undefined at some rank", () => { expect(() => explicitTerms("1/(n-3)", 0, 10)).toThrow(/u3/); expect(explicitTerms("1/(n-3)", 4, 5).length).toBe(5); });
  it("recurrence leaving the domain", () => { expect(() => recurrenceTerms("sqrt(u-2)", "3", 0, 10)).toThrow(/u2/); });
});
