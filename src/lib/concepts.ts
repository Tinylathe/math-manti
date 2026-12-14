import {references} from "./references";
import type {Scope} from "./classScope";
import type {References} from "./catalogue";

export interface Concept{
  slug:string; fr:string; ar:string; aliases:string; symbol:string;
  requires:string; definition:string; formula:string; condition:string;
  methods:string[]; tool:string; refs:Partial<Record<Scope,References>>;
  diagram:string; caption:string; checked:boolean;
}
const tex=String.raw;
export const concepts:Concept[]=[
  ...references,
  {slug:"suites",fr:"Suite numérique",ar:"مُتَتَالِيَة عَدَدِيَّة",aliases:"suites numériques متتالية حدود متتالية",symbol:"uₙ u_n (un)",
    requires:"Fonctions, entiers naturels et ordre",definition:"Une suite réelle associe un réel à chaque entier à partir d’un rang initial. Une suite arithmétique a une différence constante entre deux termes consécutifs.",
    formula:tex`u_{n+1}=u_n+r\quad\Longrightarrow\quad u_n=u_p+(n-p)r`,
    condition:"La relation de récurrence doit valoir à chaque rang à partir de p. Ici n et p sont entiers et n ≥ p.",
    methods:["monotonie","recurrence"],tool:"suites",refs:{"1SM":{suites:["1SM-S011","1SM-S012"]},"2SM":{suites:[]}},
    diagram:"M20 81h2 M55 66h2 M90 51h2 M125 36h2 M160 21h2",caption:"Cinq termes de même écart positif. Seuls les rangs entiers sont représentés.",checked:true},
  {slug:"limites",fr:"Limite d’une fonction",ar:"نهاية دالة",aliases:"limites نهاية نهايات",symbol:"lim → ∞",
    requires:"Intervalles et valeur absolue",definition:"La limite de f en a est L si les valeurs de f se rapprochent arbitrairement de L lorsque x se rapproche suffisamment de a, avec x différent de a.",
    formula:tex`\forall\varepsilon>0,\ \exists\delta>0:\quad 0<|x-a|<\delta\Rightarrow |f(x)-L|<\varepsilon`,
    condition:"Pour une limite finie en un réel a, la condition porte sur tout x du domaine de f. Le point a est un point d’accumulation du domaine. La limite, si elle existe, est unique.",
    methods:["encadrement","substitution"],tool:"calculatrice-graphique",refs:{"1SM":{limites:["1SM-S013"]},"2SM":{continuite:[]}},
    diagram:"M10 35H175 M10 65H175 M20 85Q90 50 160 15 M90 20V80",caption:"La courbe passe dans la bande autour de L près de l’abscisse a, marquée par la verticale.",checked:true},
  {slug:"derivee",fr:"Dérivée",ar:"المُشْتَقَّة",aliases:"dérivation dérivabilité nombre dérivé مشتقة اشتقاق",symbol:"f′ f' dy/dx",
    requires:"Limites et taux de variation",definition:"Le nombre dérivé en a est la limite finie du taux de variation en a. Il donne la pente de la tangente à la courbe en ce point.",
    formula:tex`f'(a)=\lim_{h\to0}\frac{f(a+h)-f(a)}h\qquad y=f(a)+f'(a)(x-a)`,
    condition:"On suppose f définie sur un intervalle ouvert contenant a et h non nul dans le quotient. La dérivabilité en a entraîne la continuité en a.",
    methods:["monotonie"],tool:"tangentes",refs:{"1SM":{derivation:["1SM-S014"]},"2SM":{derivation:[]}},
    diagram:"M15 20Q90 120 165 20 M15 70H165",caption:"Une tangente horizontale au minimum de cette courbe. Sa pente est nulle.",checked:true},
  {slug:"barycentre",fr:"Barycentre",ar:"مرجح نقط مثقلة",aliases:"barycentres مرجح مركز الثقل",symbol:"G",
    requires:"Vecteurs et relation de Chasles",definition:"Le barycentre de deux points pondérés est l’unique point G qui annule la somme pondérée des vecteurs issus de G.",
    formula:tex`a\overrightarrow{GA}+b\overrightarrow{GB}=\vec0\qquad\overrightarrow{AG}=\frac b{a+b}\overrightarrow{AB}`,
    condition:"Les poids a et b sont réels et a + b ≠ 0. Si les deux poids sont strictement positifs, G appartient au segment [AB].",
    methods:[],tool:"barycentres",refs:{"1SM":{barycentre:["1SM-S018"]}},
    diagram:"M15 50H165 M15 42V58 M65 38V62 M165 42V58",caption:"De gauche à droite, A, G et B pour des poids 2 et 1. G se situe au tiers de [AB] depuis A.",checked:true},
  {slug:"logarithme",fr:"Logarithme népérien",ar:"اللوغاريتم النيبيري",aliases:"logarithmes logarithme naturel لوغاريتم طبيعي",symbol:"ln",
    requires:"Dérivation, ordre et produit",definition:"Le logarithme népérien est la primitive de x ↦ 1/x sur les réels strictement positifs qui s’annule en 1.",
    formula:tex`\ln(xy)=\ln x+\ln y\qquad (\ln)'(x)=\frac1x`,
    condition:"Les deux arguments x et y sont strictement positifs. La fonction ln est strictement croissante sur cet intervalle.",
    methods:["monotonie"],tool:"calculatrice-graphique",refs:{"2SM":{logarithme:[]}},
    diagram:"M15 60H175 M20 10V92 M24 91C32 42 70 30 165 15",caption:"Le logarithme croît en s’aplatissant. Sa courbe coupe l’axe horizontal en 1.",checked:true},
  {slug:"integrales",fr:"Intégrale définie",ar:"التكامل المحدد",aliases:"intégrales calcul intégral تكامل",symbol:"∫",
    requires:"Continuité et primitives",definition:"L’intégrale d’une fonction continue entre deux bornes mesure une aire algébrique. Sa valeur est la différence des valeurs d’une primitive aux bornes.",
    formula:tex`\int_a^b f(x)\,dx=F(b)-F(a)\qquad F'=f`,
    condition:"Pour a < b et f continue sur [a,b], les régions sous l’axe comptent négativement. Inverser les bornes change le signe.",
    methods:["parties","substitution"],tool:"calculatrice-graphique",refs:{"2SM":{integrales:[]}},
    diagram:"M10 82H172 M25 82V55Q90 0 155 55V82 M55 82V36 M90 82V28 M125 82V36",caption:"Entre les deux verticales extrêmes, l’aire sous cette courbe positive représente l’intégrale.",checked:true},
  {slug:"complexes",fr:"Nombre complexe",ar:"عدد عقدي",aliases:"nombres complexes عدد مركب الأعداد العقدية module conjugué",symbol:"ℂ z i |z|",
    requires:"Coordonnées dans un repère orthonormé",definition:"Un complexe z s’écrit de manière unique x + iy. Sa partie réelle est x et sa partie imaginaire est y. Son module est la distance de l’origine au point d’affixe z.",
    formula:tex`i^2=-1\qquad\overline z=x-iy\qquad |z|=\sqrt{x^2+y^2}`,
    condition:"Pour tous réels x et y. Le module s’annule seulement en zéro. L’argument est défini modulo 2π pour z non nul.",
    methods:[],tool:"plan-complexe",refs:{"2SM":{"complexes-1":[]}},
    diagram:"M20 80H170 M30 90V10 M30 80L130 25V80",caption:"L’hypoténuse issue de l’origine a pour longueur le module du complexe.",checked:true}
].filter(c=>c.checked);


