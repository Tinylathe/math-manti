import { describe, it, expect } from "vitest";
import { FORMULAS, E } from "../../src/tools/math/trigformulas";
import { Q } from "../../src/tools/math/rational";
const angles = [Q.of(1, 3), Q.of(1, 4), Q.of(1, 6), Q.of(-1, 4), Q.of(2, 3), Q.of(3, 4), Q.of(5, 6), Q.of(1, 2)];
describe("formules trigonométriques", () => {
  it("chaque identité est vraie numériquement et exactement quand les valeurs sont exactes", () => {
    let exact = 0; for (const fs of Object.values(FORMULAS)) for (const f of fs) for (const a of angles) for (const b of angles) { const l = f.lhs(a, b), r = f.rhs(a, b); expect(Math.abs(l.x - r.x), f.name).toBeLessThan(1e-9);
      if (l.a && r.a) { exact++; expect(l.text(), `${f.name} a=${a} b=${b}`).toBe(r.text()); } } expect(exact).toBeGreaterThan(500); });
  it("valeur exacte de cos(π/12) = cos(π/3 − π/4)", () => { expect(FORMULAS.add[1].rhs(Q.of(1, 3), Q.of(1, 4)).text()).toBe("(√6 + √2)/4"); });
  it("E.k garde le rationnel", () => { expect(E.k(Q.of(3, 2)).text()).toBe("3/2"); });
});
