import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { parse, toText } from "../../src/tools/math/expr";
import { diff, domainConds, condText } from "../../src/tools/math/diff";
import { compile } from "../../src/tools/math/numeric";

const fixtures: { expr: string; points: [number, number][] }[] = JSON.parse(fs.readFileSync("tests/tools/diff.fixtures.json", "utf8"));
const toOurs = (s: string) => s.replace(/\*\*/g, "^").replace("Rational(1,3)", "(1/3)").replace("log(x+5,2)", "log(x+5;2)").replace("root(x,5)", "root(x;5)");
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(b));

describe("symbolic differentiation vs SymPy", () => {
  for (const f of fixtures) it(f.expr, () => {
    const ast = parse(toOurs(f.expr)), dast = diff(ast, "x"), g = compile(dast, ["x"]), orig = compile(ast, ["x"]);
    let checked = 0;
    for (const [x, ref] of f.points) {
      const v = g([x]); expect(Number.isFinite(v), `${f.expr} at ${x}: ${toText(dast)} -> ${v}`).toBe(true);
      expect(close(v, ref), `${f.expr} at ${x}: got ${v}, sympy ${ref}; d=${toText(dast)}`).toBe(true);
      const h = 1e-6, fd = (orig([x + h]) - orig([x - h])) / (2 * h);       // independent numerical check
      expect(close(fd, v) || Math.abs(fd - v) < 1e-4 * Math.max(1, Math.abs(v)), `fd ${fd} vs ${v}`).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });
  it("is genuinely symbolic (arbitrary expressions, no table)", () => {
    expect(toText(diff(parse("x^3"), "x"))).toBe("3·x^2");
    expect(toText(diff(parse("sin(x)^2"), "x"))).toBe("2·sin(x)·cos(x)");
    expect(toText(diff(parse("5"), "x"))).toBe("0");
    expect(toText(diff(parse("a*x^2"), "a"))).toBe("x^2");
  });
  it("does not cancel domain-restricting factors", () => {
    expect(toText(diff(parse("x/x"), "x"))).not.toBe("0");           // x/x keeps its x≠0 restriction (derivative is 0 only where defined)
  });
  it("domain conditions", () => {
    const c = (s: string) => domainConds(parse(s)).map(condText);
    expect(c("ln(x-1)")).toEqual(["x - 1 > 0"]); expect(c("1/(x-2)")).toEqual(["x - 2 ≠ 0"]); expect(c("sqrt(1-x^2)")).toEqual(["1 - x^2 ≥ 0"]);
    expect(c("tan(x)")).toEqual(["cos(x) ≠ 0"]); expect(c("asin(x)")).toEqual(["-1 ≤ x ≤ 1"]);
  });
});
