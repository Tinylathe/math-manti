// Complex-number helpers on exact Gaussian rationals: modulus, principal argument, polar form.
import { Q } from "./rational";
import { CQ, sqrtQ, Quad } from "./algebra";
import { quadText } from "./calc";
import { fracPi } from "./trig";
import { undef } from "./result";

export function modulus(z: CQ): { text: string; num: number; exactSq: Q } {
  const n2 = z.norm2(), s = sqrtQ(n2); const num = Math.sqrt(n2.toNumber());
  const text = s.c.isZero() ? "0" : s.k === 1n ? s.c.toString() : quadText(new Quad(Q.ZERO, s.c, s.k));
  return { text, num, exactSq: n2 };
}
/** exact principal argument in units of π when it is a multiple of π/4, π/3 or π/6 (and 0, π/2, π); otherwise null */
export function argExactPi(z: CQ): Q | null {
  const a = z.re, b = z.im; if (a.isZero() && b.isZero()) throw undef("L'argument de 0 n'est pas défini.");
  const sa = a.sign(), sb = b.sign(), a2 = a.mul(a), b2 = b.mul(b);
  if (sa === 0) return Q.of(sb > 0 ? 1 : -1, 2);
  if (sb === 0) return sa > 0 ? Q.ZERO : Q.ONE;
  const pick = (base: Q): Q => (sa > 0 ? (sb > 0 ? base : base.neg()) : (sb > 0 ? Q.ONE.sub(base) : Q.ONE.sub(base).neg()));
  if (a2.eq(b2)) return pick(Q.of(1, 4));
  if (b2.eq(a2.mul(Q.of(3)))) return pick(Q.of(1, 3));
  if (a2.eq(b2.mul(Q.of(3)))) return pick(Q.of(1, 6));
  return null;
}
export function argument(z: CQ): { pi: Q | null; rad: number; deg: number } {
  if (z.isZero()) throw undef("L'argument de 0 n'est pas défini.");
  const pi = argExactPi(z); const rad = pi ? pi.toNumber() * Math.PI : Math.atan2(z.im.toNumber(), z.re.toNumber());
  return { pi, rad, deg: (rad * 180) / Math.PI };
}
export function algText(z: CQ): string {
  if (z.im.isZero()) return z.re.toString(); const ia = z.im.abs(); const imag = `${ia.eq(Q.ONE) ? "" : ia.d === 1n ? ia.toString() + "·" : `(${ia})·`}i`;
  if (z.re.isZero()) return `${z.im.sign() < 0 ? "-" : ""}${imag}`; return `${z.re} ${z.im.sign() < 0 ? "-" : "+"} ${imag}`;
}
export function polarText(z: CQ): string {
  if (z.isZero()) return "0"; const m = modulus(z), a = argument(z);
  const th = a.pi ? fracPi(a.pi) : a.rad.toPrecision(8); const r = m.text; const rr = r === "1" ? "" : /[+√]/.test(r) && r.includes(" ") ? `(${r})` : r;
  return `${rr}(cos ${th} + i sin ${th})`;
}
