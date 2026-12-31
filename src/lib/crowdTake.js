// How a play feels to the home crowd, and what both sets of fans do about it: loud before a big snap when the visitors have the ball, up on their feet for anything that helps their team,
// hands on their heads when it doesn't. Whatever is great for one side is awful for the other. The coaches and the benches read the same thing (sidelineCast).

// How good a finished play was for the team that had the ball, from -1 to 1.
export function playFeel(p) {
  const r = p?.result; if (!r) return 0; const d = p.before?.down, gain = r.gain ?? 0;
  if (r.turnover === 'int' || r.turnover === 'fumble') return r.td ? -1 : -0.92;
  if (r.td) return 1; if (r.safety) return -0.95; if (r.turnover === 'downs') return -0.85;
  if (p.kind === 'fg') return r.points ? 0.6 : -0.75; if (p.kind === 'xp') return r.points ? 0.25 : -0.5;
  if (p.kind === 'kickoff' || p.kind === 'punt') return 0; if (p.kind === 'penalty' || p.flagged) return gain > 0 ? 0.3 : -0.35;
  if (p.kind === 'sack') return -0.62; if (d === 3 && !r.firstDown) return -0.5;
  if (gain >= 20) return 0.85; if (r.firstDown) return d >= 3 ? 0.6 : 0.42; if (gain >= 8) return 0.3; if (gain < 0) return -0.35; return 0;
}
const moodOf = (v, age, big) => {   // v: how good it is for them (-1 to 1). age: seconds since it happened
  const s = Math.abs(v), last = v > 0 ? 2.6 + s * 5 : 2 + s * 3.5; if (s < 0.22 || age < 0 || age > last) return null;
  const fade = age > last - 1.6 ? (last - age) / 1.6 : Math.min(1, 0.35 + age / 0.5);   // it takes a moment to go up, and it doesn't stop all at once
  return { act: v > 0 ? (s >= 0.8 || big ? 'party' : 'cheer') : s >= 0.7 ? 'groan' : 'sad', k: Math.max(0, Math.min(1, (0.25 + s * 0.8) * fade)) };
};

// play: the one on screen. prev: the one before it. t: seconds into it. T0: the snap. tEnd: the whistle. at: when it was clear how this one was going (a touchdown the moment he's in).
// belief: how alive the home crowd is (0: they've given up). Returns { home, away }, each { act, k }.
export function crowdTake({ play, prev, t, T0, tEnd, at = null, over = false }) {
  const b = play?.pulse?.b ?? 1, side = (p) => (p?.off === 'home' ? 1 : -1), now = playFeel(play) * side(play), was = playFeel(prev) * side(prev), hit = at ?? (Math.abs(now) >= 0.8 ? tEnd - 0.7 : tEnd - 0.1);
  let h = play && t >= hit ? moodOf(now, t - hit) : prev ? moodOf(was, t + 3.2) : null, a = play && t >= hit ? moodOf(-now, t - hit) : prev ? moodOf(-was, t + 3.2) : null;
  if (!h && !over && play && t < T0 + 1) { const v = (play.pulse?.v ?? 0) / 100, k = play.off === 'away' ? v * (t < 0.8 ? 0.6 : 1) * 1.1 : 0; if (k > 0.22) h = { act: 'noise', k }; else if (play.off === 'home') a ||= { act: 'noise', k: play.before?.down >= 3 ? 0.55 : 0.2 }; }   // their own offense is up, so the home fans hush and you can hear the visitors
  return { home: h || { act: 'watch', k: 0 }, away: a || { act: 'watch', k: 0 }, feel: play && t >= hit ? now : 0, since: t - hit, alive: b };
}
