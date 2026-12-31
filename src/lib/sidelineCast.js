// Both sidelines: everybody who isn't in the game right now, and the two head coaches. The home team is on the far side, the visitors on ours. The unit that's off the field is on its own
// bench with its backups on the one next to it, everybody's sitting, and they get up when something great happens for them. Drawn by sceneDraw: the far side behind the
// play, the near side in front of it. The coaches' feet and hands: coachFeet.
import { sprite } from './fieldSprite.js';
import { brush, YD } from './fieldLayout.js';
import { BENCHES, BENCH_LONG, SEATS, FAR_BENCH, NEAR_BENCH, EDGE } from './benchPlan.js';
import { BENCH } from './benchPoses.js';
import { bench } from './stadiumFloor.js';
import { GESTURES, newCoach, stepCoach, stressOf } from './coachFeet.js';
import { coachFigure, coachShot } from './coachFigure.js';
import { drawPress } from './pressRow.js';

const DEF = new Set(['DE', 'DT', 'DL', 'LB', 'CB', 'SS']), hash = (n) => ((Math.imul(n + 77, 0x5bd1e995) >>> 0) % 1000) / 1000;

// Everybody's own spot for the whole game: { id, x, lat, sit, h (his own number, for timing) }.
function spots(lineup, z, seed) {
  const starters = (list) => list.map((s) => s.player).filter(Boolean), off = starters(lineup.offense), def = starters(lineup.defense), rest = lineup.bench || [], groups = { off, def, off2: rest.filter((p) => !DEF.has(p.pos)), def2: rest.filter((p) => DEF.has(p.pos)) }, out = [];
  BENCHES.forEach(({ key, at }, b) => {
    const list = groups[key], stand = Math.max(list.length - SEATS, key.endsWith('2') && list.length > 6 && hash(b * 97 + seed) < 0.55 ? 1 : 0), step = Math.min(1.15, (BENCH_LONG - 0.9) / Math.max(1, list.length - stand));   // everybody sits. Now and then one of the backups is up watching
    list.forEach((p, i) => {
      const h = hash(i * 31 + b * 211 + seed), up = i < stand, x = up ? at + (i - (stand - 1) / 2) * 2.3 + (h - 0.5) * 1.2 : at + ((i - stand) - (list.length - stand - 1) / 2) * step;
      out.push({ id: p.id, x: x + (up ? 0 : (h - 0.5) * 0.25), lat: up ? z * (EDGE + 2.1 + h * 1.3) : z < 0 ? FAR_BENCH + 0.05 : NEAR_BENCH - 0.05, sit: !up, h, face: h < 0.5 ? -1 : 1 });
    });
  });
  return out.sort((a, b) => a.lat - b.lat || a.x - b.x);
}

