// Celebrations after a play that isn't a touchdown: who (if anybody) celebrates, how much, and which one. First downs are usually a
// quick signal: he points, bangs his helmet, a high five. A big one (4th down, 3rd and long, late in a close game, 20+ yards) gets more,
// and one that ends the game (they can run out the clock from here) gets a touchdown celebration. Unhappy players never celebrate
// a first down, and now and then nobody does. Also: sacks, interceptions, fumbles, 4th down stops, passes broken up, a safety and the
// kicks that matter. It only plays out after the whistle and never touches the result. The same play always gets the same one.
import { B, clamp, dist, rng } from './sceneCore.js';
import { MOVES } from './celebMoves.js';
import { act, easeTo } from './sceneScore.js';
import { lerpTo } from './sceneFalls.js';

const EVERYDAY = ['fdPoint', 'fdBall', 'fdHelmet', 'fdChop', 'fdDust', 'fdCool', 'five'], HYPED = ['fdFlex', 'fdRoar', 'fdJump', 'chestBump'], CLINCH = ['griddy', 'flex', 'handsUp', 'moonwalk', 'chestBump'];
const SACK = ['stomp', 'crab', 'nightNight', 'hammer', 'flex', 'selfie', 'selfie', 'pound'], STOP = ['strap', 'pound', 'outOfHere', 'stomp', 'noGood', 'wag'], COVER = ['strap', 'strap', 'noFly', 'lockUp', 'noGood', 'wag'], BATTED = ['wag', 'noFly', 'noGood', 'flex', 'pound'], PICK = ['ballUp', 'cradle', 'bow'], ZOOM = [1.2, 1.5, 1.8];   // how far the camera goes in: a quick one, a bigger one, a huge one
const lenOf = (name) => MOVES[name].keys.reduce((t, [d]) => t + d, 0);

// How much a first down means: 0 everyday, 1 big, 2 it wins the game.
export function firstDownSize(play) {
  const b = play.before, a = play.after, me = a.score[play.off], them = a.score[play.def], close = Math.abs(me - them) <= 8, late = b.quarter >= 5 || (b.quarter === 4 && b.clock <= 300);
  if (b.quarter === 4 && me > them && a.clock <= 8 + 25 * Math.max(0, 3 - (b.to?.[play.def] ?? 3))) return 2;   // three knees and it's over, even with their timeouts
  return b.down === 4 || (b.down === 3 && b.toGo >= 8) || (late && close && b.down === 3) || play.result.gain >= 20 ? 1 : 0;
}

// What happened, and who should celebrate it: { who, list, size, chance, crew (teammates who join in), at (when), up } or null.
function moment(S, pace) {
  const { play } = S, r = play.result, ev = (t) => play.events.find((e) => e.type === t), b = play.before, fum = ev('fumble'), cat = ev('catch'), fast = pace.mode === 'fast', T = S.tEnd;
  if (r.td || play.flagged || !['run', 'pass', 'sack', 'fg'].includes(play.kind) || ev('flag')) return null;
  if (r.safety) return { who: () => S.star?.a, list: ['safety'], size: 2, crew: 4, at: T + 0.6 };
  if (r.turnover === 'int') return { who: () => S.by[cat?.def], list: PICK, size: 2, crew: 5, at: T + 0.3 };
  if (r.turnover === 'fumble') return { who: () => S.by[fum?.recoveredBy], list: ['ballUp', 'cradle'], size: 2, crew: 5, at: T + 1.2, point: true };
  if (play.kind === 'fg') {
    const k = ev('kick'), a = play.after.score, was = b.score[play.off] - b.score[play.def], now = a[play.off] - a[play.def], late = b.quarter >= 5 || (b.quarter === 4 && b.clock <= 120);
    if (!k?.good) return null;
    if (late && was <= 0 && now > 0 && play.after.clock <= 5) return { who: () => S.by[k.by], list: ['handsUp', 'kneeSlide'], size: 2, crew: 9, at: T + 2.9 };   // he just won it (after the officials have made it official)
    return k.dist >= 50 || (late && was <= 0 && now >= 0) ? { who: () => S.by[k.by], list: ['kickPump'], size: 1, crew: 2, at: T + 2.9 } : null;
  }
  if (r.turnover === 'downs') return { who: () => S.star?.a || S.by[cat?.def] || S.by[ev('pressure')?.by] || S.actors.find((a) => a.side === play.def && !a.down), list: cat ? ['noGood', 'strap', 'noFly'] : ['noGood', 'stomp', 'outOfHere', 'pound'], size: 2, crew: 5, at: T + 0.5 };
  if (play.kind === 'sack') return { who: () => S.star?.a, list: SACK, size: 1, crew: 1, chance: 0.86, at: T + 0.5 };
  if (r.firstDown) {
    const size = firstDownSize(play), id = cat?.result === 'catch' ? cat.target : play.carrier;
    return { who: () => S.by[id], list: [EVERYDAY, HYPED, CLINCH][size], size, crew: [0, 1, 6][size], first: true, chance: size === 2 ? 1 : size ? 0.86 : fast ? 0.32 : 0.74, at: T + 0.1 };
  }
  if (cat?.line) return { who: () => S.by[cat.def], list: BATTED, size: 0, crew: 0, chance: b.down === 3 ? 0.85 : 0.6, at: T + 0.5 };
  if (cat?.result === 'breakup') return { who: () => S.by[cat.def], list: COVER, size: 0, crew: 0, chance: b.down === 3 ? 0.76 : 0.44, at: T + 0.1 };
  if (b.down === 3 && !fast && ev('tackle')) return { who: () => S.star?.a, list: cat ? COVER : STOP, size: 0, crew: 0, chance: 0.32, at: T + 0.5 };
  if (play.kind === 'run' && r.gain <= 0 && !fast && ev('tackle')) return { who: () => S.star?.a, list: STOP, size: 0, crew: 0, chance: 0.26, at: T + 0.5 };   // a run stuffed for nothing
  return null;
}

