import React from 'react';

// One star in pixel art (drawn here, 13x12 pixels, crisp at any size): a dark outline, a lit upper-left edge and a shaded
// lower-right one. Each half has its own color: gold (what he is), red (stars he's lost from his peak) or nothing, so a
// half star is only the half (with its own clean edge down the middle) and a 4.5 never looks like 5.
const ART = [
  '......O......',
  '.....OHO.....',
  '.....OHO.....',
  '....OHYSO....',
  'OOOOHHYYSOOOO',
  'OHHHHHYYYYYSO',
  '.OHYYYYYYYSO.',
  '..OHYYYYYSO..',
  '..OYYYYYYSO..',
  '.OYYSO.OYYSO.',
  'OYSO.....OYSO',
  'OOO.......OOO',
];
const PAL = {
  gold: { O: '#3d2400', H: '#fff0a0', Y: '#ffc21a', S: '#c27a00' },
  shine: { O: '#4a2c00', H: '#fffbe2', Y: '#ffd84a', S: '#e09a10' },   // a full 5 stars
  red: { O: '#3d0907', H: '#ff9d8f', Y: '#e2382e', S: '#9b1b14' },
};

// Every kind of star is worked out once, as one path per color, so a page with hundreds of them stays quick.
const made = new Map();
function paths(left, right, glow) {
  const key = `${left}|${right}|${glow}`; if (made.has(key)) return made.get(key);
  const pal = (k) => (k === 'gold' && glow ? PAL.shine : PAL[k]), px = new Map();
  ART.forEach((row, y) => [...row].forEach((c, x) => { const side = x <= 6 ? left : right; if (c !== '.' && side) px.set(`${x},${y}`, pal(side)[c]); }));
  ART.forEach((row, y) => {
    if (row[6] === '.') return;
    if (!right) px.set(`7,${y}`, pal(left).O);   // the half's clean edge
    else if (left && left !== right && row[6] !== 'O') px.set(`6,${y}`, pal(left).S);   // a seam where gold meets red
  });
  const by = {}; px.forEach((c, k) => { const [x, y] = k.split(','); by[c] = `${by[c] || ''}M${x} ${y}h1v1h-1z`; });
  made.set(key, Object.entries(by)); return made.get(key);
}

// left / right: 'gold' | 'red' | null for each half. glow: part of a full 5-star row (brighter gold).
export default function StarIcon({ left = 'gold', right = 'gold', glow = false }) {
  const w = right ? 13 : 8;
  return <svg className="star-icon" width={w} height="12" viewBox={`0 0 ${w} 12`} shapeRendering="crispEdges" aria-hidden="true" style={{ '--w': w }}>{paths(left, right, glow).map(([c, d]) => <path key={c} fill={c} d={d} />)}</svg>;
}
