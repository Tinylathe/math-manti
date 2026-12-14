// One maths area per chapter (design B: muted colour, never the only cue — the area name is written next to it).
export type Area = "ana" | "alg" | "geo" | "arith" | "proba";
export const AREA_LABEL: Record<Area, string> = { ana: "Analyse", alg: "Algèbre", geo: "Géométrie", arith: "Arithmétique", proba: "Probabilités" };
const ARITH = ["arithmetique"], PROBA = ["denombrement", "probabilites"];
const ALG = ["logique", "ensembles", "applications", "ordre", "complexes-1", "structures", "espaces-vectoriels"];
const GEO = ["trigonometrie", "barycentre", "produit-scalaire", "rotation", "espace", "complexes-2"];
export const areaOf = (slug: string): Area => (ARITH.includes(slug) ? "arith" : PROBA.includes(slug) ? "proba" : ALG.includes(slug) ? "alg" : GEO.includes(slug) ? "geo" : "ana");
