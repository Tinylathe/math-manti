import { describe, it, expect } from "vitest";
import { latexToText } from "../../src/tools/math/latex";
import { parse, toTextFull } from "../../src/tools/math/expr";
import { parseLogic, lFull, parseSetExpr, sFull } from "../../src/tools/math/discrete";
const E = (l: string) => toTextFull(parse(latexToText(l)));
describe("latexToText: expressions", () => {
  it("fractions, powers, roots", () => {
    expect(E("\\frac{a+b}{2}")).toBe("(a + b) / 2"); expect(E("x^{2}+1")).toBe("(x ^ 2) + 1"); expect(E("x^2")).toBe("x ^ 2"); expect(E("\\sqrt{x+1}")).toBe("sqrt(x + 1)");
    expect(E("\\sqrt[3]{8}")).toBe("root(8; 3)"); expect(E("\\frac{1}{2x}")).toBe("1 / (2 · x)"); expect(E("\\frac{x^2-1}{x+1}")).toBe("((x ^ 2) - 1) / (x + 1)");
  });
  it("functions with and without parentheses", () => { expect(E("\\sin\\left(x\\right)")).toBe("sin(x)"); expect(E("\\sin x")).toBe("sin(x)"); expect(E("\\ln\\left(x+1\\right)")).toBe("ln(x + 1)"); expect(E("\\cos\\left(2x-\\frac{\\pi}{3}\\right)")).toContain("cos("); expect(E("\\arctan x")).toBe("arctan(x)"); });
  it("absolute values, pi, e, i, products", () => { expect(E("\\left|x-1\\right|")).toBe("|x - 1|"); expect(E("2\\pi")).toBe("2 · π"); expect(E("3\\cdot 4")).toBe("3 · 4"); expect(E("\\mathrm{e}^{2x}")).toBe("e ^ (2 · x)"); expect(E("2+3\\mathrm{i}")).toBe("2 + (3 · i)"); });
  it("numeric equivalence of conversions", () => {
    const cases: [string, string][] = [["\\frac{x^2-1}{x+1}", "(x^2-1)/(x+1)"], ["\\sqrt{x}+\\frac{1}{x}", "sqrt(x)+1/x"], ["2^{3^{2}}", "2^(3^2)"], ["\\frac{\\frac{1}{2}}{3}", "(1/2)/3"], ["x^{-1}", "x^(-1)"]];
    for (const [l, t] of cases) expect(toTextFull(parse(latexToText(l)))).toBe(toTextFull(parse(t)));
  });
  it("unknown commands never inject text; decimal comma", () => { expect(latexToText("\\unknown{x}")).toBe("x"); expect(latexToText("1{,}5")).toBe("1.5"); });
});
describe("latexToText: logic and sets", () => {
  it("logic symbols", () => { expect(lFull(parseLogic(latexToText("p\\land q\\lor r", "logic")))).toBe("(p ∧ q) ∨ r"); expect(lFull(parseLogic(latexToText("\\neg p\\Rightarrow q", "logic")))).toBe("¬p ⇒ q"); expect(lFull(parseLogic(latexToText("\\overline{p}\\Leftrightarrow q", "logic")))).toBe("¬p ⇔ q"); expect(lFull(parseLogic(latexToText("\\left(p\\oplus q\\right)\\land r", "logic")))).toBe("(p ⊕ q) ∧ r"); });
  it("set symbols", () => { expect(sFull(parseSetExpr(latexToText("A\\cup B\\cap C", "sets")))).toBe("A ∪ (B ∩ C)"); expect(sFull(parseSetExpr(latexToText("\\left(A\\cup B\\right)^{c}", "sets")))).toBe("(A ∪ B)ᶜ"); expect(sFull(parseSetExpr(latexToText("A\\setminus B", "sets")))).toBe("A ∖ B"); expect(sFull(parseSetExpr(latexToText("\\overline{A}\\cap B", "sets")))).toBe("Aᶜ ∩ B"); });
});
