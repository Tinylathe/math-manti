import type {Ex} from "../lib/types";
import {variants} from "../lib/devoir";
import {copyText} from "./copy";
import {BASE,IDX,OFFLINE,esc} from "./data";

const input=(id:string)=>document.getElementById(id) as HTMLInputElement;
export function heading(){
  return ["school","teacher","group","day","subject","instructions"].flatMap(key=>{
    const value=input(key).value.trim();
    return value?value.match(/.{1,60}/gu)??[]:[];
  }).concat(input("student").checked?["Nom et prénom : ........................................................................"]:[]);
}

export function sharing(ids:string[],cls:string,notice:HTMLElement){
  const link=new URL(BASE+"feuille/"+IDX,location.href);
  if(cls==="2SM")link.search="?c=2SM";
  link.hash="sel="+ids.join(",");
  const qr=input("qr");
  if(qr.dataset.link===link.href)return;
  qr.dataset.link=link.href;
  input("share").hidden=false;
  if(OFFLINE||link.href.length>8000){
    input("share").hidden=true;
    qr.textContent="Partagez le PDF pour cette feuille hors ligne ou trop longue.";
    return;
  }
  input("share").onclick=()=>copyText(link.href,notice);
  if(link.href.length>2300){qr.textContent="Lien trop long pour un QR code. Utilisez la copie du lien.";return}
  qr.innerHTML='<button class="btn quiet">Afficher le QR code</button>';
  qr.querySelector("button")!.onclick=async()=>{
    try{
      const {default:encode}=await import("qrcode-generator");
      if(qr.dataset.link!==link.href)return;
      const code=encode(0,"L");
      code.addData(link.href);code.make();
      qr.innerHTML=code.createSvgTag({cellSize:5,scalable:true});
      qr.querySelector("svg")!.setAttribute("aria-label","QR code de la feuille");
    }catch{qr.textContent="QR code indisponible. Copiez le lien."}
  };
}

export function versionPicker(all:Ex[],list:Ex[],locks:Set<string>,apply:(list:Ex[],name:string)=>void){
  const panel=input("versions");
  let original=list, options:Ex[][]=[];
  input("makeVersions").onclick=()=>{
    original=list;
    try{options=variants(all,original,locks,Number(input("versionSeed").value))}
    catch(e){panel.textContent=(e as Error).message;return}
    const used=new Set<string>();
    panel.innerHTML=options.map((items,i)=>{
      const overlap=items.filter(e=>used.has(e.id)).length;
      items.forEach(e=>used.add(e.id));
      return `<p><button class="btn quiet" data-version="${i}">Version ${"ABC"[i]}</button> ${i?overlap+" en commun avec les précédentes · ":""}${items.map(e=>esc(e.id)).join(", ")}</p>`;
    }).join("");
  };
  panel.onclick=ev=>{
    const i=(ev.target as HTMLElement).dataset.version;
    if(i!==undefined)apply(options[+i],"ABC"[+i]);
  };
  return (next:Ex[])=>{
    list=next;
    if(!options.some(items=>items.length===next.length&&items.every((e,k)=>e===next[k]))) panel.innerHTML="";
  };
}
