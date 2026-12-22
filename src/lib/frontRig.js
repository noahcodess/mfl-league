// The front and back skeleton: the same drip art as the Drip tab, but cut at the shoulders, elbows, hips, knees and neck so
// he can dance facing the camera. His arms are always joined to his shoulders, however high he puts them. fieldSprite uses
// it for hands up, actSprite for the touchdown celebrations. Also widens and stretches the art for a player's build.
import { W, H, INK } from './uniformDraw.js';
import { viewParts } from './fieldViews.js';
import { sideArt } from './fieldSideArt.js';
import { shade } from './pixels.js';

// Stretches one view for his build: columns cA and cB repeat to widen him, a shin row repeats to make him taller.
export function stretched(look, view) {
  const cut = (look.cut ||= {}); if (cut[view]) return cut[view];
  const raw = viewParts(look, view), w = look.wide || 0, t = look.tall || 0, [cA, cB] = [8, 23], out = {};
  Object.entries(raw).forEach(([name, g]) => {
    const list = []; out[name] = list;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = g.get(x, y); if (!c) continue;
      const ys = y < 46 ? [y] : [y + t], all = y === 45 ? [...ys, ...Array.from({ length: t }, (_, i) => 46 + i)] : ys;
      all.forEach((yy) => {
        if (y < 23) list.push([x + w, yy, c]);
        else if (x < cA) list.push([x, yy, c]);
        else if (x === cA) for (let i = 0; i <= w; i++) list.push([cA + i, yy, c]);
        else if (x < cB) list.push([x + w, yy, c]);
        else if (x === cB) for (let i = 0; i <= w; i++) list.push([cB + w + i, yy, c]);
        else list.push([x + 2 * w, yy, c]);
      });
    }
  });
  return (cut[view] = { parts: out, gw: W + 2 * w, gh: H + t });
}

// A front pose, in degrees. Arms and legs hang at 0 and swing OUT, away from his body, as the number goes up (90 straight
// out, 180 straight up; below 0 crosses in front of him). rU/rF: his right arm (left of the picture), upper and forearm.
// lU/lF: his left. rT/rS, lT/lS: thigh and shin. rK/lK: how far that knee is picked up toward the camera (0 to 9). lean
// and head: how far his body and head tip (toward the right of the picture is up). arms: 1 puts the arms behind his helmet.
// long: how far he's reaching (1.28 is relaxed; more gets his hands up over his helmet).
export const FRONT0 = { lean: 0, head: 0, rU: 8, rF: 4, lU: 8, lF: 4, rT: 0, rS: 0, lT: 0, lS: 0, rK: 0, lK: 0, arms: 0, long: 1.28 };
const CW = 100, CH = 104, OX = 34, OY = 38;
const rad = (d) => (d * Math.PI) / 180;

// One piece ready to turn: its pixels in a small box around its pivot.
function pieceOf(list, pivot) {
  let x0 = 99, y0 = 99, x1 = -99, y1 = -99; list.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); });
  const w = x1 - x0, h = y1 - y0, px = new Array(w * h).fill(null); list.forEach(([x, y, c]) => { px[(y - y0) * w + x - x0] = c; });
  return { x0, y0, x1, y1, w, px, pivot };
}
const ofMap = (p) => pieceOf([...p.px].map(([k, c]) => [...k.split(',').map(Number), c]), p.pivot);

// Turns a piece by deg around its pivot, sitting at `at`, longer by `long` down its length, and paints it on the sheet.
function put(sheet, p, deg, at, tag, long = 1) {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), xs = [], ys = [];
  [[p.x0, p.y0], [p.x1, p.y0], [p.x0, p.y1], [p.x1, p.y1]].forEach(([x, y]) => { const u = x - p.pivot[0], v = (y - p.pivot[1]) * long; xs.push(at[0] + u * c - v * s); ys.push(at[1] + u * s + v * c); });
  for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x < Math.ceil(Math.max(...xs)); x++) {
    const a = x + 0.5 - at[0], b = y + 0.5 - at[1], u = Math.floor(a * c + b * s + p.pivot[0]) - p.x0, v = Math.floor((b * c - a * s) / long + p.pivot[1]) - p.y0;
    if (u < 0 || v < 0 || u >= p.w || v >= p.y1 - p.y0) continue;
    const col = p.px[v * p.w + u], X = x + OX, Y = y + OY; if (!col || X < 0 || Y < 0 || X >= CW || Y >= CH) continue;
    sheet.px[Y * CW + X] = col; sheet.tag[Y * CW + X] = tag;
  }
}
const from = (at, deg, len) => [at[0] - Math.sin(rad(deg)) * len, at[1] + Math.cos(rad(deg)) * len];   // the far end of a limb

