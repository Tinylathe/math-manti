import { describe, it, expect } from "vitest";
// @ts-ignore
import { renderMdMath, mathErrors } from "../../src/lib/mdmath.js";

describe("renderMdMath", () => {
  it("renders inline math and nested lists", () => {
    const html = renderMdMath("Soit $U_n=\\dfrac{1}{n}$ [?].\n1. Calculer $U_1$.\n2. Montrer\n    1. a\n    2. b\n");
    expect(html).toContain('class="katex"');
    expect(html).toContain("<ol>");
    expect(html).toContain('class="doubt"');
    expect((html.match(/<ol/g) || []).length).toBe(2);
  });
  it("reports KaTeX errors", () => {
    expect(mathErrors("$\\frac{1}{$")).toHaveLength(1);
    expect(mathErrors("$x^2$")).toHaveLength(0);
  });
});
