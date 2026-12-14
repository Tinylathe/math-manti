import { lookupKey as normal } from "../lib/lookup";
import {scopeFromSearch} from "../lib/classScope";
const selected=()=>new Set((new URLSearchParams(location.hash.slice(1)).get("sel")||"").split(",").filter(id=>/^[\w-]+$/.test(id)));
function paint(){
  const ids=selected();
  const state=new URLSearchParams(location.search);
  document.querySelectorAll<HTMLButtonElement>("[data-pick]").forEach(btn=>{
    const active=ids.has(btn.dataset.pick!);
    btn.setAttribute("aria-pressed",String(active));
    btn.setAttribute("aria-label",(active?"Retirer de ma feuille · ":"Ajouter à ma feuille · ")+btn.dataset.pick);
    btn.textContent=active?"Retirer de ma feuille":"Ajouter à ma feuille";
  });
  document.querySelectorAll<HTMLAnchorElement>("[data-practice]").forEach(a=>{
    const url=new URL(a.href);
    url.hash=ids.size?"sel="+[...ids].join(","):"";
    const from=new URLSearchParams(url.searchParams.get("from")??"");
    for(const name of ["terme","type","chapitre"]){
      const value=state.get(name);
      if(value)from.set(name,value);else from.delete(name);
    }
    url.searchParams.set("from","?"+from);
    a.href=url.href;
  });
}
document.addEventListener("click",event=>{
  const id=(event.target as HTMLElement).closest<HTMLElement>("[data-pick]")?.dataset.pick;
  if(!id)return;
  const ids=selected();
  if(ids.has(id)) ids.delete(id); else ids.add(id);
  history.replaceState(null,"",location.pathname+location.search+(ids.size?"#sel="+[...ids].join(","):""));
  window.dispatchEvent(new Event("selchange"));paint();
});
for(const event of ["pageshow","hashchange","levelchange"])window.addEventListener(event,paint);
paint();

const filter=document.querySelector<HTMLInputElement>("#lookup");
if(filter){
  const kind=document.querySelector<HTMLSelectElement>("#kind")!;
  const chapter=()=>document.querySelector<HTMLSelectElement>("#chapter-"+scopeFromSearch(location.search))!;
  const params=new URLSearchParams(location.search);
  filter.value=params.get("terme")||"";
  kind.value=params.get("type")||kind.dataset.default!;
  if(!kind.value)kind.value=kind.dataset.default!;
  chapter().value=params.get("chapitre")||"";
  if(!chapter().value)chapter().value="";
  const cards=Array.from(document.querySelectorAll<HTMLElement>("[data-key]"),card=>({
    card,key:normal(card.dataset.key!),chapters:card.dataset.chapters!.split(" ")
  }));
  function refresh(){
    const raw=filter!.value.trim(),query=normal(raw);
    const cls=scopeFromSearch(location.search),ch=chapter().value;
    let count=0;
    for(const {card,key,chapters} of cards){
      if(!card.id.startsWith(cls+"-"))continue;
      const matches=/^[ℝℕℂℤℚ]$/u.test(raw)?card.dataset.symbol!.includes(raw):key.includes(query);
      card.hidden=!matches||(kind.value!=="tout"&&kind.value!==card.dataset.kind)||!!ch&&!chapters.includes(ch);
      if(!card.hidden)count++;
    }
    document.getElementById("found")!.textContent=count?count+" résultat"+(count===1?"":"s"):"Aucun résultat. Essayez un autre terme ou retirez un filtre.";
  }
  function update(){
    const u=new URL(location.href);u.searchParams.delete("serie");
    for(const [name,value] of [["terme",filter!.value],["type",kind.value===kind.dataset.default?"":kind.value],["chapitre",chapter().value]]){
      if(value)u.searchParams.set(name,value);else u.searchParams.delete(name);
    }
    history.replaceState(null,"",u);refresh();paint();
  }
  filter.oninput=kind.onchange=update;
  document.querySelectorAll<HTMLSelectElement>('[id^="chapter-"]').forEach(el=>el.onchange=update);
  document.getElementById("clear-library")!.onclick=()=>{
    filter.value=chapter().value="";kind.value="tout";update();filter.focus();
  };
  document.getElementById("library-top")!.onclick=event=>{event.preventDefault();filter.focus();window.scrollTo(0,0)};
  refresh();
  window.addEventListener("levelchange",()=>{filter.value=chapter().value="";kind.value=kind.dataset.default!;refresh()});
}
const slug=new URLSearchParams(location.search).get("serie");
if(slug)document.getElementById(scopeFromSearch(location.search)+"-"+slug)?.scrollIntoView();
