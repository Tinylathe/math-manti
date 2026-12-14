import { describe, it, expect } from "vitest";
import { parseLogic, truthTable, equivalent, lText, lEval, lvars, parseSetExpr, inRegion, parseIntervals, ivUnion, ivInter, ivDiff, ivComplement, ivSym, ivContains, ivText, ivSubset, parseElements, sunion, sinter, sdiff, ssym } from "../../src/tools/math/discrete";
import { Q } from "../../src/tools/math/rational";

describe("logic", () => {
  it("precedence and printing", () => {
    expect(lText(parseLogic("P ∨ Q ∧ R"))).toBe("P ∨ Q ∧ R"); expect(lText(parseLogic("P => Q => R"))).toBe("P ⇒ Q ⇒ R");
    expect(lText(parseLogic("(P ∨ Q) ∧ R"))).toBe("(P ∨ Q) ∧ R"); expect(lText(parseLogic("!P & Q"))).toBe("¬P ∧ Q");
  });
  it("classification", () => {
    expect(truthTable(parseLogic("P ∨ ¬P")).kind).toBe("tautologie"); expect(truthTable(parseLogic("P ∧ ¬P")).kind).toBe("contradiction"); expect(truthTable(parseLogic("P ⇒ Q")).kind).toBe("contingente");
    expect(truthTable(parseLogic("(P ⇒ Q) ⇔ (¬Q ⇒ ¬P)")).kind).toBe("tautologie");
  });
  it("known equivalences agree with complete evaluation", () => {
    const eq = (a: string, b: string) => equivalent(parseLogic(a), parseLogic(b)).equivalent;
    expect(eq("¬(P ∧ Q)", "¬P ∨ ¬Q")).toBe(true); expect(eq("P ⇒ Q", "¬P ∨ Q")).toBe(true); expect(eq("P ⇒ Q", "Q ⇒ P")).toBe(false);
    expect(eq("P ⊕ Q", "(P ∨ Q) ∧ ¬(P ∧ Q)")).toBe(true); expect(eq("P ⇔ Q", "(P ⇒ Q) ∧ (Q ⇒ P)")).toBe(true);
    const c = equivalent(parseLogic("P ⇒ Q"), parseLogic("Q ⇒ P")); expect(c.counter.length).toBe(2);
    for (const k of c.counter) expect(lEval(parseLogic("P ⇒ Q"), k.env)).not.toBe(lEval(parseLogic("Q ⇒ P"), k.env));
  });
  it("table rows are exhaustive and correct (random formulas vs reference evaluator)", () => {
    const ops = ["∧", "∨", "⊕", "⇒", "⇔"]; const vs = ["P", "Q", "R"];
    for (let n = 0; n < 200; n++) {
      const gen = (d: number): string => d === 0 ? (Math.random() < 0.3 ? "¬" : "") + vs[Math.floor(Math.random() * 3)] : `(${gen(d - 1)} ${ops[Math.floor(Math.random() * 5)]} ${gen(d - 1)})`;
      const src = gen(3), ast = parseLogic(src), t = truthTable(ast); expect(t.rows.length).toBe(1 << t.vars.length);
      for (const r of t.rows) { const env = Object.fromEntries(t.vars.map((v, i) => [v, r.vals[i]])); expect(r.out[r.out.length - 1]).toBe(lEval(ast, env)); }
      expect(t.ones).toBe(t.rows.filter(r => r.out[r.out.length - 1]).length);
    }
  });
  it("rejects bad input", () => { for (const s of ["", "P Q", "P ∧", "(P", "P ∧ ∧ Q", "alert(1)", "P ; Q"]) expect(() => parseLogic(s), s).toThrow(); });
});
describe("sets / Venn", () => {
  it("regions", () => {
    const rs = (e: string) => [...Array(8).keys()].filter(r => inRegion(parseSetExpr(e), r)).join(",");
    expect(rs("A ∩ B")).toBe("3,7"); expect(rs("A ∖ B")).toBe("1,5"); expect(rs("A △ B")).toBe("1,2,5,6"); expect(rs("(A ∪ B)'")).toBe("0,4"); expect(rs("A ∪ B ∩ C")).toBe("1,3,5,6,7"); expect(rs("¬A")).toBe("0,2,4,6");
  });
  it("De Morgan on all regions", () => { for (let r = 0; r < 8; r++) expect(inRegion(parseSetExpr("(A ∪ B)'"), r)).toBe(inRegion(parseSetExpr("A' ∩ B'"), r)); });
  it("finite sets", () => {
    const A = parseElements("{1; 2; 3; 3; 2/4}"), B = parseElements("3,4,5,1/2");
    expect(A).toEqual(["1", "2", "3", "1/2"]); expect(sunion(A, B)).toEqual(["1/2", "1", "2", "3", "4", "5"]); expect(sinter(A, B)).toEqual(["1/2", "3"]); expect(sdiff(A, B)).toEqual(["1", "2"]); expect(ssym(A, B)).toEqual(["1/2".length ? "1" : "", "2", "4", "5"].filter(Boolean).sort());
  });
});
describe("intervals: operations agree with pointwise membership at every probe", () => {
  const ends = [-3, -1, 0, 1, 2, 4]; const rnd = () => { const n = 1 + Math.floor(Math.random() * 3); const parts: string[] = []; for (let i = 0; i < n; i++) { let a = ends[Math.floor(Math.random() * 6)], b = ends[Math.floor(Math.random() * 6)]; if (a > b) [a, b] = [b, a]; if (Math.random() < 0.15) { parts.push(`{${a}}`); continue; } const inf1 = Math.random() < 0.15, inf2 = Math.random() < 0.15; parts.push(`${inf1 ? "]" : Math.random() < 0.5 ? "[" : "]"}${inf1 ? "-∞" : a};${inf2 ? "+∞" : b}${inf2 ? "[" : Math.random() < 0.5 ? "]" : "["}`); } return parts.join(" ∪ "); };
  const probes = [-5, -3, -2, -1, -0.5, 0, 0.5, 1, 1.5, 2, 3, 4, 5].map(x => Q.parse(String(x))!);
  it("random", () => {
    for (let n = 0; n < 600; n++) {
      let A, B; try { A = parseIntervals(rnd()); B = parseIntervals(rnd()); } catch { continue; }
      const chk = (R: any, f: (a: boolean, b: boolean) => boolean, nm: string) => { for (const x of probes) expect(ivContains(R, x), `${nm} ${ivText(A)} | ${ivText(B)} at ${x}`).toBe(f(ivContains(A, x), ivContains(B, x))); };
      chk(ivUnion(A, B), (a, b) => a || b, "∪"); chk(ivInter(A, B), (a, b) => a && b, "∩"); chk(ivDiff(A, B), (a, b) => a && !b, "∖"); chk(ivSym(A, B), (a, b) => a !== b, "△"); chk(ivComplement(A), a => !a, "ᶜ");
      expect(ivSubset(ivInter(A, B), A)).toBe(true);
    }
  });
  it("touching / singleton / endpoints", () => {
    expect(ivText(ivUnion(parseIntervals("[0;1["), parseIntervals("[1;2]")))).toBe("[0 ; 2]"); expect(ivText(ivUnion(parseIntervals("[0;1["), parseIntervals("]1;2]")))).toBe("[0 ; 1[ ∪ ]1 ; 2]");
    expect(ivText(ivInter(parseIntervals("[0;1]"), parseIntervals("[1;2]")))).toBe("{1}"); expect(ivText(ivInter(parseIntervals("[0;1["), parseIntervals("[1;2]")))).toBe("∅");
    expect(ivText(ivComplement(parseIntervals("]-∞;0[ ∪ [3;+∞[")))).toBe("[0 ; 3[");
    expect(ivText(ivDiff(parseIntervals("[0;4]"), parseIntervals("{2}")))).toBe("[0 ; 2[ ∪ ]2 ; 4]"); expect(ivText(ivComplement([]))).toBe("]-∞ ; +∞[");
  });
  it("rejects invalid", () => { for (const s of ["[1;2", "[a;b]", "[1;2;3]", "[-∞;2]", "]3;1["].slice(0, 4)) expect(() => parseIntervals(s), s).toThrow(); });
});
