// Paints the field. Every stadium's field is the same (same grass, lines, numbers, MFL logos painted on both 25s); only the midfield
// logo and the two end zones change with the home team (left: the team's location, right: its nickname; see endZoneDraw.js).
import { drawPixelText } from './pixelFont.js';
import { drawEndZone, endZoneWords } from './endZoneDraw.js';
import { paintGoalPost } from './goalPost.js';
import { paintLogo } from './fieldPaint.js';
import { YD, FX0, FY0, FX1, FY1, FW, FH, BORDER, MID_Y, HASH_TOP, HASH_BOTTOM, yardX, rng, brush } from './fieldLayout.js';

const G1 = '#3c8a3a', G2 = '#347d33', LINE = '#f2f5ee';

function yardNumbers(r) {
  const put = (x, y, w, h) => r(x, y, w, h, LINE), s = 4;
  for (let yd = 10; yd <= 90; yd += 10) {
    const [a, b] = String(yd <= 50 ? yd : 100 - yd), x = yardX(yd);
    drawPixelText(put, a, x - 5 - 5 * s, FY1 - 12 * YD, s); drawPixelText(put, b, x + 5, FY1 - 12 * YD, s);       // near side, upright
    drawPixelText(put, b, x - 5 - 5 * s, FY0 + 12 * YD - 7 * s, s, 'flip'); drawPixelText(put, a, x + 5, FY0 + 12 * YD - 7 * s, s, 'flip'); // far side, facing the far stands
  }
}

// team: { color, accent, name, location?, nickname? }. art: { teamLogo, leagueLogo } as loaded Images (either can be null).
// look: { font, design } for the end zones.
export function drawField(ctx, team, art = {}, look = {}) {
  const r = brush(ctx), rand = rng(77);
  r(FX0 - BORDER, FY0 - BORDER, FW + BORDER * 2, FH + BORDER * 2, LINE); // the white border
  r(FX0 - BORDER, FY1 + BORDER - 2, FW + BORDER * 2, 2, '#cfd4cc');
  for (let i = 0; i < 20; i++) r(yardX(i * 5), FY0, 5 * YD, FH, i % 2 ? G1 : G2); // 5-yard mowing stripes
  for (let i = 0; i < 20000; i++) r(yardX(0) + rand() * 100 * YD, FY0 + rand() * FH, rand() > 0.7 ? 2 : 1, 1, rand() > 0.5 ? '#44953f' : '#2f742f');
  const [place, nick] = endZoneWords(team);
  drawEndZone(ctx, team, FX0, place, 'up', look);
  drawEndZone(ctx, team, FX1 - 10 * YD, nick, 'down', look);

  for (let yd = 0; yd <= 100; yd++) {
    const x = yardX(yd);
    if (yd % 5 === 0) { r(x - 1, FY0, 2, FH, LINE); continue; }
    [FY0, HASH_TOP - 8, HASH_BOTTOM, FY1 - 8].forEach((y) => r(x - 1, y, 2, 8, LINE)); // sideline ticks and the two rows of hash marks
  }
  r(yardX(0) - 3, FY0, 6, FH, LINE); r(yardX(100) - 3, FY0, 6, FH, LINE); // goal lines
  r(FX0, FY0, FW, 3, LINE); r(FX0, FY1 - 3, FW, 3, LINE); r(FX0, FY0, 3, FH, LINE); r(FX1 - 3, FY0, 3, FH, LINE);
  yardNumbers(r);

  // the logos are painted on the turf (fieldPaint): the MFL logo in white and black field paint, the team's in its colors
  paintLogo(ctx, art.leagueLogo, yardX(25), MID_Y, 7 * YD, { mono: true, seed: 25 }); paintLogo(ctx, art.leagueLogo, yardX(75), MID_Y, 7 * YD, { mono: true, seed: 75 });
  paintLogo(ctx, art.teamLogo, yardX(50), MID_Y, 13 * YD, { seed: 50 });

  [[yardX(0), FY0], [yardX(0), FY1], [FX0, FY0], [FX0, FY1], [yardX(100), FY0], [yardX(100), FY1], [FX1, FY0], [FX1, FY1]]
    .forEach(([x, y]) => { r(x - 3, y - 3, 6, 6, '#ff7a1a'); r(x - 3, y - 3, 3, 3, '#ffb066'); }); // pylons
  paintGoalPost(r, -1); paintGoalPost(r, 1);
}
