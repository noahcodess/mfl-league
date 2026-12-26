// Draws the live play onto the broadcast canvas: the line of scrimmage and first-down line before the snap, the kickoff
// tee, shadows, the ball-carrier ring (sceneRing), every player in the right pose and facing (scenePose), the ball
// (sceneBall), the officials (refSprite) and the flag they throw (flagDraw), and the kicking net (kickNet).
import { FY0, FY1, YD, MID_Y, yardX } from './fieldLayout.js';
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
import { uprightsOver } from './goalPost.js';
import { backToFront, armsAround } from './sceneLayers.js';

export const SPRITE_PX = 0.55; // world pixels per sprite pixel: a player stands a little over 2 yards tall, so his number reads from the broadcast camera

// ctx: the screen canvas. S: the live scene (sceneCore). cam: { x, y, zoom } in world pixels. looks: { playerId: sprite look }.
export function drawScene(ctx, S, cam, looks) {
  const t = S.t, px = (cam.zoom * ctx.canvas.width) / 640, sp = px * SPRITE_PX, cw = ctx.canvas.width, ch = ctx.canvas.height;
  const sx = (yd) => Math.round((yardX(yd) - cam.x) * px + cw / 2), sy = (lat) => Math.round((MID_Y + lat * YD - cam.y) * px + ch / 2);
  const top = Math.round((FY0 - cam.y) * px + ch / 2), bottom = Math.round((FY1 - cam.y) * px + ch / 2);
  ctx.imageSmoothingEnabled = false;
  if (S.lines && t < (S.tEnd ?? 99) + 1.2) { // broadcast lines: line of scrimmage (blue) and line to gain (yellow), up for the whole play
    ctx.globalAlpha = 0.75; ctx.fillStyle = '#2f7de1'; ctx.fillRect(sx(S.lines.los) - px, top, 2 * px, bottom - top);
    const f = S.lines.first; if (f != null && f > 0 && f < 100) { ctx.fillStyle = '#ffd83a'; ctx.fillRect(sx(f) - px, top, 2 * px, bottom - top); }
    ctx.globalAlpha = 1;
  }
  drawNet(ctx, S, cam, px, sp); uprightsOver(ctx, S, cam, px, true);   // the kicking net, behind the posts and everyone
  if (S.hat && t >= S.hat.t) { const u = Math.min(1, (t - S.hat.t) / 0.45), hy = sy(S.hat.y) - Math.round(26 * sp * (1 - u * u)); ctx.fillStyle = '#15161a'; ctx.fillRect(sx(S.hat.x) - Math.round(3 * sp), hy - Math.round(3 * sp), Math.round(6 * sp), Math.round(3 * sp)); ctx.fillRect(sx(S.hat.x) + Math.round(2 * sp), hy - Math.round(sp), Math.round(4 * sp), Math.max(1, Math.round(sp))); }   // an official drops his cap where a man stepped out
  if (S.tee && t < S.tee.t1 + 0.6) { ctx.fillStyle = '#ff7a1a'; ctx.fillRect(sx(S.tee.x) - Math.round(1.5 * sp), sy(S.tee.y) - Math.round(4 * sp), Math.round(3 * sp), Math.round(4 * sp)); }
  const cp = S.callPose, refs = (S.refs || []).map((r) => (cp && r.code === cp.code ? { ...r, x: cp.x, y: cp.y, sp: 0 } : r));   // the close-up moves the referee clear of the pile
  const list = backToFront(S, S.actors.concat(refs)), holder = S.ball.holder, v = { sx, sy, px, sp, yd: YD };   // players and officials, back to front (sceneLayers)
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (const a of list) ctx.fillRect(sx(a.x) - (a.down ? 13 : 7) * px, sy(a.y) - 1.5 * px, (a.down ? 26 : 14) * px, 3 * px);
  const tag = drawRing(ctx, S, { sx, sy, px, yd: YD }, looks);   // the ring around whoever has the ball (its name goes on top, below)
  const loose = !holder && !S.ball.flight && S.ball.h < 0.9 ? S.ball.y : null; let ballDone = false;   // a ball on the grass can be behind somebody's legs
  const place = (img, a, up = 0, over = 0) => { const q = sp * img.res, X = Math.round(sx(a.x) - img.footX * q + over * sp), Y = Math.round(sy(a.y) - img.footY * q - hopAt(a, t) * YD * px - up * sp); ctx.imageSmoothingEnabled = q < 1.3; ctx.drawImage(img, X, Y, Math.round(img.width * q), Math.round(img.height * q)); return [X, Y, q]; };   // off the ground when he jumps. Near life size, plain pixel copying would drop lines out of him as the camera moves
  for (const a of list) {
    if (loose != null && !ballDone && a.depth > loose) { ballDone = true; ctx.imageSmoothingEnabled = false; drawBall(ctx, S, v); }
    let img, up = 0, over = 0, flip = false;
    if (a.code) img = refSprite(a, t, cp?.code === a.code ? cp : null);   // an official
    else { const look = looks[a.id]; if (!look) continue; const L = lookAt(a, t, S, holder); a.ballIn = holder === a && !L.act; img = L.act ? actSprite(look, L.act, L.face) : sprite(look, L.pose, L.frame, L.face, L.from, { ball: a.ballIn }); a.drawn = L; up = L.lift || 0; over = L.x || 0; flip = !!L.flip; }
    const [X, Y, q] = place(img, a, up, over);
    a.handAt = [X + img.hand[0] * q, Y + img.hand[1] * q];   // where his hands are on screen, so a carried (or caught) ball sits in them
    a.hand2At = [X + img.hand2[0] * q, Y + img.hand2[1] * q];
    if (flip) [a.handAt, a.hand2At] = [a.hand2At, a.handAt];   // a mirrored pose: the ball stays in the same hand
    if (holder === a) { ballDone = true; if (!a.ballIn) { ctx.imageSmoothingEnabled = false; drawBall(ctx, S, v); } }
    for (const d of armsAround(S, a)) { const L = d.drawn; if (L && !L.act && looks[d.id]) place(sprite(looks[d.id], L.pose, L.frame, L.face, L.from, { arm: true }), d, L.lift || 0, L.x || 0); }   // the arm he has around him
  }
  ctx.imageSmoothingEnabled = false; if (!ballDone) drawBall(ctx, S, v); drawPop(ctx, S, v); uprightsOver(ctx, S, cam, px);
  tag?.();
  const fl = flagAt(S);
  if (fl) { if (!fl.landed) drawFlagShadow(ctx, sx(fl.x), sy(fl.y), sp, fl.h); drawFlag(ctx, sx(fl.x), sy(fl.y) - fl.h * YD * px, sp, fl); }   // thrown by the official, floating down to the spot
  const fa = S.flash == null ? 1 : (t - S.flash) / 0.28;   // the team photo's camera flash
  if (fa >= 0 && fa < 1) { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - fa)})`; ctx.fillRect(0, 0, cw, ch); }
}
