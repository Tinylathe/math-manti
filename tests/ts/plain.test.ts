import { describe, it, expect } from "vitest";
import { toPlain, fold } from "../../src/lib/plain.js";
import { records } from "../../src/lib/site";

describe("toPlain", () => {
  it("writes maths in readable Unicode", () => {
    expect(toPlain("$\\frac{\\pi}{2}$")).toBe("π/2");
    expect(toPlain("$u_{n+1}$")).toBe("uₙ₊₁");
    expect(toPlain("$\\mathbb{R}$")).toBe("ℝ");
    expect(toPlain("$u_{n\\in\\mathbb N}$")).toBe("u (n∈ℕ)");
  });
  it("over all records: no backslash, no `_(`, fold keeps the length", () => {
    expect(records.length).toBe(24);
    for (const r of records) {
      expect(r.text.trim()).toBeTruthy();
      const p = toPlain(r.text);
      expect(p.includes("\\"), r.id).toBe(false);
      expect(p.includes("_("), r.id).toBe(false);
      expect(fold(p).length, r.id).toBe(p.length);
    }
  });
});
