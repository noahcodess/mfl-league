// What the football looks like: brown, or gold for the Craft Bowl. One drawing for the ball in the air (sceneBall), and one that's built
// into the player carrying it (fieldRig), so his arm really goes around it.
import { piece } from './pixelPiece.js';

export const ART = ['...OOOOO...', '.OOHHBBBOO.', 'OBHHBWBWBBO', 'OBBWWWWWBBO', 'OBBBBWBWBDO', '.OODDDDDOO.', '...OOOOO...'];
const HELD = ['....OOOOOOO....', '..OOHHBBBBBOO..', '.OHHHBBBBBBBBO.', 'OWBHBWBWBWBBBWO', 'OWBBWWWWWWWBBWO', 'OWBBBWBWBWBBDWO', '.OBBBBBBBBBDDO.', '..OODDDDDDDOO..', '....OOOOOOO....'];   // the same ball at the size a player is drawn
const BROWN = { O: '#1a0f08', B: '#8b4a1f', H: '#b8692f', W: '#f4f1e8', D: '#6b3614' };
const GOLD = { O: '#3d2a00', B: '#d9a514', H: '#ffe773', W: '#fffbe6', D: '#9c7208' };
let style = 'brown'; const pieces = {};
export const ballStyle = () => style, ballColors = () => (style === 'gold' ? GOLD : BROWN);
// 'gold' for the Craft Bowl, 'brown' for every other game (the game sets it when it starts).
export function setBallStyle(next) { style = next === 'gold' ? 'gold' : 'brown'; }
// The ball as a piece that can be stamped into a player at any angle.
export function ballPiece() {
  if (pieces[style]) return pieces[style]; const C = ballColors(), P = piece([7.5, 4.5]);
  HELD.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') P.set(x, y, C[ch]); })); return (pieces[style] = P);
}
