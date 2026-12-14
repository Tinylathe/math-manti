import { describe, it, expect } from "vitest";
import { parse } from "../../src/tools/math/expr";
import { compose, sameFn } from "../../src/tools/math/composition";
const P = (s: string) => parse(s, { vars: ["x"] });
describe("composition", () => {
  it("f∘g polynomial expanded", () => { const c = compose(P("x^2+1"), P("2x-3")); expect(c.F(2)).toBe(2); expect(c.expanded?.text.replace(/\s/g, "")).toContain("4·x^2-12·x+10"); });
  it("g∘f differs", () => { const a = compose(P("x^2+1"), P("2x-3")), b = compose(P("2x-3"), P("x^2+1")); expect(sameFn(a.F, b.F).equal).toBe(false); expect(b.F(2)).toBe(7); });
  it("sqrt domain gives NaN outside", () => { const c = compose(P("sqrt(x)"), P("x-1")); expect(Number.isNaN(c.F(0))).toBe(true); expect(c.F(5)).toBe(2); });
  it("commuting pair", () => { expect(sameFn(compose(P("2x"), P("3x")).F, compose(P("3x"), P("2x")).F).equal).toBe(true); });
});
