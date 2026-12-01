// League History: loads the whole board (records, season leaders, team history) in one call. The database keeps it
// cached and rebuilds it only after a game is saved, so this is quick. Reloads when a game finishes.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { demoHistory } from './historyDemo.js';

// Returns null while loading, then { players: { game, season, career, leaders }, teams, people, cats } (or { error }).
export function useHistory() {
  const [board, setBoard] = useState(null);
  useEffect(() => {
    let live = true;
    if (DEMO) { setBoard(demoHistory()); return undefined; }
    const load = () => db.rpc('history_board').then(({ data, error }) => { if (live) setBoard(error ? { error: error.message } : data); });
    load();
    window.addEventListener('mfl-games-changed', load);
    return () => { live = false; window.removeEventListener('mfl-games-changed', load); };
  }, []);
  return board;
}
