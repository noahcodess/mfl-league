// Draws one of the pixel drawings from pixelMail.js, sharp at any size. size: how many screen pixels each art pixel is.
import React from 'react';

export default function PixelArt({ art, size = 2, className }) {
  const [w, h, runs] = art;
  return <svg className={className} width={w * size} height={h * size} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true">{runs.map(([x, y, n, c]) => <rect key={`${x},${y}`} x={x} y={y} width={n} height="1" fill={c} />)}</svg>;
}
