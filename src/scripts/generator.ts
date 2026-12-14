import { previewSource, loadOfflinePreviews } from "./export";
import { draw, eligible, levels, groupId } from "../lib/devoir";
import type { Ex } from "../lib/types";
import { esc, type Meta } from "./data";

export function generator(all:Ex[],meta:Meta,scope:()=>string,mine:()=>Ex[],locks:Set<string>,apply:(list:Ex[])=>void,validate:()=>void){
  const form=document.querySelector<HTMLFormElement>("#recipe")!;
  const field=(key:string)=>form.elements.namedItem(key) as HTMLInputElement;
  const error=document.getElementById("gerror")!, proposal=document.getElementById("proposal")!;
  let sample:Ex[]=[];
  function reset(){
    proposal.hidden=true;
    error.textContent="";
    document.getElementById("gclass")!.textContent=scope();
    const pool=eligible(all,scope());
    document.getElementById("pool")!.innerHTML=meta.lessons.filter(l=>l.class===scope()).map(l=>{
      const counts=levels.map(lv=>pool.filter(e=>e.l[0]===l.slug&&e.lv===lv).length);
      return `<label class="pool"><span><input type="checkbox" name="chapter" value="${l.slug}"> ${esc(l.label)}</span>${counts.map(n=>`<span>${n}</span>`).join("")}</label>`;
    }).join("");
  }
  reset();
  window.addEventListener("levelchange",reset);
  form.oninput=()=>{
    proposal.hidden=true;
    const exact=field("mode").value==="exact";
    document.getElementById("exact")!.hidden=!exact;
    levels.forEach(l=>field(l).disabled=!exact);
  };
  form.dispatchEvent(new Event("input"));
  form.onsubmit=ev=>{
    ev.preventDefault();
    proposal.hidden=true;
    error.textContent="";
    try{
      validate();
      if(ev.submitter===field("again")) field("seed").value=String((+field("seed").value+1)>>>0);
      const mode=field("mode").value, count=+field("count").value;
      const mix=mode==="progress"?undefined:levels.map(l=>mode==="exact"?+field(l).value:l===mode?count:0);
      const chapters=new FormData(form).getAll("chapter").map(String);
      sample=draw(all,{cls:scope(),chapters,count,mix,seed:+field("seed").value},mine().filter(e=>locks.has(e.id)));
      document.getElementById("sample")!.innerHTML=sample.map(e=>`<details><summary>${e.id} · ${esc(e.t)} · ${e.lv}</summary><img alt="Énoncé ${e.id}" loading="lazy" ${previewSource(e.id)}></details>`).join("");
      document.getElementById("instead")!.hidden=!mine().length;
      proposal.hidden=false;
      loadOfflinePreviews(proposal);
    }catch(e){error.textContent=(e as Error).message}
  };
  for(const action of ["append","instead"]) document.getElementById(action)!.onclick=()=>{
    const current=mine();
    try{
      validate();
      if(current.some(e=>locks.has(e.id)&&!sample.includes(e))) throw Error("Relancez le tirage pour inclure les exercices verrouillés.");
      const added=sample.filter(e=>!current.some(x=>groupId(x.id)===groupId(e.id)));
      if(action==="append"&&!added.length)throw Error("Tous ces exercices sont déjà dans la feuille.");
      apply(action==="append"?[...current,...added]:sample);
      proposal.hidden=true;
      document.querySelector<HTMLDetailsElement>("#generator")!.open=false;
    }catch(e){error.textContent=(e as Error).message}
  };
}
