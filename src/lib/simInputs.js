// Things people do during a live game, fed back into the engine so the rest of the game plays out from them: a timeout (a coach's, or the commissioner
// calling one for a team), and a coach's call on a key play or his delay of game (kinds 'call' and 'delay', read by simDrive). Each says before which play
// it happens (n). The engine is still the same seeded game: every play before n is identical, so nothing already shown ever changes.

// Runs before the engine creates play n. Returns true if something changed.
export function applyInputs(G) {
  const list = G.opts.inputs; if (!list?.length) return false;
  const s = G.s, n = G.plays.length + 1; let changed = false; G.applied ||= new Set();
  list.forEach((x, k) => {
    if (x.n !== n || G.applied.has(k) || x.kind !== 'timeout') return;
    G.applied.add(k); if (!(s.to[x.side] > 0)) return;   // none left: the call doesn't count
    changed = true; s.to[x.side] -= 1; s.running = false; G.timeouts.push({ n, side: x.side, quarter: s.quarter, clock: s.clock, called: x.by || 'coach' });
  });
  return changed;
}
