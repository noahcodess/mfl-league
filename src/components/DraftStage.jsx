import React, { useEffect, useRef, useState } from 'react';
import DraftLed from './DraftLed.jsx';
import DraftPickCard from './DraftPickCard.jsx';
import { buildDraftStage, SW, SH } from '../lib/draftStageArt.js';
import { renderDraftStage, makeFlow, BEATS, lightOf } from '../lib/draftStageView.js';
import { revealStyle, revealSeconds } from '../lib/draftClock.js';
import { getTeam } from '../data/teams.js';

const still = { cv: null };

// The draft show, for the commissioner's shared screen: the pixel stage lit in the color of the team on the clock, its LED wall (DraftLed), and every pick walking
// out to it with his graphic (DraftPickCard). Round 1 reveals fill the screen, early round 2 happens right on the stage, and after that he's shown on the LED wall (draftClock says who gets what). A tap ends a reveal early.
// full: always fill the window (screen sharing). waiting: prospects standing on stage before the draft.
export default function DraftStage({ info, season, draftAt, now, waiting, full, children }) {
  const ref = useRef(null), live = useRef(null), [gone, setGone] = useState(null), [, tick] = useState(0);
  const pick = info.revealing && info.revealing.id !== gone ? info.revealing : null, variant = pick ? revealStyle(pick) : null;
  const seen = useRef(null); if (pick && seen.current?.id !== pick.id) seen.current = { id: pick.id, at: performance.now() - Math.max(0, now - Date.parse(pick.reveal_at)) };   // in step with the league's clock, even if he opened it halfway through
  const id = pick?.team_id || (info.countdown > 0 && info.last?.team_id) || info.current?.team_id, team = info.phase === 'pre' || info.phase === 'done' ? null : getTeam(id);
  live.current = { team, mode: pick ? 'reveal' : 'idle', pick, variant, at: seen.current?.at, waiting: info.phase === 'pre' ? waiting : null, hype: info.countdown > 0 ? 0.6 : 0, slot: info.countdown > 0 ? info.last : info.current };
  const u = pick ? (performance.now() - seen.current.at) / 1000 : 0, landed = pick && u >= BEATS[variant].stop, wide = pick && (variant === 'full' || variant === 'big');
  useEffect(() => {
    const cv = ref.current, c = cv.getContext('2d'); still.cv ||= buildDraftStage();
    const flow = makeFlow(), calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;   // calm: hardly any camera flashes
    let raf = 0, on = true, last = performance.now();
    const frame = (ms) => { const dt = Math.min(0.1, Math.max(0, (ms - last) / 1000)); last = ms; if (on) { const s = live.current; renderDraftStage(c, still.cv, flow, dt, { ...s, calm, u: s.pick ? (ms - s.at) / 1000 : 0 }); } raf = requestAnimationFrame(frame); };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; }); io.observe(cv); raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);
  useEffect(() => { if (!pick) return undefined; const t = setInterval(() => tick((n) => n + 1), 120); return () => clearInterval(t); }, [pick?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const style = { '--led': lightOf(team), '--tc': team?.color || '#2b3a78', '--ta': team?.accent || '#fff', '--end': pick ? `${revealSeconds(pick) - 0.6}s` : undefined };
  return (
    <section className={`dstage${full ? ' full' : ''}${wide ? ' wide' : ''}${landed && wide ? ' close' : ''}`} style={style} onClick={pick ? () => setGone(pick.id) : undefined}>
      <div className="dstage-cam">
        <canvas ref={ref} width={SW} height={SH} aria-label={`Season ${season} MFL Draft stage`} />
        <div className="dstage-led"><DraftLed info={info} season={season} draftAt={draftAt} now={now} reveal={pick && { pick, landed, onWall: variant === 'screen' }} /></div>
      </div>
      {landed && variant !== 'screen' && <DraftPickCard key={pick.id} pick={pick} variant={variant} />}
      {!pick && children}
    </section>
  );
}