type Instruction=Pick<Concept,"slug"|"fr"|"ar"|"aliases"|"symbol"|"definition"|"refs"|"checked">;
export const instructions:Instruction[]=[
  {slug:"demontrer",fr:"Démontrer",ar:"بَرْهِنْ",aliases:"montrer prouver établir démonstration أثبت بين برهنة",symbol:"",
    definition:"Établir une proposition par un raisonnement justifié à partir des hypothèses et de résultats connus.",
    refs:{"1SM":{logique:["1SM-S002"],ensembles:["1SM-S004"]},"2SM":{suites:[]}},checked:true},
  {slug:"deduire",fr:"Déduire",ar:"اِسْتَنْتِجْ",aliases:"en déduire conclure استنتاج",symbol:"",
    definition:"Obtenir une conclusion à partir d’un résultat déjà établi et préciser le lien logique entre eux.",
    refs:{"1SM":{trigonometrie:["1SM-S017"],"produit-scalaire":["1SM-S019"]},"2SM":{"complexes-1":[]}},checked:true},
  {slug:"calculer",fr:"Calculer",ar:"اُحْسُبْ",aliases:"calcul évaluer حساب احسب",symbol:"",
    definition:"Déterminer une valeur ou une expression par des opérations en respectant la précision demandée.",
    refs:{"1SM":{suites:["1SM-S011"],limites:["1SM-S013"]},"2SM":{integrales:[]}},checked:true}
].filter(v=>v.checked);
