// The draft stage as pixel art, drawn once into a 480x270 canvas: a night arena with a big LED wall over a tunnel, LED towers and speaker
// stacks on both sides, a lighting truss, a glossy floor in perspective, the podium with the league's shield, and the front of the stage.
// The moving parts (the team's color in the LEDs, the lights, the crowd, the pick) are draftStageView.
export const SW = 480, SH = 270;
export const LED = { x: 128, y: 30, w: 224, h: 104 };            // the page writes on it (DraftLed)
export const DOOR = { x: 218, y: 137, w: 44, h: 39 };           // the tunnel under it
export const FLOOR = { back: 176, front: 222 };
export const MARK = { x: 240, back: 178, front: 216 };          // where the pick walks from and to (his feet)
export const TOWERS = [[84, 60, 30, 116], [366, 60, 30, 116]];
export const LAMPS = [70, 118, 166, 214, 266, 314, 362, 410];    // on the truss

const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

function sky(c) {
  const g = c.createLinearGradient(0, 0, 0, FLOOR.back); g.addColorStop(0, '#05060f'); g.addColorStop(0.7, '#0d1126'); g.addColorStop(1, '#171b38'); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  for (let i = 0; i < 90; i++) rect(c, i % 5 ? '#ffffff30' : '#ffffff80', (i * 137) % SW, (i * 61) % 120, 1, 1);
  for (let row = 0; row < 7; row++) {   // the upper deck far behind: rows of tiny heads under the lights
    const y = 128 + row * 7; rect(c, row % 2 ? '#0c0f20' : '#0f1326', 0, y, SW, 7);
    for (let x = (row * 3) % 5; x < SW; x += 5) if ((x * 7 + row * 13) % 11) rect(c, ['#1a1f38', '#20253f', '#171b30', '#262b48'][(x + row * 3) % 4], x, y + 1 + ((x * 5 + row) % 3), 3, 4);
    rect(c, '#1d2340', 0, y, SW, 1);
  }
}

function truss(c) {
  rect(c, '#0a0b12', 40, 6, 400, 14); rect(c, '#3c4256', 40, 6, 400, 2); rect(c, '#2a2f40', 40, 18, 400, 2);
  for (let x = 40; x < 440; x += 14) for (let k = 0; k < 14; k++) { const up = (x / 14) % 2 < 1 ? k : 13 - k; rect(c, '#2f3548', x + k, 7 + Math.round(up * 0.8), 1, 1); }
  for (const x of [40, 436]) { rect(c, '#14161f', x, 6, 5, FLOOR.back - 6); rect(c, '#3c4256', x, 6, 1, FLOOR.back - 6); for (let y = 12; y < FLOOR.back; y += 8) rect(c, '#2a2f40', x, y, 5, 1); }
  LAMPS.forEach((x) => { rect(c, '#07080d', x - 4, 20, 9, 6); rect(c, '#4a5168', x - 4, 20, 9, 1); rect(c, '#1b1e2a', x - 2, 26, 5, 2); });
}

function wall(c) {
  const { x, y, w, h } = LED;
  rect(c, '#05060a', x - 7, y - 6, w + 14, FLOOR.back - y + 6); rect(c, '#191c28', x - 6, y - 5, w + 12, FLOOR.back - y + 5);
  rect(c, '#4a5168', x - 7, y - 6, w + 14, 1); rect(c, '#2b3042', x - 7, y - 6, 1, FLOOR.back - y + 6); rect(c, '#0a0b10', x + w + 6, y - 6, 1, FLOOR.back - y + 6);
  rect(c, '#000', x - 1, y - 1, w + 2, h + 2);
  for (let px = x; px < x + w; px += 16) { rect(c, '#23273a', px, y + h + 4, 14, FLOOR.back - y - h - 6); rect(c, '#2e334a', px, y + h + 4, 14, 1); }   // panels under it
  const D = DOOR; rect(c, '#05060a', D.x - 4, D.y - 1, D.w + 8, D.h + 1); rect(c, '#000', D.x, D.y + 3, D.w, D.h - 3);
}

