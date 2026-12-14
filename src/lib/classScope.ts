// Level scope (1ère / 2ème Bac SM). State lives in the URL only: `c` absent or "1SM" = 1SM (default), `c=2SM` = 2SM.
export const SCOPES = ["1SM", "2SM"] as const;
export type Scope = (typeof SCOPES)[number];
export const DEFAULT_SCOPE: Scope = "1SM";
export const SCOPE_LABEL: Record<Scope, string> = { "1SM": "1ère Bac SM", "2SM": "2ème Bac SM" };

/** First supported class found in a `c` list, else the default (1SM). */
export function scopeOf(c: readonly string[]): Scope {
  return (c.find(v => (SCOPES as readonly string[]).includes(v)) as Scope | undefined) ?? DEFAULT_SCOPE;
}
/** Scope read from a query string such as "?c=2SM&l=suites". */
export function scopeFromSearch(qs: string): Scope {
  const p = new URLSearchParams(qs.startsWith("?") ? qs.slice(1) : qs);
  return scopeOf(p.getAll("c").flatMap(v => v.split(",")).map(v => v.trim()));
}
/** `c` value to put in a URL: nothing for the default scope, so every 1SM URL stays as it always was. */
export const scopeParam = (s: Scope): string => (s === DEFAULT_SCOPE ? "" : s);
/** Add (or remove, for 1SM) the `c` parameter of an href, keeping path, other parameters and hash. */
export function withScope(href: string, s: Scope): string {
  const hashAt = href.indexOf("#"), hash = hashAt < 0 ? "" : href.slice(hashAt), noHash = hashAt < 0 ? href : href.slice(0, hashAt);
  const qAt = noHash.indexOf("?"), path = qAt < 0 ? noHash : noHash.slice(0, qAt);
  const p = new URLSearchParams(qAt < 0 ? "" : noHash.slice(qAt + 1));
  p.delete("c");
  const rest = p.toString(), c = scopeParam(s);
  const qs = [c && `c=${c}`, rest].filter(Boolean).join("&");
  return path + (qs ? "?" + qs : "") + hash;
}

/** Prev/next list of an exercise page opened without a usable `?from=`: only the exercises of the same class as `id`
 *  (a 2SM page must not count the 1SM bank in « 3 / 1385 »). Unknown id: everything. */
export function sameScope<T extends { id: string; c: readonly string[] }>(all: readonly T[], id: string): T[] {
  const me = all.find(e => e.id === id);
  return me ? all.filter(e => scopeOf(e.c) === scopeOf(me.c)) : [...all];
}
