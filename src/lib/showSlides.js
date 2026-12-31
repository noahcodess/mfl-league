// The award show's script: every slide in order, how long its animation runs (Next stays locked until it's done), its
// camera keyframes (each slide starts from wherever the camera already is, so nothing jumps) and what the screen shows.
// It opens on the stage and pulls back into the auditorium, then straight to the list of awards. Each award: its title card on the screen, the finalists
// (they walk on, the screen stacks them), then the reveal: the lights drop, the drum roll, spotlights hunting, the
// winner on the screen, confetti. The reveal lands at a random moment, 0 to 3 seconds after the usual one. Game, Coach, the two Rookies, Comeback, Offense, Defense, and the MVP last. The
// finalists stand (and are listed) in a random order.
export const CAMS = {
  live: { x: 160, y: 75, z: 1.28 }, wide: { x: 160, y: 92, z: 1 }, crowd: { x: 160, y: 104, z: 1.05 }, house: { x: 160, y: 98, z: 1.22 },
  screen: { x: 160, y: 62, z: 2.08 }, stage: { x: 160, y: 80, z: 1.62 }, push: { x: 160, y: 82, z: 1.85 }, out: { x: 160, y: 83, z: 1.5 },
  games: { x: 160, y: 64, z: 1.9 },
};
export const DRUM_AT = 0.6, HIT = 5.0;   // the lights drop (the drum roll starts), and the earliest reveal (the drum file hits 4.4s in)

const LINES = { goty: ['Game', 'of the Year'], coy: ['Coach', 'of the Year'], oroy: ['Offensive Rookie', 'of the Year'], droy: ['Defensive Rookie', 'of the Year'], cpoy: ['Comeback Player', 'of the Year'], opoy: ['Offensive Player', 'of the Year'], dpoy: ['Defensive Player', 'of the Year'], mvp: ['Most Valuable', 'Player'] };
export const AWARD_NAME = { goty: 'GAME OF THE YEAR', coy: 'COACH OF THE YEAR', oroy: 'OFFENSIVE ROOKIE OF THE YEAR', droy: 'DEFENSIVE ROOKIE OF THE YEAR', cpoy: 'COMEBACK PLAYER OF THE YEAR', opoy: 'OFFENSIVE PLAYER OF THE YEAR', dpoy: 'DEFENSIVE PLAYER OF THE YEAR', mvp: 'MOST VALUABLE PLAYER' };

// order: award keys in show order. winners: award -> its 3 entries (the winner first). Returns the slides.
export function showSlides(order, winners) {
  const out = [
    { kind: 'opening', len: 9, keys: [[0, CAMS.live], [1.2, CAMS.live], [8.6, CAMS.wide]], screen: 'title' },
    { kind: 'list', len: 5.5, keys: [[0, CAMS.house], [2.4, CAMS.screen]], screen: 'list' },
  ];
  order.forEach((key, n) => {
    const list = winners[key] || [], game = key === 'goty';
    const seat = [0, 1, 2].map((k) => [k, Math.random()]).sort((a, b) => a[1] - b[1]).map(([k]) => k);   // a fresh random order each show: the order never gives the winner away
    const onStage = seat.map((k) => list[k]).filter(Boolean), win = onStage.indexOf(list[0]);
    const lead = n === 0 ? 'FIRST UP' : n === order.length - 1 ? 'AND FINALLY' : 'NEXT';
    const base = { key, game, onStage, win, winner: list[0], title: AWARD_NAME[key], lines: LINES[key] };
    out.push({ ...base, kind: 'intro', len: 3.6, keys: [[0, CAMS.screen], [1.6, CAMS.screen]], screen: 'intro', lead });
    out.push({ ...base, kind: 'finalists', len: game ? 4.6 : 6.8, keys: [[0, CAMS.screen], [1.4, CAMS.screen], [3.2, game ? CAMS.games : CAMS.stage]], screen: 'finalists' });
    const hit = HIT + Math.random() * 3;   // the spotlights hunt for a random 0-3 seconds longer each award: suspense
    out.push({ ...base, kind: 'reveal', hit, len: (game ? 9 : 9.6) + hit - HIT, keys: game ? [[0, CAMS.games], [hit, CAMS.screen], [hit + 1.6, CAMS.games]] : [[0, CAMS.stage], [hit, CAMS.push], [hit + 1.4, CAMS.out]], screen: 'reveal', clap: 1 });
  });
  out.push({ kind: 'finale', len: 7.5, keys: [[0, CAMS.out], [3, CAMS.house]], screen: 'winners', clap: 1 });
  out.push({ kind: 'close', len: 4.5, keys: [[0, CAMS.house], [3.6, CAMS.live]], screen: 'after' });
  return out;
}

export const SHORT = { goty: 'Game of the Year', coy: 'Coach of the Year', oroy: 'Offensive Rookie', droy: 'Defensive Rookie', cpoy: 'Comeback Player', opoy: 'Offensive Player', dpoy: 'Defensive Player', mvp: 'Most Valuable Player' };
export const listNames = (order) => order.map((k) => SHORT[k].toUpperCase());

// The camera at time t: from `start` (where it was when the slide began) through the slide's keyframes, eased.
export function camAt(sl, t, start, ease) {
  const keys = sl.keys.map((k, i) => (i === 0 ? [0, start || k[1]] : k));
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b] = keys[i], k = ease((t - t0) / Math.max(0.001, t1 - t0));
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
    }
  }
  return keys[keys.length - 1][1];
}
