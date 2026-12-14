import type { Ex } from "./types";
import { shuffled } from "./rng";

export type Order = "recent" | "ancien" | "diffDesc" | "diffAsc" | "random";
export const ORDER_LABEL: Record<Order, string> = {
  recent: "Plus récents → plus anciens", ancien: "Plus anciens → plus récents",
  diffDesc: "Difficulté ↓ (plus difficiles d'abord)", diffAsc: "Difficulté ↑ (plus faciles d'abord)", random: "Aléatoire",
};
export const SEED = 20261124;
const byId = (a: Ex, b: Ex) => a.id.localeCompare(b.id, "fr", { numeric: true });

/** lessonRank: "CLASS:slug" -> position (config order), used for the undated block. */
export function sortExercises(list: Ex[], order: Order, lessonRank: Map<string, number>, seed = SEED): Ex[] {
  if (order === "random") return shuffled(list.slice().sort(byId), seed);
  if (order === "diffDesc" || order === "diffAsc") {
    const s = order === "diffDesc" ? -1 : 1;
    return list.slice().sort((a, b) => s * (a.d - b.d) || byId(a, b));
  }
  const dir = order === "recent" ? -1 : 1;
  const rank = (e: Ex) => lessonRank.get(`${e.c[0]}:${e.l[0]}`) ?? 9999;
  const dated = list.filter(e => e.y !== null).sort((a, b) => dir * ((a.y as number) - (b.y as number)) || b.d - a.d || byId(a, b));
  const undated = list.filter(e => e.y === null).sort((a, b) => rank(a) - rank(b) || b.d - a.d || byId(a, b));
  return dated.concat(undated);
}

/** Heading shown above a run of exercises in date orders ("" for other orders). */
export function groupLabel(e: Ex, order: Order): string {
  if (order !== "recent" && order !== "ancien") return "";
  return e.y === null ? "Date inconnue" : (e.yl && /^\d{4}-\d{4}$/.test(e.yl) ? e.yl : `${e.y}-${e.y + 1}`);
}
