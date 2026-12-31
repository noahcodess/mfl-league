// Touchdown celebrations with the crowd. The home team: he jumps up into the stands and the fans grab hold of him, or he chucks the ball as far as he can (badly) and a fan goes up and gets
// it. The visitors: he bounces the ball off the wall in front of everybody and struts along it, on his own or with some of the guys. Any of them can happen behind the goal post or on
// either side of the end zone. What the fans right there do: fanLife (S.fanSpot). celebrations.js decides who does which.
import { B, clamp } from './sceneCore.js';

const WALL = { end: 17.3, far: -36.6, near: 34.9 };   // yards: how far behind the goal line, and how far from the middle
export const CROWD_HOME = ['leap', 'chuck'], CROWD_AWAY = ['taunt', 'tauntCrew'];
export const isCrowd = (name) => CROWD_HOME.includes(name) || CROWD_AWAY.includes(name);

// Which part of the stands: whichever is close to where he scored most of the time.
function zone(S, c, away) { const u = S.rand(), wide = Math.abs(c.y); return u < (wide > 13 ? 0.25 : wide > 5 ? 0.5 : away ? 0.75 : 0.65) ? 'end' : wide > 5 ? (c.y > 0 ? 'near' : 'far') : u < 0.88 ? 'far' : 'near'; }
const loud = (s, spot, amp) => { s.fanSpot = { ...spot, at: s.t }; if (amp) s.hit = { t: s.t, amp }; };

