// The draft stage, alive: every frame of the light, the LEDs in the team's color, the crowd and photographers, the prospects waiting, the commissioner, and the
// pick's walk from the tunnel to the front (suit, then his new cap, then his jersey). Nothing jumps: the flow (makeFlow) carries every speed, color and mood
// smoothly from one frame to the next, and the lights go down for a second between a pick and the next team. World: 480x270.
import { podium, SW, SH, MARK } from './draftStageArt.js';
import { leds, beams, tunnel, party, flashes, tint } from './draftStageLights.js';
import { audience, photographers, pressRow, wings, wingRow } from './draftStageCrowd.js';
import { draftee, DW, DH } from './drafteeSprite.js';
import { revealSeconds, revealStyle } from './draftClock.js';
import { brightness, mix } from './pixels.js';

// When each thing happens in a reveal, in seconds: the tunnel lights up, he walks out, stops, puts the cap on, holds the jersey up. walk: already in his cap,
// no stopping to put it on. screen: he doesn't come out, the LED wall shows him.
export const BEATS = { full: { door: 1.7, walk: 2.4, stop: 4.6, cap: 5, on: 5.6, hold: 6.2 }, big: { door: 1.2, walk: 1.6, stop: 3.4, cap: 3.7, on: 4.2, hold: 4.6 },
  walk: { door: 0.2, walk: 0.5, stop: 2, cap: 2, on: 2, hold: 2.5 }, screen: { door: 99, walk: 99, stop: 0.9, cap: 99, on: 99, hold: 99 } };
const LOUD = { full: 1, big: 0.85, walk: 0.6, screen: 0.32 }, CONFETTI = { full: 1, big: 0.6 };
const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
// A team color bright enough to be a light.
export const lightOf = (t) => { const c = t?.color || '#4a6cff', a = t?.accent || '#ffffff', b = brightness(c); return b > 0.24 ? c : brightness(a) > 0.3 && brightness(a) < 0.9 ? a : mix(c, '#ffffff', 0.45); };

// How big a deal he is to the photographers: the first pick gets all of them, and it thins out pick by pick until nobody walks out.
export const fameOf = (slot) => (!slot ? 0.6 : revealStyle(slot) === 'screen' ? 0.02 : 1 - (slot.pick_no - 1) * 0.036);

export const makeFlow = () => ({ t: 0, arrows: 0, strip: 0, hype: 0, cheer: 0, phones: 0, focus: 0, glow: 0.2, dark: 0, L: '#4a6cff', A: '#ffffff', on: false });

// One step of dt seconds toward the mood the show is in.
function move(F, dt, st, u, B, on) {
  const go = (k, to, speed) => { F[k] += (to - F[k]) * (1 - Math.exp(-dt * speed)); }, landed = on && u >= B.stop, up = u - Math.min(B.hold, B.stop + 0.5);
  go('hype', on ? (landed ? 1 - 0.6 * clamp((up - 3) / 4) : 0.4) : st.hype || 0, 3);
  go('cheer', landed ? LOUD[st.variant] * (up > 0 ? 1 - clamp((up - (B.hold > 90 ? 1 : 3.5)) / 1.8) : 0.55) : 0, landed ? 5 : 3);   // they only get up for a reason
  go('phones', on || st.hype ? 1 : 0, 2.5);
  go('focus', on && u > B.door ? 1 : 0, 3.2); go('glow', on && u > B.door ? (landed ? 0.45 : 1) : 0.2, 5);
  const out = on && u > revealSeconds(st.pick) - 0.55; if (F.on && !on && F.dark < 0.5) F.dark = 0.9;   // a reveal ended early: cut to dark, then up
  F.on = on; go('dark', out ? 1 : 0, out ? 9 : 2.6);
  const far = 1 - Math.exp(-dt * 4); F.L = mix(F.L, lightOf(st.team), far < 0.02 ? 0.02 : far); F.A = mix(F.A, st.team?.accent || '#ffffff', far < 0.02 ? 0.02 : far);
  F.t += dt; F.arrows += dt * (12 + F.hype * 22); F.strip += dt * (2 + F.hype * 4);
}

