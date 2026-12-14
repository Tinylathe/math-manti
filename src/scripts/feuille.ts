import { heading,sharing,versionPicker } from "./teacher";
// « Ma feuille »: the hand-picked exercises (URL hash #sel=…), reorderable, with a live A4 preview of the PDF. Nothing is stored.
import type { Ex } from "../lib/types";
import { generator } from "./generator";
import { allocate,cents,replaceOne,validIds } from "../lib/devoir";
import { layout, A4, sheetSpec } from "../lib/pdfLayout";
import { areaOf } from "../lib/areas";
import { LEVEL_LABEL } from "../lib/levels";
import { defaults } from "../lib/filters";
import { BASE, IDX, OFFLINE, esc, loadData, lessonName, type Meta } from "./data";
import { exportPdf,previewSource,loadOfflinePreviews } from "./export";
import { openSheet, saveBlob } from "./dlsheet";
import { flip, reduceMotion } from "./ui";

const root = document.getElementById("fview")!;
const plural = (n: number, a: string, b: string) => `${n} ${n > 1 ? b : a}`;
const pct = (v: number, t: number) => `${((v / t) * 100).toFixed(3)}%`;
const scope = () => (document.body.dataset.scope === "2SM" ? "2SM" : "1SM");
const readSel = () => (new URLSearchParams(location.hash.slice(1)).get("sel") || "").split(",").filter(Boolean);

