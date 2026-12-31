// The award show's nominees on stage, in world units at half size (the stage art is twice their resolution): players in a suit and their team's color as the tie, coaches in
// their own clothes (formalSprite). They walk on from the wings in step, each carrying a little trophy, and turn to face the room on their marks. After the reveal the winner walks to
// the front and lifts his trophy over his head, and the other two walk off. Name plates are drawn after the lighting, at screen resolution.
import { formal, dress, FW, FH, OX, OY } from './formalSprite.js';
import { FRAMES, STRIDE, WALK_CUP, frontHands } from './formalPose.js';
import { drawCup } from './stageProps.js';
import { MARKS } from './stageArt.js';

const FOOT = 124, PACE = 17, SETTLE = 0.5, LEFT = 74, RIGHT = 246, TOGETHER = 5.9;   // how fast they walk, how long to get going (or stop), the two wings, and when all three are on their marks
const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

// entry: { id, name, team, pos }. player: the real player (or null). coach: a coach's look (coachLooks), only for Coach of the Year.
export function makeNominee(entry, { player, coach, team }) {
  return { entry, who: dress(player || { id: entry.id, nationality: 'USA' }, team, coach), color: team?.color || '#c79a3a', teamName: team?.name || '' };
}

const walkTime = (d) => d / PACE + SETTLE;
// A walk of `d` units, u seconds in: how far he's gone, and which drawing. He gets going, holds one pace, and stops with his feet together.
function stroll(d, u) {
  const T = walkTime(d), k = Math.min(T, Math.max(0, u)), gone = k < SETTLE ? (PACE * k * k) / (2 * SETTLE) : k > T - SETTLE ? d - (PACE * (T - k) ** 2) / (2 * SETTLE) : PACE * (k - SETTLE / 2);
  const steps = Math.max(1, Math.round((2 * d) / STRIDE)) / 2;   // whole steps, so he starts and ends standing
  return { gone, walking: u > 0 && u < T, frame: Math.floor((((gone / d) * steps + 0.3) % 1) * FRAMES) };
}

const FRONT_AT = 0.5, NEAR = 5;   // the winner hears his name, then goes. NEAR: how far he comes toward us
// The winner, u seconds after the reveal.
export function winnerAt(mark, u) {
  const d = Math.abs(160 - mark), T = d ? walkTime(d) : 1.5, v = u - FRONT_AT, k = ease(v / T);
  if (!d) return { x: 160, y: FOOT + NEAR * k, walking: v > 0 && v < T, step: v > 0 && v < T ? [1, 0, 2, 0][Math.floor(v * 4.6) % 4] : 0, lift: v - T - 0.15 };
  const s = stroll(d, v), way = Math.sign(160 - mark); return { x: mark + way * s.gone, y: FOOT + NEAR * k, walking: s.walking, face: way, frame: s.frame, lift: v - T - 0.15 };
}

// Where nominee i is at time t. kind: enter | stand | reveal. win: the winner's index. hit: when the winner is revealed. side: which hand the trophy is in (the one toward where he was going).
function placeOf(i, t, kind, win, hit) {
  const mark = MARKS[i], side = i === 2 ? -1 : 1, still = { x: mark, y: FOOT, a: 1, side, t };
  if (kind === 'enter') {
    const from = i === 2 ? RIGHT : LEFT, d = Math.abs(mark - from), u = t - (TOGETHER - walkTime(d)), s = stroll(d, u);
    return { ...still, x: from + side * s.gone, walking: s.walking || u <= 0, face: side, frame: s.frame, a: u <= 0 ? 0 : Math.min(1, s.gone / 7) };
  }
  if (kind !== 'reveal' || win == null || t < hit) return still;
  const u = t - hit; if (i === win) return { ...still, ...winnerAt(mark, u) };
  const way = mark < 160 || (mark === 160 && MARKS[win] > 160) ? -1 : 1, v = u - 1.1, s = stroll(140, v), x = mark + way * s.gone;
  return { ...still, x, walking: v > 0, face: way, frame: s.frame, turn: v, a: Math.max(0, Math.min(1, (way < 0 ? x - 70 : 250 - x) / 18)) };
}

// The trophy going up: 0 at his side, 1 over his head. Up it goes, he holds it there a good while, brings it partway down, and does it again.
function raised(lift) { if (!(lift > 0)) return 0; const p = lift % 4.4, low = lift < 4.4 ? 0 : 0.6; return p < 0.75 ? low + (1 - low) * ease(p / 0.75) : p < 3.5 ? 1 : 1 - 0.4 * ease((p - 3.5) / 0.9); }

