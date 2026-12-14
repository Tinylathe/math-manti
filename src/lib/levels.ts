import type { Level } from "./types";
export interface Levels { simpleMax: number; moyenMax: number }
export function levelOf(score: number, lv: Levels): Level {
  if (score <= lv.simpleMax) return "simple";
  if (score <= lv.moyenMax) return "moyen";
  return "difficile";
}
export const LEVEL_LABEL: Record<Level, string> = { simple: "Simple", moyen: "Moyen", difficile: "Difficile" };
