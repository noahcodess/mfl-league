// Dev server only: tries things out from the address bar (?demoplay=fumble:2 opens the watched game on its second fumble, ?demoseed=9 plays a different game (&demorecv=snm: who gets the ball first), ?democeleb=leap picks the
// touchdown celebration). The real site always gets null.
export const tryOf = (key) => (import.meta.env?.DEV && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get(key) : null);
// The play to open on, or null.
export function tryPlay(plays) {
  const [kind, nth = 1] = (tryOf('demoplay') || '').split(':'); if (!kind) return null; let left = Number(nth);
  const is = { fumble: (p) => p.events.some((e) => e.type === 'fumble'), hometd: (p) => p.result.td && p.after.score.home > p.before.score.home, awaytd: (p) => p.result.td && p.after.score.away > p.before.score.away, fg: (p) => p.kind === 'fg', goal: (p) => p.before.ballOn >= 95 && ['run', 'pass'].includes(p.kind) }[kind] || ((p, i) => i === Number(kind));
  const i = plays.findIndex((p, k) => is(p, k) && --left <= 0); return i < 0 ? null : i;
}
