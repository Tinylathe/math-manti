import {techniques} from "./techniques";
import {recById,lessonLabel,lessons} from "./site";
import type {Scope} from "./classScope";

// Empty lists label a chapter in the library without suggesting an unrelated exercise.
export type References=Record<string,string[]>;
export function checked(cls:Scope,refs:References){
  const seen=new Set<string>();
  return Object.entries(refs).flatMap(([ch,ids])=>{
    if(!lessons.some(l=>l.class===cls&&l.slug===ch))throw Error(cls+" : "+ch);
    return ids.map(id=>{
      const r=recById.get(id);
      if(!r||r.classes[0]!==cls||r.lessons[0]!==ch||r.doubtful||seen.has(id))throw Error(cls+"/"+ch+" : "+id);
      seen.add(id);
      return {...r,chapter:lessonLabel(cls,ch)};
    });
  });
}

export interface Method {ar:string;slug:string; name:string; description:string; refs:Partial<Record<Scope,References>>}
export const methods:Method[]=[
  {slug:"recurrence",ar:"الاستدلال بالتراجع",name:"Récurrence",description:"Une propriété indexée par un entier, un rang initial et une transmission au rang suivant.",refs:{"1SM":{suites:["1SM-S012"],arithmetique:["1SM-S021"]},"2SM":{suites:[]}}},
  {slug:"absurde",ar:"البرهان بالخلف",name:"Raisonnement par l’absurde",description:"Une démonstration fondée sur une contradiction entre la négation de la conclusion et les hypothèses.",refs:{"1SM":{arithmetique:["1SM-S022"]},"2SM":{continuite:[]}}},
  {slug:"contraposee",ar:"المقابل المعاكس",name:"Contraposée",description:"Une implication et l’implication obtenue en inversant et en niant ses deux propositions sont équivalentes.",refs:{"1SM":{logique:["1SM-S002"]}}},
  {slug:"encadrement",ar:"التأطير",name:"Encadrement",description:"Une quantité est située entre deux bornes, fixes ou variables.",refs:{"1SM":{ordre:["1SM-S007"],suites:["1SM-S012"]},"2SM":{continuite:[],suites:[]}}},
  {slug:"conjugue",ar:"العبارة المرافقة",name:"Expression conjuguée",description:"Deux expressions de la forme a + b et a − b ont pour produit une différence de carrés.",refs:{"1SM":{limites:["1SM-S013"]},"2SM":{suites:[]}}},
  {slug:"substitution",ar:"تغيير المتغير",name:"Changement de variable",description:"Une expression est réécrite dans une autre variable, avec un domaine et des bornes adaptés.",refs:{"1SM":{suites:["1SM-S011"]},"2SM":{integrales:[]}}},
  {slug:"monotonie",ar:"الرتابة",name:"Monotonie",description:"Étude de l’ordre des termes successifs d’une suite ou des valeurs d’une fonction sur un intervalle.",refs:{"1SM":{fonctions:["1SM-S009","1SM-S010"],suites:["1SM-S012"]},"2SM":{suites:[]}}},
  {slug:"parties",ar:"التكامل بالأجزاء",name:"Intégration par parties",description:"Relation entre deux intégrales issue de la dérivation d’un produit de fonctions.",refs:{"2SM":{integrales:[]}}},
  ...techniques
];
