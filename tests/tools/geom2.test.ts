import { describe, it, expect } from "vitest";
import { angleLinePlane, parseV } from "../../src/tools/math/geom";
import { diffConds, condText } from "../../src/tools/math/diff";
import { parse } from "../../src/tools/math/expr";
describe("angle droite-plan", () => {
  it("known angles", () => { const a = (u: string, n: string) => angleLinePlane(parseV(u), parseV(n)); expect(a("1;0;0", "0;0;1").rad).toBeCloseTo(0, 12); expect(a("0;0;1", "0;0;1").rad).toBeCloseTo(Math.PI / 2, 12); expect(a("1;0;1", "0;0;1").rad).toBeCloseTo(Math.PI / 4, 12); expect(a("1;0;1", "0;0;1").exactText).toBe("π/4"); expect(a("2;1;2", "0;0;1").rad).toBeCloseTo(Math.asin(2 / 3), 12); });
  it("random: sin φ = |u·n|/(|u||n|)", () => { let s = 3; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) % 11) - 5; for (let i = 0; i < 100; i++) { const u = [r(), r(), r()], n = [r(), r(), r()]; if (!u.some(Boolean) || !n.some(Boolean)) continue; const d = u[0] * n[0] + u[1] * n[1] + u[2] * n[2]; const exp = Math.asin(Math.min(1, Math.abs(d) / (Math.hypot(...u) * Math.hypot(...n)))); expect(angleLinePlane(parseV(u.join(";")), parseV(n.join(";"))).rad).toBeCloseTo(exp, 9); } });
});
describe("conditions de dérivabilité", () => { it("sqrt and log are strict", () => { expect(diffConds(parse("sqrt(x)")).map(condText)).toEqual(["x > 0"]); expect(diffConds(parse("ln(x)")).map(condText).join()).toContain("> 0"); expect(diffConds(parse("x^2+1"))).toEqual([]); }); });
