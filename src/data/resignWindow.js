// The re-signing window: when it opened and closes, deals waiting for the commissioner, and a coach's list with real asking prices.
// Dev demo: ?step=2 (&closed=1 after it closes).
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO, demoBoardRow } from './demo.js';
import { getPlayers } from './players.js';
import { isExpiring } from './contracts.js';
import { resignOpen } from './teams.js';

const h = 3600e3, demo = () => ({ open: !/closed=1/.test(window.location.search), opened: new Date(Date.now() - 20 * h).toISOString(), closes: new Date(Date.now() + (/closed=1/.test(window.location.search) ? -1 : 51) * h).toISOString(), market: new Date(Date.now() + 74 * h).toISOString(), signed: 0, waiting: 3 });

// Checks every 15 seconds while it's on screen, and calls onSigned when somebody new has re-signed. Null while loading or outside the window.
export function useResignWindow(onSigned) {
  const [win, setWin] = useState(null), on = resignOpen();
  useEffect(() => {
    if (!on) { setWin(null); return undefined; }
    if (DEMO) { setWin(demo()); return undefined; }
    let live = true, signed = null;
    const look = async () => {
      if (document.hidden) return;
      const { data } = await db.rpc('resign_window'); if (!live || !data) return;
      if (signed != null && signed !== data.signed) onSigned?.();
      signed = data.signed; setWin(data);
    };
    look(); const t = setInterval(look, 15000); document.addEventListener('visibilitychange', look);
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', look); };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  return win;
}

// { playerId: { ask, years, angle, stay, holdout } } for the coach's own expiring players, while the window is open.
export function useResignBoard(viewerKey, version) {
  const [board, setBoard] = useState({}), on = resignOpen();
  useEffect(() => {
    let live = true;
    if (!on || !viewerKey) { setBoard({}); return undefined; }
    if (DEMO) { const t = String(viewerKey).split('-').pop(); setBoard(Object.fromEntries(getPlayers(t).filter(isExpiring).map((p, i) => [p.id, demoBoardRow(p, i)]))); return undefined; }
    db.rpc('resign_board').then(({ data }) => { if (live) setBoard(Object.fromEntries((data || []).map((r) => [r.id, r]))); });
    return () => { live = false; };
  }, [on, viewerKey, version]);
  return board;
}
