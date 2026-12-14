import type {Scope} from "./classScope";
export const challenges:Record<Scope,[string,string,string][]>={
  "1SM":[
    ["applications","1SM-S006","Images et intersections"],
    ["ordre","1SM-S008","Inégalités et égalité"],
    ["suites","1SM-S012","Suite et majoration"],
    ["etude-fonctions","1SM-S015","Étude d’une fonction rationnelle"],
    ["rotation","1SM-S020","Triangles et rotation"],
    ["arithmetique","1SM-S022","Différences de carrés"]
  ],
  "2SM":[]
};
// Monday 5 January 1970. Compute civil days without local DST offsets.
export function weekIndex(date:Date,n:number){
  const day=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate());
  const weeks=Math.floor((day-Date.UTC(1970,0,5))/604800000);
  return ((weeks%n)+n)%n;
}
