import type {Scope} from "./classScope";
import type {References} from "./catalogue";
interface Path {slug:string; title:string; goal:string; stages:[string,number,References][]}
export const paths:Record<Scope,Path[]>={
  "1SM":[
    {slug:"suites",title:"Deux suites récurrentes",goal:"Passer au terme général puis encadrer une suite.",stages:[
      ["Suite géométrique auxiliaire",15,{suites:["1SM-S011"]}],
      ["Bornes et monotonie",30,{suites:["1SM-S012"]}]
    ]},
    {slug:"progression",title:"Des fonctions aux courbes",goal:"Étudier des variations puis tracer une courbe.",stages:[
      ["Un trinôme",10,{fonctions:["1SM-S009"]}],
      ["Valeur absolue",15,{fonctions:["1SM-S010"]}],
      ["Asymptote et symétrie",30,{"etude-fonctions":["1SM-S015"]}]
    ]},
    {slug:"logique",title:"Raisonner et démontrer",goal:"Manipuler des propositions et des ensembles.",stages:[
      ["Négation et contraposée",15,{logique:["1SM-S001","1SM-S002"]}],
      ["Opérations sur les ensembles",20,{ensembles:["1SM-S003","1SM-S004"]}],
      ["Une équivalence",20,{applications:["1SM-S006"]}]
    ]},
    {slug:"geometrie",title:"Du plan à l’espace",goal:"Utiliser les vecteurs et les angles pour résoudre des problèmes de géométrie.",stages:[
      ["Vecteurs et points",25,{barycentre:["1SM-S018"],"produit-scalaire":["1SM-S019"]}],
      ["Angles et distances",20,{rotation:["1SM-S020"]}],
      ["Un cube",15,{espace:["1SM-S024"]}]
    ]}
  ],
  "2SM":[]
};
