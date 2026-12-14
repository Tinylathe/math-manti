// Copy text to the clipboard (with a textarea fallback for file:// and older browsers) and announce it in an aria-live region.
export async function copyText(text: string, msg: HTMLElement | null, ok = "Lien copié") {
  let done = false;
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); done = true; } } catch { /* fall through */ }
  if (!done) {
    const t = document.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length);
    try { done = document.execCommand("copy"); } catch { done = false; }
    t.remove();
  }
  if (msg) { msg.textContent = done ? ok : "Copie impossible : copiez l'adresse depuis la barre du navigateur."; window.setTimeout(() => { if (msg.textContent) msg.textContent = ""; }, 3000); }
  (window as any).__lastCopy = done ? text : null;
  return done;
}
