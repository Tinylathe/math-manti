import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { calculate, evalComplexNum } from "../../src/tools/math/calc";
import { parse } from "../../src/tools/math/expr";
const fx: { src: string; val: number; exact: string }[] = JSON.parse(fs.readFileSync("tests/tools/calc.fixtures.json", "utf8"));
const o = { angle: "rad" as const, digits: 12, complex: false };
describe("scientific calculator vs SymPy", () => {
  for (const c of fx) it(c.src, () => { const r = calculate(c.src, o); expect(Math.abs(r.approxNum! - c.val) <= 1e-9 * Math.max(1, Math.abs(c.val)), `${c.src}: ${r.approxNum} vs ${c.val} (${c.exact})`).toBe(true); });
  it("exact forms", () => {
    const e = (s: string) => calculate(s, o).exact;
    expect(e("1/3+1/6")).toBe("1/2"); expect(e("sqrt(8)")).toBe("2·√2"); expect(e("(1+sqrt(2))^2")).toBe("3 + 2·√2"); expect(e("1/(1+sqrt(2))")).toBe("-1 + √2"); expect(e("sin(pi/3)")).toBe("√3/2"); expect(e("sqrt(2)*sqrt(2)")).toBe("2");
    expect(e("2^100")).toBe("1267650600228229401496703205376"); expect(calculate("0.1+0.2", o).exact).toBe("3/10"); expect(e("5!")).toBe("120");
    expect(calculate("sin(30)", { ...o, angle: "deg" }).exact).toBe("1/2"); expect(calculate("asin(1/2)", { ...o, angle: "deg" }).exact).toBe("30"); expect(calculate("acos(0)", o).exact).toBe("π/2");
  });
  it("labels approximations", () => { const r = calculate("sin(1)", o); expect(r.mode).toBe("approx"); expect(r.note).toBe("Valeur approchée."); expect(calculate("sqrt(2)", o).mode).toBe("exact"); expect(calculate("pi", o).mode).toBe("approx"); });
  it("undefined operations produce French errors, never NaN", () => {
    for (const [s, m] of [["1/0", /Division par zéro/], ["0^0", /./], ["ln(0)", /définie/], ["sqrt(-1)", /définie/], ["tan(pi/2)", /Tangente/], ["asin(2)", /définie/], ["(-8)^(1/3)", /définie/], ["(-1)!", /factorielle/], ["1/(1/0)", /Division par zéro/], ["i", /complexe/]] as const)
      expect(() => calculate(s, o), s).toThrowError(m);
    expect(() => calculate("tan(90)", { ...o, angle: "deg" })).toThrow(); expect(() => calculate("1000!", o)).not.toThrow(); expect(() => calculate("200!", { ...o, digits: 5 })).not.toThrow();
  });
  it("angle modes and precision, Ans", () => { expect(calculate("sin(90)", { ...o, angle: "deg" }).exact).toBe("1"); expect(calculate("1/3", { ...o, digits: 5 }).approx).toMatch(/^0\.3333/); const a = calculate("1+sqrt(2)", o); expect(calculate("Ans^2", { ...o, ans: a.prevText }).exact).toBe("3 + 2·√2"); });
  it("complex mode", () => {
    expect(calculate("(1+2i)(3-i)", { ...o, complex: true }).exact).toBe("5 + 5·i"); expect(calculate("i^2", { ...o, complex: true }).exact).toBe("-1"); expect(calculate("sqrt(-4)", { ...o, complex: true }).approx).toMatch(/^0 \+ 2i/);
    const z = evalComplexNum(parse("exp(i*pi)")); expect(Math.abs(z.re + 1)).toBeLessThan(1e-12); expect(Math.abs(z.im)).toBeLessThan(1e-12); expect(() => calculate("1/0", { ...o, complex: true })).toThrow();
  });
});
