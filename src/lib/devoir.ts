import { shuffled } from "./rng";
import type { Ex, Level } from "./types";

export const levels: Level[] = ["simple","moyen","difficile"];
export interface Spec { cls:string; chapters:string[]; count:number; mix?:number[]; seed:number }
// Same normalized statement, class, main chapter and level. See catalogue tests.
export const duplicates=new Map<string,string>();
export const groupId=(id:string)=>duplicates.get(id)??id;
export function eligible(all:Ex[], cls:string,preferred:Ex[]=[]) {
  return [...new Map(all.filter(e => e.c[0]===cls && !e.db).sort((a,b)=>b.id.localeCompare(a.id,'en')).concat(preferred.filter(e=>!e.db&&e.c[0]===cls)).map(e=>[groupId(e.id),e])).values()]
    .sort((a,b)=>a.id.localeCompare(b.id,"en"));
}
export function draw(all:Ex[], s:Spec, locked:Ex[]=[], used=new Set<string>()) {
  const fail=(msg:string):never=>{throw Error(msg)};
  const {chapters,count,mix}=s;
  if(!chapters.length) fail("Choisissez au moins un chapitre.");
  if(!Number.isInteger(count)||count<chapters.length) fail(`Il faut au moins ${chapters.length} exercices pour couvrir ces chapitres.`);
  if(mix && (mix.length!==3 || mix.some(n=>!Number.isInteger(n)||n<0) || mix.reduce((a,b)=>a+b,0)!==count))
    fail(`La répartition doit donner exactement ${count} exercices.`);
  const pool=shuffled(eligible(all,s.cls,locked).filter(e=>chapters.includes(e.l[0])),s.seed)
    .sort((a,b)=>Number(used.has(a.id))-Number(used.has(b.id)));
  const fixed=new Set(locked.map(e=>e.id));
  if(fixed.size!==locked.length || locked.some(e=>!pool.some(x=>x.id===e.id)) || fixed.size>count)
    fail("Déverrouillez les exercices incompatibles avec ce tirage.");
  const rest=pool.filter(e=>!fixed.has(e.id));
  const demand=mix?[...mix]:[count];
  const group=(e:Ex)=>mix?levels.indexOf(e.lv):0;
  for(const e of locked) demand[group(e)]--;
  demand.forEach((n,i)=>{
    const have=rest.filter(e=>group(e)===i).length;
    if(n<0) fail("Trop d’exercices verrouillés pour cette répartition.");
    if(n>have) fail(`${mix?levels[i]:"Tous niveaux"} : ${n} demandés, ${have} disponibles, il en manque ${n-have}. Réduisez le nombre ou ajoutez un chapitre.`);
  });
  // Assign one representative per uncovered chapter by augmenting paths.
  const slots=demand.flatMap((n,i)=>Array(Math.min(n,chapters.length)).fill(i));
  const assigned=new Map<number,Ex>();
  function cover(ch:string, seen:Set<number>):boolean {
    const choices=rest.filter(e=>e.l[0]===ch);
    for(const e of choices) for(const [i,g] of slots.entries()){
      if(seen.has(i)||g!==group(e)) continue;
      seen.add(i);
      const prev=assigned.get(i);
      if(!prev || cover(prev.l[0],seen)){assigned.set(i,e); return true}
    }
    return false;
  }
  const missing=chapters.filter(ch=>!locked.some(e=>e.l[0]===ch)&&!cover(ch,new Set()));
  if(missing.length) fail(`${missing.length} chapitre(s) sans place compatible : ${missing.join(", ")}. Modifiez la répartition ou retirez ces chapitres.`);
  const result=[...locked,...assigned.values()];
  for(const e of assigned.values()) demand[group(e)]--;
  const taken=new Set(result.map(e=>e.id));
  for(const e of rest) if(!taken.has(e.id)&&demand[group(e)]>0){result.push(e); demand[group(e)]--}
  return result.sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id,"en"));
}
export function replaceOne(all:Ex[],list:Ex[],id:string,locks:Set<string>,seed:number){
  if(locks.has(id)) throw Error("Déverrouillez cet exercice pour le remplacer.");
  const old=list.find(x=>x.id===id)!;
  const next=shuffled(eligible(all,old.c[0]),seed).find(e=>e.lv===old.lv&&e.l[0]===old.l[0]&&!list.some(x=>groupId(x.id)===groupId(e.id)));
  if(!next) throw Error("Aucun autre exercice disponible dans ce chapitre au même niveau.");
  return next;
}
export function cents(value:string){
  return /^\d{1,6}([.,]\d{1,2})?$/.test(value)?Math.round(Number(value.replace(",","."))*100):NaN;
}
export function allocate(list:Ex[],total:number){
  const weights=list.map(e=>levels.indexOf(e.lv)+1);
  const sum=weights.reduce((a,b)=>a+b,0);
  let cumulative=0,previous=0;
  return weights.map(w=>{
    cumulative+=w;
    const end=Math.round(total*cumulative/sum), part=end-previous;
    previous=end;
    return part;
  });
}
export function validIds(ids:string[],byId:Map<string,Ex>,cls:string){
  return [...new Set(ids.filter(id=>byId.get(id)?.c[0]===cls))];
}


// Keep each position's main chapter and level. Reserve locked slots before drawing.
export function variants(all:Ex[],list:Ex[],locks:Set<string>,seed:number){
  const pool=eligible(all,list[0].c[0],list);
  const used=new Set(list.map(e=>e.id));
  const result=[list];
  for(let i=1;i<=2;i++){
    const taken=new Set(locks);
    const choices=shuffled(pool,seed+i).sort((a,b)=>Number(used.has(a.id))-Number(used.has(b.id)));
    const version=list.map(e=>{
      if(locks.has(e.id)) return e;
      const next=choices.find(x=>x.l[0]===e.l[0]&&x.lv===e.lv&&!taken.has(x.id));
      if(!next) throw Error("Pas assez d’énoncés vérifiés pour décliner cette sélection.");
      taken.add(next.id);
      return next;
    });
    version.forEach(e=>used.add(e.id));
    result.push(version);
  }
  return result;
}
