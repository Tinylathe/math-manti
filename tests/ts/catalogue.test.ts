import {it,expect} from "vitest";
import {methods,checked} from "../../src/lib/catalogue";
import {SCOPES} from "../../src/lib/classScope";
it("validates every editorial reference by class and primary chapter",()=>{
  expect(new Set(methods.map(m=>m.slug)).size).toBe(methods.length);
  expect(methods.length).toBeGreaterThanOrEqual(60);
  for(const m of methods)for(const cls of SCOPES)if(m.refs[cls]) expect(checked(cls,m.refs[cls]!).length).toBe(Object.values(m.refs[cls]!).flat().length);
  expect(()=>checked("2SM",{suites:["1SM-S011"]})).toThrow();
  expect(()=>checked("1SM",{limites:["1SM-S011"]})).toThrow();
});


import {concepts} from "../../src/lib/concepts";
import katex from "katex";
import {TOOLS} from "../../src/tools/registry";
it("checks formulas, tools and supported chapters for each live concept",()=>{
  expect(new Set(concepts.map(c=>c.slug)).size).toBe(concepts.length);
  expect(concepts.length).toBeGreaterThanOrEqual(35);
  for(const c of concepts){
    expect(c.checked).toBe(true);
    expect(TOOLS.some(tool=>tool.slug===c.tool)).toBe(true);
    expect(katex.renderToString(c.formula)).toContain("katex");
    for(const cls of SCOPES)if(c.refs[cls])checked(cls,c.refs[cls]!);
  }
});


import {instructions} from "../../src/lib/concepts";
import {lookupKey} from "../../src/lib/lookup";
it("matches Arabic vowel marks, French accents and notation",()=>{
  for(const [slug,query] of [["suites","متتالية عددية"],["derivee","المشتقة"],["derivee","derivee"],["integrales","∫"],["suites","suite numérique"]]){
    const c=concepts.find(x=>x.slug===slug)!;
    expect(lookupKey([c.fr,c.ar,c.symbol].join(" "))).toContain(lookupKey(query));
  }
  for(const v of instructions)for(const cls of SCOPES)checked(cls,v.refs[cls]!);
});


import {duplicates} from "../../src/lib/devoir";
import {recById,lessons} from "../../src/lib/site";
it("only groups verified identical statements",()=>{
  const signature=(id:string)=>{
    const r=recById.get(id)!;
    return [r.classes[0],r.lessons[0],r.level,r.text.replace(/\s/g,"")];
  };
  for(const [a,b] of duplicates)expect(signature(a)).toEqual(signature(b));
});


import {challenges,weekIndex} from "../../src/lib/challenges";
it("keeps a local Monday week across a year boundary",()=>{
  expect(weekIndex(new Date(2026,11,28),4)).toEqual(weekIndex(new Date(2027,0,3,23),4));
  expect(weekIndex(new Date(2027,0,4),4)).not.toEqual(weekIndex(new Date(2027,0,3),4));
  for(const cls of SCOPES)for(const [ch,id] of challenges[cls]){
    const [item]=checked(cls,{[ch]:[id]});
    expect(item.level).toBe("difficile");
    expect(item.document&&item.credit).toBeTruthy();
  }
});


import {paths} from "../../src/lib/paths";
it("keeps stages ordered, timed and without repeated exercises",()=>{
  for(const cls of SCOPES){
    expect(paths[cls]).toHaveLength(cls==="1SM"?4:0);
    for(const p of paths[cls]){
      const list=p.stages.flatMap(([, ,refs])=>checked(cls,refs));
      expect(new Set(list.map(r=>r.id)).size).toBe(list.length);
      if(p.slug==="suites")expect(p.stages.reduce((sum,[,min])=>sum+min,0)).toBe(45);
      if(p.slug==="progression")expect(list.map(r=>r.level)).toEqual(["simple","moyen","difficile"]);
    }
  }
});


import {library} from "../../src/lib/library";
import {glossary} from "../../src/lib/glossary";
it("covers the available chapters with bilingual entries and stable links",()=>{
  expect(glossary.length).toBeGreaterThanOrEqual(200);
  for(const cls of SCOPES){
    const entries=library(cls);
    const chapters=new Set(lessons.filter(l=>l.class===cls).map(l=>l.slug));
    const ids=new Set<string>();
    for(const e of entries){
      expect(ids.has(e.slug),cls+" "+e.slug).toBe(false);
      ids.add(e.slug);
      expect(e.ar).toMatch(/\p{Script=Arabic}/u);
      expect(e.fr&&e.definition).toBeTruthy();
      for(const ch of e.chapters)expect(chapters.has(ch),cls+" "+ch).toBe(true);
    }
    expect(new Set(entries.filter(e=>e.kind==="methode").flatMap(e=>e.chapters))).toEqual(chapters);
  }
});
