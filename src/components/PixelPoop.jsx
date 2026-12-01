import React from 'react';

// Pixel-art poop for the #1 of a bad stat in League History (interceptions thrown, fumbles lost...), drawn in the same
// outlined pixel style as the crown it replaces. Each letter is one pixel.
const ART = [
  '.......kk.......',
  '......kmhk......',
  '.....kmmmhk.....',
  '....kddddddk....',
  '...kmmmmmmmhk...',
  '...kmmmmmmmmk...',
  '..kddddddddddk..',
  '.kmwwmmmmmwwmhk.',
  '.kmwkmmmmmwkmmk.',
  'kmmmmmmmmmmmmmhk',
  'kmmkmmmmmmmmkmmk',
  'kdmmkkkkkkkkmmdk',
  '.kddddddddddddk.',
  '..kkkkkkkkkkkk..',
];
const COLOR = { k: '#110a04', d: '#4a2a12', m: '#7a4a23', h: '#c48c4e', w: '#fffaf0' };

// one rect per run of the same color, so the whole thing is a few dozen rects
const RECTS = ART.flatMap((row, y) => {
  const out = [];
  for (let x = 0; x < row.length;) {
    let end = x;
    while (end < row.length && row[end] === row[x]) end += 1;
    if (row[x] !== '.') out.push({ x, y, w: end - x, c: COLOR[row[x]] });
    x = end;
  }
  return out;
});

export default function PixelPoop({ className = '' }) {
  return (
    <svg className={`pixel-poop ${className}`} viewBox="0 0 16 14" shapeRendering="crispEdges" aria-hidden="true">
      {RECTS.map((r) => <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height="1" fill={r.c} />)}
    </svg>
  );
}