export function celebratePlay(S, seed, pace) {
  const m = moment(S, pace), { play } = S; if (!m) return;
  const R = rng((seed * 613 + play.n * 7907) >>> 0), roll = R(), pickAt = R(), id0 = play.result.firstDown ? m.who()?.id : null, p0 = m.who()?.p, down = m.first && ['unhappy', 'angry'].includes(p0?.mood);
  if ((down || roll > (m.chance ?? 1)) && !pace.after) return;   // pace.after: tests ask for one by name
  if (play.events.some((e) => e.type === 'injury')) return;   // nobody dances with a man down
  let name = pace.after || m.list[Math.floor(pickAt * m.list.length)];
  S.upIn = {}; [id0, play.events.find((e) => e.type === 'catch' && e.result === 'int')?.def, play.events.find((e) => e.type === 'fumble')?.recoveredBy].forEach((id) => { if (id) S.upIn[id] = 0.85; });   // he bounces right up
  const sat = play.kind === 'sack' ? S.by[play.film?.who.find(([, k]) => k === 'QB')?.[0]] : null, pin = play.film?.acts.find((x) => x.kind === 'tackle');
  if (name === 'selfie') { if (!sat || !pin || pin.how === 'dive' || play.events.some((e) => e.type === 'fumble')) name = 'crab'; else { S.upIn[sat.id] = 4.1; S.upIn[pin.d] = 9; m.at = S.tEnd + 1.25; m.crew = 0; } }   // he doesn't let him up right away
  S.afterPlay = { name, size: m.size };

  const dir0 = -S.dir, go = (s) => {
    const a = m.who(), ready = a && (play.kind === 'fg' || a.side === (m.first ? play.off : play.def));
    if (S.t > m.at + 3 || a?.hurt) return;
    if (name === 'selfie') { selfie(s, a, sat, dir0); return; }
    const tackled = !m.first || play.result.oob || (a?.downAt ?? -9) > S.tEnd - 1 || S.t > S.tEnd + 1.7;   // he keeps fighting until somebody brings him down
    if (!ready || !tackled || a.down || (a.pose === 'kneel' && a.idle !== 'kneel' && S.t - a.poseAt < 0.2)) { s.when(s.t + 0.08, go); return; }   // not over yet, or he's still getting up
    const dir = a.side === play.off ? S.dir : -S.dir, big = m.size === 2;   // the way his team is going (or about to go)
    const mates = s.actors.filter((x) => x !== a && x.side === a.side && !x.down && !x.hurt).sort((x, y) => dist(x.x, x.y, a.x, a.y) - dist(y.x, y.y, a.x, a.y)), pal = mates[0], near = pal && dist(pal.x, pal.y, a.x, a.y) < 7;
    if ((name === 'five' || name === 'chestBump') && !near) name = m.size === 2 ? 'handsUp' : m.size ? 'fdJump' : 'fdPoint';   // nobody close enough
    S.afterPlay.name = name; S.star = { a, at: s.t }; S.hot = { who: a, at: s.t, zoom: ZOOM[m.size] };
    a.x = clamp(a.x, -8, 108);
    for (const x of s.actors) {   // give him room: the other team walks off, nobody stands in front of him
      const foe = x.side !== a.side, r = foe ? 5 : 3.2, d = dist(x.x, x.y, a.x, a.y); if (x === a || x.hurt || d > r || (x === pal && ['five', 'chestBump', 'strap'].includes(name))) continue;
      const g = d < 0.3 ? 0.7 : Math.atan2(x.y - a.y, x.x - a.x), clear = (z) => { if (x.cel || x.hurt) return; if (x.down) { z.when(z.t + 0.3, clear); return; } x.pose = null; x.blockedUntil = 0; x.brain = easeTo(a.x + Math.cos(g) * (r + 0.6), clamp(a.y + Math.sin(g) * r, -26, 26), foe ? 4 : 3.4); }; clear(s);
    }
    const finish = (t) => { S.partyEnd = Math.max(S.partyEnd || 0, t); };
    const alone = (n) => { const len = n in MOVES && MOVES[n].loop === MOVES[n].keys.length - 1 ? lenOf(n) : big ? 2.6 : 1.9; act(s, a, n, dir); finish(s.t + len + 0.1); s.when(s.t + len, (z) => { if (!big) relax(z, a, dir); }); };
    if (name === 'five' || name === 'chestBump') {   // his teammate comes over: they face each other and go together
      const gap = name === 'five' ? 1.25 : 2.6, f = pal.x >= a.x ? 1 : -1, tx = a.x + f * gap; a.brain = B.idle(); pal.pose = null; pal.blockedUntil = 0; finish(s.t + 3);
      pal.brain = easeTo(tx, a.y, pal.max, (me, z) => {
        act(z, a, name === 'five' ? 'five' : 'bump', f); act(z, me, name === 'five' ? 'five' : 'bump', -f); z.when(z.t + (name === 'five' ? 0.42 : 0.46), (y) => { y.hit = { t: y.t, amp: name === 'five' ? 0.6 : 1.6 }; });
        if (name === 'five') { finish(z.t + 2.3); z.when(z.t + 0.7, (y) => { act(y, a, 'fdPoint', dir); relax(y, me, dir); y.when(y.t + 1.42, (q) => relax(q, a, dir)); }); }
        else { finish(z.t + 2.2); if (!big) z.when(z.t + 2.1, (y) => { relax(y, a, dir); relax(y, me, dir); }); }
      });
    } else if (name === 'strap' && near) {   // he buckles up, and a teammate comes over for the high five
      const f = pal.x >= a.x ? 1 : -1, len = lenOf('strap'); act(s, a, 'strap', dir); pal.pose = null; pal.blockedUntil = 0; pal.brain = easeTo(a.x + f * 1.25, a.y, pal.max * 0.75, () => {}); finish(s.t + len + 1.1);
      s.when(s.t + len - 0.1, (z) => { if (a.down || pal.down || dist(a.x, a.y, pal.x, pal.y) > 1.8) { relax(z, a, dir); return; } act(z, a, 'five', f); act(z, pal, 'five', -f); z.when(z.t + 0.42, (y) => { y.hit = { t: y.t, amp: 0.6 }; }); z.when(z.t + 0.95, (y) => { relax(y, a, dir); relax(y, pal, dir); }); });
    } else alone(name);
    mates.filter((x) => x !== pal || !['five', 'chestBump', 'strap'].includes(name)).slice(0, m.crew).forEach((x, i) => {   // and the others come running
      const [dx, dy] = [[-2.6, -1.5], [2.6, -1.7], [-3.4, 1], [3.3, 0.9], [0.3, -2.9], [-1.9, 2.9], [2, 3], [-4.6, -0.4], [4.5, -0.6]][i]; x.pose = null; x.blockedUntil = 0;
      x.brain = easeTo(clamp(a.x + dx, -8, 108), clamp(a.y + dy, -26, 26), x.max * 0.8, (me, z) => act(z, me, m.point && i % 2 === 0 ? 'ourBall' : ['clap', 'fists', 'hype'][(i + play.n) % 3], dir));
    });
  };
  S.when(m.at, go);
}
// Still down there with the quarterback: he holds him a second, sits up next to him and takes a picture. Then he lets him go.
function selfie(s, a, qb, dir) {
  if (!a || !qb || a.hurt || qb.hurt) return; const len = lenOf('selfie'); a.down = false; lerpTo(a, qb.x - dir * 0.75, qb.y - 0.3, 0.4);
  act(s, a, 'selfie', dir); s.star = { a, at: s.t }; s.hot = { who: a, at: s.t, zoom: ZOOM[1] }; s.partyEnd = Math.max(s.partyEnd || 0, s.t + len + 0.3); [0.95, 1.7].forEach((t) => s.when(s.t + t, (z) => { z.flash = z.t; }));
  for (const x of s.actors) if (x !== a && x !== qb && !x.down && !x.hurt && dist(x.x, x.y, qb.x, qb.y) < 3) x.brain = easeTo(x.x + Math.sign(x.x - qb.x || 1) * 2.6, clamp(x.y + Math.sign(x.y - qb.y || 1) * 1.6, -26, 26), 3.4);
  s.when(s.t + len, (z) => relax(z, a, dir));
}
// Back to business: he jogs off toward the huddle.
function relax(s, a, dir) { if (!a.cel || a.down) return; a.cel = null; a.pose = null; a.brain = easeTo(clamp(a.x - dir * 4, -8, 108), a.y * 0.85, 3); }
