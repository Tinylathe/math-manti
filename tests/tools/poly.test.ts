import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { parse } from "../../src/tools/math/expr";
import { toPoly, uDivide, UPoly, pAdd, pMul, pEval, pDiff, pText, pDegree, pVars } from "../../src/tools/math/poly";
import { Q } from "../../src/tools/math/rational";
import { evalQ } from "../../src/tools/math/numeric";
const fx = JSON.parse(fs.readFileSync("tests/tools/poly.fixtures.json", "utf8"));
const norm = (s: string) => s.replace(/\*\*/g, "^");
describe("polynomial expansion vs SymPy", () => {
  for (const f of fx.expand) it(f.expr, () => {
    const p = toPoly(parse(norm(f.expr)));
    const got: Record<string, string> = {}; for (const [k, c] of p) got[k] = c.toString();
    expect(got).toEqual(f.mon);
  });
  it("expansion is equivalent to the original at random rational points (exact)", () => {
    for (const f of fx.expand) {
      const ast = parse(norm(f.expr)), p = toPoly(ast);
      for (let i = 0; i < 5; i++) { const env = { x: Q.of(Math.floor(Math.random() * 21) - 10, 1 + Math.floor(Math.random() * 5)), y: Q.of(Math.floor(Math.random() * 11) - 5, 3), z: Q.of(Math.floor(Math.random() * 7) - 3, 2) };
        expect(pEval(p, env).eq(evalQ(ast, env)!), f.expr).toBe(true); }
    }
  });
  it("rejects non-polynomial input", () => { for (const s of ["sin(x)", "1/x", "x^(1/2)", "x^-1", "2^x", "x^y", "pi*x", "sqrt(x)", "|x|"]) expect(() => toPoly(parse(s)), s).toThrow(); });
  it("accepts constants that fold exactly", () => { expect(pText(toPoly(parse("sqrt(4)*x+2^3")))).toBe("2·x + 8"); });
  it("derivative / degree / zero polynomial", () => {
    const p = toPoly(parse("x^3-2x+1")); expect(pText(pDiff(p, "x"))).toBe("3·x^2 - 2"); expect(pDegree(p)).toBe(3);
    expect(pText(toPoly(parse("x-x")))).toBe("0"); expect(pVars(toPoly(parse("x*y+1")))).toEqual(["x", "y"]);
  });
});
describe("euclidean division vs SymPy and P = DQ + R", () => {
  const U = (a: string[]): UPoly => a.map(s => Q.parse(s)!);
  for (const [i, d] of (fx.div as any[]).entries()) it(`case ${i}`, () => {
    const { q, r } = uDivide(U(d.a), U(d.b));
    expect(q.map(String)).toEqual(d.q); expect(r.map(String)).toEqual(d.r);
    expect(r.length < d.b.length).toBe(true);
  });
});
