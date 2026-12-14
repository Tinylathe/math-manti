<!-- Example exercises written for this repository (MIT, like the code). They are not the exercises of the live site.
     Format: ## chapter(s) | difficulty | school year or - ; then the statement in Markdown with LaTeX. -->

## logique | 5 | 2024
Écrire la négation de chacune des propositions suivantes, puis dire si elle est vraie.

1. $\forall x \in \mathbb{R},\ x^2 + 1 > 0$
2. $\exists n \in \mathbb{N},\ 2n + 1 = 10$
3. $\forall x \in \mathbb{R},\ \exists y \in \mathbb{R},\ x + y = 3$

## logique | 10 | 2025
Soit $n$ un entier naturel. Montrer par contraposée que si $n^2 + 4n$ est impair, alors $n$ est impair.

La réciproque est-elle vraie ? Justifier.

## ensembles | 6 | 2024
On considère $A = \{x \in \mathbb{Z} \mid |x - 1| \le 3\}$ et $B = \{2k \mid k \in \mathbb{Z},\ -2 \le k \le 3\}$.

1. Écrire $A$ et $B$ en extension.
2. Déterminer $A \cap B$, $A \cup B$ et $A \setminus B$.

## ensembles, logique | 11 | 2025
Soit $A$, $B$ et $C$ trois parties d'un ensemble $E$. Montrer que
$$A \setminus (B \cap C) = (A \setminus B) \cup (A \setminus C).$$

## applications | 9 | 2024
Soit $f : \mathbb{R} \setminus \{2\} \to \mathbb{R} \setminus \{3\}$ définie par $f(x) = \dfrac{3x + 1}{x - 2}$.

1. Montrer que $f$ est injective.
2. Montrer que $f$ est surjective, puis donner l'expression de $f^{-1}$.

## applications, ensembles | 14 | 2025
Soit $f : E \to F$ une application. Montrer que les deux propositions suivantes sont équivalentes.

1. $f$ est injective.
2. Pour toutes parties $A$ et $B$ de $E$, $f(A \cap B) = f(A) \cap f(B)$.

## ordre | 7 | 2024
Soit $x$ un réel tel que $|x - 2| < \dfrac{1}{2}$. Donner un encadrement de $x^2 - 4x + 7$ et de $\dfrac{1}{x + 1}$.

## ordre | 12.5 | -
Soit $a$ et $b$ deux réels strictement positifs. Montrer que
$$\frac{a}{b} + \frac{b}{a} \ge 2 \quad\text{et que}\quad (a + b)\left(\frac{1}{a} + \frac{4}{b}\right) \ge 9.$$
Préciser les cas d'égalité.

## fonctions | 8 | 2024
Soit $f(x) = x^2 - 6x + 5$.

1. Étudier les variations de $f$ sur $\mathbb{R}$.
2. Déterminer $f([0, 4])$.
3. Tracer la courbe de $f$, puis celle de $x \mapsto |f(x)|$.

## fonctions | 11.5 | 2025
Soit $f(x) = \dfrac{x}{1 + |x|}$, définie sur $\mathbb{R}$.

1. Montrer que $f$ est impaire et bornée.
2. Montrer que $f$ est strictement croissante.
3. Résoudre l'équation $f(f(x)) = \dfrac{1}{4}$.

## suites | 8 | 2024
Soit $(u_n)$ la suite définie par $u_0 = 5$ et $u_{n+1} = \dfrac{1}{3}u_n + 2$.

1. Calculer $u_1$ et $u_2$.
2. On pose $v_n = u_n - 3$. Montrer que $(v_n)$ est géométrique.
3. Exprimer $u_n$ en fonction de $n$.

## suites | 13 | 2025
Soit $(u_n)$ la suite définie par $u_0 = 1$ et $u_{n+1} = \sqrt{2u_n + 3}$.

