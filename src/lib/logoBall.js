// The football from the top of the MFL logo, pixel for pixel (76 x 48): c cream, w laces, b leather, d dark leather, . nothing. Each row is packed as counts (12b = 12 leather
// pixels). ball: the football without its laces, laces: just those. Used by the loading animation.
const ROWS = [
  '12.52c12.',
  '12.52c12.',
  '12.52c12.',
  '12.52c12.',
  '12.52c12.',
  '6.6c52b6c6.',
  '6.6c52b6c6.',
  '6.6c52b6c6.',
  '6.6c52b6c6.',
  '6.6c52b6c6.',
  '6.6c52b6c6.',
  '6c64b6c',
  '6c64b6c',
  '6c64b6c',
  '6c64b6c',
  '6c64b6c',
  '6c64b6c',
  '6c64b6c',
  '6c64b6c',
  '6c16b6w7b6w6b6w17b6c',
  '6c16b6w7b6w6b6w17b6c',
  '6c16b6w7b6w6b6w17b6c',
  '6c16b6w7b6w6b6w17b6c',
  '6cbd3bd3bd3bd2b6w3bd3b6w2bd3b6w2bd3bd3bd3bd2b6c',
  '6c16b6w7b6w6b6w17b6c',
  '6cbdbdbdbdbdbdbdbd6wbdbdbdb6wdbdbdb6wdbdbdbdbdbdbdbdbd6c',
  '6c16b6w7b6w6b6w17b6c',
  '6cbdbdbdbdbdbdbdbd6wbdbdbdb6wdbdbdb6wdbdbdbdbdbdbdbdbd6c',
  '6cd3bd3bd3bd3b6w2bd3bd6wbd3bd6wbd3bd3bd3bd3b6c',
  '6cbdbdbdbdbdbdbdbd6wbdbdbdb6wdbdbdb6wdbdbdbdbdbdbdbdbd6c',
  '6cdbdbdbdbdb43wbdbdbdbdbdb6c',
  '6cbdbdbdbdbd43wdbdbdbdbdbd6c',
  '6cdbdb3dbdb43w2dbdbdb3db6c',
  '6cbdbdbdbdbd43wdbdbdbdbdbd6c',
  '6cdb7db43w4db6d6c',
  '6cbdbdbdbdbd43wdbdbdbdbdbd6c',
  '6c16d6wdbdbdbd6wbd3bd6w17d6c',
  '6cbdbdbdbdbdbdbdbd6wbdbdbdb6wdbdbdb6wdbdbdbdbdbdbdbdbd6c',
  '6c16d6w7d6w6d6w17d6c',
  '6c2db3db3db3dbd6wbdbdbdb6w3dbdb6w3db3db3db3dbd6c',
  '6c16d6w7d6w6d6w17d6c',
  '6c16d6w2db4d6w6d6w17d6c',
  '6c16d6w7d6w6d6w17d6c',
  '76c',
  '76c',
  '76c',
  '76c',
  '76c',
];
export const BALL_W = 76, BALL_H = 48;
const COLOR = { c: '#f4ece0', w: '#ffffff', b: '#661a00', d: '#290a00' };
const grid = ROWS.map((r) => r.replace(/(\d+)(.)/g, (_, n, k) => k.repeat(Number(n))));
const leather = (x, y) => { for (let k = 8; k < BALL_W; k += 8) for (const at of [x - k, x + k]) if ('bd'.includes(grid[y][at] || '-')) return grid[y][at]; return 'b'; };   // what's under a lace: the same row's pattern next to it

export const ball = [], laces = [];
grid.forEach((row, y) => [...row].forEach((k, x) => {
  if (k === '.') return;
  if (k === 'w') laces.push({ x, y, c: COLOR.w });
  ball.push({ x, y, c: COLOR[k === 'w' ? leather(x, y) : k] });
}));
