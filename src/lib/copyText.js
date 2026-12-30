// Copies text to the clipboard, the modern way first and the old way if the browser won't allow it (some block it in a second window or a private one). Returns true only if it really copied.
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* the old way */ }
  const was = document.activeElement, box = document.createElement('textarea');
  box.value = text; box.readOnly = true; box.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; (was?.closest?.('.modal') || document.body).append(box);
  box.focus({ preventScroll: true }); box.select(); box.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
  box.remove(); was?.focus?.({ preventScroll: true }); return ok;
}
// What's on the clipboard, or null if the browser says no (it may ask first).
export async function pasteText() { try { return await navigator.clipboard.readText(); } catch { return null; } }
export const canPaste = () => typeof navigator !== 'undefined' && !!navigator.clipboard?.readText;
