// Touchdown celebrations with the crowd. The home team: the Lambeau leap, up onto the wall wherever he's closest to it, with the guys bouncing around underneath him. The visitors: he bounces the ball off the wall in front of everybody and struts along it, on his own or with some of the guys. Any of them can happen behind the goal post or on
// either side of the end zone. What the fans right there do: fanLife (S.fanSpot). celebrations.js decides who does which.
import { B, clamp } from './sceneCore.js';

const WALL = { end: 17.3, far: -36.6, near: 34.9 };   // yards: how far behind the goal line, and how far from the middle
export const CROWD_HOME = ['leap'], CROWD_AWAY = ['taunt', 'tauntCrew'];
const LEAP_ACTS = ['wallCheer', 'wallTD', 'wallFlex', 'wallPoint'];   // on the wall: each has a side, front and back version (S, F, B)
export const isCrowd = (name) => CROWD_HOME.includes(name) || CROWD_AWAY.includes(name);

// Which part of the wall: the closest one to where he scored, so nobody has to run across the whole end zone to get there.
function zone(c, plane, dir) { const back = WALL.end - (c.x - plane) * dir, out = (c.y > 0 ? WALL.near : -WALL.far) - Math.abs(c.y); return back <= out + 2 ? 'end' : c.y > 0 ? 'near' : 'far'; }
const loud = (s, spot, amp) => { s.fanSpot = { ...spot, at: s.t }; if (amp) s.hit = { t: s.t, amp }; };

