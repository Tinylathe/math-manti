import {methods,type References} from "./catalogue";
import {concepts,instructions} from "./concepts";
import {glossary} from "./glossary";
import type {Scope} from "./classScope";

export const kinds={mot:"Vocabulaire",consigne:"Consignes",methode:"Méthodes",atlas:"Fiches de l’Atlas"};
interface Entry{
  slug:string; fr:string; ar:string; definition:string; aliases:string; symbol:string;
  kind:keyof typeof kinds; chapters:string[]; refs?:References;
}
export function library(cls:Scope){
  const entries:Entry[]=[];
  for(const w of glossary){
    const chapter=w.chapters[cls];
    if(chapter||w.instruction)entries.push({...w,slug:"mot-"+w.slug,kind:w.instruction?"consigne":"mot",chapters:chapter?[chapter]:[]});
  }
  for(const c of [...concepts,...instructions]){
    const refs=c.refs[cls];
    if(refs)entries.push({...c,kind:"formula" in c?"atlas":"consigne",refs,chapters:Object.keys(refs)});
  }
  for(const m of methods){
    const refs=m.refs[cls];
    if(refs)entries.push({slug:m.slug,fr:m.name,ar:m.ar,definition:m.description,aliases:"",symbol:"",kind:"methode",refs,chapters:Object.keys(refs)});
  }
  return entries.sort((a,b)=>a.fr.localeCompare(b.fr,"fr"));
}
