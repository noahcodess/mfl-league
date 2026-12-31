// Coach free agency: every coach looking for a job, best first. Tap one for his card. A real coach can scout him, hire him as his assistant, or let his assistant go; the commissioner hires head
// coaches for bot teams from the Desk (pickFor: that team, onPicked: done).
import React, { useState } from 'react';
import CoachSprite from './CoachSprite.jsx';
import CoachModal from './CoachModal.jsx';
import StarRating from './StarRating.jsx';
import TeamBadge from './TeamBadge.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import { Loading } from './LoadingScreen.jsx';
import { COACH_RATINGS, coachStars, useCoaches } from '../data/coaches.js';
import { useCoachMarket, scoutCoach, hireCoach, letCoachGo } from '../data/coachMarket.js';
import { getTeam } from '../data/teams.js';

const best = (r) => [...COACH_RATINGS].sort(([a], [b]) => (r[b] || 0) - (r[a] || 0)).slice(0, 2).map(([, l]) => l.toLowerCase()).join(' and ');

function Row({ c, pot, team, onOpen }) {
  const was = [...new Set((c.stints || []).map((s) => s.t))].map(getTeam).filter(Boolean).slice(-4);
  return (
    <li>
      <button type="button" className="cmk" onClick={onOpen}>
        <span className="cmk-face"><CoachSprite coach={c} team={team} height={104} /></span>
        <span className="cmk-who"><b>{c.name}</b><small>Best at {best(c.ratings)}</small></span>
        <span className="cmk-was" title={was.length ? `Coached ${was.map((t) => t.name).join(', ')}` : ''}>{was.length ? was.map((t) => <TeamBadge key={t.id} team={t} size="sm" />) : <small>First job</small>}</span>
        <span className="cmk-stars"><StarRating value={coachStars(c.ratings)} />{pot != null && <small>Potential <StarRating value={pot} elite={pot === 5} /></small>}</span>
      </button>
    </li>
  );
}

export default function CoachMarket({ viewer, pickFor, onPicked }) {
  const my = viewer?.role === 'coach' && viewer.team_id ? getTeam(viewer.team_id) : null, m = useCoachMarket(viewer && `${viewer.user_id}-${viewer.team_id}`), coaches = useCoaches(), [open, setOpen] = useState(null), [err, setErr] = useState('');
  if (!m) return <Loading />;
  const mate = my && coaches?.[my.id]?.assistant, c = open && (m.pool.find((x) => x.coach_id === open) || (mate?.coach_id === open ? mate : null)), pot = c && m.pots[c.coach_id], isMate = c && mate?.coach_id === c.coach_id;
  const scout = async () => { setErr(''); try { await scoutCoach(c.coach_id); } catch (e) { setErr(e.message); } };
  const hire = async () => { await hireCoach(c.coach_id, pickFor?.id || null); setOpen(null); onPicked?.(c); };
  const acts = c && (my || pickFor) && (
    <div className="pcard-actions">
      {isMate ? <ConfirmButton className="btn ghost" label="Let him go" title={`Let ${c.name} go?`} yes="Let him go" tone="bad" text="He goes back to coach free agency, and another team can hire him right away." onConfirm={async () => { await letCoachGo(); setOpen(null); }} />
        : <ConfirmButton className="btn" label={pickFor ? `Hire him for the ${pickFor.nickname || pickFor.name}` : 'Hire as my assistant'} title={`Hire Coach ${c.name}?`} yes="Hire him" tone="go" tc={(pickFor || my)?.color} onConfirm={hire}
          text={pickFor ? 'He takes over right away. Their old coach goes to coach free agency.' : [`He starts right away and helps wherever he's better than you. No contract, and nothing on your cap.`, mate && `${mate.name} goes back to coach free agency.`]} />}
      {my && !isMate && pot == null && <button type="button" className="btn ghost" disabled={!m.scouts} onClick={scout}>Scout him ({m.scouts} left)</button>}
      {err && <p className="notice bad">{err}</p>}
    </div>
  );
  return (
    <section className={pickFor ? 'cmk-pick' : 'mt-sec'}>
      {!pickFor && <header><h2>Coaches</h2><p>{m.pool.length} looking for a team{my && <>, <b title="The same scouts you use on free agents">{m.scouts} scout{m.scouts === 1 ? '' : 's'} left</b></>}</p></header>}
      {my && <p className="cmk-how">You're the head coach. Hire one of these as your assistant and he fills in what you're weakest at.</p>}
      {mate && <><h3 className="cmk-h">Your assistant</h3><ul className="cmks">{<Row c={mate} pot={m.pots[mate.coach_id]} team={my} onOpen={() => setOpen(mate.coach_id)} />}</ul><h3 className="cmk-h">Looking for a team</h3></>}
      <ul className="cmks">{m.pool.map((x) => <Row key={x.coach_id} c={x} pot={m.pots[x.coach_id]} onOpen={() => { setErr(''); setOpen(x.coach_id); }} />)}</ul>
      {c && <CoachModal coach={c} team={isMate ? my : null} role={isMate ? 'Assistant coach' : 'Free agent'} extra={acts} onClose={() => setOpen(null)} />}
    </section>
  );
}
