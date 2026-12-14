import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { solveEquation, solveLinear, CQ, evalC } from "../../src/tools/math/algebra";
import { parse } from "../../src/tools/math/expr";
import { Q } from "../../src/tools/math/rational";
const fx = JSON.parse(fs.readFileSync("tests/tools/algebra.fixtures.json", "utf8"));
const srt = (r: { re: number; im: number }[]) => r.slice().sort((a, b) => a.re - b.re || a.im - b.im);
describe("equations vs SymPy (complex mode)", () => {
  fx.eq.forEach((c: any, i: number) => it(`eq ${i}: ${c.src}`, () => {
    const r = solveEquation(c.src, true);
    if (c.zero) { expect(r.kind).toBe("identity"); return; }
    if (c.deg === 0) { expect(r.kind).toBe("none"); return; }
    const got = srt(r.roots.map(x => x.value)), want = srt(c.sols.map(([re, im]: number[]) => ({ re, im })));
    // double roots: sympy returns one root once
    const uniq = (a: { re: number; im: number }[]) => a.filter((x, k) => !k || Math.abs(x.re - a[k - 1].re) + Math.abs(x.im - a[k - 1].im) > 1e-9);
    const G = uniq(got), W = uniq(want); expect(G.length).toBe(W.length);
    G.forEach((g, k) => { expect(Math.abs(g.re - W[k].re)).toBeLessThan(1e-9 * Math.max(1, Math.abs(W[k].re))); expect(Math.abs(g.im - W[k].im)).toBeLessThan(1e-9 * Math.max(1, Math.abs(W[k].im))); });
    for (const x of r.roots) expect(x.verified, `exact verification of ${x.text}`).toBe(true);
  }));
  it("real mode: no real roots", () => { const r = solveEquation("x^2+1=0", false); expect(r.roots.length).toBe(0); expect(r.realCount).toBe(0); });
  it("exact forms", () => {
    expect(solveEquation("x^2-2=0").roots.map(x => x.text)).toEqual(["√2", "-√2"]);
    expect(solveEquation("x^2-8=0").roots.map(x => x.text)).toEqual(["2·√2", "-2·√2"]);
    expect(solveEquation("x^2-2x-1=0").roots.map(x => x.text)).toEqual(["1 + √2", "1 - √2"]);
    expect(solveEquation("x^2+4=0", true).roots.map(x => x.text)).toEqual(["2·i", "-2·i"]);
    expect(solveEquation("2x+3=0").roots[0].text).toBe("-3/2");
    expect(solveEquation("x^2=x").roots.map(x => x.text).sort()).toEqual(["0", "1"]);
    expect(solveEquation("(x+1)^2=x^2+2x+1").kind).toBe("identity"); expect(solveEquation("x+1=x+2").kind).toBe("none");
  });
  it("rejects unsupported", () => { for (const s of ["x^3=1", "sin(x)=0", "1/x=2", "x*y=1", "x=y"]) expect(() => solveEquation(s), s).toThrow(); });
});
describe("linear systems vs SymPy", () => {
  fx.sys.forEach((c: any, i: number) => it(`system ${i} (${c.status})`, () => {
    const names = Array.from({ length: c.n }, (_, k) => `x${k + 1}`);
    const r = solveLinear(c.rows.map((row: number[]) => row.map(v => Q.of(v))), names);
    expect(r.status).toBe(c.status); expect(r.rank).toBe(c.rank);
    if (c.status === "unique") { expect(r.solution!.map(String)).toEqual(c.sol); for (const row of c.rows) expect(row.slice(0, c.n).reduce((s: Q, a: number, k: number) => s.add(r.solution![k].mul(Q.of(a))), Q.ZERO).eq(Q.of(row[c.n]))).toBe(true); }
  }));
});
describe("gaussian rationals", () => {
  it("exact complex arithmetic", () => {
    const z = evalC(parse("(1+2i)(3-i)/(2+i)"), {})!; expect(`${z.re}+${z.im}i`).toBe("3+1i");
    const w = evalC(parse("(1+i)^8"), {})!; expect(`${w.re},${w.im}`).toBe("16,0"); expect(evalC(parse("i^2"))!.re.toString()).toBe("-1");
    expect(() => evalC(parse("1/(1-i)^0*0+1/(i-i)"))).toThrow(); expect(evalC(parse("pi*i"))).toBeNull();
  });
});