function towers(c) {
  TOWERS.forEach(([x, y, w, h]) => { rect(c, '#05060a', x - 2, y - 2, w + 4, h + 2); rect(c, '#3c4256', x - 2, y - 2, w + 4, 1); rect(c, '#0c0e18', x, y, w, h); });
  [[52, 92], [404, 92]].forEach(([x, y]) => {   // line array speakers
    for (let k = 0; k < 7; k++) { const yy = y + k * 12; rect(c, '#0a0b10', x, yy, 24, 11); rect(c, '#2a2e3c', x, yy, 24, 1); rect(c, '#15171f', x + 2, yy + 3, 20, 6); for (let i = 3; i < 21; i += 2) rect(c, '#23262f', x + i, yy + 4, 1, 4); }
  });
}

function floor(c) {
  const { back, front } = FLOOR;
  for (let y = back; y < front; y++) {
    const t = (y - back) / (front - back), l = Math.round(46 - 34 * t), v = 20 + Math.round(16 * t);
    rect(c, `rgb(${v - 4},${v - 2},${v + 12})`, l, y, SW - l * 2, 1);
    if ([0, 5, 12, 21, 33].includes(y - back)) rect(c, '#ffffff0d', l, y, SW - l * 2, 1);
  }
  for (let i = -9; i <= 9; i++) for (let y = back; y < front; y++) { const t = (y - back) / (front - back); rect(c, '#ffffff0a', Math.round(240 + i * (21 + 6 * t)), y, 1, 1); }
  rect(c, '#05060a', 8, front, SW - 16, 16); rect(c, '#4a5168', 8, front, SW - 16, 1);
}

export function podium(c) {
  const x = 330, y = 168;
  rect(c, '#00000088', x - 2, y + 38, 34, 3); rect(c, '#11131c', x + 2, y + 4, 26, 36); rect(c, '#2c3146', x + 2, y + 4, 2, 36); rect(c, '#07080d', x + 26, y + 4, 2, 36);
  rect(c, '#2c3146', x - 1, y, 32, 4); rect(c, '#59617d', x - 1, y, 32, 1); rect(c, '#0a0b10', x + 6, y - 5, 1, 5); rect(c, '#6b7390', x + 5, y - 7, 3, 3);   // top and mic
  [[8, 8, 14], [8, 9, 14], [7, 10, 16], [7, 11, 16], [7, 12, 16], [7, 13, 16], [8, 14, 14], [9, 15, 12], [10, 16, 10], [12, 17, 6], [14, 18, 2]].forEach(([dx, dy, w]) => rect(c, '#f4efe4', x + dx, y + dy + 2, w, 1));   // the shield
  rect(c, '#661a00', x + 9, y + 12, 12, 5); rect(c, '#a8350f', x + 9, y + 12, 12, 1); rect(c, '#f4efe4', x + 13, y + 14, 4, 1);
}

export function buildDraftStage() {
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; const c = cv.getContext('2d');
  sky(c); truss(c); towers(c); wall(c); floor(c); return cv;
}

// The front rows from behind: heads and shoulders, about 1 in 6 with an arm up, some with a phone. Cached once per person.
export function buildCrowd() {
  const people = [];
  [[236, 15, 0], [249, 20, 1], [265, 27, 2]].forEach(([y, step, row]) => { for (let x = -4 + row * 5; x < SW + 8; x += step) {
    const n = Math.abs(Math.sin(x * 12.9 + row * 78.2) * 43758.5) % 1, m = (n * 97) % 1; people.push({ x: Math.round(x + n * 4), y: y + Math.round(m * 3), r: 4 + row * 1.5, row, arm: n < 0.17, phone: n > 0.9, cap: m > 0.72, team: m < 0.5, v: 1.6 + n * 1.8, p: m * 6 });
  } });
  return people;
}
