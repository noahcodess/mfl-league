import React from 'react';

// The sky behind Birthday & Farewell: the sun sets on one season and comes up on the next, over a pixel stadium. mood: dusk
// (the party and the tributes), night (the credits and the candles), dawn (on to the next season) or day (it's over). Moods fade into each other.
const TOWERS = [[14, 26], [58, 20], [172, 20], [216, 26]];
const STARS = Array.from({ length: 46 }, (_, i) => [(i * 61.8) % 100, (i * 37.3 + (i % 7) * 5) % 62, i % 5 === 0 ? 3 : 2, (i * 0.37) % 4]);

export default function BirthdaySky({ mood = 'dusk', tint }) {
  return (
    <div className={`bsky ${mood}`} style={tint ? { '--tint': tint } : undefined} aria-hidden="true">
      <i className="bsky-layer dusk" /><i className="bsky-layer night" /><i className="bsky-layer dawn" /><i className="bsky-layer day" /><i className={`bsky-tint${tint ? ' on' : ''}`} />
      <div className="bsky-stars">{STARS.map(([x, y, s, d], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${d}s` }} />)}</div>
      <svg className="bsky-sun" viewBox="0 0 24 24" shapeRendering="crispEdges">{[[8, 0, 8], [5, 1, 14], [4, 2, 16], [3, 3, 18], [2, 4, 20], [1, 5, 22], [1, 6, 22], [1, 7, 22], [0, 8, 24], [0, 9, 24], [0, 10, 24], [0, 11, 24], [0, 12, 24], [0, 13, 24], [0, 14, 24], [0, 15, 24], [1, 16, 22], [1, 17, 22], [1, 18, 22], [2, 19, 20], [3, 20, 18], [4, 21, 16], [5, 22, 14], [8, 23, 8]].map(([x, y, w]) => <rect key={y} x={x} y={y} width={w} height="1" fill={y < 8 ? '#fff3c4' : y < 16 ? '#ffe08a' : '#ffc45c'} />)}</svg>
      <svg className="bsky-stadium" viewBox="0 0 240 60" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges">
        {TOWERS.map(([x, y]) => <g key={x}><rect x={x + 4} y={y} width="2" height="40" /><rect x={x} y={y - 6} width="10" height="6" /><g className="bsky-lamp">{[0, 1, 2].map((k) => <rect key={k} x={x + 1 + k * 3} y={y - 5} width="2" height="2" />)}</g></g>)}
        <path d="M0 60V48h8v-4h14v-4h18v-3h24v-2h112v2h24v3h18v4h14v4h8v12z" /><path className="bsky-rim" d="M40 40h24v-3h112v3h24v1H176v-2H64v2H40z" />
      </svg>
    </div>
  );
}