// His pieces, cut once per view.
function partsOf(look, view) {
  const key = `rig-${view}`, cut = (look.cut ||= {}); if (cut[key]) return cut[key];
  const { parts, gw } = stretched(look, view), mid = gw / 2, art = sideArt(look, 1), back = view === 'back';
  const body = parts.body.filter(([x, y]) => y >= 23 && !(y >= 28 && y < 40 && (x < 7 || x > gw - 8))), head = parts.body.filter(([, y]) => y < 23);   // the sleeves move with his arms
  const leg = (list) => { const xs = list.map(([x]) => x), m = (Math.min(...xs) + Math.max(...xs) + 1) / 2; return { m, T: pieceOf(list.filter(([, y]) => y <= 47), [m, 41]), S: pieceOf(list.filter(([, y]) => y >= 48), [m, 48]) }; };
  const arm = (u, f) => ({ U: ofMap(u), F: ofMap(f), uLen: u.end[1] - u.pivot[1], fLen: f.end[1] - f.pivot[1] }), R = arm(art.nu, art.nf), L = arm(art.fu, art.ff);
  return (cut[key] = { mid, gw, body: pieceOf(body, [mid, 40.5]), head: pieceOf(head, [mid, 23]), legR: leg(parts.legR), legL: leg(parts.legL), armR: back ? L : R, armL: back ? R : L });
}

// Draws one front (or back) pose. Returns a canvas with footX/footY and hand/hand2, like every other field sprite.
export function frontRig(look, pose, view = 'front') {
  const p = { ...FRONT0, ...pose }, P = partsOf(look, view), sheet = { px: new Array(CW * CH).fill(null), tag: new Array(CW * CH).fill('') }, waist = [P.mid, 40.5];
  const turn = ([x, y]) => { const c = Math.cos(rad(p.lean)), s = Math.sin(rad(p.lean)), a = x - waist[0], b = y - waist[1]; return [waist[0] + a * c - b * s, waist[1] + a * s + b * c]; };
  const leg = (g, sg, T, S, K) => {   // a picked-up knee comes toward the camera: the thigh covers the shin
    const hip = [g.m, 41], kn = from(hip, sg * T, 7 - K * 0.75); put(sheet, g.S, sg * S, [kn[0], kn[1]], 'leg'); put(sheet, g.T, sg * T, hip, 'leg', Math.max(0.35, 1 - K * 0.07));
  };
  leg(P.legR, 1, p.rT, p.rS, p.rK); leg(P.legL, -1, p.lT, p.lS, p.lK);
  const hands = [], arm = (g, sg, x, U, F) => { const at = turn([x, 26.5]), el = from(at, sg * U + p.lean, g.uLen * p.long); put(sheet, g.U, sg * U + p.lean, at, 'arm', p.long); put(sheet, g.F, sg * F + p.lean, el, 'arm', p.long); hands.push(from(el, sg * F + p.lean, g.fLen * p.long - 1)); };
  const arms = () => { arm(P.armR, 1, 5, p.rU, p.rF); arm(P.armL, -1, P.gw - 5, p.lU, p.lF); }, headOn = () => put(sheet, P.head, p.lean + p.head, turn([P.mid, 23]), 'head');
  put(sheet, P.body, p.lean, waist, 'body');
  if (p.arms) { arms(); headOn(); } else { headOn(); arms(); }
  let ground = 0; for (let i = 0; i < CW * CH; i++) if (sheet.tag[i] === 'leg') ground = Math.max(ground, Math.floor(i / CW));
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const ctx = cv.getContext('2d'), near = (i, f) => f(i - 1) || f(i + 1) || f(i - CW) || f(i + CW);
  for (let i = 0; i < CW * CH; i++) {
    const k = sheet.px[i], x = i % CW, y = Math.floor(i / CW);
    const c = k ? (sheet.tag[i] !== 'arm' && near(i, (j) => sheet.tag[j] === 'arm') ? shade(k, 0.45) : k) : near(i, (j) => sheet.px[j]) ? INK : null;   // a dark edge wherever an arm crosses him
    if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); }
  }
  cv.footX = P.mid + OX; cv.footY = ground + 1; cv.hand = [hands[0][0] + OX, hands[0][1] + OY]; cv.hand2 = [hands[1][0] + OX, hands[1][1] + OY];
  return cv;
}
