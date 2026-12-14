import { describe, it, expect } from "vitest";
import { parseBody, negation, type Q } from "../../src/tools/math/quant";
const neg = (qs: Q[], b: string) => negation(qs, parseBody(b)).result;
const all = (v: string, dom = "ℝ"): Q => ({ q: "∀", v, dom }), ex = (v: string, dom = "ℝ"): Q => ({ q: "∃", v, dom });
describe("négation quantifiée", () => {
  it("quantificateur simple et inégalité", () => { expect(neg([all("x")], "x² ≥ 0")).toBe("∃ x ∈ ℝ , x² < 0"); });
  it("quantificateurs imbriqués", () => { expect(neg([all("x"), ex("y")], "x + y = 0")).toBe("∃ x ∈ ℝ , ∀ y ∈ ℝ , x + y ≠ 0"); });
  it("implication : P ∧ non Q", () => { expect(neg([all("x")], "x > 1 ⇒ x² > 1")).toBe("∃ x ∈ ℝ , x > 1 ∧ x² ≤ 1"); });
  it("De Morgan", () => { expect(neg([ex("x")], "x > 0 ∧ x² < 1")).toBe("∀ x ∈ ℝ , x ≤ 0 ∨ x² ≥ 1"); expect(neg([], "a = 1 ∨ b ∈ A")).toBe("a ≠ 1 ∧ b ∉ A"); });
  it("encadrement x entre 0 et 1", () => { expect(neg([all("x")], "0 ≤ x ≤ 1")).toBe("∃ x ∈ ℝ , 0 > x ∨ x > 1"); });
  it("double négation et équivalence", () => { expect(neg([], "¬(a = b)")).toBe("a = b"); expect(neg([], "p ∈ A ⇔ q ∈ B")).toBe("(p ∈ A ∧ q ∉ B) ∨ (q ∈ B ∧ p ∉ A)"); });
  it("rejette une proposition incomplète", () => { expect(() => parseBody("x > 1 ⇒")).toThrow(); expect(() => parseBody("(x > 1")).toThrow(); });
});
