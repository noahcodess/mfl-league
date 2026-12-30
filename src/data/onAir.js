// Is something on the Live tab this very moment (a game being played, or draft night)? Checked once a minute, for the red dot in the top bar and on Home.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { useDraftLive } from './draftRoom.js';

export function useOnAir() {
  const [game, setGame] = useState(null), draft = useDraftLive(0, 60000);   // game: the id of one that's on, or null
  useEffect(() => {
    if (DEMO) { setGame(new URLSearchParams(window.location.search).get('onair')); return undefined; }
    let on = true;
    const look = () => db.from('games').select('id').eq('status', 'live').limit(1).then(({ data }) => { if (on) setGame(data?.[0]?.id ?? null); }, () => null);
    look(); const t = setInterval(look, 60000), now = () => look(); window.addEventListener('mfl-games-changed', now);
    return () => { on = false; clearInterval(t); window.removeEventListener('mfl-games-changed', now); };
  }, []);
  return { game, draft: !!draft?.open, on: !!game || !!draft?.open };
}
