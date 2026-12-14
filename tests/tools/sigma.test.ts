import { test, expect } from "vitest";
import { calculate } from "../../src/tools/math/calc";
import { parse, toText, toTex } from "../../src/tools/math/expr";
import { latexToText } from "../../src/tools/math/latex";
const c=(s:string)=>calculate(s,{angle:"rad",digits:10,complex:false});
test("sum",()=>{ expect(c("sum(k^2; k; 1; 10)").exact).toBe("385"); expect(toText(parse("sum(k^2;k;1;10)"))).toBe("Σ(k=1..10) k^2"); expect(toTex(parse("Σ(1/k;k;1;4)"))).toBe("\\sum_{k=1}^{4} \\frac{1}{k}"); expect(c("sum(1/k;k;1;4)").exact).toBe("25/12"); expect(c("prod(k;k;1;5)").exact).toBe("120"); expect(c("sum(sum(i*j;j;1;3);i;1;3)").exact).toBe("36"); expect(latexToText("\\sum_{k=1}^{10}k^2+1")).toBe("sum(k^2; k; 1; 10)+1");
 expect(c("sum(k;k;1;100)").exact).toBe("5050"); expect(()=>c("sum(k;k;1;n)")).toThrow(); });
