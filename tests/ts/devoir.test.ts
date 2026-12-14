import {it,expect} from "vitest";
import {draw,allocate,cents,replaceOne,validIds,variants,levels} from "../../src/lib/devoir";
import type {Ex} from "../../src/lib/types";
const bank=["a","a","b","b","c"].map((ch,i)=>({id:String(i),l:[ch],lv:i===1?"moyen":"simple",c:["1SM"],d:i,db:i===3} as Ex));
const spec={cls:"1SM",chapters:["a","b"],count:2,mix:[1,1,0],seed:1};
it("reserves the only possible simple slot for b",()=>{
  expect(draw(bank,spec)).toEqual([bank[1],bank[2]]);
  expect(draw([...bank].reverse(),spec)).toEqual(draw(bank,spec));
  expect(draw(bank,spec,[bank[2]])).toEqual(draw(bank,spec));
});
it("rejects shortages, incompatible locks and totals",()=>{
  for(const patch of [{cls:"2SM"},{mix:[0,0,2]},{count:1},{mix:[0,0,0]},{chapters:["a","z"]}])
    expect(()=>draw(bank,{...spec,...patch})).toThrow();
  expect(()=>draw(bank,spec,[bank[0]])).toThrow();
  expect(()=>replaceOne(bank,bank,"0",new Set(["0"]),3)).toThrow(/verrouillez/);
  expect(()=>replaceOne(bank,bank,"2",new Set(),3)).toThrow(/Aucun/);
});
it("preserves exact marks and rejects invalid input",()=>{
  expect(allocate(bank,2001).reduce((a,b)=>a+b,0)).toBe(2001);
  expect(cents("1,05")).toBe(105);
  for(const v of ["","-1","2.555","abc"]) expect(cents(v)).toBeNaN();
});
it("validates URL selection in order",()=>{
  expect(validIds(["3","<","2","3","X"],new Map(bank.map(e=>[e.id,e])),"1SM")).toEqual(["3","2"]);
});


import {layout,sheetSpec} from "../../src/lib/pdfLayout";
it("reproduces disjoint slots and reports exhaustion through repeated IDs",()=>{
  const pool=Array.from({length:6},(_,i)=>({...bank[0],id:String(i)}));
  const groups=variants(pool,pool.slice(0,2),new Set(),3);
  expect(new Set(groups.flat()).size).toBe(6);
  expect(variants(pool.slice().reverse(),pool.slice(0,2),new Set(),3)).toEqual(groups);
  expect(variants(pool.slice(0,2),pool.slice(0,2),new Set(["0"]),3).every(x=>new Set(x).size===2&&x[0].id==="0")).toBe(true);
});
it("reserves answer room below a tall scan and a multilingual header",()=>{
  const p=sheetSpec({heading:["École","مدرسة"],marks:{},space:144});
  const [[x]]=layout([{id:"test",iw:100,ih:5000,dpi:72,wide:true}],p);
  expect(x.y+x.h+144).toBeLessThanOrEqual(p.h-38);
});


import {records,toEx} from "../../src/lib/site";
it("honours the five-exercise brief on real public records",()=>{
  const all=records.filter(r=>!r.hidePublic).map(toEx);
  const request={cls:"1SM",chapters:["logique","ensembles","applications","fonctions"],count:5,mix:[1,3,1],seed:1};
  const result=draw(all,request);
  expect(result.every(e=>!e.db&&e.c[0]==="1SM")).toBe(true);
  expect(new Set(result.map(e=>e.l[0]))).toEqual(new Set(request.chapters));
  expect(levels.map(l=>result.filter(e=>e.lv===l).length)).toEqual(request.mix);
  expect(allocate(result,2000)).toEqual([200,400,400,400,600]);
  expect(draw([...all].reverse(),request)).toEqual(result);
  expect(draw(all,{...request,seed:2})).not.toEqual(result);
  const locked=result.slice(0,2);
  expect(draw(all,{...request,seed:2},locked)).toEqual(expect.arrayContaining(locked));
  for(const ch of ["denombrement","equations-diff"]){
    expect(()=>draw(all,{...request,cls:"2SM",chapters:[ch],count:1,mix:[0,0,1]})).toThrow(/il en manque 1/);
  }
});
