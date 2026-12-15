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

// One franchise's record book (only what players did for that team), for League History → Team Record Books. Cached in the
// database like the league's. Returns null while loading, then { records: { game, season, career }, people } (or { error }).
export function useTeamHistory(team) {
  const [book, setBook] = useState(null);
  useEffect(() => {
    let live = true;
    setBook(null);
    if (!team) return undefined;
    if (DEMO) { const { game, season, career } = demoHistory(team).players; setBook({ records: { game, season, career }, people: {} }); return undefined; }
    const load = () => db.rpc('history_team_board', { p_team: team }).then(({ data, error }) => { if (live) setBook(error ? { error: error.message } : data); });
    load();
    window.addEventListener('mfl-games-changed', load);
    return () => { live = false; window.removeEventListener('mfl-games-changed', load); };
  }, [team]);
  return book;
}
