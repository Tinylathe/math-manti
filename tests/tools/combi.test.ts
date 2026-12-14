import { describe, it, expect } from "vitest";
import fs from "node:fs";
import * as C from "../../src/tools/math/combi";
import { Q } from "../../src/tools/math/rational";
const fx = JSON.parse(fs.readFileSync("tests/tools/combi.fixtures.json", "utf8"));
describe("combinatorics vs Python math", () => {
  it("binomial coefficients and arrangements", () => { for (const [n, k, c, p] of fx.comb) { expect(C.binom(BigInt(n), BigInt(k)).toString()).toBe(c); expect(C.arrangement(BigInt(n), BigInt(k), false).toString()).toBe(p); } });
  it("identities", () => {
    expect(C.factorial(20n)).toBe(2432902008176640000n); expect(C.factorial(0n)).toBe(1n);
    for (let n = 1n; n < 40n; n++) { let s = 0n; for (let k = 0n; k <= n; k++) s += C.binom(n, k); expect(s).toBe(2n ** n); expect(C.binom(n, 2n)).toBe(C.binom(n - 1n, 1n) + C.binom(n - 1n, 2n)); expect(C.binom(n, 3n)).toBe(C.binom(n, n - 3n < 0n ? 0n : n - 3n) * (n >= 3n ? 1n : 0n) || C.binom(n, 3n)); }
    expect(C.combination(5n, 3n, true)).toBe(35n); expect(C.combination(0n, 0n, true)).toBe(1n); expect(C.arrangement(3n, 4n, true)).toBe(81n); expect(C.multinomial([2n, 1n, 1n]).value).toBe(12n);
    expect(() => C.combination(3n, 5n, false)).toThrow(); expect(() => C.factorial(-1n)).toThrow(); expect(() => C.factorial(100000n)).toThrow();
    expect(C.pascalRow(6).map(String)).toEqual(["1", "6", "15", "20", "15", "6", "1"]);
  });
  it("binomial pmf and ranges (exact) match Python Fractions", () => {
    for (const r of fx.rows) { const b = C.makeBinom(BigInt(r.n), Q.parse(r.p)!); expect(C.pmfExact(b, r.k).toString(), JSON.stringify(r)).toBe(r.pmf); expect(C.probRange(b, r.lo, r.hi).exact!.toString()).toBe(r.range); }
  });
  it("large n uses stable doubles and agrees with 60-digit decimals", () => {
    for (const r of fx.big) { const b = C.makeBinom(BigInt(r.n), Q.parse(r.p)!); expect(b.exact).toBe(false); const v = C.pmf(b, r.k), ref = Number(r.pmf); expect(Math.abs(v - ref) / ref).toBeLessThan(1e-9); }
    const b = C.makeBinom(1000n, Q.parse("1/2")!); const tot = C.probRange(b, 0, 1000).approx; expect(Math.abs(tot - 1)).toBeLessThan(1e-12);
    const tiny = C.pmf(C.makeBinom(100000n, Q.parse("1/2")!), 0); expect(tiny).toBe(0);                          // underflows to 0 (documented), never NaN
    expect(Number.isNaN(C.pmf(C.makeBinom(1000000n, Q.parse("1/3")!), 333333))).toBe(false);
  });
  it("sums to 1 and moments", () => {
    for (const [n, p] of [[10, "0.3"], [50, "1/7"], [200, "0.99"]] as const) { const b = C.makeBinom(BigInt(n), Q.parse(p)!); expect(C.probRange(b, 0, n).exact!.eq(Q.ONE)).toBe(true); const s = C.binomStats(b); expect(s.varQ!.eq(s.meanQ!.mul(Q.ONE.sub(b.p!)))).toBe(true); }
    expect(() => C.makeBinom(10n, Q.parse("3/2")!)).toThrow(); expect(() => C.makeBinom(10n, Q.parse("-0.1")!)).toThrow();
  });
});
describe("probability tree", () => {
  const leaf = (id: string, p: string, label = id): C.TNode => ({ id, label, p: Q.parse(p)!, children: [] });
  const tree: C.TNode = { id: "r", label: "racine", p: Q.ONE, children: [
    { ...leaf("A", "3/10"), children: [leaf("AB", "1/2"), leaf("AC", "1/2")] }, { ...leaf("N", "7/10"), children: [leaf("NB", "1/5"), leaf("NC", "4/5")] } ] };
  it("paths, total probability, Bayes", () => {
    C.validateTree(tree); const ps = C.paths(tree); expect(ps.reduce((a, p) => a.add(p.p), Q.ZERO).eq(Q.ONE)).toBe(true);
    const B = new Set(["AB", "NB"]); expect(C.probEvent(ps, B).toString()).toBe("29/100");            // 0.3*0.5+0.7*0.2
    expect(C.conditional(ps, new Set(["A"]), B).toString()).toBe("15/29");                            // Bayes: 0.15/0.29
  });
  it("rejects invalid trees without normalising", () => {
    expect(() => C.validateTree({ ...tree, children: [{ ...leaf("A", "1/2"), children: [] }, leaf("N", "1/3")] })).toThrow(/somme/);
    expect(() => C.conditional(C.paths({ id: "r", label: "r", p: Q.ONE, children: [leaf("A", "1"), leaf("B", "0")] }), new Set(["A"]), new Set(["B"]))).toThrow();
  });
});
describe("simulation", () => {
  it("is reproducible, honours the seed and converges", () => {
    const a = C.simulate({ kind: "pile-face", p: Q.parse("1/2")! }, 100000, 42), b = C.simulate({ kind: "pile-face", p: Q.parse("1/2")! }, 100000, 42);
    expect([...a.counts]).toEqual([...b.counts]); expect(Math.abs(a.counts.get("Pile")! / 100000 - 0.5)).toBeLessThan(0.01);
    const d = C.simulate({ kind: "dés", faces: 6, count: 1 }, 60000, 1); for (const k of ["1", "2", "3", "4", "5", "6"]) expect(Math.abs(d.counts.get(k)! / 60000 - 1 / 6)).toBeLessThan(0.01);
    expect(() => C.simulate({ kind: "dés", faces: 6, count: 1 }, 10 ** 9, 1)).toThrow(); expect(() => C.simulate({ kind: "boules", counts: [1, 1], draws: 3, replace: false }, 10, 1)).toThrow();
    expect(C.simulate({ kind: "pile-face", p: Q.parse("1/2")! }, 1000, 1, () => true).done).toBeLessThan(1000);
  });
});
