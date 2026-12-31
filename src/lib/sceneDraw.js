// Draws the live play onto the broadcast canvas: the line of scrimmage and first-down line before the snap, the kickoff
// tee, shadows, the ball-carrier ring (sceneRing), every player in the right pose and facing (scenePose), the ball
// (sceneBall), the officials (refSprite) and the flag they throw (flagDraw), and the kicking net (kickNet).
import { FH, YD } from './fieldLayout.js';
import { viewOf } from './gameView.js';
import { sprite } from './fieldSprite.js';
import { actSprite } from './actSprite.js';
import { lookAt } from './scenePose.js';
import { drawBall } from './sceneBall.js';
import { drawPop } from './sceneBat.js';
import { drawRing } from './sceneRing.js';
import { hopAt } from './sceneCore.js';
import { refSprite } from './refSprite.js';
import { drawFlag, drawFlagShadow } from './flagDraw.js';
import { flagAt } from './sceneRefs.js';
import { drawNet } from './kickNet.js';
import { uprightsOver, standing } from './goalPost.js';
import { hugs } from './sceneCrowd.js';
import { backToFront, armsAround } from './sceneLayers.js';


// ctx: the screen canvas. S: the live scene (sceneCore). cam: { x, y, zoom, wide } in world pixels. looks: { playerId: sprite look }. side: the benches and coaches (sidelineCast), if there are any.
export function drawScene(ctx, S, cam, looks, side = null) {
  const t = S.t, v = viewOf(ctx.canvas, cam), { px, sp, sx, sy, cw, ch } = v, half = FH / YD / 2, top = sy(-half), bottom = sy(half);   // a player stands a little over 2 yards tall (sp: one of his pixels), so his number reads from up here
  const stripe = (yd) => { const a = sx(yd, -half), b = sx(yd, half), w = px * v.k(-half), w2 = px * v.k(half); if (!v.wide) { ctx.fillRect(a - px, top, 2 * px, bottom - top); return; } ctx.beginPath(); ctx.moveTo(a - w, top); ctx.lineTo(a + w, top); ctx.lineTo(b + w2, bottom); ctx.lineTo(b - w2, bottom); ctx.fill(); };
  side?.draw(ctx, v, S, -1);   // the far sideline, behind everything
  ctx.imageSmoothingEnabled = false;
  if (S.lines && t < (S.tEnd ?? 99) + 1.2) { // broadcast lines: line of scrimmage (blue) and line to gain (yellow), up for the whole play
    ctx.globalAlpha = 0.75; ctx.fillStyle = '#2f7de1'; stripe(S.lines.los);
    const f = S.lines.first; if (f != null && f > 0 && f < 100) { ctx.fillStyle = '#ffd83a'; stripe(f); }
    ctx.globalAlpha = 1;
  }
  drawNet(ctx, S, v);   // the kicking net, behind the posts and everyone
  if (S.hat && t >= S.hat.t) { const u = Math.min(1, (t - S.hat.t) / 0.45), hy = sy(S.hat.y) - Math.round(26 * sp * (1 - u * u)); ctx.fillStyle = '#15161a'; ctx.fillRect(sx(S.hat.x, S.hat.y) - Math.round(3 * sp), hy - Math.round(3 * sp), Math.round(6 * sp), Math.round(3 * sp)); ctx.fillRect(sx(S.hat.x, S.hat.y) + Math.round(2 * sp), hy - Math.round(sp), Math.round(4 * sp), Math.max(1, Math.round(sp))); }   // an official drops his cap where a man stepped out
  if (S.tee && t < S.tee.t1 + 0.6) { ctx.fillStyle = '#ff7a1a'; ctx.fillRect(sx(S.tee.x, S.tee.y) - Math.round(1.5 * sp), sy(S.tee.y) - Math.round(4 * sp), Math.round(3 * sp), Math.round(4 * sp)); }
  const cp = S.callPose, refs = (S.refs || []).map((r) => (cp && r.code === cp.code ? { ...r, x: cp.x, y: cp.y, sp: 0 } : r));   // the close-up moves the referee clear of the pile
  const list = backToFront(S, S.actors.concat(refs)), holder = S.ball.holder;   // players and officials, back to front (sceneLayers)
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (const a of list) if (!a.perch) ctx.fillRect(sx(a.x, a.y) - (a.down ? 13 : 7) * px, sy(a.y) - 1.5 * px, (a.down ? 26 : 14) * px, 3 * px);
  const tag = drawRing(ctx, S, v, looks);   // the ring around whoever has the ball (its name goes on top, below)
  const loose = !holder && !S.ball.flight && S.ball.h < 0.9 ? S.ball.y : null; let ballDone = false;   // a ball on the grass can be behind somebody's legs
  const place = (img, a, up = 0, over = 0) => { const q = sp * v.k(a.y) * img.res, X = Math.round(sx(a.x, a.y) - img.footX * q + over * sp), Y = Math.round(sy(a.y) - img.footY * q - hopAt(a, t) * YD * px - up * sp); ctx.imageSmoothingEnabled = q < 1.3; ctx.drawImage(img, X, Y, Math.round(img.width * q), Math.round(img.height * q)); return [X, Y, q]; };   // off the ground when he jumps. Near life size, plain pixel copying would drop lines out of him as the camera moves
  const posts = standing(ctx, v); let pn = 0;   // goal posts and pylons, each drawn when its turn comes from back to front
  for (const a of list) {
    while (pn < posts.length && posts[pn].depth <= a.depth) posts[pn++].draw();
    if (loose != null && !ballDone && a.depth > loose) { ballDone = true; ctx.imageSmoothingEnabled = false; drawBall(ctx, S, v); }
    let img, up = 0, over = 0, flip = false;
    if (a.code) img = refSprite(a, t, cp?.code === a.code ? cp : null);   // an official
    else { const look = looks[a.id]; if (!look) continue; const L = lookAt(a, t, S, holder); a.ballIn = holder === a && !L.act; img = L.act ? actSprite(look, L.act, L.face) : sprite(look, L.pose, L.frame, L.face, L.from, { ball: a.ballIn }); a.drawn = L; up = L.lift || 0; over = L.x || 0; flip = !!L.flip; }
    const [X, Y, q] = place(img, a, up, over);
    a.handAt = [X + img.hand[0] * q, Y + img.hand[1] * q];   // where his hands are on screen, so a carried (or caught) ball sits in them
    a.hand2At = [X + img.hand2[0] * q, Y + img.hand2[1] * q];
    if (a.hugged) hugs((x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(sx(a.x, a.y) + x * sp), Math.round(sy(a.y) - hopAt(a, t) * YD * px + y * sp), Math.round(w * sp), Math.round(h * sp)); }, t, 1);
    if (flip) [a.handAt, a.hand2At] = [a.hand2At, a.handAt];   // a mirrored pose: the ball stays in the same hand
    if (holder === a) { ballDone = true; if (!a.ballIn) { ctx.imageSmoothingEnabled = false; drawBall(ctx, S, v); } }
    for (const d of armsAround(S, a)) { const L = d.drawn; if (L && !L.act && looks[d.id]) place(sprite(looks[d.id], L.pose, L.frame, L.face, L.from, { arm: true }), d, L.lift || 0, L.x || 0); }   // the arm he has around him
  }
  while (pn < posts.length) posts[pn++].draw();
  ctx.imageSmoothingEnabled = false; if (!ballDone) drawBall(ctx, S, v); drawPop(ctx, S, v); uprightsOver(ctx, S, v); side?.draw(ctx, v, S, 1);   // and the near one, in front of them
  tag?.();
  const fl = flagAt(S);
  if (fl) { if (!fl.landed) drawFlagShadow(ctx, sx(fl.x, fl.y), sy(fl.y), sp, fl.h); drawFlag(ctx, sx(fl.x, fl.y), sy(fl.y) - fl.h * YD * px, sp, fl); }   // thrown by the official, floating down to the spot
  const fa = S.flash == null ? 1 : (t - S.flash) / 0.28;   // the team photo's camera flash
  if (fa >= 0 && fa < 1) { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - fa)})`; ctx.fillRect(0, 0, cw, ch); }
}
