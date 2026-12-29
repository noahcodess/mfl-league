// The short line between the broadcast (the main window, what's screen-shared) and the commissioner's Broadcast Booth when both are in the same browser: instant, and nothing leaves the
// computer. In different browsers they go through the server instead (data/boothRelay). Every message says which game it's about.
export const boothChannel = () => (typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('mfl-booth'));

// What kind of stat card a player gets from his position: every position has its own (a kicker's field goals, a lineman's
// sacks allowed, a corner's pass breakups), never a quarterback's numbers on a kicker.
const KIND = { QB: 'qb', RB: 'rush', WR: 'rec', TE: 'rec', OT: 'ol', OG: 'ol', C: 'ol', DE: 'dl', DT: 'dl', DL: 'dl', LB: 'lb', CB: 'db', SS: 'db', FS: 'db', K: 'k', P: 'p' };
export function cardKindFor(pos, stats = {}) {
  const k = KIND[pos];
  if (k === 'k' && !(stats.fga || stats.xpa) && stats.punts) return 'p';   // the kicker punts too: show his punting if that's all he's done
  return k || ((stats.sacks || 0) > 0 ? 'rush_d' : 'tackle');
}
