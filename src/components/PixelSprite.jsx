import React, { useMemo } from 'react';

// Draws one piece of pixel art from lib/pixelArt.js as a crisp SVG (one rect per run of the same color), so it stays
// sharp at any size. art: { rows, colors }.
export default function PixelSprite({ art, className = '', title }) {
  const rects = useMemo(() => art.rows.flatMap((row, y) => {
    const out = [];
    for (let x = 0; x < row.length;) {
      let end = x;
      while (end < row.length && row[end] === row[x]) end += 1;
      if (row[x] !== '.') out.push({ x, y, w: end - x, c: art.colors[row[x]] });
      x = end;
    }
    return out;
  }), [art]);
  return (
    <svg className={`pixel-sprite ${className}`} viewBox={`0 0 ${art.rows[0].length} ${art.rows.length}`} shapeRendering="crispEdges" role={title ? 'img' : undefined} aria-hidden={title ? undefined : 'true'}>
      {title && <title>{title}</title>}
      {rects.map((r) => <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height="1" fill={r.c} />)}
    </svg>
  );
}
