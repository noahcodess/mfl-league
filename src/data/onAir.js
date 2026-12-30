// Is something on the Live tab this very moment (a game being played, or draft night)? Checked once a minute, for the red dot in the top bar and on Home.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { useDraftLive } from './draftRoom.js';

const FRESH = 6 * 60000;   // a game being played saves after every snap. No save in this long means it's paused, not on

// Returns { games (the ids being played), game (the first one, or null), draft, on }.
export function useOnAir() {
  const [games, setGames] = useState([]), draft = useDraftLive(0, 60000);
  useEffect(() => {
    if (DEMO) { const id = new URLSearchParams(window.location.search).get('onair'); setGames(id ? [Number(id)] : []); return undefined; }
    let on = true;
    const look = () => db.from('game_state').select('game_id').eq('status', 'live').gte('updated_at', new Date(Date.now() - FRESH).toISOString()).then(({ data }) => { if (on && data) setGames(data.map((r) => r.game_id)); }, () => null);
    look(); const t = setInterval(look, 60000); window.addEventListener('mfl-games-changed', look);
    return () => { on = false; clearInterval(t); window.removeEventListener('mfl-games-changed', look); };
  }, []);
  return { games, game: games[0] ?? null, draft: !!draft?.open, on: games.length > 0 || !!draft?.open };
}
