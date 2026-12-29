// The people in front of the draft stage, seen from behind: a row of photographers with their cameras up, and the crowd. They sit and shift a little until
// there's something to cheer: a pick reaching his mark, and most of all the jersey going up. Everybody hops at his own steady speed; only how high changes.
import { buildCrowd } from './draftStageArt.js';
import { rgba } from './draftStageLights.js';

// The cameras, spread across the front, for a pick this famous (fame 0 to 1): nearly the whole row for the first pick, a couple by round 2.
const SEATS = [9, 4, 13, 1, 11, 6, 15, 2, 8, 12, 0, 5, 14, 3, 10, 7];
export const pressRow = (fame) => SEATS.slice(0, Math.round(SEATS.length * fame)).map((n) => [18 + n * 29.6 + ((n * 7) % 9), 229 + (n % 3)]);
export function photographers(c, press, t) {
  press.forEach(([px, py], i) => {
    const x = Math.round(px), y = py + (Math.sin(t * 0.7 + i * 2.1) > 0.55 ? 1 : 0);   // he settles his camera now and then
    c.fillStyle = '#0a0c16'; c.fillRect(x - 6, y + 11, 13, 14); c.fillRect(x - 4, y + 4, 2, 9); c.fillRect(x + 3, y + 4, 2, 9);   // shoulders and arms
    c.fillStyle = '#1c2034'; c.fillRect(x - 2, y + 6, 5, 6); c.fillStyle = '#05060b'; c.fillRect(x - 4, y, 9, 5); c.fillRect(x - 1, y - 2, 4, 2);   // head, camera
    c.fillStyle = '#7fa6d8'; c.fillRect(x - 2, y + 1, 4, 3);   // its little screen
  });
}

// More of them kneel at both sides of the stage, close enough to be in the shot when it moves in on him. Half as many as out front.
const WINGS = [[112, 203], [372, 205], [94, 212], [392, 213], [126, 195], [82, 201], [404, 202], [70, 211]];
export const wingRow = (fame) => WINGS.slice(0, Math.floor(WINGS.length * fame + 0.3));
export function wings(c, spots) {
  spots.forEach(([x, y]) => {
    const d = x < 240 ? 1 : -1, box = (dx, dy, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(d > 0 ? x + dx : x - dx - w), y + dy, w, h); };   // drawn facing right, mirrored for the other side
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x - 8, y, 17, 2);
    box(-6, -13, 9, 9, '#1a1e2d'); box(-6, -13, 9, 1, '#343b55'); box(-7, -5, 12, 5, '#11141f'); box(3, -5, 3, 5, '#1a1e2d');   // jacket, folded leg, front knee
    box(-4, -20, 6, 7, '#a9764f'); box(-5, -22, 7, 4, '#20160f'); box(1, -13, 5, 3, '#262c40'); box(2, -19, 5, 5, '#07080d'); box(7, -18, 3, 3, '#2d3348'); box(3, -20, 2, 1, '#cfd8ea');   // head, arm, camera and lens
  });
}

let list = null;
export function audience(c, F, L, A) {
  list ||= buildCrowd();
  list.forEach((p) => {
    const mine = Math.min(1, Math.max(0, (F.cheer - (p.p % 1) * 0.35) * 2)), hop = Math.max(0, Math.sin(F.t * p.v * 3 + p.p)) * mine * 5, lean = Math.sin(F.t * 0.5 * p.v + p.p) > 0.4 ? 1 : 0;   // not all of them jump up at once
    const r = Math.round(p.r), x = p.x, y = p.y - Math.round(hop) + (mine ? 0 : lean), [head, coat] = [['#1b1f33', '#121524'], ['#131627', '#0b0d19'], ['#090b15', '#05060d']][p.row];
    const up = Math.round((9 + p.row * 4) * (p.phone ? Math.max(mine, F.phones) : p.arm || p.p > 3 ? mine : 0));
    if (up > 2) { const ax = x + r + 2; c.fillStyle = coat; c.fillRect(ax, y - up, 3 + p.row, up + 8); c.fillStyle = head; c.fillRect(ax, y - up - 2, 3 + p.row, 3); if (p.phone) { c.fillStyle = '#cfe0ff'; c.fillRect(ax - 1, y - up - 7, 5, 6); } }
    c.fillStyle = coat; c.fillRect(x - r - 4, y + r + 2, r * 2 + 8, 40); c.fillRect(x - r - 2, y + r + 1, r * 2 + 4, 1);
    c.fillStyle = rgba(L, 0.35); c.fillRect(x - r - 3, y + r + 2, r * 2 + 6, 1);
    c.fillStyle = head; c.fillRect(x - r, y - r + 2, r * 2, r * 2); c.fillRect(x - r + 1, y - r + 1, r * 2 - 2, 1); c.fillRect(x - r + 2, y - r, r * 2 - 4, 1); c.fillRect(x - 2, y + r, 4, 3);
    if (p.cap) { c.fillStyle = rgba(p.team ? L : A, p.team ? 0.4 : 0.22); c.fillRect(x - r + 1, y - r + 1, r * 2 - 2, Math.round(r * 0.9)); }
    c.fillStyle = rgba(L, 0.5); c.fillRect(x - r + 2, y - r, r * 2 - 4, 1);   // the stage light on their heads
  });
}
