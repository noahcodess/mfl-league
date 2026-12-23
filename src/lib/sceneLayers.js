// Who's in front of who. Everybody is drawn back to front by where his feet are, so a runner cutting inside really goes behind the
// lineman on the near side of him and in front of the one on the far side. Two men side by side keep their order (they never flicker), a man on
// the ground is under the men standing over him, and when somebody has his arms around the ball carrier one arm goes behind him and one in front.
const LIE = 0.3, STICK = 0.16;   // yards: how far back a man on the turf counts, and how far somebody has to move before he changes places

// list: players and officials. Returns them in drawing order.
export function backToFront(S, list) {
  for (const a of list) {
    const y = a.y - (a.down ? LIE : 0); a.depth = a.depth == null || Math.abs(y - a.depth) > 1.5 ? y : Math.max(y - STICK, Math.min(y + STICK, a.depth));
  }
  const out = [...list].sort((m, n) => m.depth - n.depth || (m.id > n.id ? 1 : -1));
  for (const h of S.piles || []) {   // a pile: each one right on top of the one he landed on
    const at = out.indexOf(h.under), it = out.indexOf(h.top); if (at < 0 || it < 0 || it > at || !h.top.down) continue; out.splice(it, 1); out.splice(out.indexOf(h.under) + 1, 0, h.top);
  }
  return out;
}
// The men holding on to him from behind (on the screen): their near arm is drawn again on top of him.
export const armsAround = (S, a) => (S.holds || []).filter((h) => h.c === a && h.d.depth <= a.depth).map((h) => h.d);
export function grab(S, c, d, kind) { S.holds = (S.holds || []).filter((h) => h.d !== d); S.holds.push({ c, d, kind }); d.lookTo = Math.sign(c.x - d.x) || d.homeFace; }
export function letGo(S, d) { S.holds = (S.holds || []).filter((h) => h.d !== d); d.lookTo = null; }
export const onTopOf = (S, top, under) => { if (top && under) (S.piles ||= []).push({ top, under }); };