// h: { act, easeTo, mates (soonest first), plane, dir, name }.
export function crowdTD(S, c, h) {
  const { act, easeTo, mates, plane, dir, name } = h, away = CROWD_AWAY.includes(name), z = S.forceZone || zone(S, c, away), end = z === 'end', side = z === 'far' ? -1 : 1, sgn = c.y > 0 ? 1 : -1;
  const at = (deep, y) => [plane + dir * deep, y], spotY = end ? sgn * clamp(Math.abs(c.y), 5, 13.5) : WALL[z], spotX = clamp((c.x - plane) * dir, 2.6, 7.6);
  const foot = end ? at(WALL.end - 1.5, spotY) : at(spotX, WALL[z] - side * 1.5), wall = end ? at(WALL.end + 0.55, spotY) : at(spotX, WALL[z] + side * 0.5), fans = end ? { x: at(WALL.end + 3.2, 0)[0], lat: spotY, r: 4.6 } : { x: wall[0], lat: WALL[z], up: side < 0 ? 2.4 : -2, r: 4.8 };
  c.free = true; S.party.track = c; const look = (x, y, k) => { Object.assign(S.party, { x, y, k }); }, face = end ? dir : wall[0] >= c.x ? 1 : -1;
  const join = (n, spots, moves, late = 0) => mates.slice(0, n).forEach((a, i) => { S.when(S.t + 0.15 + (i % 3) * 0.14 + late, () => { if (a.down || a.hurt) return; a.pose = null; a.blockedUntil = 0; a.free = true; a.oobOK = true; a.brain = easeTo(spots[i][0], spots[i][1], a.max * 0.92, (me, s) => act(s, me, typeof moves === 'function' ? moves(i) : moves[i % moves.length], dir)); }); });
  const by = (k, off) => (end ? [foot[0] - dir * k, foot[1] + off] : [foot[0] + off, foot[1] - side * k]);   // k yards in front of the wall, off yards along it

  if (name === 'leap') {
    look(...(end ? [foot[0] - dir * 1.5, foot[1]] : [foot[0], foot[1] - side * 2.5]), 0.06); if (S.ball.holder === c && S.rand() < 0.5) S.when(S.t + 0.4, (s) => s.ball.holder === c && s.loose(dir, 1, 3));
    c.brain = easeTo(foot[0], foot[1], c.max, (a, s) => {   // up he goes
      act(s, a, 'leapUp', face); const t0 = s.t + 0.1, [x0, y0] = [a.x, a.y], hop = 0.44, high = z === 'far' ? 1.75 : end ? 0.55 : 0.2; loud(s, { ...fans, act: 'reach' });
      a.brain = (me, dt, q) => { const u = clamp((q.t - t0) / hop, 0, 1); me.x = x0 + (wall[0] - x0) * u; me.y = y0 + (wall[1] - y0) * u; me.perch = high * u + 1.1 * 4 * u * (1 - u); };
      s.when(t0 + hop, (q) => { a.brain = B.idle(); a.perch = high; act(q, a, end ? 'wallSide' : z === 'far' ? 'wallFront' : 'wallBack', end ? -dir : 1); a.hugged = q.t; S.party.z = 1.55; S.party.track = null; look(wall[0] - (end ? dir * 1.6 : 0), wall[1] - (end ? 0 : side * 1.2), 0.07); loud(q, { ...fans, act: 'grab' }, 2.4); S.partyEnd = q.t + 3.6; });
    });
    join(5, [by(1.6, -1.7), by(1.5, 1.8), by(2.9, 0.2), by(2.8, -3), by(2.7, 3.1)], ['hype', 'fists', 'clap', 'hype', 'pointUp'], 0.1); S.partyEnd = S.t + 10; return;
  }
  if (name === 'chuck') {
    const spot = at(clamp((c.x - plane) * dir + 2, 5, 7), clamp(c.y * 0.8, -11, 11)), target = end ? { x: at(WALL.end + 4.4, 0)[0], y: spot[1] * 0.9, h: 1.6 } : { x: spot[0] + (S.rand() - 0.5) * 5, y: WALL[z], h: side < 0 ? 4 : -2.2 }; look(spot[0], spot[1], 0.06);
    const crowd = { x: target.x, lat: target.y, up: end ? 0 : target.h - (side < 0 ? 1.4 : 0.6), r: 5.4 }, line = [[-3.4, -2.6], [-3.1, 2.7], [-5.6, -0.6], [-5.8, -3.6], [-5.7, 2.9]].map(([dx, dy]) => [spot[0] + dir * dx, clamp(spot[1] + dy, -22, 22)]);
    c.brain = easeTo(spot[0], spot[1], c.max, (a, s) => {
      act(s, a, 'chuck', end ? dir : target.x >= a.x ? 1 : -1);
      s.when(s.t + 0.52, (q) => {
        const air = 1.35 + S.rand() * 0.2; q.throwBall(target.x, target.y, target.h, air, 4.2, (w) => { const b = w.ball; b.flight = null; b.caught = { x: target.x, y: target.y, h: target.h, t: w.t }; loud(w, { ...crowd, act: 'grab' }, 3.4); w.roar = w.t; w.when(w.t + 0.45, (e) => { e.hit = { t: e.t, amp: 2 }; }); }, { wobble: true });
        q.when(q.t + 0.35, () => { S.party.track = null; }); q.when(q.t + 0.35, () => { S.party.z = 2.2; look(target.x - (end ? dir * 1 : 0), end ? target.y : side < 0 ? target.y - 4.5 : target.y + 1.5, 0.05); });   // in on the seats it's coming down in
        q.when(q.t + air - 0.42, (w) => loud(w, { ...crowd, act: 'reach' }));   // everybody around there goes up for it
        q.when(q.t + air + 1.25, () => { S.party.z = 1.25; look(spot[0] - dir * 2.4, spot[1], 0.036); });   // and back over to the guys
        S.partyEnd = q.t + air + 4.6;
      });
    });
    join(5, line, () => 'pointUp'); S.partyEnd = S.t + 11;
    const tap = (s) => { if (!s.ball.caught) { if (s.t < S.partyEnd) s.when(s.t + 0.1, tap); return; } [c, ...mates.slice(0, 5)].forEach((a, i) => s.when(s.t + 0.25 + i * 0.13, (q) => { if (!a.cel) return; act(q, a, i % 3 === 1 ? 'domePoint' : i % 3 === 2 ? 'clap' : 'dome', dir); q.when(q.t + 1.6, (w) => act(w, a, i % 3 === 2 ? 'domePoint' : i % 2 ? 'clap' : 'domePoint', dir)); })); }; S.when(S.t + 1, tap);   // right on your head
    return;
  }
  // the visitors: off the wall, and then all the way down it toward their own sideline
  const crew = name === 'tauntCrew', stand = end ? at(WALL.end - 4.6, clamp(spotY, 3.6, 6)) : at(clamp(spotX, 1.5, 3.5), WALL[z] - side * 4.6), hit = end ? [plane + dir * (WALL.end - 0.3), stand[1]] : [stand[0], WALL[z] - side * 0.3], go = end ? [0, 1] : [dir, 0]; look(stand[0], stand[1], 0.06);
  c.brain = easeTo(stand[0], stand[1], c.max, (a, s) => {
    act(s, a, 'chuck', end ? dir : 1); a.cel.t0 -= 0.3;
    s.when(s.t + 0.22, (q) => q.throwBall(hit[0], hit[1], 1, 0.2, 0, (w) => { w.hit = { t: w.t, amp: 1.6 }; const v = end ? [-dir * 5.5, (S.rand() - 0.5) * 3] : [(S.rand() - 0.5) * 3, -side * 5.5]; w.loose(v[0], v[1], 4.5); loud(w, { ...fans, x: end ? fans.x : hit[0], lat: end ? stand[1] : WALL[z], r: 9, act: 'boo' }); }));
    s.when(s.t + 0.75, (q) => { const t0 = q.t, far = crew ? 9 : 11, x0 = a.x, y0 = a.y; act(q, a, 'jawNod', 1); let k = 0; a.brain = (me, dt, w) => { k = Math.min(far, k + dt * Math.min(3.4, (w.t - t0) * 7)); me.x = x0 + go[0] * k; me.y = y0 + go[1] * k; look(me.x + (end ? dir * 1.2 : 0), me.y + (end ? 0 : side * 1.2), 0.07); if (S.fanSpot) { S.fanSpot.lat = end ? me.y : S.fanSpot.lat; if (!end) S.fanSpot.x = me.x; } if (k >= far && me.cel.name === 'jawNod') act(w, me, crew ? 'thumbsDown' : 'jawWave', 1); }; S.partyEnd = q.t + 4.4; S.party.z = 1.2; });
  });
  const n = crew ? 4 : 0, order = ['thumbsDown', 'hearYou', 'shush', 'thumbsDown', 'hearYou']; S.partyEnd = S.t + 10;
  mates.slice(0, n).forEach((a, i) => S.when(S.t + 0.5 + i * 0.22, () => {   // the guys come strutting down behind him, each doing his own thing, and pull up one after another
    if (a.down || a.hurt) return; a.pose = null; a.blockedUntil = 0; a.free = true; const off = (i % 2) * 1.3, sx = stand[0] + (end ? -dir * off : 0) - go[0] * 1.8, sy = stand[1] - (end ? 0 : side * off) - go[1] * 1.8;
    a.brain = easeTo(sx, sy, a.max * 0.95, (me, s) => { act(s, me, i % 2 ? 'jawWave' : 'jawPoint', 1); const far = 8 - i * 2.3; let k = 0; me.brain = (q, dt, w) => { if (k >= far) return; k += dt * 3; q.x = sx + go[0] * k; q.y = sy + go[1] * k; if (k >= far) act(w, q, order[(i + S.play.n) % order.length], 1); }; });
  }));
  mates.slice(n, n + 3).forEach((a, i) => S.when(S.t + 0.3 + i * 0.2, () => { if (!a.down) { a.pose = null; a.brain = easeTo(stand[0] - dir * (6 + i), clamp(stand[1] + (i - 1) * 3, -22, 22), a.max * 0.6, (me, s) => act(s, me, ['clap', 'fists', 'hype'][i], dir)); } }));
}
// The arms coming over his shoulders and patting his helmet while he's up there. r(x, y, w, h, color): sprite pixels from his feet. behind: the fans are in back of him.
export function hugs(r, t, seed) { const SK = ['#e2b58e', '#9a6a44', '#f3d2b0', '#6f4a2f', '#c48a5f']; for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, w = Math.sin(t * (7 + i) + i * 2 + seed), y = -15 - (i * 5) % 13 + w * 2, l = 9 + (i % 3) * 2; r(s > 0 ? 4 + w : -4 - l - w, y, l, 3, SK[(i + seed) % 5]); r(s > 0 ? 2 + w : -5 - w, y - 1, 3, 5, SK[(i + seed) % 5]); } }
