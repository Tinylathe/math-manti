import { describe, it, expect } from "vitest";
import { parseLogic, lFull, logicWarnings, parseSetExpr, sFull, setWarnings, truthTable } from "../../src/tools/math/discrete";
import { parse, toTextFull, exprWarnings } from "../../src/tools/math/expr";
describe("parenthesised readings", () => {
  it("logic precedence made explicit", () => {
    expect(lFull(parseLogic("non p et q ou r"))).toBe("(¬p ∧ q) ∨ r"); expect(lFull(parseLogic("p => q => r"))).toBe("p ⇒ (q ⇒ r)"); expect(lFull(parseLogic("p ou q et r"))).toBe("p ∨ (q ∧ r)"); expect(lFull(parseLogic("(p ou q) et r"))).toBe("(p ∨ q) ∧ r");
    expect(lFull(parseLogic("non(p et q)"))).toBe("¬(p ∧ q)"); expect(lFull(parseLogic("p <=> q <=> r"))).toBe("(p ⇔ q) ⇔ r");
  });
  it("French connectives (any case) behave like symbols", () => { const a = truthTable(parseLogic("p ET non q")), b = truthTable(parseLogic("p ∧ ¬q")); expect(a.rows).toEqual(b.rows); expect(lFull(parseLogic("non p OU q"))).toBe("¬p ∨ q"); });
  it("logic warnings", () => { expect(logicWarnings("p et q ou r").length).toBe(1); expect(logicWarnings("(p et q) ou r")).toEqual([]); expect(logicWarnings("p et q et r")).toEqual([]); expect(logicWarnings("p => q => r").length).toBe(1); expect(logicWarnings("p => (q => r)")).toEqual([]); });
  it("sets", () => { expect(sFull(parseSetExpr("A ∪ B ∩ C"))).toBe("A ∪ (B ∩ C)"); expect(sFull(parseSetExpr("A \\ B \\ C"))).toBe("(A ∖ B) ∖ C"); expect(sFull(parseSetExpr("(A ∪ B)'"))).toBe("(A ∪ B)ᶜ"); expect(setWarnings("A ∪ B ∩ C").length).toBe(1); expect(setWarnings("(A ∪ B) ∩ C")).toEqual([]); expect(setWarnings("A ∪ B ∪ C")).toEqual([]); });
  it("expressions", () => { expect(toTextFull(parse("1/2x"))).toBe("(1/2) · x".replace("(1/2)", "(1 / 2)")); expect(toTextFull(parse("-2^2"))).toBe("-(2 ^ 2)"); expect(toTextFull(parse("2^3^2"))).toBe("2 ^ (3 ^ 2)"); expect(toTextFull(parse("6/2(1+2)"))).toBe("(6 / 2) · (1 + 2)"); expect(toTextFull(parse("a-b-c"))).toBe("(a - b) - c"); });
  it("expression warnings", () => { expect(exprWarnings("1/2x").length).toBe(1); expect(exprWarnings("1/(2x)")).toEqual([]); expect(exprWarnings("1/2/3").length).toBe(1); expect(exprWarnings("-2^2").length).toBe(1); expect(exprWarnings("(-2)^2")).toEqual([]); expect(exprWarnings("2^3^2").length).toBe(1); expect(exprWarnings("x^2+1")).toEqual([]); });
});
