import { describe, it, expect } from "vitest";
import fs from "node:fs";
import * as A from "../../src/tools/math/arith";
const fx: { n: string; prime: boolean; fac: Record<string, number> }[] = JSON.parse(fs.readFileSync("tests/tools/arith.fixtures.json", "utf8"));
const rnd = (bits: number) => { let r = 0n; for (let i = 0; i < bits; i += 30) r = (r << 30n) | BigInt(Math.floor(Math.random() * 2 ** 30)); return r; };
describe("arithmetic vs SymPy", () => {
  it("primality (deterministic) matches SymPy on all fixtures", () => { for (const f of fx) expect(A.isPrimeDet(BigInt(f.n)), f.n).toBe(f.prime); });
  it("factorisation matches SymPy and multiplies back", () => {
    for (const f of fx) {
      const r = A.factorize(BigInt(f.n), 20_000_000); expect(r.complete, f.n).toBe(true);
      const got = Object.fromEntries([...r.factors].map(([p, k]) => [p.toString(), k])); expect(got, f.n).toEqual(f.fac);
      let prod = 1n; for (const [p, k] of r.factors) { expect(A.isPrimeDet(p)).toBe(true); prod *= p ** BigInt(k); } expect(prod).toBe(BigInt(f.n));
    }
  });
  it("incomplete factorisation is reported, never claimed complete", () => {
    const n = 1000003n * 1000033n * 1000037n; const r = A.factorize(n, 1);
    expect(r.complete).toBe(false); let prod = 1n; for (const [p, k] of r.factors) prod *= p ** BigInt(k); for (const x of r.remaining) prod *= x; expect(prod).toBe(n);
  });
  it("range", () => { expect(A.primality(A.PRIME_LIMIT).kind).toBe("out-of-range"); expect(A.primality(-7n).kind).toBe("negative"); expect(A.primality(1n).kind).toBe("unit-or-zero"); expect(A.primality(0n).kind).toBe("unit-or-zero"); expect(A.primality(2n).kind).toBe("prime"); expect(A.primality(91n).kind).toBe("composite"); });
});
describe("gcd / lcm / bezout / congruences / diophantine invariants (random)", () => {
  it("invariants hold on random signed integers", () => {
    for (let i = 0; i < 400; i++) {
      const a = (Math.random() < 0.1 ? 0n : rnd(80)) * (Math.random() < 0.5 ? -1n : 1n), b = (Math.random() < 0.1 ? 0n : rnd(70)) * (Math.random() < 0.5 ? -1n : 1n);
      const g = A.gcd(a, b), bz = A.bezout(a, b), eu = A.euclid(a, b);
      expect(bz.g).toBe(g); expect(eu.g).toBe(g); expect(a * bz.u + b * bz.v).toBe(g);
      if (g !== 0n) { expect(a % g).toBe(0n); expect(b % g).toBe(0n); expect(A.gcd(a / g, b / g)).toBe(1n); }
      if (a !== 0n && b !== 0n) expect(A.lcm2(a, b) * g).toBe((a < 0n ? -a : a) * (b < 0n ? -b : b));
      for (const s of eu.steps) expect(s.b * s.q + s.r).toBe(s.a);
      const c = rnd(60) * (Math.random() < 0.5 ? -1n : 1n), d = A.diophantine(a, b, c);
      if (d.status === "none") { if (g !== 0n) expect(c % g).not.toBe(0n); }
      else if (d.status !== "all") for (const t of [-3n, 0n, 5n]) expect(a * (d.x0! + d.dx! * t) + b * (d.y0! + d.dy! * t)).toBe(c);
    }
  });
  it("congruences", () => {
    for (let i = 0; i < 300; i++) {
      const m = rnd(40) + 1n, a = rnd(50) * (Math.random() < 0.5 ? -1n : 1n), b = rnd(50);
      const r = A.linCong(a, b, m);
      if (r.solvable) { for (const x of r.all ?? [r.x0!]) expect(A.mod(a * x - b, m)).toBe(0n); } else { expect(b % r.g === 0n && A.mod(b, m) % r.g === 0n).toBe(false); }
      const inv = A.modInv(a, m); if (inv !== null) expect(A.mod(a * inv, m)).toBe(1n % m); else expect(A.gcd(a, m) !== 1n).toBe(true);
    }
    expect(A.modPow(2n, 100n, 13n)).toBe(2n ** 100n % 13n); expect(A.mod(-7n, 5n)).toBe(3n);
    expect(A.linCong(0n, 0n, 7n).solvable).toBe(true); expect(A.linCong(6n, 3n, 9n).solvable).toBe(true); expect(A.linCong(6n, 4n, 9n).solvable).toBe(false);
  });
  it("edge cases", () => {
    expect(A.gcd(0n, 0n)).toBe(0n); expect(A.lcmAll([4n, 6n, 10n])).toBe(60n); expect(A.lcmAll([0n, 5n])).toBe(0n); expect(A.gcdAll([-12n, 18n, 30n])).toBe(6n);
    expect(A.diophantine(0n, 0n, 0n).status).toBe("all"); expect(A.diophantine(0n, 0n, 1n).status).toBe("none"); expect(A.diophantine(6n, 9n, 5n).status).toBe("none");
  });
});
