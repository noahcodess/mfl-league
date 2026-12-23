// How every player in a game looks on the field: this game's uniform, his face, number, helmet, the gear from his Drip tab and a
// body built from his own height and weight. Used by the broadcast, the replays and the award show.
import { helmetDesign } from '../data/drip.js';
import { looksFor } from './portraitLooks.js';
import { frameOf } from './playerArt.js';
import { starterDrip } from './uniformGear.js';

export const everyone = (lineups, side) => [...lineups[side].all, ...Object.values(lineups[side].kickTeams).flatMap((u) => u.players)].filter(Boolean);

// A team's logo shrunk to fit the side of a helmet: { w, h, px: colors or null }. Each little square takes the color most of it is.
const small = new WeakMap();
export function helmetLogo(img, W = 12, H = 10) {
  if (!img?.width) return null; if (small.has(img)) return small.get(img);
  const k = 6, c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const ctx = c.getContext('2d', { willReadFrequently: true }), f = Math.min((W * k) / img.width, (H * k) / img.height), w = img.width * f, h = img.height * f; ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
  let out = null;
  try {
    const d = ctx.getImageData(0, 0, c.width, c.height).data, px = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const bins = new Map(); let seen = 0;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const o = ((y * k + j) * c.width + x * k + i) * 4; if (d[o + 3] < 128) continue; seen++; const key = (d[o] >> 6) << 4 | (d[o + 1] >> 6) << 2 | d[o + 2] >> 6, b = bins.get(key) || [0, 0, 0, 0]; b[0]++; b[1] += d[o]; b[2] += d[o + 1]; b[3] += d[o + 2]; bins.set(key, b); }
      const top = [...bins.values()].sort((a, b) => b[0] - a[0])[0]; px.push(seen < k * k * 0.45 ? null : `#${[1, 2, 3].map((n) => Math.round(top[n] / top[0]).toString(16).padStart(2, '0')).join('')}`);
    }
    out = { w: W, h: H, px };
  } catch { out = null; }   // a picture the browser won't let us read: the plain badge instead
  small.set(img, out); return out;
}

// One player's look. id: anything that makes the key unique to this uniform.
export function lookOf(p, { id, colors, design, logo = null, drip = null }) {
  const d = drip || starterDrip(p); return { key: `${p.id}|${id}|${Object.values(d).join()}|${logo ? 1 : 0}`, colors, face: looksFor(p), number: p.number ?? 1, drip: d, design, logo, frame: frameOf(p) };
}
// drips: { playerId: what's saved on his Drip tab } (null until it's loaded). logos: { home, away } images (null until loaded).
export function makeLooks(lineups, kits, teams, drips, logos = {}) {
  const out = {};
  for (const side of ['home', 'away']) {
    const kit = kits[side], design = helmetDesign(teams[side]), logo = design.startsWith('logo') ? helmetLogo(logos[side]) : null;
    everyone(lineups, side).forEach((p) => { out[p.id] ||= lookOf(p, { id: `${kit.name}|${side}`, colors: kit.colors, design, logo, drip: drips?.[p.id] }); });
  }
  return out;
}
