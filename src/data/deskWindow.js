// Is the Commissioner Window (the draft desk, on his second monitor) open right now? The window says so every 2 seconds to the other MFL windows in this browser.
import { useEffect, useState } from 'react';

const NAME = 'mfl-draft-desk-window';
const channel = () => { try { return new BroadcastChannel(NAME); } catch { return null; } };   // an old browser: we just never know

// In the window itself.
export function useDeskBeacon() {
  useEffect(() => {
    const ch = channel(); if (!ch) return undefined;
    const here = () => ch.postMessage('here'), bye = () => ch.postMessage('bye');
    ch.onmessage = (e) => { if (e.data === 'anyone') here(); };
    here(); const t = setInterval(here, 2000); window.addEventListener('pagehide', bye);
    return () => { clearInterval(t); window.removeEventListener('pagehide', bye); bye(); ch.close(); };
  }, []);
}

// On the draft page: true while it's open. A window hidden behind others only gets to speak about once a minute, so it's given 70 seconds.
export function useDeskOpen(enabled) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ch = enabled ? channel() : null; if (!ch) return undefined;
    let last = 0;
    ch.onmessage = (e) => { if (e.data === 'here') { last = Date.now(); setOpen(true); } else if (e.data === 'bye') setOpen(false); };
    ch.postMessage('anyone'); const t = setInterval(() => { if (last && Date.now() - last > 70e3) setOpen(false); }, 5000);
    return () => { clearInterval(t); ch.close(); };
  }, [enabled]);
  return open;
}
