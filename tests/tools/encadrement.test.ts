import { describe, it, expect } from "vitest";
import { fromText as T, add, sub, mul, div, inv, abs, square, scale, text, sqrtText } from "../../src/tools/math/encadrement";
import { Q } from "../../src/tools/math/rational";
describe("encadrements exacts", () => {
  it("somme et différence (bornes ouvertes/fermées)", () => { expect(text(add(T("[1 ; 3[", "x"), T("]2 ; 4]", "y")))).toBe("]3 ; 7["); expect(text(sub(T("[1 ; 3]", "x"), T("[2 ; 5]", "y")))).toBe("[-4 ; 1]"); });
  it("produit : signes mêlés", () => { expect(text(mul(T("[-2 ; 3]", "x"), T("[-1 ; 4]", "y")))).toBe("[-8 ; 12]"); expect(text(mul(T("[1 ; 2]", "x"), T("[3 ; 5]", "y")))).toBe("[3 ; 10]"); });
  it("produit : 0 non atteint si borne ouverte", () => { expect(text(mul(T("]0 ; 2]", "x"), T("[1 ; 3]", "y")))).toBe("]0 ; 6]"); });
  it("quotient et inverse", () => { expect(text(inv(T("[2 ; 4[", "x")))).toBe("]1/4 ; 1/2]"); expect(text(div(T("[1 ; 2]", "x"), T("[-4 ; -2]", "y")))).toBe("[-1 ; -1/4]"); expect(() => inv(T("[-1 ; 1]", "x"))).toThrow(); expect(() => inv(T("]0 ; 1]", "x"))).toThrow(); });
  it("valeur absolue et carré", () => { expect(text(abs(T("[-3 ; 2[", "x")))).toBe("[0 ; 3]"); expect(text(square(T("]-1 ; 3[", "x")))).toBe("[0 ; 9["); expect(text(square(T("[-3 ; -1[", "x")))).toBe("]1 ; 9]"); expect(text(abs(T("[-2 ; 2]", "x")))).toBe("[0 ; 2]"); });
  it("combinaison linéaire à coefficient négatif", () => { expect(text(scale(T("[1 ; 3[", "x"), Q.of(-2)))).toBe("]-6 ; -2]"); });
  it("racines exactes", () => { expect(sqrtText(Q.of(9, 4))).toBe("3/2"); expect(sqrtText(Q.of(2))).toBe("√2"); });
});