function drawOne(ctx, n, at, i) {
  if (at.a <= 0) return;
  ctx.save(); ctx.globalAlpha = at.a;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(at.x, at.y + 0.2, 6, 1.2, 0, 0, Math.PI * 2); ctx.fill();   // shadow
  const sideways = at.walking && at.face, up = Math.round(raised(at.lift) * 12) / 12, way = sideways ? at.face : at.side, blink = (at.t * 1.03 + i * 1.7) % 3.9 < 0.13;
  const cv = formal(n.who, sideways ? { pose: 'side', frame: at.frame, blink } : { pose: 'front', up, step: at.step || 0, blink });
  ctx.save(); ctx.translate(at.x, at.y); ctx.scale(way, 1); ctx.drawImage(cv, -(OX + 16) / 2, -(OY + 55) / 2, FW / 2, FH / 2); ctx.restore();
  const spot = ([x, y], w) => [at.x + (w * (x - 15.5)) / 2, at.y + (y - 54) / 2], [hx, hy] = spot(sideways ? WALK_CUP : frontHands(up).cup, way);
  let x = hx, y = hy; if (sideways && at.turn < 0.3 && at.face !== at.side) { const [ox, oy] = spot(frontHands(0).cup, at.side), k = ease(at.turn / 0.3); x = ox + (hx - ox) * k; y = oy + (hy - oy) * k; }   // turning to go: it swaps hands
  drawCup(ctx, x, y + 0.5 - (up === 1 ? Math.abs(Math.sin(at.t * 3.4)) * 0.7 : 0), 0.4 + 0.2 * up);
  ctx.restore();
}

// nominees: from makeNominee. Returns where each one is (for the name plates).
export function drawNominees(ctx, nominees, t, kind, win, hit = 0) {
  const places = nominees.map((n, i) => placeOf(i, t, kind, win, hit));
  places.map((at, i) => [at, i]).sort((a, b) => a[0].y - b[0].y).forEach(([at, i]) => drawOne(ctx, nominees[i], at, i));
  return places;
}

// Name plates under each nominee with their team's logo, at screen resolution. xf: from camXf. logos: teamId -> Image.
// only: draw just this nominee's plate (the winner's, after the reveal).
export function drawPlates(ctx, nominees, places, xf, alpha = 1, logos = {}, only = null) {
  const { s, X, Y } = xf;
  nominees.forEach((n, i) => {
    const at = places[i]; if (!at || at.a <= 0.05 || at.walking || alpha <= 0 || (only != null && i !== only)) return;
    const w = 22.5 * s, h = 6.4 * s, img = only != null ? logos[n.entry.team] : null, x = X(at.x) - w / 2 + (img ? 2 * s : 0), y = Y(at.y + 2.5);   // the logo rides on a lone winner's plate
    ctx.save(); ctx.globalAlpha = Math.min(at.a, alpha);
    ctx.fillStyle = 'rgba(14,10,8,0.92)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 1.9 * s); ctx.fill();
    if (img?.complete && img.width) {   // the team logo badge on the plate's left end
      const ls = 7.6 * s, lx = x - ls * 0.62, ly = y + h / 2 - ls / 2;
      ctx.fillStyle = 'rgba(10,6,14,0.9)'; ctx.beginPath(); ctx.arc(lx + ls / 2, ly + ls / 2, ls * 0.56, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = n.color; ctx.lineWidth = Math.max(1, 0.35 * s); ctx.stroke();
      ctx.imageSmoothingEnabled = false; ctx.drawImage(img, lx + ls * 0.12, ly + ls * 0.12, ls * 0.76, ls * 0.76);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.font = `800 ${2.3 * s}px 'Inter', system-ui, sans-serif`; ctx.fillText(n.entry.name, x + w / 2 + (img ? 1.4 : 0.45) * s, y + h * 0.37, w - (img ? 5 : 2.5) * s);
    ctx.fillStyle = '#f0cc70'; ctx.font = `600 ${1.55 * s}px 'Inter', system-ui, sans-serif`;
    ctx.fillText([n.entry.pos, n.teamName].filter((v, k, a) => v && a.indexOf(v) === k).join(' · '), x + w / 2 + (img ? 1.4 : 0.45) * s, y + h * 0.75, w - (img ? 5 : 2.5) * s);
    ctx.restore();
  });
}

// A team-logo badge floating beside each nominee's shoulder, at screen resolution.
export function drawBadges(ctx, nominees, places, xf, alpha = 1, logos = {}, only = null) {
  const { s, X, Y } = xf;
  nominees.forEach((n, i) => {
    const at = places[i], img = logos[n.entry.team];
    if (!at || at.a <= 0.05 || alpha <= 0 || !img?.complete || !img.width || (only != null && i !== only)) return;
    const r = 3.3 * s, cx = X(at.x + 9), cy = Y(at.y - 20 + Math.sin(at.t * 2 + i) * 0.4);
    ctx.save(); ctx.globalAlpha = Math.min(at.a, alpha);
    ctx.fillStyle = 'rgba(10,6,14,0.88)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = n.color; ctx.lineWidth = Math.max(1, 0.32 * s); ctx.stroke();
    ctx.imageSmoothingEnabled = false; ctx.drawImage(img, cx - r * 0.72, cy - r * 0.72, r * 1.44, r * 1.44);
    ctx.restore();
  });
}