// h: { act, easeTo, mates (soonest first), plane, dir, name }.
export function crowdTD(S, c, h) {
  const { act, easeTo, mates, plane, dir, name } = h, away = CROWD_AWAY.includes(name), z = S.forceZone || zone(c, plane, dir), end = z === 'end', side = z === 'far' ? -1 : 1, sgn = c.y > -7 ? 1 : -1;
  const at = (deep, y) => [plane + dir * deep, y], spotY = end ? sgn * clamp(Math.abs(c.y), sgn > 0 ? 7 : 15, 18) : WALL[z], spotX = clamp((c.x - plane) * dir, 2.6, 7.6);
  const foot = end ? at(WALL.end - 1.5, spotY) : at(spotX, WALL[z] - side * 1.5), wall = end ? at(WALL.end + 0.55, spotY) : at(spotX, WALL[z] + (side < 0 ? -0.5 : 1.55)), fans = end ? { x: at(WALL.end + 3.2, 0)[0], lat: spotY, r: 4.6 } : { x: wall[0], lat: WALL[z], up: side < 0 ? 2.4 : -2, r: 4.8 };
  c.free = true; S.party.track = c; const look = (x, y, k) => { Object.assign(S.party, { x, y, k }); }, face = end ? dir : wall[0] >= c.x ? 1 : -1;
  const join = (n, spots, moves, late = 0) => mates.slice(0, n).forEach((a, i) => { S.when(S.t + 0.15 + (i % 3) * 0.14 + late, () => { if (a.down || a.hurt) return; a.pose = null; a.blockedUntil = 0; a.free = true; a.oobOK = true; a.brain = easeTo(spots[i][0], spots[i][1], a.max * 0.92, (me, s) => act(s, me, typeof moves === 'function' ? moves(i) : moves[i % moves.length], dir)); }); });
  const by = (k, off) => (end ? [foot[0] - dir * k, foot[1] + off] : [foot[0] + off, foot[1] - side * k]);   // k yards in front of the wall, off yards along it

  if (name === 'leap') {   // the Lambeau leap, at the closest stretch of wall
    look(...(end ? [foot[0] - dir * 1.5, foot[1]] : [foot[0], foot[1] - side * 2.5]), 0.06); if (S.ball.holder === c && S.rand() < 0.5) S.when(S.t + 0.3, (s) => s.ball.holder === c && s.loose(dir, 1, 3));
    const view = end ? 'S' : z === 'far' ? 'F' : 'B', acts = [...LEAP_ACTS].sort(() => S.rand() - 0.5), hold = 1.45;   // what he does up there, a different order every time
    c.brain = easeTo(foot[0], foot[1], c.max * 1.06, (a, s) => {   // up he goes
      act(s, a, 'leapUp', face); const t0 = s.t + 0.1, [x0, y0] = [a.x, a.y], hop = 0.44, high = z === 'far' ? 1.75 : end ? 0.55 : 0.2; loud(s, { ...fans, act: 'reach' });
      a.brain = (me, dt, q) => { const u = clamp((q.t - t0) / hop, 0, 1); me.x = x0 + (wall[0] - x0) * u; me.y = y0 + (wall[1] - y0) * u; me.perch = high * u + 1.1 * 4 * u * (1 - u); };
      s.when(t0 + hop, (q) => { a.brain = B.idle(); a.perch = high; S.party.z = 1.5; S.party.track = null; look(wall[0] - (end ? dir * 1.9 : 0), wall[1] - (end ? 0 : side * 1.5), 0.07); loud(q, { ...fans, act: 'grab' }, 2.4); S.partyEnd = q.t + hold * 3 - 0.25;
        acts.slice(0, 3).forEach((m, k) => q.when(q.t + k * hold, (w) => act(w, a, `${m}${view}`, end ? -dir : 1))); });
    });
    join(6, [by(1.7, -1.9), by(1.6, 2), by(2.9, 0.1), by(3, -3.4), by(2.9, 3.5), by(4.3, -1.6)], ['hopUp', 'hopFists', 'hopUp', 'hopTD', 'hopFists', 'hopUp'], -0.1); S.partyEnd = S.t + 9; return;
  }
  // the visitors: off the wall, and then all the way down it toward their own sideline
  const crew = name === 'tauntCrew', stand = end ? at(WALL.end - 4.6, clamp(spotY, 3.6, 6)) : at(clamp(spotX, 1.5, 3.5), WALL[z] - side * 4.6), hit = end ? [plane + dir * (WALL.end - 0.3), stand[1]] : [stand[0], WALL[z] - side * 0.3], go = end ? [0, 1] : [dir, 0]; look(stand[0], stand[1], 0.06);
  const last = ['hearYou', 'shush', 'thumbsDown', 'jawWave'][(S.gameSeed + S.play.n) % 4] || 'hearYou';   // how he finishes it
  c.brain = easeTo(stand[0], stand[1], c.max, (a, s) => {
    act(s, a, 'chuck', end ? dir : 1); a.cel.t0 -= 0.3;
    s.when(s.t + 0.22, (q) => q.throwBall(hit[0], hit[1], 1, 0.2, 0, (w) => { w.hit = { t: w.t, amp: 1.6 }; const v = end ? [-dir * 5.5, (S.rand() - 0.5) * 3] : [(S.rand() - 0.5) * 3, -side * 5.5]; w.loose(v[0], v[1], 4.5); loud(w, { ...fans, x: end ? fans.x : hit[0], lat: end ? stand[1] : WALL[z], r: 9, act: 'boo' }); }));
    s.when(s.t + 0.75, (q) => { const t0 = q.t, far = crew ? 9 : 11, x0 = a.x, y0 = a.y; act(q, a, 'jawNod', 1); let k = 0; a.brain = (me, dt, w) => { k = Math.min(far, k + dt * Math.min(3.4, (w.t - t0) * 7)); me.x = x0 + go[0] * k; me.y = y0 + go[1] * k; look(me.x + (end ? dir * 1.2 : 0), me.y + (end ? 0 : side * 1.2), 0.07); if (S.fanSpot) { S.fanSpot.lat = end ? me.y : S.fanSpot.lat; if (!end) S.fanSpot.x = me.x; } if (k >= far && me.cel.name === 'jawNod') act(w, me, last, 1); }; S.partyEnd = q.t + (crew ? 4.9 : 5.2); S.party.z = 1.2; });
  });
  const n = crew ? 4 : 0, order = ['hearYou', 'shush', 'thumbsDown', 'hearYou', 'jawWave']; S.partyEnd = S.t + 10;
  mates.slice(0, n).forEach((a, i) => S.when(S.t + 0.5 + i * 0.22, () => {   // the guys come strutting down behind him, each doing his own thing, and pull up one after another
    if (a.down || a.hurt) return; a.pose = null; a.blockedUntil = 0; a.free = true; const off = (i % 2) * 1.3, lane = 3.2 - i * 3.1, sx = stand[0] + (end ? -dir * off : 0) + go[0] * lane, sy = stand[1] - (end ? 0 : side * off) + go[1] * lane;   // each has his own stretch of wall, so nobody's on top of anybody
    a.brain = easeTo(sx, sy, a.max * 0.95, (me, s) => { act(s, me, i % 2 ? 'jawWave' : 'jawPoint', 1); const far = 3.2; let k = 0; me.brain = (q, dt, w) => { if (k >= far) return; k += dt * 3; q.x = sx + go[0] * k; q.y = sy + go[1] * k; if (k >= far) { act(w, q, order[(i + S.play.n) % order.length], 1); w.when(w.t + 1.5, (z) => q.cel && act(z, q, order[(i + S.play.n + 2) % order.length], 1)); } }; });
  }));
  mates.slice(n, n + 3).forEach((a, i) => S.when(S.t + 0.3 + i * 0.2, () => { if (!a.down) { a.pose = null; a.brain = easeTo(stand[0] - dir * (6 + i), clamp(stand[1] + (i - 1) * 3, -22, 22), a.max * 0.6, (me, s) => act(s, me, ['clap', 'fists', 'hype'][i], dir)); } }));
}
