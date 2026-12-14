// Full-text search over the per-class index (search-1SM.json / search-2SM.json). Pure functions, no DOM.
// Ported from the demo (demo/p4/app.js, « search » block). Accents, case and sub/superscripts are ignored.
import { fold as foldRaw } from "./plain.js";

export interface SearchIndex { docs: string[]; items: (string | number)[][]; }
export interface Prepared extends SearchIndex { hay: string[]; lab: string[]; }
export interface Tok { t: string; alts: string[]; stem: string | null; short: boolean; }

export const fold: (s: string) => string = foldRaw;
const strip = (s: string) => s.replace(/[\^_]/g, "");
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const STOP = new Set(["de", "la", "le", "les", "des", "du", "et", "un", "une", "en", "a", "l", "d", "au", "aux", "sur", "par", "pour"]);
export const SYN: Record<string, string[]> = { racine: ["√"], sqrt: ["√", "racine"], infini: ["∞"], pi: ["π"], integrale: ["∫"], integrales: ["∫", "integrale"], somme: ["∑"], limite: ["lim"], limites: ["lim", "limite"], lim: ["limite"],
  ln: ["logarithme"], logarithme: ["ln"], log: ["ln"], vecteur: ["⃗"], appartient: ["∈"], pgcd: ["∧"], complexe: ["ℂ"], reel: ["ℝ"], reels: ["ℝ"], entier: ["ℕ", "ℤ"], entiers: ["ℕ", "ℤ"] };
// word families: a suffix is cut only when at least 5 letters remain; the stem then matches at the start of a word
export const SUFFIX = ["abilites", "abilite", "ables", "able", "ations", "ation", "ements", "ement", "ites", "ite", "ees", "ee", "es", "e", "s"];
export function stemOf(t: string): string | null {
  if (!/^[a-z]{6,}$/.test(t)) return null;
  for (const s of SUFFIX) if (t.endsWith(s) && t.length - s.length >= 5) return t.slice(0, -s.length);
  return null;
}
export function parseQuery(q: string): Tok[] {
  const raw = [...q.matchAll(/"([^"]+)"|(\S+)/g)].map(m => strip(fold(m[1] ?? m[2])).replace(/[{}$\\]/g, "").trim()).filter(Boolean);
  const toks = raw.length > 1 ? raw.filter(t => !STOP.has(t)) : raw;
  return toks.map(t => {
    const alts = [t, ...(SYN[t] || [])];
    if (t.length > 4 && t.endsWith("s")) alts.push(t.slice(0, -1));   // "suites" also finds "suite"
    return { t, alts: [...new Set(alts)], stem: stemOf(t), short: t.length <= 3 };
  });
}
const isW = (c: string | undefined) => c !== undefined && /[a-z0-9]/.test(c);
/** exact forms (and synonyms); short tokens must sit on word boundaries */
export function findAll(hay: string, tok: Tok, max = 99): [number, number][] {
  const out: [number, number][] = [];
  for (const a of tok.alts) {
    let i = hay.indexOf(a);
    while (i >= 0 && out.length < max) {
      if (!(tok.short && /^[a-z]/.test(a) && (isW(hay[i - 1]) || (a.length <= 2 && isW(hay[i + a.length]) && !/\d/.test(hay[i + a.length]))))) out.push([i, i + a.length]);
      i = hay.indexOf(a, i + 1);
    }
  }
  return out;
}
/** same family: the stem at the start of a word, extended to the end of the word */
export function findStem(hay: string, tok: Tok, max = 99): [number, number][] {
  const out: [number, number][] = []; if (!tok.stem) return out;
  let i = hay.indexOf(tok.stem);
  while (i >= 0 && out.length < max) {
    if (!isW(hay[i - 1])) { let j = i + tok.stem.length; while (isW(hay[j])) j++; out.push([i, j]); }
    i = hay.indexOf(tok.stem, i + 1);
  }
  return out;
}
const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Builds the searchable strings: `hay` = "id document chapter \u0001 text" (folded), `lab` = folded chapter label. */
export function prepare(S: SearchIndex, lessons: { label: string }[]): Prepared {
  const hay = S.items.map(([id, li, , di, , text]) => strip(fold(`${id} ${S.docs[di as number]} ${lessons[li as number]?.label ?? ""}`)) + "\u0001" + strip(fold(text as string)));
  const lab = S.items.map(([, li]) => fold(lessons[li as number]?.label ?? ""));
  return { ...S, hay, lab };
}