1. Montrer que $0 < u_n < 3$ pour tout $n$.
2. Étudier la monotonie de $(u_n)$.
3. Montrer que $3 - u_{n+1} \le \dfrac{2}{3}(3 - u_n)$, puis majorer $3 - u_n$.

## limites | 7.5 | 2025
Calculer les limites suivantes.

1. $\displaystyle\lim_{x \to 2} \frac{x^2 - 5x + 6}{x - 2}$
2. $\displaystyle\lim_{x \to +\infty} \left(\sqrt{x^2 + 4x} - x\right)$
3. $\displaystyle\lim_{x \to 0} \frac{\sin 5x}{\tan 2x}$

## derivation | 8.5 | 2024
Soit $f(x) = x\sqrt{x + 3}$, définie sur $[-3, +\infty[$.

1. Étudier la dérivabilité de $f$ à droite en $-3$. Interpréter graphiquement.
2. Calculer $f'(x)$ pour $x > -3$ et dresser le tableau de variations.

## etude-fonctions, derivation, limites | 15 | 2025
Soit $f(x) = \dfrac{x^2 - x + 4}{x - 1}$ et $(C)$ sa courbe.

1. Déterminer les limites de $f$ aux bornes de son domaine.
2. Montrer que la droite d'équation $y = x$ est asymptote à $(C)$ et étudier leur position relative.
3. Dresser le tableau de variations de $f$.
4. Montrer que $(C)$ a un centre de symétrie, puis la tracer.

## trigonometrie | 8 | 2024
Résoudre dans $[0, 2\pi[$ les équations suivantes.

1. $2\sin x - \sqrt{3} = 0$
2. $\cos 2x + \cos x = 0$

## trigonometrie | 12 | 2025
Montrer que pour tout réel $x$ :
$$\cos^4 x + \sin^4 x = \frac{3 + \cos 4x}{4}.$$
En déduire les solutions de $\cos^4 x + \sin^4 x = \dfrac{5}{8}$ dans $[0, \pi]$.

## barycentre | 9.5 | 2024
Soit $ABC$ un triangle et $G$ le barycentre de $(A, 1)$, $(B, 2)$ et $(C, 3)$.

1. Construire $G$.
2. Déterminer l'ensemble des points $M$ du plan tels que
$$\|\overrightarrow{MA} + 2\overrightarrow{MB} + 3\overrightarrow{MC}\| = 12.$$

## produit-scalaire | 8.5 | 2025
Dans un repère orthonormé, on donne $A(1, 2)$, $B(5, 4)$ et $C(3, -2)$.

1. Calculer $\overrightarrow{AB} \cdot \overrightarrow{AC}$. Que peut-on en déduire ?
2. Donner une équation du cercle circonscrit au triangle $ABC$.

## rotation | 13.5 | 2025
On construit à l'extérieur d'un triangle $ABC$ les triangles équilatéraux $ABD$ et $ACE$.

1. À l'aide d'une rotation, montrer que $DC = BE$.
2. Déterminer l'angle des droites $(DC)$ et $(BE)$.

## arithmetique | 10 | 2024
1. Déterminer le reste de la division euclidienne de $7^{2025}$ par $5$.
2. Montrer que pour tout entier naturel $n$, $3^{2n+1} + 2^{n+2}$ est divisible par $7$.

## arithmetique | 16 | -
Déterminer tous les couples $(x, y)$ d'entiers naturels tels que $x^2 - y^2 = 45$.

Existe-t-il des entiers naturels $x$ et $y$ tels que $x^2 - y^2 = 2026$ ?

## denombrement | 9 | 2025
Un code est formé de quatre chiffres.

1. Combien y a-t-il de codes possibles ?
2. Combien ont des chiffres tous différents ?
3. Combien contiennent exactement deux fois le chiffre $7$ ?

## espace | 11 | 2025
Dans un cube $ABCDEFGH$ d'arête $1$, soit $I$ le milieu de $[AE]$.

1. Montrer que les droites $(BD)$ et $(CE)$ sont orthogonales.
2. Calculer l'aire du triangle $IBD$.
