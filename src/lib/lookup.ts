// Only the index and the query are normalized, never displayed text.
export function lookupKey(value:string){
  return value.normalize("NFKD").toLowerCase().replace(/[\p{M}ـ]/gu,"").replace(/\s+/g," ").trim();
}
