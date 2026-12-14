import type {Scope} from "./classScope";

// A word links to a chapter for practice. Only explicitly curated sets link to individual IDs.
export interface Word {
  slug:string; fr:string; ar:string; symbol:string; definition:string; aliases:string;
  instruction:boolean; chapters:Partial<Record<Scope,string>>;
}
type Entry=[string,string,string,string,string,string?];
function words(first:string,second:string,entries:Entry[]):Word[]{
  const chapters:Word["chapters"]={};
  if(first)chapters["1SM"]=first;
  if(second)chapters["2SM"]=second;
  return entries.map(([slug,fr,ar,symbol,definition,aliases=""])=>({slug,fr,ar,symbol,definition,aliases,chapters,instruction:!first&&!second}));
}

export const glossary:Word[]=[
 ...words("logique","arithmetique",[
  ["proposition","Proposition","قضية","P","Énoncé auquel on peut attribuer une valeur de vérité."],
  ["hypothese","Hypothèse","فرضية","","Condition admise au départ d’un raisonnement."],
  ["conclusion","Conclusion","استنتاج","","Résultat établi à partir des hypothèses."],
  ["implication","Implication","استلزام","⇒","La proposition « si P alors Q » est fausse uniquement quand P est vraie et Q est fausse."],
  ["equivalence","Équivalence","تكافؤ","⇔","Deux propositions sont équivalentes lorsqu’elles ont la même valeur de vérité.","si et seulement si ssi إذا وفقط إذا"],
  ["reciproque-logique","Implication réciproque","الاستلزام العكسي","Q ⇒ P","Implication obtenue en échangeant l’hypothèse et la conclusion de P ⇒ Q."],
  ["conjonction","Conjonction","العطف","∧","« P et Q » est vraie lorsque P et Q sont toutes deux vraies."],
  ["disjonction","Disjonction","الفصل","∨","« P ou Q » est vraie dès qu’au moins une des deux propositions est vraie."],
  ["universel","Quantificateur universel","المكمم الكلي","∀","La propriété porte sur chaque élément de l’ensemble indiqué.","pour tout quel que soit لكل"],
  ["existentiel","Quantificateur existentiel","المكمم الوجودي","∃","Au moins un élément de l’ensemble indiqué vérifie la propriété.","il existe يوجد"],
  ["unicite","Existence et unicité","الوجود والوحدانية","∃!","Il existe exactement un élément vérifiant la propriété."],
  ["contre-exemple","Contre-exemple","مثال مضاد","","Cas qui contredit une affirmation universelle."],
  ["necessaire","Condition nécessaire","شرط لازم","P ⇒ Q","Q est nécessaire à P lorsque P implique Q."],
  ["suffisante","Condition suffisante","شرط كاف","P ⇒ Q","P est suffisante pour Q lorsque P implique Q."],
  ["lemme","Lemme","توطئة","","Résultat intermédiaire utilisé pour établir un autre résultat."]
 ]),
 ...words("ensembles","structures",[
  ["ensemble","Ensemble","مجموعة","E","Collection d’objets appelés éléments."],
  ["appartenance","Appartenance","الانتماء","∈ ∉","La notation x ∈ E signifie que x est un élément de E.","appartient ينتمي"],
  ["vide","Ensemble vide","المجموعة الخالية","∅","Ensemble qui ne contient aucun élément."],
  ["singleton","Singleton","مجموعة أحادية","{a}","Ensemble formé d’un seul élément."],
  ["inclusion","Inclusion","الاحتواء","⊆","A est inclus dans B si chaque élément de A appartient à B.","sous-ensemble partie مجموعة جزئية"],
  ["union","Réunion","الاتحاد","A ∪ B","Ensemble des éléments appartenant à A, à B ou aux deux.","union"],
  ["intersection-ensembles","Intersection","التقاطع","A ∩ B","Ensemble des éléments communs à A et B."],
  ["difference","Différence d’ensembles","فرق مجموعتين","A ∖ B","Éléments de A qui n’appartiennent pas à B."],
  ["complementaire","Complémentaire","المتممة","E ∖ A","Pour A inclus dans E, ensemble des éléments de E extérieurs à A."],
  ["disjoints","Ensembles disjoints","مجموعتان منفصلتان","A ∩ B = ∅","Ensembles sans élément commun."],
  ["produit-cartesien","Produit cartésien","الجداء الديكارتي","A × B","Ensemble des couples ordonnés dont le premier terme appartient à A et le second à B."],
  ["couple","Couple ordonné","زوج مرتب","(a,b)","Deux éléments donnés dans un ordre déterminé."],
  ["parties-ensemble","Ensemble des parties","مجموعة الأجزاء","𝒫(E)","Ensemble de tous les sous-ensembles de E, y compris ∅ et E."]
 ]),
 ...words("ordre","continuite",[
  ["reels","Nombres réels","الأعداد الحقيقية","ℝ","Nombres qui repèrent les points de la droite réelle."],
  ["rationnels","Nombres rationnels","الأعداد الجذرية","ℚ","Nombres qui s’écrivent comme quotient de deux entiers à dénominateur non nul.","الأعداد النسبية"],
  ["irrationnel","Nombre irrationnel","عدد غير جذري","ℝ ∖ ℚ","Réel qui ne peut pas s’écrire comme quotient de deux entiers."],
  ["intervalle","Intervalle","مجال","I","Partie de la droite réelle qui contient tout nombre compris entre deux de ses éléments."],
  ["segment","Segment réel","قطعة","[a,b]","Ensemble des réels x vérifiant a ≤ x ≤ b, pour a ≤ b.","intervalle fermé"],
  ["ouvert","Intervalle ouvert","مجال مفتوح","]a,b[","Pour a < b, ensemble des réels strictement compris entre a et b."],
  ["absolue","Valeur absolue","القيمة المطلقة","|x|","Distance du réel x à zéro."],
  ["entier-partie","Partie entière","الجزء الصحيح","⌊x⌋ E(x)","Plus grand entier inférieur ou égal à x."],
  ["racine","Racine carrée","الجذر التربيعي","√x","Pour x positif ou nul, unique réel positif ou nul dont le carré vaut x."],
  ["inegalite","Inégalité","متفاوتة","≤ ≥ < >","Relation d’ordre entre deux expressions."],
  ["inequation","Inéquation","متراجحة","","Inégalité dont on cherche les valeurs admissibles de l’inconnue."],
  ["majorant","Majorant","مكبار","M","Réel supérieur ou égal à chacun des éléments d’une partie de ℝ."],
  ["minorant","Minorant","مصغار","m","Réel inférieur ou égal à chacun des éléments d’une partie de ℝ."],
  ["supremum","Borne supérieure","الحد الأعلى","sup","Plus petit des majorants d’un ensemble réel non vide majoré."],
  ["infimum","Borne inférieure","الحد الأدنى","inf","Plus grand des minorants d’un ensemble réel non vide minoré."],
  ["minimum","Minimum","القيمة الدنيا","min","Plus petit élément d’un ensemble, lorsqu’il existe."],
  ["maximum","Maximum","القيمة القصوى","max","Plus grand élément d’un ensemble, lorsqu’il existe."],
  ["identite","Identité remarquable","متطابقة هامة","","Égalité algébrique valable pour toutes les valeurs admises des variables."],
  ["equation","Équation","معادلة","=","Égalité dont on cherche les solutions dans un ensemble donné."],
  ["systeme","Système d’équations","نظمة معادلات","","Plusieurs équations que les mêmes inconnues doivent vérifier simultanément.","جملة معادلات"]
 ]),
 ...words("applications","structures",[
  ["application","Application","تطبيق","f : E → F","Correspondance qui associe à chaque élément de E un unique élément de F."],
  ["image","Image d’un élément","صورة عنصر","f(x)","Valeur associée à x par l’application f."],
  ["antecedent","Antécédent","سابق","f(x) = y","Tout élément x dont l’image est y est un antécédent de y.","صورة عكسية"],
  ["injection","Injection","تباين","↪","Application pour laquelle chaque élément d’arrivée a au plus un antécédent.","injective تطبيق تبايني"],
  ["surjection","Surjection","شمول","↠","Application pour laquelle chaque élément d’arrivée a au moins un antécédent.","surjective تطبيق شمولي"],
  ["reciproque","Application réciproque","التطبيق العكسي","f⁻¹","Application qui associe à chaque image son unique antécédent par une bijection."],
  ["identite-application","Application identique","التطبيق المطابق","Id","Application d’un ensemble dans lui-même qui laisse chaque élément inchangé."],
  ["restriction","Restriction","تقييد","f|A","Application obtenue en limitant l’ensemble de départ à une partie A."]
 ]),
 ...words("fonctions","derivation",[
  ["fonction","Fonction numérique","دالة عددية","f","Fonction à valeurs réelles dans le cadre de l’analyse réelle."],
  ["variable","Variable","متغير","x","Symbole qui peut prendre différentes valeurs dans un ensemble donné."],
  ["parametre","Paramètre","وسيط","a","Quantité fixée pour une étude et susceptible de varier d’un cas à l’autre."],
  ["paire","Fonction paire","دالة زوجية","f(−x) = f(x)","Sur un domaine symétrique par rapport à zéro, deux arguments opposés ont la même image."],
  ["impaire","Fonction impaire","دالة فردية","f(−x) = −f(x)","Sur un domaine symétrique par rapport à zéro, les images de deux arguments opposés sont opposées."],
  ["periodique","Fonction périodique","دالة دورية","T","Fonction dont le domaine et les valeurs sont invariants par translation d’une période T non nulle."],
  ["croissante","Fonction croissante","دالة تزايدية","↗","Sur l’intervalle considéré, x ≤ y entraîne f(x) ≤ f(y)."],
  ["decroissante","Fonction décroissante","دالة تناقصية","↘","Sur l’intervalle considéré, x ≤ y entraîne f(x) ≥ f(y)."],
  ["bornee","Fonction bornée","دالة محدودة","|f| ≤ M","Fonction dont toutes les valeurs restent entre deux constantes réelles."],
  ["affine","Fonction affine","دالة تآلفية","ax + b","Fonction dont la courbe est une droite non verticale."],
  ["lineaire","Fonction linéaire réelle","دالة خطية","ax","Fonction affine dont la courbe passe par l’origine."],
  ["polynome","Polynôme","حدودية","P(x)","Somme finie de puissances entières positives ou nulles de x affectées de coefficients.","كثيرة الحدود"],
  ["degre","Degré d’un polynôme","درجة حدودية","deg P","Plus grand exposant de coefficient non nul dans un polynôme non nul."],
  ["zero","Zéro d’une fonction","صفر دالة","f(a) = 0","Élément du domaine dont l’image est nulle.","racine de fonction"],
  ["graphe","Courbe représentative","المنحنى الممثل","C_f","Ensemble des points de coordonnées (x, f(x)) pour x parcourant le domaine.","graphe"]
 ]),
 ...words("limites","continuite",[
  ["gauche","Limite à gauche","النهاية على اليسار","x → a⁻","Limite obtenue lorsque x approche a par des valeurs strictement inférieures."],
  ["droite","Limite à droite","النهاية على اليمين","x → a⁺","Limite obtenue lorsque x approche a par des valeurs strictement supérieures."],
  ["infini","Infini","ما لا نهاية","∞","Le symbole +∞ indique un dépassement de toute borne réelle supérieure."],
  ["indeterminee","Forme indéterminée","شكل غير محدد","0/0, ∞/∞","Forme pour laquelle les seules limites des constituants ne déterminent pas la limite de l’expression."],
  ["voisinage","Voisinage","جوار","V","Ensemble contenant un intervalle ouvert autour du point considéré."],
  ["amplitude","Amplitude d’un intervalle","سعة مجال","b − a","Écart entre les bornes d’un intervalle borné non vide."]
 ]),
 ...words("derivation","derivation",[
  ["accroissement","Taux de variation","معدل التغير","Δy/Δx","Quotient de la variation de la fonction par celle de la variable entre deux points distincts."],
  ["pente","Coefficient directeur","المعامل الموجه","m","Rapport de la variation verticale à la variation horizontale d’une droite non verticale.","pente ميل"],
  ["secante","Sécante","قاطع","","Droite passant par deux points distincts de la courbe."],
  ["derivee-droite","Dérivée à droite","المشتقة على اليمين","f′d(a)","Limite finie du taux de variation lorsque l’accroissement tend vers zéro par valeurs positives."],
  ["derivee-gauche","Dérivée à gauche","المشتقة على اليسار","f′g(a)","Limite finie du taux de variation lorsque l’accroissement tend vers zéro par valeurs négatives."],
  ["extremum","Extremum local","قيمة حدية محلية","","Maximum ou minimum atteint dans un voisinage du point relativement au domaine."]
 ]),
 ...words("suites","suites",[
  ["rang","Rang","رتبة","n","Indice qui repère un terme de la suite."],
  ["terme","Terme général","الحد العام","uₙ","Expression du terme de rang n d’une suite."],
  ["raison","Raison","أساس","r, q","Différence constante pour une suite arithmétique ou facteur multiplicatif constant pour une suite géométrique."],
  ["initial","Terme initial","الحد الأول","u₀","Premier terme de la suite, dont le rang dépend de la convention choisie."],
  ["recurrence-relation","Relation de récurrence","علاقة تراجعية","uₙ₊₁ = f(uₙ)","Relation qui définit un terme à partir d’un ou plusieurs termes antérieurs."],
  ["somme","Somme","مجموع","Σ ∑","Addition d’une famille de termes indexés."],
  ["produit-indexe","Produit de facteurs","جداء","Π ∏","Multiplication d’une famille de facteurs indexés."],
  ["suite-majoree","Suite majorée","متتالية مكبورة","uₙ ≤ M","Suite dont chaque terme est inférieur ou égal à une même constante."],
  ["suite-minoree","Suite minorée","متتالية مصغورة","uₙ ≥ m","Suite dont chaque terme est supérieur ou égal à une même constante."],
  ["suite-bornee","Suite bornée","متتالية محدودة","|uₙ| ≤ M","Suite à la fois majorée et minorée."]
 ]),
 ...words("","suites",[
  ["convergence","Convergence","التقارب","uₙ → ℓ","Une suite converge vers un réel si tous ses termes restent arbitrairement proches de ce réel à partir d’un certain rang."],
  ["divergence","Divergence","التباعد","","Absence de limite réelle finie pour une suite réelle."],
  ["sous-suite","Suite extraite","متتالية مستخرجة","uφ(n)","Suite obtenue en conservant des termes dont les indices augmentent strictement."],
  ["point-fixe","Point fixe","نقطة ثابتة","f(a) = a","Point égal à sa propre image."],
  ["somme-partielle","Somme partielle","مجموع جزئي","Sₙ","Somme des termes depuis le rang initial jusqu’à un rang fixé."]
 ]),
 ...words("arithmetique","arithmetique",[
  ["naturels","Entiers naturels","الأعداد الصحيحة الطبيعية","ℕ","Dans la convention utilisée ici, les entiers 0, 1, 2 et suivants."],
  ["relatifs","Entiers relatifs","الأعداد الصحيحة النسبية","ℤ","Entiers naturels et leurs opposés."],
  ["diviseur","Diviseur","قاسم","a ∣ b","a divise b lorsqu’il existe un entier k tel que b = ak."],
  ["multiple","Multiple","مضاعف","ka","Produit d’un entier donné par un entier quelconque."],
  ["pair","Entier pair","عدد زوجي","2k","Entier divisible par deux."],
  ["impair","Entier impair","عدد فردي","2k + 1","Entier dont le reste modulo deux est un."],
  ["premier","Nombre premier","عدد أولي","p","Entier naturel supérieur à un ayant exactement deux diviseurs positifs."],
  ["entre-eux","Entiers premiers entre eux","عددان أوليان فيما بينهما","PGCD(a,b) = 1","Entiers dont le seul diviseur positif commun est un."],
  ["ppcm","Plus petit commun multiple","أصغر مضاعف مشترك","PPCM","Pour deux entiers non nuls, plus petit entier strictement positif multiple des deux."],
  ["reste","Reste euclidien","باقي القسمة الإقليدية","r","Pour un diviseur b strictement positif, entier r tel que a = bq + r et 0 ≤ r < b avec q entier."],
  ["quotient","Quotient euclidien","خارج القسمة الإقليدية","q","Pour b positif, entier q tel que bq ≤ a < b(q + 1)."],
  ["chiffre","Chiffre","رقم","","Symbole représentant une valeur de zéro à b − 1 dans une base b ≥ 2."],
  ["puissance","Puissance","قوة","aⁿ","Pour n entier strictement positif, produit de n facteurs égaux à a."],
  ["exposant","Exposant","أس","n","Nombre qui indique la puissance à laquelle la base est élevée."]
 ]),
 ...words("produit-scalaire","complexes-2",[
  ["point","Point","نقطة","A","Position dans le plan ou dans l’espace."],
  ["vecteur","Vecteur","متجهة","→AB","Objet géométrique représentant un déplacement, avec direction, sens et longueur lorsqu’il est non nul."],
  ["norme","Norme d’un vecteur","منظم متجهة","‖u‖","Longueur du vecteur dans un espace euclidien.","معيار"],
  ["coordonnees","Coordonnées","إحداثيات","(x,y)","Nombres qui repèrent un point ou un vecteur dans un repère donné."],
  ["abscisse","Abscisse","أفصول","x","Première coordonnée d’un point du plan dans un repère.","الفاصلة"],
  ["ordonnee","Ordonnée","أرتوب","y","Deuxième coordonnée d’un point du plan dans un repère.","الترتيبة"],
  ["origine","Origine du repère","أصل المعلم","O","Point dont toutes les coordonnées sont nulles."],
  ["repere","Repère orthonormé","معلم متعامد ممنظم","","Repère dont les vecteurs de base sont de norme un et deux à deux orthogonaux."],
  ["colineaires","Vecteurs colinéaires","متجهتان مستقيميتان","","Vecteurs dont l’un est un multiple scalaire de l’autre."],
  ["alignement","Points alignés","نقط مستقيمية","","Points appartenant à une même droite."],
  ["paralleles","Droites parallèles","مستقيمان متوازيان","∥","Droites ayant la même direction."],
  ["perpendiculaires","Droites perpendiculaires","مستقيمان متعامدان","⊥","Droites sécantes formant un angle droit."],
  ["milieu","Milieu d’un segment","منتصف قطعة","I","Point du segment situé à égale distance de ses extrémités."],
  ["mediatrice","Médiatrice","واسط قطعة","","Droite du plan formée des points équidistants des deux extrémités distinctes d’un segment."],
  ["cercle","Cercle","دائرة","C(O,r)","Ensemble des points du plan situés à une distance fixe r positive du centre O."],
  ["disque","Disque fermé","قرص مغلق","OM ≤ r","Ensemble des points du plan dont la distance au centre est au plus r."],
  ["rayon","Rayon","شعاع","r","Distance entre le centre et un point du cercle.","نصف القطر"],
  ["diametre","Diamètre","قطر","2r","Corde passant par le centre du cercle, ou longueur de cette corde."],
  ["corde","Corde","وتر","","Segment reliant deux points du cercle."],
  ["triangle-rectangle","Triangle rectangle","مثلث قائم الزاوية","","Triangle possédant un angle droit."],
  ["equilateral","Triangle équilatéral","مثلث متساوي الأضلاع","","Triangle dont les trois côtés ont la même longueur."],
  ["isocele","Triangle isocèle","مثلث متساوي الساقين","","Triangle dont au moins deux côtés ont la même longueur."],
  ["parallelogramme","Parallélogramme","متوازي الأضلاع","","Quadrilatère dont les côtés opposés sont parallèles deux à deux."]
 ]),
 ...words("rotation","complexes-2",[
  ["translation","Translation","إزاحة","t","Transformation qui déplace chaque point d’un même vecteur."],
  ["homothetie","Homothétie","تحاكي","h(O,k)","Transformation qui multiplie par un réel fixe non nul les vecteurs issus de son centre."],
  ["symetrie","Symétrie axiale","تماثل محوري","","Isométrie du plan qui fixe une droite et échange les points symétriques par rapport à cette droite."],
  ["centrale","Symétrie centrale","تماثل مركزي","","Transformation qui associe à un point M le point M′ tel que le centre soit le milieu de [MM′]."],
  ["isometrie","Isométrie","تقايس","","Transformation qui conserve les distances."],
  ["invariant","Point invariant","نقطة صامدة","M′ = M","Point qui reste en place sous une transformation donnée."]
 ]),
 ...words("trigonometrie","complexes-1",[
  ["radian","Radian","راديان","rad","Unité d’angle pour laquelle un tour complet mesure 2π."],
  ["sinus","Sinus","جيب","sin","Ordonnée du point du cercle trigonométrique associé à l’angle."],
  ["cosinus","Cosinus","جيب التمام","cos","Abscisse du point du cercle trigonométrique associé à l’angle."],
  ["tangente-trigo","Tangente d’un angle","ظل زاوية","tan","Quotient du sinus par le cosinus, lorsque le cosinus est non nul."],
  ["angle","Angle orienté","زاوية موجهة","θ","Angle entre deux directions orientées, mesuré modulo un tour."],
  ["principal","Mesure principale","القياس الرئيسي","]−π,π]","Représentant unique d’un angle orienté dans l’intervalle ]−π,π]."]
 ]),
 ...words("espace","espaces-vectoriels",[
  ["dimension-espace","Dimension","بعد","dim E","Nombre de vecteurs d’une base d’un espace vectoriel de dimension finie."],
  ["combinaison","Combinaison linéaire","تأليفة خطية","αu + βv","Somme de vecteurs multipliés par des scalaires."],
  ["coplanaires","Vecteurs coplanaires","متجهات مستوائية","","Vecteurs dont les représentants de même origine sont contenus dans un plan."]
 ]),
 ...words("espace","",[
  ["plan-espace","Plan de l’espace","مستوى","P","Ensemble déterminé par trois points non alignés."],
  ["directeur","Vecteur directeur","متجهة موجهة","","Vecteur non nul parallèle à la droite considérée."],
  ["cartesienne","Équation cartésienne","معادلة ديكارتية","","Relation sur les coordonnées qui caractérise les points d’un ensemble géométrique."],
  ["parametrique","Représentation paramétrique","تمثيل وسيطي","","Description des coordonnées à l’aide d’un ou plusieurs paramètres."],
  ["intersection-droites","Droites gauches","مستقيمان غير مستويين","","Droites de l’espace qui ne sont contenues dans aucun plan commun."]
 ]),
 ...words("denombrement","probabilites",[
  ["cardinal","Cardinal d’un ensemble fini","عدد عناصر مجموعة منتهية","card E","Nombre d’éléments distincts de l’ensemble."],
  ["factorielle","Factorielle","عاملي","n!","Produit des entiers de 1 à n pour n ≥ 1. Par convention, 0! vaut 1.","ترتيبة مضروب"],
  ["permutation","Permutation","تبديلة","n!","Ordre choisi pour l’ensemble des n objets distincts."],
  ["arrangement","Arrangement sans répétition","ترتيبة دون تكرار","Aₙᵖ","Liste ordonnée de p éléments distincts choisis parmi n."],
  ["binomial","Coefficient binomial","معامل ثنائي الحد","Cₙᵏ","Nombre de parties de taille k d’un ensemble de n éléments, pour 0 ≤ k ≤ n."],
  ["remise","Tirage avec remise","سحب بإرجاع","","Chaque objet tiré est replacé avant le tirage suivant."],
  ["sans-remise","Tirage sans remise","سحب بدون إرجاع","","Chaque objet tiré est retiré des choix ultérieurs."]
 ]),
 ...words("","probabilites",[
  ["univers","Univers","الكون","Ω","Ensemble de toutes les issues possibles d’une expérience aléatoire."],
  ["issue","Issue","نتيجة","ω","Résultat élémentaire d’une expérience aléatoire."],
  ["evenement","Événement","حدث","A ⊆ Ω","Dans un univers fini, ensemble d’issues d’une expérience aléatoire."],
  ["contraire","Événement contraire","الحدث المضاد","Aᶜ","Événement réalisé exactement lorsque A ne se réalise pas."],
  ["incompatibles","Événements incompatibles","حدثان متنافيان","A ∩ B = ∅","Événements qui ne peuvent pas se produire simultanément."],
  ["independants","Événements indépendants","حدثان مستقلان","P(A ∩ B) = P(A)P(B)","Événements dont la probabilité d’intersection est le produit des probabilités."],
  ["equiprobabilite","Équiprobabilité","تساوي الاحتمالات","","Situation où toutes les issues élémentaires ont la même probabilité."],
  ["variable-aleatoire","Variable aléatoire réelle","متغير عشوائي حقيقي","X","Dans le cadre fini, application qui associe un réel à chaque issue."],
  ["esperance","Espérance mathématique","الأمل الرياضي","E(X)","Pour une variable à valeurs en nombre fini, moyenne des valeurs pondérées par leurs probabilités."],
  ["variance","Variance","التباين","V(X)","Espérance du carré de l’écart à l’espérance, lorsqu’elle existe."],
  ["ecart-type","Écart type","الانحراف المعياري","σ","Racine carrée de la variance."],
  ["partition","Partition","تجزئة","","Famille de parties non vides deux à deux disjointes dont la réunion est l’ensemble entier."]
 ]),
 ...words("","complexes-1",[
  ["reelle","Partie réelle","الجزء الحقيقي","Re(z)","Pour z = x + iy avec x et y réels, la partie réelle est x."],
  ["imaginaire","Partie imaginaire","الجزء التخيلي","Im(z)","Pour z = x + iy avec x et y réels, la partie imaginaire est y."],
  ["imaginaire-pur","Imaginaire pur","عدد تخيلي محض","iy","Nombre complexe dont la partie réelle est nulle."],
  ["complexe-conjugue","Conjugué d’un complexe","مرافق عدد عقدي","z̄","Complexe de même partie réelle et de partie imaginaire opposée."],
  ["module-complexe","Module d’un complexe","معيار عدد عقدي","|z|","Distance de l’origine au point d’affixe z."],
  ["argument","Argument","عمدة","arg z","Pour z non nul, mesure de l’angle orienté de l’axe réel positif vers le vecteur d’affixe z."],
  ["affixe","Affixe","لاحقة","z","Complexe x + iy associé au point de coordonnées (x,y)."],
  ["unite-imaginaire","Unité imaginaire","الوحدة التخيلية","i","Complexe de partie réelle nulle et de partie imaginaire égale à un, de carré −1."],
  ["racine-unite","Racine de l’unité","جذر الوحدة","zⁿ = 1","Complexe dont une puissance entière strictement positive vaut un."]
 ]),
 ...words("","structures",[
  ["associativite","Associativité","التجميعية","(a ∗ b) ∗ c = a ∗ (b ∗ c)","Propriété qui rend le résultat indépendant du parenthésage."],
  ["commutativite","Commutativité","التبادلية","a ∗ b = b ∗ a","Propriété qui autorise l’échange des deux opérandes."],
  ["distributivite","Distributivité","التوزيعية","","Compatibilité permettant de distribuer une opération sur une autre, à gauche ou à droite."],
  ["groupe","Groupe","زمرة","(G,∗)","Ensemble muni d’une loi interne associative, d’un neutre et d’un symétrique pour chaque élément."],
  ["abelien","Groupe abélien","زمرة تبادلية","","Groupe dont la loi est commutative.","groupe commutatif"],
  ["sous-groupe","Sous-groupe","زمرة جزئية","H ≤ G","Partie d’un groupe qui est elle-même un groupe pour la loi induite."],
  ["anneau","Anneau","حلقة","","Ensemble muni d’une addition de groupe abélien et d’une multiplication associative distributive sur l’addition."],
  ["corps","Corps commutatif","جسم تبادلي","","Anneau commutatif unitaire où 0 et 1 sont distincts et où chaque élément non nul est inversible."],
  ["morphisme","Morphisme de groupes","تشاكل الزمر","f(a ∗ b) = f(a) ⋆ f(b)","Application entre groupes qui respecte leurs lois.","homomorphisme"],
  ["noyau","Noyau d’un morphisme","نواة تشاكل","Ker f","Ensemble des éléments envoyés sur le neutre du groupe d’arrivée."]
 ]),
 ...words("","espaces-vectoriels",[
  ["espace-vectoriel","Espace vectoriel","فضاء متجهي","E","Groupe abélien additif muni d’une multiplication par les scalaires d’un corps vérifiant les axiomes de compatibilité, d’unité et de distributivité."],
  ["sous-espace","Sous-espace vectoriel","فضاء متجهي جزئي","F","Partie non vide d’un espace vectoriel stable par combinaison linéaire."],
  ["famille-libre","Famille libre","أسرة حرة","","Famille dont seule la combinaison linéaire à coefficients tous nuls donne le vecteur nul."],
  ["generatrice","Famille génératrice","أسرة مولدة","","Famille dont les combinaisons linéaires décrivent tout l’espace considéré."],
  ["matrice","Matrice","مصفوفة","M","Tableau rectangulaire de coefficients organisés en lignes et en colonnes."],
  ["identite-matrice","Matrice identité","مصفوفة الوحدة","Iₙ","Matrice carrée dont la diagonale vaut un et dont tous les autres coefficients sont nuls."],
  ["scalaire","Scalaire","عدد سلمي","λ","Élément du corps sur lequel est défini l’espace vectoriel."]
 ]),
 ...words("","integrales",[
  ["integrande","Intégrande","الدالة المكاملة","f(t)","Fonction placée sous le signe intégral."],
  ["bornes-integrale","Bornes d’intégration","حدود التكامل","a, b","Valeurs qui fixent le départ et l’arrivée d’une intégration."],
  ["aire","Aire algébrique","المساحة الجبرية","","Aire comptée avec un signe positif au-dessus de l’axe horizontal et négatif en dessous, dans le sens croissant."],
  ["linearite-integrale","Linéarité de l’intégrale","خطية التكامل","","L’intégrale d’une combinaison linéaire de fonctions intégrables est la même combinaison de leurs intégrales."]
 ]),
 ...words("","equations-diff",[
  ["ordre-differentiel","Ordre d’une équation différentielle","رتبة معادلة تفاضلية","","Plus grand ordre de dérivation qui intervient dans l’équation."],
  ["initiale","Condition initiale","شرط بدئي","y(x₀) = y₀","Valeur imposée à la fonction inconnue ou à l’une de ses dérivées en un point."],
  ["homogene","Équation linéaire homogène","معادلة خطية متجانسة","","Équation différentielle linéaire dont le second membre est nul."]
 ]),
 ...words("","",[
  ["verifier","Vérifier","تَحَقَّقْ","","Établir qu’une relation ou une condition annoncée est satisfaite."],
  ["justifier","Justifier","عَلِّلْ","","Donner une raison mathématique qui valide une affirmation."],
  ["determiner","Déterminer","حَدِّدْ","","Trouver les objets demandés et préciser toutes les possibilités."],
  ["resoudre","Résoudre","حُلَّ","","Donner toutes les solutions dans l’ensemble indiqué."],
  ["comparer","Comparer","قَارِنْ","","Établir une relation d’ordre ou une égalité entre les quantités."],
  ["simplifier","Simplifier","بَسِّطْ","","Réécrire une expression sous une forme plus simple en conservant son domaine."],
  ["developper","Développer","اُنْشُرْ","","Transformer des produits en sommes à l’aide de la distributivité."],
  ["factoriser","Factoriser","فَكِّكْ","","Écrire une expression sous forme de produit.","حلل إلى جداء"],
  ["encadrer","Encadrer","أَطِّرْ","","Donner une borne inférieure et une borne supérieure pour la quantité demandée."],
  ["tracer","Tracer","اُرْسُمْ","","Représenter une figure ou une courbe en respectant les données."],
  ["construire","Construire","أَنْشِئْ","","Réaliser une figure satisfaisant les propriétés demandées."],
  ["etude","Étudier","اُدْرُسْ","","Examiner les propriétés précisées dans l’énoncé et expliciter les différents cas."],
  ["exprimer","Exprimer en fonction de","عَبِّرْ بِدَلَالَةِ","","Écrire une grandeur à l’aide des quantités indiquées."],
  ["interpreter","Interpréter","فَسِّرْ","","Donner le sens d’un résultat dans le cadre géométrique ou numérique demandé."],
  ["conjecturer","Conjecturer","ضَعْ تَخْمِينًا","","Formuler une propriété plausible qui reste à démontrer."],
  ["arrondir","Arrondir","قَرِّبْ","","Donner une approximation au rang demandé selon la règle d’arrondi."],
  ["enumerer","Énumérer","عَدِّدْ","","Lister tous les éléments ou tous les cas demandés."],
  ["retrouver","Retrouver","أَعِدِ التَّوَصُّلَ إِلَى","","Obtenir de nouveau un résultat déjà établi, éventuellement par une autre démarche."]
 ])
];
