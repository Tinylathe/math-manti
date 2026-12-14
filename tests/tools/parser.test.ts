import { describe, it, expect } from "vitest";
import { parse, toText } from "../../src/tools/math/expr";
const t = (s: string) => toText(parse(s));
const bad = (s: string) => expect(() => parse(s)).toThrow();
describe("parser", () => {
  it("precedence", () => {
    expect(t("1+2*3")).toBe("1 + 2·3"); expect(t("-x^2")).toBe("-x^2"); expect(t("2^3^2")).toBe("2^3^2");
    expect(t("(1+2)*3")).toBe("(1 + 2)·3"); expect(t("1-2-3")).toBe("1 - 2 - 3"); expect(t("1-(2-3)")).toBe("1 - (2 - 3)");
    expect(t("2^-1")).toBe("2^(-1)"); expect(t("a/b/c")).toBe("a / b / c");
  });
  it("implicit multiplication", () => {
    expect(t("2x")).toBe("2·x"); expect(t("2x^2")).toBe("2·x^2"); expect(t("x(x+1)")).toBe("x·(x + 1)");
    expect(t("(x+1)(x-1)")).toBe("(x + 1)·(x - 1)"); expect(t("2π")).toBe("2·π"); expect(t("xy")).toBe("x·y");
    expect(t("3sin(x)")).toBe("3·sin(x)");
  });
  it("unicode and decimal comma", () => {
    expect(t("x²")).toBe("x^2"); expect(t("2×3")).toBe("2·3"); expect(t("1,5+2")).toBe("3/2 + 2"); expect(t("√2")).toBe("sqrt(2)"); expect(t("√(x+1)")).toBe("sqrt(x + 1)");
    expect(t("1,5E2")).toBe("150"); expect(t("2.5E-1")).toBe("1/4");
  });
  it("abs and factorial", () => { expect(t("|x-1|")).toBe("|x - 1|"); expect(t("||x|-1|")).toBe("||x| - 1|"); expect(t("5!")).toBe("5!"); });
  it("rejects ambiguous / malicious input", () => {
    for (const s of ["", "2 3", "x2", "sin x", "(x+1)2", "log(8,2)+1,5", "alert(1)", "constructor", "x=1", "1+", "(1", "1)", "x^", "a.b", "__proto__", "2(", "`1`", "1;2", "|x||y|"]) bad(s);
  });
  it("limits", () => { bad("1+".repeat(400) + "1"); bad("(".repeat(200) + "1" + ")".repeat(200)); });
});
