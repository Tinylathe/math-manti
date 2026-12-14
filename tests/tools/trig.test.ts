import { describe, it, expect } from "vitest";
import { exactTrig, exNum, exactInverse, solveTrigEquation, normalizeAngle, piMultiple, fracPi, referenceAngle } from "../../src/tools/math/trig";
import { Q } from "../../src/tools/math/rational";
import { parse } from "../../src/tools/math/expr";
describe("exact trigonometry", () => {
  it("every standard angle agrees with floating point", () => {
    for (let n = -48; n <= 48; n++) for (const d of [1, 2, 3, 4, 6]) { const t = Q.of(n, d); const x = t.toNumber() * Math.PI;
      for (const f of ["sin", "cos"] as const) { const e = exactTrig(f, t)!; expect(Math.abs(exNum(e as any) - Math[f](x)), `${f} ${t}`).toBeLessThan(1e-12); }
      const tn = exactTrig("tan", t); if (tn === "undefined") expect(Math.abs(Math.cos(x))).toBeLessThan(1e-12); else expect(Math.abs(exNum(tn as any) - Math.tan(x))).toBeLessThan(1e-9); }
    expect(exactTrig("sin", Q.of(1, 5))).toBeNull(); expect(exactTrig("tan", Q.of(1, 2))).toBe("undefined");
  });
  it("inverse functions on exact values", () => { expect(exactInverse("asin", { c: Q.of(1, 2), k: 2 })!.toString()).toBe("1/4"); expect(exactInverse("acos", { c: Q.of(-1, 2), k: 1 })!.toString()).toBe("2/3"); expect(exactInverse("atan", { c: Q.ONE, k: 3 })!.toString()).toBe("1/3"); expect(exactInverse("asin", { c: Q.of(1, 3), k: 1 })).toBeNull(); });
  it("normalisation", () => { const n = normalizeAngle(Q.of(-7, 3)); expect(n.principal.toString()).toBe("5/3"); expect(n.signed.toString()).toBe("-1/3"); expect(referenceAngle(Q.of(7, 6)).toString()).toBe("1/6"); expect(piMultiple(parse("2pi/3"))!.toString()).toBe("2/3"); expect(piMultiple(parse("pi+1"))).toBeNull(); expect(fracPi(Q.of(-3, 4))).toBe("-3π/4"); });
});
const F = { sin: Math.sin, cos: Math.cos, tan: Math.tan };
describe("trigonometric equations: complete solution families (independent brute-force check)", () => {
  const cases = ["sin(x)=1/2", "cos(x)=-1/2", "tan(x)=1", "sin(2x)=0", "cos(3x+pi/4)=1", "sin(x-pi/6)=sqrt(2)/2", "cos(x/2)=sqrt(3)/2", "tan(2x+pi/3)=-1", "sin(x)=-1", "cos(x)=0", "sin(-x+pi/2)=1/2", "tan(x)=sqrt(3)/3"];
  for (const src of cases) it(src, () => {
    const s = solveTrigEquation(src, "rad"); expect(s.exactAngle).toBe(true); expect(s.checks.every(c => c.ok), JSON.stringify(s.checks)).toBe(true);
    const [lhs, rhs] = src.split("="); const m = /^(sin|cos|tan)\((.*)\)$/.exec(lhs)!; const f = F[m[1] as "sin"], arg = (x: number) => Function("x", "pi", "sqrt", `return ${m[2].replace(/(\d)x/g, "$1*x").replace(/(\d)pi/g, "$1*pi")}`)(x, Math.PI, Math.sqrt);
    const a = Function("pi", "sqrt", `return ${rhs}`)(Math.PI, Math.sqrt);
    // parse families "x = <c> + k·<s>" in units of π
    const fam = s.lines.map(l => { const mm = /= (.*?) \+ k·(.*?),/.exec(l.text)!; const cv = (t: string) => t === "0" ? 0 : (() => { const q = /^(-?)(\d*)π(?:\/(\d+))?$/.exec(t)!; return (q[1] ? -1 : 1) * (q[2] === "" ? 1 : +q[2]) / (q[3] ? +q[3] : 1) * Math.PI; })(); return [cv(mm[1]), cv(mm[2])]; });
    const N = 120000, xs: number[] = [], g: number[] = []; for (let i = 0; i <= N; i++) { const x = -12 + 24 * i / N; xs.push(x); g.push(f(arg(x)) - a); }
    const roots: number[] = []; for (let i = 1; i < N; i++) { if (Math.abs(g[i - 1] - g[i]) < 1 && g[i - 1] * g[i] < 0) roots.push(xs[i]); else if (Math.abs(g[i]) < 1e-6 && Math.abs(g[i]) <= Math.abs(g[i - 1]) && Math.abs(g[i]) <= Math.abs(g[i + 1])) roots.push(xs[i]); }
    expect(roots.length).toBeGreaterThan(0);
    for (const r of roots) expect(fam.some(([x0, st]) => { const k = Math.round((r - x0) / st); return Math.abs(x0 + k * st - r) < 2e-3; }), `root ${r} missing for ${src}`).toBe(true);
  });
  it("no solution / unsupported / degrees", () => {
    expect(solveTrigEquation("sin(x)=2", "rad").lines[0].text).toMatch(/Aucune solution/);
    for (const s of ["sin(x)+cos(x)=1", "sin(x^2)=0", "sin(x)=y", "x=1", "sin(2)=1"]) expect(() => solveTrigEquation(s, "rad"), s).toThrow();
    const d = solveTrigEquation("cos(x)=1/2", "deg"); expect(d.lines.map(l => l.text)).toEqual(["x = 60° + k·360°,  k ∈ ℤ", "x = -60° + k·360°,  k ∈ ℤ"]);
    expect(solveTrigEquation("sin(x)=0.3", "rad").exactAngle).toBe(false);
  });
});