(async () => {
  const [all, meta] = await loadData();
  const byId = new Map(all.map(e => [e.id, e] as const));
  let ids: string[] = [];
  let tp = false, title = "", sub = "";
  const mine = () => ids.map(i => byId.get(i)).filter((e): e is Ex => !!e);
  const writeHash = () => { history.replaceState(null, "", location.pathname + location.search + (ids.length ? `#sel=${ids.join(",")}` : "")); window.dispatchEvent(new Event("selchange")); };
  const inScope = () => validIds(readSel(),byId,scope());
  const input=(id:string)=>document.getElementById(id) as HTMLInputElement;
  const notice=document.getElementById("notice")!;
  const locks=new Set<string>(), marks=new Map<string,string>();
  const total=()=>cents(input("total").value);
  const graded=()=>input("graded").checked;
  function validate(){
    if(!total()||!input("minutes").value||!input("minutes").validity.valid)
      throw Error("Vérifiez la durée cible et le total positif (deux décimales maximum) dans Mise en page et barème.");
  }
  function distribute(){
    validate();
    const parts=allocate(mine(),total());
    ids.forEach((id,i)=>marks.set(id,String(parts[i]/100)));
    input("graded").checked=true;
  }
  let version="";
  const updateVersions=versionPicker(all,inScope().map(id=>byId.get(id)!),locks,(list,name)=>{
    const values=ids.map(id=>marks.get(id));
    ids=list.map(e=>e.id);
    ids.forEach((id,i)=>marks.set(id,values[i]??""));
    version=name;writeHash();render();
  });
  const rubric=document.getElementById("rubric");
  const markFields=document.getElementById("markFields");
  const sheet=()=>({
    heading:[...heading(),...(version?["Version "+version]:[]),...(graded()?[scope()+" · Durée cible : "+input("minutes").value+" min · Barème : /"+total()/100]:[])],
    space:+input("space").value,
    marks:graded()?Object.fromEntries(marks):{}
  });
  generator(all,meta,scope,mine,locks,list=>{
    version="";ids=list.map(e=>e.id); distribute(); writeHash(); render();
  },validate);
  if(new URLSearchParams(location.search).has("creer")) document.querySelector<HTMLDetailsElement>("#generator")!.open=true;
  input("allocate").onclick=()=>{try{distribute();render()}catch(e){notice.textContent=(e as Error).message}};
  input("graded").onchange=()=>{try{if(graded()&&!ids.some(id=>marks.has(id))) distribute()}catch{}render()};
  window.addEventListener("hashchange",render);
  window.addEventListener("levelchange",()=>{input("graded").checked=!!rubric;locks.clear();marks.clear()});
  const chap = (e: Ex) => lessonName(meta, e.c[0], e.l[0]);

  function render() {
    ids = inScope();
    input("allocate").disabled=!ids.length;
    if(rubric && markFields){
      rubric.hidden=!graded();
      if(graded() && ids.length && !ids.some(id=>marks.has(id)) && total()){
        const parts=allocate(mine(),total());
        ids.forEach((id,i)=>marks.set(id,String(parts[i]/100)));
      }
      markFields.replaceChildren();
      document.getElementById("markSum")!.textContent="";
      document.getElementById("markHelp")!.textContent=ids.length
        ?"Modifiez les points de chaque exercice. « Répartir les points » recalcule tout le barème."
        :"Ajoutez des exercices ou créez un devoir pour attribuer les points.";
    }
    updateVersions(mine());
    input("makeVersions").disabled=!ids.length;
    if(!ids.length) version="";
    notice.textContent=ids.length!==readSel().length?"Identifiants inconnus, répétés ou d’une autre classe ignorés.":"";
    root.classList.remove("invalid");
    const sc = scope();
    if (!ids.length) {
      root.innerHTML = `<p class="eyebrow">Ma feuille · 0 exercice</p>${document.body.dataset.route==="professeur"?"":"<h1>Ma <em>feuille</em></h1>"}
      <div class="empty feuille-empty"><b>La feuille est vide.</b>Ouvrez un exercice ou cochez des résultats dans la liste, puis touchez « Ajouter à ma feuille » : l'aperçu des pages du PDF se construit ici, en direct.
      <div class="row-actions" style="justify-content:center;margin-top:14px"><a class="btn sm" href="${BASE}parcourir/${IDX}${sc === "2SM" ? "?c=2SM" : ""}">Parcourir les exercices</a></div></div>`;
      return;
    }
    root.innerHTML = `<p class="eyebrow">Ma feuille · <span id="fcount"></span></p>${document.body.dataset.route==="professeur"?"":"<h1>Ma <em>feuille</em></h1>"}
    <p class="lead">Ordre, titre et aperçu des pages du PDF, mis à jour en direct. Rien n'est enregistré sur l'appareil.</p>
    <div class="p5"><button class="btn quiet" id="share">Copier le lien</button>
    <p class="small">Le lien rétablit uniquement la classe et les exercices dans cet ordre. Le barème, les verrous et les champs personnels restent sur cette page.</p><div id="qr"></div></div>
    <p id="balance" role="status"></p><div class="feuille"><div class="fl-left">
      <ol class="flist" id="flist"></ol>
      <div class="fopts"><label class="switch"><input type="checkbox" id="ftp"${tp ? " checked" : ""}> Page de titre</label>
        <div class="ftitle"${tp ? "" : " hidden"}><label class="sr" for="ft">Titre</label><input type="text" id="ft" dir="auto" maxlength="80" placeholder="Titre (facultatif)" value="${esc(title)}"><label class="sr" for="fs">Sous-titre</label><input type="text" id="fs" dir="auto" maxlength="120" placeholder="Sous-titre (facultatif)" value="${esc(sub)}"></div></div>
      <div class="fl-acts"><button class="btn" type="button" id="fpdf"><span id="fpdfl">Télécharger le PDF</span></button><button class="btn quiet" type="button" id="answers">Imprimer la feuille de réponses</button><button class="btn quiet" type="button" id="fmore">Autres formats</button><button class="btn quiet" type="button" id="fclear">Vider</button></div>
    </div><div class="fl-right"><p class="small pv-h" id="pvh"></p><div class="pages" id="pages" aria-live="polite"></div></div></div>`;
    bind();
  }

  function pagesHtml() {
    const list = mine();
    const items = list.map(e => ({ id: e.id, iw: e.iw, ih: e.ih, dpi: e.dpi, wide: e.w }));
    const options=sheet();
    const pages = layout(items,sheetSpec(options)), total = pages.length + (tp ? 1 : 0);
    const chaps = [...new Set(list.map(chap))], lvs = (["simple", "moyen", "difficile"] as const).filter(l => list.some(e => e.lv === l)).map(l => LEVEL_LABEL[l]);
    const front = tp ? `<div class="a4 title" role="img" aria-label="Page de titre"><div class="tp"><b dir="auto">${esc(title || "Feuille d'exercices")}</b>${sub ? `<i>${esc(sub)}</i>` : ""}<span>${esc(chaps.join(" · "))}</span><span>${esc(lvs.join(" · "))} · ${plural(list.length, "exercice", "exercices")}</span></div><span class="pnum">1 / ${total}</span></div>` : "";
    return { n: total, html: front + pages.map((pg, k) => `<div class="a4" role="img" aria-label="Page ${k + 1 + (tp ? 1 : 0)} : ${pg.map(x => x.id).join(", ")}"><div class="heading">${options.heading.map(v=>`<div dir="auto">${esc(v)}</div>`).join("")}</div>${pg.map(x => { const e = byId.get(x.id)!; return `<span class="cap" style="left:${pct(x.x, A4.w)};top:${pct(x.capY, A4.h)}">${x.index + 1}. · ${x.id} · ${graded()?esc(marks.get(x.id)||"")+" pts · ":""}${esc(chap(e))} · ${LEVEL_LABEL[e.lv]}</span><span class="cap" style="left:${pct(x.x,A4.w)};top:${pct(x.capY+9,A4.h)}">${esc(e.cr)}</span><img ${previewSource(x.id)} alt="" style="left:${pct(x.x, A4.w)};top:${pct(x.y, A4.h)};width:${pct(x.w, A4.w)};height:${pct(x.h, A4.h)}">`; }).join("")}<span class="pnum">${k + 1 + (tp ? 1 : 0)} / ${total}</span></div>`).join("") };
  }

  function bind() {
    const list = document.getElementById("flist")!, box = document.getElementById("pages")!;
    const paintList = () => {
      if(markFields && graded()){
        markFields.innerHTML=mine().map((e,i)=>`<label class="a-${areaOf(e.l[0])}"><strong>Exercice ${i+1}</strong><span class="id">${e.id}</span><span class="mark-value"><input data-mark="${e.id}" inputmode="decimal" aria-label="Points exercice ${i+1} · ${e.id}" value="${esc(marks.get(e.id)??"")}"> pts</span></label>`).join("");
      }
      list.innerHTML = mine().map((e, k) => `<li data-id="${e.id}" class="a-${areaOf(e.l[0])}"><span class="n">${k + 1}</span><div class="what"><span class="id">${e.id}</span><b class="ch">${esc(chap(e))}</b><span class="lv lv-${e.lv}">${LEVEL_LABEL[e.lv]}</span></div><div class="mv"><button type="button" class="btn sm quiet" data-mv="-1" aria-label="Monter ${e.id}"${k ? "" : " disabled"}>↑</button><button type="button" class="btn sm quiet" data-mv="1" aria-label="Descendre ${e.id}"${k < ids.length - 1 ? "" : " disabled"}>↓</button><button type="button" class="btn sm quiet" data-mv="x" aria-label="Retirer ${e.id}">×</button></div><div class="marks"><button class="btn quiet sm" data-mv="lock" aria-pressed="${locks.has(e.id)}">${locks.has(e.id)?"Déverrouiller":"Verrouiller"}</button><button class="btn quiet sm" data-mv="swap">Remplacer</button>${graded()&&!rubric?`<label>Points <input inputmode="decimal" aria-label="Points ${e.id}" value="${esc(marks.get(e.id)??"")}"></label>`:""}</div></li>`).join("");
    };
    const paintPages = () => {
      updateVersions(mine());
      sharing(ids,scope(),notice);
      const sum=ids.reduce((n,id)=>n+cents(marks.get(id)??""),0);
      let msg="";
      if(graded()){
        try{validate();if(sum!==total()) msg=isNaN(sum)?"Points invalides. Utilisez un nombre positif ou nul, à deux décimales maximum.":"Total : "+sum/100+" sur "+total()/100+". Ajustez les points avant impression."}
        catch(e){msg=(e as Error).message}
      }
      root.classList.toggle("invalid",!!msg);
      if(rubric && graded()){
        const sumLabel=document.getElementById("markSum")!;
        sumLabel.textContent=msg || (sum/100).toLocaleString("fr-FR")+" / "+(total()/100).toLocaleString("fr-FR")+" pts";
        sumLabel.classList.toggle("invalid",!!msg);
      }
      input("answers").disabled=input("fpdf").disabled=!!msg;
      document.getElementById("balance")!.textContent=msg||(graded()?"Barème : "+sum/100+" / "+total()/100:"");
      const P = pagesHtml();
      box.innerHTML = P.html; loadOfflinePreviews(box); document.getElementById("pvh")!.textContent = `Aperçu du PDF A4 · ${plural(P.n, "page", "pages")}`;
      document.getElementById("fcount")!.textContent = plural(ids.length, "exercice", "exercices");
      if (!reduceMotion()) box.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 200 });
    };
    input("teacherPanel").oninput=()=>{if(box.isConnected)paintPages()};
    input("answers").onclick=()=>{
      const answer=document.createElement("section");
      answer.id="answerPrint";
      answer.innerHTML=sheet().heading.map(v=>"<div dir='auto'>"+esc(v)+"</div>").join("")+
        mine().map((e,i)=>`<div class="answer">${i+1}. ${e.id} ${graded()?esc(marks.get(e.id)??"")+" pts":""}</div>`).join("");
      document.body.append(answer);window.print();answer.remove();
    };
    if(markFields)markFields.oninput=ev=>{
      const field=ev.target as HTMLInputElement;
      marks.set(field.dataset.mark!,field.value);
      field.setAttribute("aria-invalid",String(isNaN(cents(field.value))));
      paintPages();
    };
    list.oninput=ev=>{
      const field=ev.target as HTMLInputElement;
      marks.set(field.closest("li")!.dataset.id!,field.value);paintPages();
    };
    for(const key of ["total","space","minutes"])input(key).oninput=()=>{if(box.isConnected)paintPages()};
    paintList(); paintPages();
    list.addEventListener("click", ev => {
      const b = (ev.target as HTMLElement).closest<HTMLElement>("[data-mv]"); if (!b) return;
      const id = b.closest("li")!.dataset.id!, k = ids.indexOf(id), mv = b.dataset.mv!;
      notice.textContent="";
      if(mv==="lock"){
        if(locks.has(id)) locks.delete(id); else locks.add(id);
        input("versions").innerHTML="";b.textContent=locks.has(id)?"Déverrouiller":"Verrouiller";b.setAttribute("aria-pressed",String(locks.has(id)));return;
      }
      if((mv==="x"||mv==="swap")&&locks.has(id)){notice.textContent="Déverrouillez cet exercice avant de le modifier.";return}
      if(mv==="swap"){
        try{
          const next=replaceOne(all,mine(),id,locks,Date.now());
          ids[k]=next.id;marks.set(next.id,marks.get(id)??"");writeHash();paintList();paintPages();
        }catch(e){notice.textContent=(e as Error).message}
        return;
      }
      if (mv === "x") { ids.splice(k, 1);locks.delete(id); writeHash(); if (!ids.length) return render(); flip(list, "li", paintList); }
      else { const j = k + +mv; [ids[k], ids[j]] = [ids[j], ids[k]]; writeHash(); flip(list, "li", paintList); const f = list.querySelector<HTMLButtonElement>(`li[data-id="${id}"] [data-mv="${mv}"]`); (f && !f.disabled ? f : list.querySelector<HTMLButtonElement>(`li[data-id="${id}"] [data-mv]:not([disabled])`))?.focus(); }
      paintPages();
    });
    const ftp = document.getElementById("ftp") as HTMLInputElement, ft = document.getElementById("ft") as HTMLInputElement, fs = document.getElementById("fs") as HTMLInputElement;
    ftp.addEventListener("change", () => { tp = ftp.checked; (root.querySelector(".ftitle") as HTMLElement).hidden = !tp; paintPages(); });
    let t = 0; const onT = () => { title = ft.value; sub = fs.value; clearTimeout(t); t = window.setTimeout(()=>{if(box.isConnected)paintPages()}, 150); };
    ft.addEventListener("input", onT); fs.addEventListener("input", onT);
    const pdfBtn = document.getElementById("fpdf") as HTMLButtonElement;
    pdfBtn.addEventListener("click", async () => {
      const list = mine(), lab = document.getElementById("fpdfl")!, was = lab.textContent;
      pdfBtn.disabled = true;
      try {
        const blob = await exportPdf(list, meta, { sheet:sheet(), titlePage: tp, order: "recent", filters: { ...defaults(), c: scope() === "1SM" ? [] : [scope()] }, title: tp ? title.trim() || undefined : undefined, subtitle: tp ? sub.trim() || undefined : undefined }, (i, n) => { lab.textContent = `PDF… ${i} / ${n}`; });
        saveBlob(blob, `ma-feuille-${list.length}ex.pdf`);
      } catch { lab.textContent = "Échec de l'export"; await new Promise(r => setTimeout(r, 1500)); }
      lab.textContent = was; pdfBtn.disabled = root.classList.contains('invalid');
    });
    document.getElementById("fmore")!.addEventListener("click", ev => openSheet({ all, meta, cls: scope(), picked: ids, opener: ev.currentTarget as HTMLElement }));
    document.getElementById("fclear")!.addEventListener("click", () => { ids = []; locks.clear(); marks.clear(); writeHash(); render(); });
  }
  render();
  window.addEventListener("levelchange", render);
})();