// He breathes: for half of each breath his chest and head sit a pixel higher.
function person(c, img, x, foot, s = 1, up = false) {
  const w = Math.round(DW * s), h = Math.round(DH * s), X = Math.round(x - w / 2), Y = Math.round(foot - h + 1), cut = 37;
  c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(x, foot, w * 0.42, 2.4 * s, 0, 0, 7); c.fill(); c.drawImage(img, X, Y, w, h);
  if (up) c.drawImage(img, 0, 0, DW, cut, X, Y - 1, w, Math.round(cut * s));
}
const idle = (t, i) => ({ up: Math.sin(t * 1.7 + i * 1.3) > 0, blink: (t + i * 1.37) % 3.9 < 0.13 });

// The pick at time u of his reveal.
function pickWalk(c, pick, team, u, B, t, capped) {
  if (u < B.walk) return;
  const k = clamp((u - B.walk) / Math.max(0.01, B.stop - B.walk)), foot = MARK.back + (MARK.front - MARK.back) * k, s = 0.72 + 0.28 * k, step = Math.floor((u - B.walk) * 7) % 4, me = idle(t, 0);
  const pose = u < B.stop ? ['walk', { step, dark: k < 0.18, cap: capped }] : u < B.cap ? ['stand', {}] : u < B.on ? ['cap', { cap: u > B.cap + 0.15 }] : u < B.hold ? ['stand', { cap: true }] : ['hold', { cap: true, number: pick.player.number, blink: me.blink }];
  const bob = u < B.stop && step % 2 ? 1 : u > B.hold && u < B.hold + 0.25 ? 2 : 0;
  person(c, draftee(pick.player, team, pose[0], pose[1]), MARK.x, foot - bob, s, u > B.hold + 0.4 && me.up);
}

// The commissioner at the podium: tall and skinny, dark curls down over his forehead, open collar and a chain.
const HOST = { id: 'mfl-commissioner', looks: { skin: '#c8936b', hair: '#1c1412', style: 'mop', beard: 'none', eyes: '#2e1d12', head: 'narrow', eyeShape: 'normal', brows: 'normal', nose: 'normal', mouth: 'smirk', earring: false, freckles: false } };

// st: { team, mode: 'idle' | 'reveal', pick, u (seconds into the reveal), variant, waiting: [players], hype, slot }. F: the flow. dt: seconds since the last frame.
export function renderDraftStage(c, still, F, dt, st) {
  const on = st.mode === 'reveal', B = BEATS[st.variant] || BEATS.full, u = on ? st.u : -1, fame = fameOf(on ? st.pick : st.slot) * (st.calm ? 0.2 : 1), press = pressRow(fame), side = wingRow(fame).map(([x, y]) => [x + (x < 240 ? -80 : 80) * (1 - ease(F.phones)), y]); move(F, dt, st, u, B, on);   // they come in from the wings when a pick is about to be read
  const { t, L, A } = F; c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.drawImage(still, 0, 0);
  tint(c, 240, 150, 260, L, 0.16, 0.6); leds(c, F, L, A); tunnel(c, F, L); beams(c, F, L);
  if (!on) (st.waiting || []).forEach((p, i, l) => { const me = idle(t, i); person(c, draftee(p, null, 'stand', { blink: me.blink }), 240 + (i - (l.length - 1) / 2) * 36, 212, 1, me.up); });
  const host = idle(t, 2); person(c, draftee(HOST, null, 'stand', { host: true, blink: host.blink }), 346, 193, 1, host.up); podium(c); if (F.phones > 0.02) wings(c, side);
  if (on && st.pick?.player) pickWalk(c, st.pick, st.team, u, B, t, st.variant === 'walk');
  party(c, on ? u - B.hold : -1, L, A, CONFETTI[st.variant] || 0);
  if (F.dark > 0.01) { c.fillStyle = `rgba(3,4,10,${Math.min(0.94, F.dark)})`; c.fillRect(0, 0, SW, SH); }   // lights down between picks
  photographers(c, press, t); audience(c, F, L, A); if (on) flashes(c, u, B, fame, [...press, ...side, ...side, ...side, ...side].map(([x, y]) => (y > 225 ? [x, y] : [x + (x < 240 ? 9 : -9), y - 17])));
  const v = c.createRadialGradient(240, 130, 120, 240, 130, 300); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = v; c.fillRect(0, 0, SW, SH);
}
