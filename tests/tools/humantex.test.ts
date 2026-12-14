import { test, expect } from "vitest";
import { humanTex } from "../../src/tools/math/humantex";
test("humanTex converts formulas and leaves prose and decimals alone", () => {
  expect(humanTex("x^2 / 3")).toBe("\\frac{x^{2}}{3}");
  expect(humanTex("2·x^2 - 3·x - 5 = 0")).toContain("=");
  expect(humanTex("sqrt(12)")).toBe("\\sqrt{12}");
  expect(humanTex("5/2 ; -1")).toContain("\\frac{5}{2}"); expect(humanTex("5/2 ; -1")).not.toContain(";;");
  expect(humanTex("Σ(k=1..10) k^2")).toBeNull();
  expect(humanTex("chaque racine annule l'équation")).toBeNull();
  expect(humanTex("oui")).toBeNull();
  expect(humanTex("0.5 + 1/3")).toBeNull();
  expect(humanTex("1024")).toBeNull();
});
