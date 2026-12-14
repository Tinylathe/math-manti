import { test, expect } from "vitest";
import { domainOf } from "../../src/tools/math/domain";
const t = (f: (x: number) => number) => domainOf(f).text;
test("domains in French notation", () => {
  expect(t(x => x ** 3 - 3 * x)).toBe("Df = ℝ");
  expect(t(x => 1 / (x - 1))).toBe("Df = ℝ \\ {1}");
  expect(t(x => 1 / ((x - 1) * (x + 2)))).toBe("Df = ℝ \\ {−2 ; 1}");
  expect(t(Math.sqrt)).toBe("Df = [0 ; +∞[");
  expect(t(Math.log)).toBe("Df = ]0 ; +∞[");
  expect(t(x => Math.sqrt(x * x - 4))).toBe("Df = ]−∞ ; −2] ∪ [2 ; +∞[");
  expect(t(x => 1 / Math.sqrt(x - 3))).toBe("Df = ]3 ; +∞[");
  expect(t(x => 1 / (x * x - 2))).toBe("Df = ℝ \\ {−√2 ; √2}");
  expect(t(x => Math.sqrt(1 - x * x))).toBe("Df = [−1 ; 1]");
  expect(t(x => Math.sqrt(-1 - x * x))).toBe("Df = ∅");
});
