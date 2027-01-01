// Play art for any play in the book, on a 100 x 64 field (offense at the bottom, moving up, line of scrimmage at y 40). Passes
// draw the exact routes the receivers run on the broadcast (sceneRoutes) from the play's real formation, so what the coach
// picks is what he sees. Gold = the main read or ball carrier, red = everyone else, dashed gold = where a kick goes.
import { FORMATIONS } from './playbookFormations.js';
import { playByKey } from './simPlaybook.js';
import { routeFor } from './sceneRoutes.js';

const OL = [[38, 42], [44, 42], [50, 42], [56, 42], [62, 42]];
const DEPTH = { quick: { WR1: 5, WR2: 4, TE: 4, RB: 1 }, short: { WR1: 8, WR2: 7, TE: 6, RB: 2 }, medium: { WR1: 15, WR2: 12, TE: 9, RB: 3 }, deep: { WR1: 30, WR2: 26, TE: 15, RB: 3 } };
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
// Yards on the field to spots on the card: the line is drawn a bit wider than life, deep routes are squeezed to fit.
export const X = (lat) => cl(50 + Math.sign(lat) * (Math.abs(lat) <= 6.2 ? Math.abs(lat) * 2.9 : 18 + (Math.abs(lat) - 6.2) * 2.75), 4, 96);
export const Y = (al) => (al < 0 ? cl(40 - al * 2.5, 40, 60) : cl(40 - (al <= 10 ? al * 1.7 : 17 + (al - 10) * 0.85), 5, 40));
const block = (p, dx = 0) => ({ pts: [p, [p[0] + dx, p[1] - 3]], kind: 'block' });

function kick(key) {
  if (key === 'fg') return { spots: [...OL, [32, 42.5], [68, 42.5], [28, 44], [72, 44], [50, 49], [46, 55]], paths: [{ pts: [[46, 55], [50, 6]], kind: 'kick' }, ...OL.map((p) => block(p))], posts: true };
  return { spots: [[50, 58], [50, 42], [44, 42], [38, 42], [56, 42], [62, 42], [6, 42], [94, 42], [46, 50], [54, 50]],
    paths: [{ pts: [[50, 58], [50, 4]], kind: 'kick' }, { pts: [[6, 42], [10, 10]] }, { pts: [[94, 42], [90, 10]] }, ...[[44, 42], [56, 42]].map((p) => ({ pts: [p, [p[0], 22]] }))] };
}
// Where a run goes, by play: the points after the handoff (a straight-ahead run or one around the edge if it isn't listed).
const RUN_PATH = {
  Counter: [[44, 49], [56, 44], [59, 26]], 'Zone Counter': [[44, 49], [56, 44], [59, 26]], Trap: [[50, 44], [46, 26]], Wham: [[52, 44], [54, 26]], 'Power O': [[55, 46], [59, 26]], Iso: [[53, 44], [53, 24]], Duo: [[50, 45], [47, 26]],
  'Inside Zone': [[53, 45], [56, 26]], 'Split Zone': [[47, 45], [42, 26]], Dive: [[52, 44], [52, 24]], Belly: [[57, 46], [62, 27]], Draw: [[50, 50], [50, 26]], Delay: [[52, 51], [47, 26]], 'QB Draw': [[50, 55], [50, 26]], 'QB Power': [[57, 47], [60, 26]],
  Crunch: [[48, 45], [46, 26]], Dart: [[56, 46], [59, 26]], 'Power Read': [[64, 50], [77, 43], [80, 25]],
  'Toss Sweep': [[68, 53], [84, 44], [87, 24]], 'Crack Toss': [[68, 53], [84, 44], [87, 24]], 'Lead Toss': [[66, 53], [80, 43], [82, 24]], Pitch: [[70, 53], [86, 43], [88, 25]], 'Sprint Draw': [[62, 52], [72, 43], [74, 26]],
};
const OUTSIDE = [[62, 49], [76, 43], [80, 26]], INSIDE = [[53, 44], [54, 26]];

function run(p, at) {
  const name = p.concept || p.name, md = p.mods || {}, who = p.sub === 'sneak' || md.qb ? 'QB' : md.carrier || 'RB', out = p.sub === 'outside', paths = [];
  const flip = md.carrier && at[who][0] > 50 ? -1 : 1, mir = ([x, y]) => [50 + (x - 50) * flip, y];   // a receiver keeps going the way he came
  const pts = p.sub === 'sneak' ? [[50, 30]] : md.carrier ? [[50 - 12, 49], [50 + 10, 49], [78, 42], [82, 25]].map(mir) : RUN_PATH[name] || (out ? OUTSIDE : INSIDE);
  paths.push({ pts: [at[who], ...pts], main: true, kind: 'run' });
  if (md.option) paths.push({ pts: [at.QB, ...(out ? [[66, 49]] : [[40, 50], [30, 42], [28, 30]])], kind: 'qb' });   // he can keep it himself
  if (who !== 'RB' && p.sub !== 'sneak') paths.push({ pts: [at.RB, md.carrier ? mir([66, 45]) : [44, 45]], kind: 'fake' });
  const lean = out ? 4 * flip : /Counter|Power|Trap/.test(name) ? 2 : 0;
  OL.forEach((o) => paths.push(block(o, lean))); paths.push(block(at.TE, lean));
  return paths;
}
function pass(p, at, spots) {
  const md = p.mods || {}, d = DEPTH[p.sub] || DEPTH.short, first = p.read[0], paths = [];
  ['WR1', 'WR2', 'TE', 'RB'].forEach((k) => {
    if (k === 'RB' && ((md.protect || 0) >= 0.3 || (md.pa && !p.read.includes('RB')))) { paths.push({ pts: [at.RB, [46, 45]], kind: md.pa ? 'fake' : 'block' }); return; }
    const pts = routeFor(p.concept, k, spots[k][1], p.depths?.[k] ?? d[k], k.length).map(([al, lat]) => [X(lat), Y(al)]);
    paths.push({ pts: [at[k], ...pts], main: k === first });
  });
  if (md.rollout) { const sd = spots[first][1] >= 0 ? 1 : -1; paths.push({ pts: [at.QB, [50 + 9 * sd, 52], [50 + 19 * sd, 50]], kind: 'qb' }); }
  if (md.flea) paths.push({ pts: [[46, 45], at.QB], kind: 'qb' });   // the pitch back
  return paths;
}

const cache = new Map();
// Everything PlayArt needs for a play key: { spots, paths, posts }.
export function artOf(key) {
  if (cache.has(key)) return cache.get(key);
  const p = playByKey(key); let art;
  if (!p) art = key === 'fg' || key === 'punt' ? kick(key) : { spots: [...OL, [50, 45.5], [44, 50], [56, 50], [32, 42.5], [68, 42.5]], paths: [{ pts: [[50, 45.5], key === 'spike' ? [50, 39] : [50, 49]], main: true, kind: 'run' }, ...OL.map((o) => block(o))] };
  else {
    const spots = { ...FORMATIONS[p.form].spots, ...(p.sub === 'sneak' ? { QB: [-2.2, 0], RB: [-6.5, 0] } : {}) }, at = Object.fromEntries(Object.entries(spots).map(([k, [al, lat]]) => [k, [X(lat), Y(al)]]));
    art = { spots: [...OL, ...Object.values(at)], paths: p.type === 'run' ? run(p, at) : pass(p, at, spots) };
  }
  cache.set(key, art); return art;
}
