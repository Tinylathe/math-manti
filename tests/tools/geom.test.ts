import { describe, it, expect } from "vitest";
import fs from "node:fs";
import * as G from "../../src/tools/math/geom";
import { Q } from "../../src/tools/math/rational";
const fx = JSON.parse(fs.readFileSync("tests/tools/geom.fixtures.json", "utf8"));
const V = (a: string[]) => a.map(x => Q.parse(x)!);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
describe("intersections vs SymPy", () => {
  it("2D lines", () => { for (const c of fx.l2) { const r = G.lineLine2D(V(c.a), V(c.u), V(c.b), V(c.w)); expect(r.kind === "parallel" ? "none" : r.kind, JSON.stringify(c)).toBe(c.kind); if (c.kind === "point") expect(r.exactPoints[0].map(String)).toEqual(c.pt); } });
  it("3D lines (skew detected)", () => { for (const c of fx.l3) { const r = G.lineLine3D(V(c.a), V(c.u), V(c.b), V(c.w)); expect(["parallel", "skew"].includes(r.kind) ? "none" : r.kind, JSON.stringify(c)).toBe(c.kind); if (c.kind === "point") expect(r.exactPoints[0].map(String)).toEqual(c.pt); } });
  it("line-circle: tangent / secant / none, exact coordinates, points lie on both objects", () => { for (const c of fx.lc) { const r = G.lineSphere(V(c.a), V(c.u), V(c.c), Q.of(c.r * c.r)); expect(r.points.length, JSON.stringify(c)).toBe(c.n);
    const got = r.approx.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]), want = (c.pts as number[][]).slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]); got.forEach((p, i) => { expect(near(p[0], want[i][0]) && near(p[1], want[i][1]), `${p} vs ${want[i]}`).toBe(true); }); } });
  it("circle-circle", () => { for (const c of fx.cc) { const r = G.circleCircle(V(c.c1), Q.of(c.r1), V(c.c2), Q.of(c.r2)); if (c.circ) { expect(r.kind).toBe("coincident"); continue; } expect(r.points.length, JSON.stringify(c)).toBe(c.n);
    const got = r.approx.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]), want = (c.pts as number[][]).slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]); got.forEach((p, i) => expect(near(p[0], want[i][0]) && near(p[1], want[i][1]), `${p} vs ${want[i]}`).toBe(true)); } });
});
describe("distances and angles vs SymPy", () => {
  it("point-line (3D) and point-plane", () => { for (const c of fx.dist) { expect(near(G.distPointLine(V(c.P), V(c.A), V(c.B)).approx, c.d), JSON.stringify(c)).toBe(true); expect(near(G.distPointPlane(V(c.P), V(c.n), Q.parse(c.dd)!).approx, c.dplane)).toBe(true); } });
  it("vector angles", () => { for (const c of fx.ang) { const a = G.angleVectors(c.u.map((x: number) => Q.of(x)), c.v.map((x: number) => Q.of(x))); expect(near(a.cosNum, c.cos)).toBe(true); expect(near(a.rad, c.ang)).toBe(true); if (a.thetaPi) expect(near(a.thetaPi.toNumber() * Math.PI, c.ang)).toBe(true); } });
  it("exact angle detection", () => { expect(G.angleVectors(V(["1", "0"]), V(["1", "1"])).exactText).toBe("π/4"); expect(G.angleVectors(V(["1", "0"]), V(["-1", "0"])).exactText).toBe("π"); expect(G.angleVectors(V(["1", "0"]), V(["0", "5"])).exactText).toBe("π/2"); expect(G.angleVectors(V(["1", "0"]), V(["-1", "1"])).exactText).toBe("3π/4"); expect(G.angleVectors(V(["1", "0"]), V(["1", "2"])).exactText).toMatch(/^≈/); expect(() => G.angleVectors(V(["0", "0"]), V(["1", "1"]))).toThrow(); });
  it("radical distance", () => { expect(G.distance(V(["0", "0"]), V(["1", "1"])).text).toBe("√2"); expect(G.distance(V(["0", "0"]), V(["2", "2"])).text).toBe("2·√2"); expect(G.distance(V(["1", "2", "3"]), V(["1", "2", "3"])).text).toBe("0"); });
});
describe("planes, vectors, transformations", () => {
  it("plane-plane line satisfies both planes; parallels; three planes", () => {
    for (let i = 0; i < 100; i++) { const n1 = [0, 0, 0].map(() => Q.of(Math.floor(Math.random() * 9) - 4)), n2 = [0, 0, 0].map(() => Q.of(Math.floor(Math.random() * 9) - 4)), h1 = Q.of(Math.floor(Math.random() * 9) - 4), h2 = Q.of(Math.floor(Math.random() * 9) - 4);
      if (G.isZeroV(n1) || G.isZeroV(n2)) continue; const r = G.planePlane(n1, h1, n2, h2); if (r.kind === "line") for (const t of [-2, 0, 3]) { const m = G.vadd(r.line!.point, G.vscale(r.line!.dir, Q.of(t))); expect(G.dot(n1, m).eq(h1) && G.dot(n2, m).eq(h2)).toBe(true); } }
    expect(G.planePlane(V(["1", "0", "0"]), Q.ONE, V(["2", "0", "0"]), Q.of(2)).kind).toBe("coincident"); expect(G.planePlane(V(["1", "0", "0"]), Q.ONE, V(["2", "0", "0"]), Q.of(3)).kind).toBe("parallel");
    expect(G.threePlanes([V(["1", "0", "0"]), V(["0", "1", "0"]), V(["0", "0", "1"])], [Q.ONE, Q.of(2), Q.of(3)]).points).toEqual(["(1 ; 2 ; 3)"]);
    expect(G.threePlanes([V(["1", "1", "0"]), V(["0", "1", "1"]), V(["1", "2", "1"])], [Q.ONE, Q.ONE, Q.of(2)]).kind).toBe("line"); expect(G.threePlanes([V(["1", "1", "0"]), V(["0", "1", "1"]), V(["1", "2", "1"])], [Q.ONE, Q.ONE, Q.of(3)]).kind).toBe("none");
    expect(G.linePlane(V(["0", "0", "0"]), V(["1", "1", "1"]), V(["1", "1", "1"]), Q.of(3)).points).toEqual(["(1 ; 1 ; 1)"]); expect(G.linePlane(V(["0", "0", "0"]), V(["1", "-1", "0"]), V(["1", "1", "1"]), Q.of(3)).kind).toBe("parallel");
  });
  it("barycentre and vectors", () => { const r = G.barycenter([V(["0", "0"]), V(["4", "0"]), V(["0", "6"])], [Q.of(1), Q.of(1), Q.of(2)]); expect(r.sum.toString()).toBe("4"); expect(r.g.map(String)).toEqual(["1", "3"]);
    expect(() => G.barycenter([V(["0", "0"]), V(["1", "1"])], [Q.of(1), Q.of(-1)])).toThrow(); expect(G.barycenter([V(["0", "0"]), V(["1", "1"])], [Q.of(3), Q.of(-1)]).g.map(String)).toEqual(["-1/2", "-1/2"]);
    expect(G.collinear(V(["1", "2", "3"]), V(["2", "4", "6"]))).toBe(true); expect(G.orthogonal(V(["1", "2"]), V(["-2", "1"]))).toBe(true); expect(G.cross(V(["1", "0", "0"]), V(["0", "1", "0"])).map(String)).toEqual(["0", "0", "1"]); });
  it("transformations preserve distances/angles; compositions", () => {
    const P: G.P2 = [Q.of(3), Q.of(1)], C: G.P2 = [Q.of(1), Q.of(2)];
    const d2 = (a: G.P2, b: G.P2) => (a[0].sub(b[0])).pow(2).add(a[1].sub(b[1]).pow(2)); const P2: G.P2 = [Q.of(-2), Q.of(5)];
    expect(d2(G.centralSym(P, C), G.centralSym(P2, C)).eq(d2(P, P2))).toBe(true); expect(d2(G.axialSym(P, Q.of(1), Q.of(-1), Q.ZERO), G.axialSym(P2, Q.of(1), Q.of(-1), Q.ZERO)).eq(d2(P, P2))).toBe(true);
    expect(d2(G.homothety(P, C, Q.of(3)), G.homothety(P2, C, Q.of(3))).eq(d2(P, P2).mul(Q.of(9)))).toBe(true);
    const r = G.rotation(P, [Q.ZERO, Q.ZERO], Q.of(1, 2)); expect(r.exact!.map(String)).toEqual(["-1", "3"]); expect(G.rotation(P, C, Q.of(1, 5)).exact).toBeNull();
    expect(G.axialSym([Q.of(2), Q.of(3)], Q.of(1), Q.of(-1), Q.ZERO).map(String)).toEqual(["3", "2"]);
    const back = G.centralSym(G.centralSym(P, C), C); expect(back.map(String)).toEqual(P.map(String));
  });
});
