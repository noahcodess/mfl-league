// Full screen for a whole page: [is it on, go, leave]. go has to come right on a click. It counts F11 too, and a browser that can't do it just carries on as it is.
import { useEffect, useState } from 'react';

const el = () => document.fullscreenElement || document.webkitFullscreenElement, f11 = () => window.matchMedia?.('(display-mode: fullscreen)');
export const isFull = () => !!el() || !!f11()?.matches;
export function fillScreen() {   // resolves to whether it worked, and never throws
  const d = document.documentElement, ask = d.requestFullscreen || d.webkitRequestFullscreen;
  if (isFull()) return Promise.resolve(true);
  try { return Promise.resolve(ask?.call(d)).then(() => !!ask, () => false); } catch { return Promise.resolve(false); }
}
export function leaveScreen() { if (el()) try { Promise.resolve((document.exitFullscreen || document.webkitExitFullscreen).call(document)).catch(() => {}); } catch { /* already out */ } }

export default function useFullScreen() {
  const [on, setOn] = useState(isFull());
  useEffect(() => {
    const look = () => setOn(isFull()), m = f11(), names = ['fullscreenchange', 'webkitfullscreenchange'];
    names.forEach((n) => document.addEventListener(n, look)); m?.addEventListener?.('change', look); window.addEventListener('resize', look);
    return () => { names.forEach((n) => document.removeEventListener(n, look)); m?.removeEventListener?.('change', look); window.removeEventListener('resize', look); };
  }, []);
  return [on, fillScreen, leaveScreen];
}