// coaches: { home: { looks, key }, away }. teams, wood: for the visitors' benches, which are drawn over the men sitting on them.
export function makeSidelines({ lineups, coaches = {}, teams, wood = false, seed = 1 }) {
  const men = { home: spots(lineups.home, -1, seed), away: spots(lineups.away, 1, seed + 9) }, boss = Object.fromEntries(['home', 'away'].map((s, i) => [s, coaches[s] ? { ...newCoach(seed * 31 + i * 7 + 3), fig: coachFigure(coaches[s].looks, coaches[s].key), side: s } : null]));
  let last = null, on = { n: null, ids: new Set() }, looks = {}, take = null, sheet = null;
  const nearBench = () => { if (sheet) return sheet; const c = document.createElement('canvas'); c.width = Math.round(BENCH_LONG * YD); c.height = 20; bench(brush(c.getContext('2d')), 0, 16, c.width, teams.away, false, false); return (sheet = c); };
  const put = (ctx, v, img, x, lat, up = 0) => { const q = v.sp * v.k(lat) * (img.res || 1), X = Math.round(v.sx(x, lat) - img.footX * q), Y = Math.round(v.sy(lat) - img.footY * q - up * v.px); ctx.imageSmoothingEnabled = q < 1.3; ctx.drawImage(img, X, Y, Math.round(img.width * q), Math.round(img.height * q)); return [X, Y, q]; };
  const seen = (v, x, lat) => { const X = v.sx(x, lat), Y = v.sy(lat); return X > -30 * v.px && X < v.cw + 30 * v.px && Y > -4 * v.px && Y < v.ch + 40 * v.px; };
  const shadow = (ctx, v, x, lat, w) => { ctx.fillStyle = 'rgba(0,0,0,0.26)'; ctx.fillRect(v.sx(x, lat) - w * v.px, v.sy(lat) - 1.5 * v.px, w * 2 * v.px, 3 * v.px); };

  function player(ctx, v, m, side, t) {   // one man on the sideline
    const look = looks[m.id]; if (!look || on.ids.has(m.id) || !seen(v, m.x, m.lat)) return;
    const f = (side === 'home' ? 1 : -1) * (take?.feel || 0), s = take?.since ?? 99, joy = f > 0.25 && s > m.h * 0.5 && s < 1.5 + f * 4 - m.h, hurt = f < -0.45 && s < 4, beat = Math.floor(t * 1.1 + m.h * 60) % 12;
    let pose = 'stand', frame = 0, up = 0, sit = m.sit;
    if (joy && (f > 0.7 || !sit)) { sit = false; const k = Math.floor(t * 5 + m.h * 9); if (m.h < 0.65 && f > 0.7) { pose = 'cheer'; frame = k % 2; up = Math.max(0, Math.sin(t * 9 + m.h * 7)) * 4; } else { pose = 'sideclap'; frame = k % 2; } }
    else if (sit) { pose = 'bench'; frame = hurt && m.h < 0.6 ? BENCH.down : joy ? BENCH.clapA + (Math.floor(t * 6 + m.h * 5) % 2) : beat === 3 ? BENCH.drink : beat < 6 ? (m.h < 0.6 ? BENCH.knees : BENCH.up) : m.h < 0.35 ? BENCH.up : BENCH.knees; }
    else pose = m.h < 0.3 ? 'sidefold' : m.h < 0.55 ? 'sidehips' : beat < 4 ? 'sidelean' : 'stand';
    shadow(ctx, v, m.x, m.lat, 7); put(ctx, v, sprite(look, pose, frame, m.face), m.x, m.lat, up);
  }
  function coach(ctx, v, c, z) {
    const lat = z * c.d; if (!seen(v, c.x, lat)) return; shadow(ctx, v, c.x, lat, 7);
    const sp = Math.abs(c.v), jog = sp > 3.4; if (sp > 0.5) { put(ctx, v, coachShot(c.fig, 'side', jog ? 'refjog' : 'refwalk', Math.floor(c.go * (jog ? 2.1 : 2.6)) % 4, c.dir), c.x, lat); return; }
    const arms = (GESTURES[c.ges] || GESTURES.stand)(c.clock - c.at, c.dir), [X, Y, q] = put(ctx, v, coachShot(c.fig, z < 0 ? 'front' : 'back', arms), c.x, lat);
    if (c.ges === 'sheet' && z < 0) { ctx.fillStyle = '#16171a'; ctx.fillRect(Math.round(X + 19 * q), Math.round(Y + 19 * q), Math.round(12 * q), Math.round(9 * q)); ctx.fillStyle = '#f4f1e6'; ctx.fillRect(Math.round(X + 20 * q), Math.round(Y + 20 * q), Math.round(10 * q), Math.round(7 * q)); ctx.fillStyle = '#d0493c'; ctx.fillRect(Math.round(X + 21 * q), Math.round(Y + 21 * q), Math.round(8 * q), Math.max(1, Math.round(q))); ctx.fillStyle = '#5f86c9'; ctx.fillRect(Math.round(X + 21 * q), Math.round(Y + 24 * q), Math.round(8 * q), Math.max(1, Math.round(q))); }   // the play sheet, up in front of his mouth
  }
  return {
    set(next) { looks = next.looks || looks; take = next.take ?? take; },   // take: how the last play went (crowdTake)
    coaches: boss,
    draw(ctx, v, S, z) {
      const side = z < 0 ? 'home' : 'away', t = performance.now() / 1000;
      if (on.S !== S.play) on = { S: S.play, n: S.play?.n, ids: new Set(S.actors.map((a) => a.id)) };
      if (z < 0) {   // once a picture: the coaches live in the play's own time, so pausing stops them too
        const dt = last == null || S.t < last || S.t - last > 0.4 ? 0 : S.t - last, b = S.play?.before; last = S.t;
        for (const c of Object.values(boss)) if (c) stepCoach(c, dt, { n: S.play?.n, t: S.t, T0: S.T0, tEnd: S.tEnd ?? 99, los: S.los ?? S.ball.x, ball: S.ball.x, dir: S.dir || 1, mine: S.play?.off === c.side ? 'off' : 'def', down: b?.down, feel: (c.side === 'home' ? 1 : -1) * (take?.feel || 0), since: take?.since ?? 99, stress: stressOf(b, c.side) });
      }
      drawPress(ctx, v, { put, seen, shadow }, z > 0, t, Math.abs(take?.feel || 0) > 0.8 ? take.since : null);
      const c = boss[side], list = men[side]; if (z > 0 && c) coach(ctx, v, c, z);
      for (const m of list) player(ctx, v, m, side, t);
      if (z < 0 && c) coach(ctx, v, c, z); if (z > 0) { const img = nearBench(); for (const b of BENCHES) { const k = v.px * v.k(NEAR_BENCH); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(v.sx(b.at - BENCH_LONG / 2, NEAR_BENCH)), Math.round(v.sy(NEAR_BENCH) - 16 * v.px), Math.round(img.width * k), Math.round(20 * v.px)); } }
    },
  };
}
