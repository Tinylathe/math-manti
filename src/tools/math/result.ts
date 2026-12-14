// Standard result structure shared by every tool. Pure module (no DOM).
export type Status = "success" | "invalid_input" | "undefined" | "unsupported" | "timeout" | "resource_limit" | "no_solution" | "infinite_solutions";
export interface Row { label: string; value: string; kind?: "exact" | "approx" | "info"; tex?: string }
export interface Res { status: Status; message?: string; rows: Row[]; warnings: string[]; copy?: string; data?: any }

export const MSG = {
  invalid: "Expression invalide : vérifiez les opérateurs, les parenthèses et les virgules.",
  unsupported: "Expression non prise en charge.",
  undefinedR: "Expression non définie dans ℝ.",
  divZero: "Division par zéro impossible.",
  noSolution: "Aucune solution.",
  infinite: "Une infinité de solutions.",
  approx: "Valeur approchée.",
  limit: "Limite de calcul atteinte.",
  noDeriv: "La dérivée n’existe pas en ce point.",
} as const;

/** Thrown by engines; converted to a Res by guard(). Never carries a raw JS error text. */
export class ToolError extends Error {
  constructor(public status: Status, message: string) { super(message); }
}
export const invalid = (m: string = MSG.invalid) => new ToolError("invalid_input", m);
export const unsupported = (m: string = MSG.unsupported) => new ToolError("unsupported", m);
export const undef = (m: string = MSG.undefinedR) => new ToolError("undefined", m);
export const limit = (m: string = MSG.limit) => new ToolError("resource_limit", m);

export const ok = (rows: Row[], warnings: string[] = [], extra: Partial<Res> = {}): Res => ({ status: "success", rows, warnings, ...extra });
export const fail = (status: Status, message: string, rows: Row[] = []): Res => ({ status, message, rows, warnings: [] });

/** Run an engine call; any ToolError becomes a structured result, any other exception a generic message (never a raw JS error). */
export function guard(fn: () => Res): Res {
  try { return fn(); }
  catch (e) {
    if (e instanceof ToolError) return fail(e.status, e.message);
    if (e instanceof RangeError) return fail("resource_limit", MSG.limit);
    if (typeof console !== "undefined" && (globalThis as any).__TOOLS_DEBUG__) console.error("[outils] exception inattendue", e);
    return fail("invalid_input", MSG.invalid);
  }
}