/** Ranked indexes into S.items. Chapter name matches the query (+100 × share), then the words as a phrase (+40 each, max 3, +15 near the start),
 *  then how often the words occur (exact 3 pts, same family 1 pt, max 5 each) and their density in the text (+60 max). */
export function search(S: Prepared, q: string): number[] {
  const toks = parseQuery(q); if (!toks.length) return [];
  const glue = "[^a-z0-9]+(?:(?:de|la|le|les|des|du|d|l|en|a|est|sont)[^a-z0-9]+)?";
  const phrase = toks.length > 1 ? new RegExp(toks.map(t => reEsc(t.stem || t.t) + "[a-z]*").join(glue), "g") : null;
  const res: [number, number][] = [];
  for (let i = 0; i < S.items.length; i++) {
    const h = S.hay[i], cut = h.indexOf("\u0001"), meta = h.slice(0, cut), text = h.slice(cut + 1);
    let score = 0, dens = 0, chap = 0, ok = true;
    for (const t of toks) {
      const ex = findAll(h, t, 6).length, fam = findStem(h, t, 6).length;
      if (!ex && !fam) { ok = false; break; }
      score += 3 * Math.min(ex, 5) + Math.min(Math.max(fam - ex, 0), 5);
      dens += Math.max(ex, fam);
      if (findAll(meta, t, 1).length) score += 6;
      if (findAll(S.lab[i], t, 1).length || findStem(S.lab[i], t, 1).length) chap++;
    }
    if (!ok) continue;
    score += Math.round(100 * chap / toks.length);
    if (phrase) {
      phrase.lastIndex = 0; let m: RegExpExecArray | null, n = 0, first = -1;
      while ((m = phrase.exec(text)) && n < 3) { if (first < 0) first = m.index; n++; }
      score += 40 * n + (first >= 0 && first < 150 ? 15 : 0);
    }
    score += Math.round(60 * Math.min(1, (dens * 30) / Math.max(text.length, 240)));
    res.push([score, i]);
  }
  res.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  return res.map(r => r[1]);
}

/** HTML excerpt around the first match; exact and family matches are wrapped in <mark>. `text` is the plain text of the item. */
export function snippet(text: string, toks: Tok[], len = 230): string {
  const f = fold(text); let s = ""; const map: number[] = [];
  for (let i = 0; i < f.length; i++) if (f[i] !== "^" && f[i] !== "_") { s += f[i]; map.push(i); }
  const rs: [number, number][] = [];
  for (const t of toks) for (const [a, b] of [...findAll(s, t), ...findStem(s, t)]) rs.push([map[a], map[b - 1] + 1]);
  rs.sort((a, b) => a[0] - b[0]); const merged: [number, number][] = [];
  for (const r of rs) { const l = merged[merged.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else merged.push([...r]); }
  let start = merged.length ? Math.max(0, merged[0][0] - 70) : 0;
  if (start > 0) { const sp = text.indexOf(" ", start); start = sp > 0 && sp < start + 20 ? sp + 1 : start; }
  const end = Math.min(text.length, start + len);
  let out = start > 0 ? "… " : "", pos = start;
  for (const [a, b] of merged) { if (b <= start || a >= end) continue; out += esc(text.slice(pos, Math.max(a, start))) + "<mark>" + esc(text.slice(Math.max(a, start), Math.min(b, end))) + "</mark>"; pos = Math.min(b, end); }
  return out + esc(text.slice(pos, end)) + (end < text.length ? " …" : "");
}

/** An exercise ID typed in the search field (e.g. 1SM-S011). `unique` = no other ID starts with it (A1 vs A10). */
export function exactId(q: string, ids: Iterable<string>): { id: string; unique: boolean } | null {
  const k = q.trim().toUpperCase().replace(/\s+/g, ""); if (!k) return null;
  const all = [...ids].map(x => x.toUpperCase());
  const hit = all.find(x => x === k); if (!hit) return null;
  return { id: [...ids].find(x => x.toUpperCase() === k)!, unique: !all.some(x => x !== k && x.startsWith(k)) };
}
