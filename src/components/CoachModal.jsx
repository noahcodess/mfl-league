// A coach's card, built like a player's: him in his team's colors, his facts in one bar, then tabs for what he does for a team, his front office, his scheme, his career and (your own coach) his
// outfit. Works for a head coach, an assistant and a coach looking for a job (no team). start: the tab to open on. extra: buttons under the facts (scout, hire).
import React, { useState } from 'react';
import Modal from './Modal.jsx';
import Tabs from './Tabs.jsx';
import CoachSprite from './CoachSprite.jsx';
import CoachOutfit from './CoachOutfit.jsx';
import CoachScheme from './CoachScheme.jsx';
import CoachImpact from './CoachImpact.jsx';
import CoachBrain from './CoachBrain.jsx';
import CoachCareer from './CoachCareer.jsx';
import CoachKeyPlays from './CoachKeyPlays.jsx';
import { useSession } from '../data/session.js';
import StarRating from './StarRating.jsx';
import { coachStars } from '../data/coaches.js';
import { useCoachMarket } from '../data/coachMarket.js';
import { useTrophyCase } from '../data/trophyCase.js';
import { useCoachedTeams } from '../data/coached.js';
import { archetype } from '../lib/botBrain.js';
import { schemeName, OFFENSES, DEFENSES } from '../lib/schemes.js';

export default function CoachModal({ coach, team, role = 'Head coach', mine, start, extra, onClose, onSaved }) {
  const viewer = useSession()?.profile, boss = viewer?.role === 'commissioner' || !!viewer?.site_owner;
  const [preview, setPreview] = useState(null), human = useCoachedTeams().includes(team?.id) && role === 'Head coach', person = human || String(coach.coach_id).startsWith('p-');
  const pot = useCoachMarket(team?.id)?.pots?.[coach.coach_id], rec = useTrophyCase()?.coaches?.find((c) => c.coach === coach.name), s = coach.scheme || {}, head = team && role === 'Head coach', arch = coach.arch || coach.brain?.archetype;
  const facts = [
    ['Record', rec ? `${rec.w}-${rec.l}` : 'None yet'], ['Craft Bowls', rec?.titles || 0],
    head ? ['Offense', schemeName(OFFENSES, s.offense)] : ['Style', archetype(arch).name], head ? ['Defense', schemeName(DEFENSES, s.defense)] : ['Available since', `Season ${coach.since ?? '-'}`],
    person ? ['Potential', 'No limit'] : ['Potential', pot != null ? <StarRating value={pot} elite={pot === 5} /> : <span className="dim" title="Scout him in coach free agency to see it">Hidden</span>],
  ].filter(([k]) => k !== 'Available since' || role === 'Free agent');
  return (
    <Modal onClose={onClose} className="pcard ccard" style={{ '--team': team?.color || '#5b4a3c', '--team-accent': team?.accent || '#f6f1ea' }}>
      <button className="modal-x" onClick={onClose} aria-label="Close">×</button>
      <div className="pcard-head">
        <span className="ccard-stand"><CoachSprite coach={coach} team={team} looks={preview} height={148} bob /></span>
        <div>
          <div className="pcard-num">{role}{head && !human ? (team.reserved ? ', holding the seat' : ', bot') : ''}</div>
          <h2>Coach {coach.name}</h2>
          <div className="pcard-team">{team?.name || 'Looking for a team'}</div>
          <StarRating value={coachStars(coach.ratings)} showNumber />
          {head && !person && coach.hot >= 2 && <span className="ccard-hot">On the hot seat</span>}
        </div>
      </div>
      <div className="pcard-grid bio ccard-bio">{facts.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
      {extra}
      <Tabs look="line" initial={start} tabs={[
        { key: 'coaching', label: 'Coaching', render: () => <CoachImpact ratings={coach.ratings} assistant={head ? coach.assistant : null} /> },
        ...(head ? [{ key: 'office', label: 'Front office', render: () => <CoachBrain teamId={team.id} /> }, { key: 'scheme', label: 'Scheme', render: () => <CoachScheme coach={coach} team={team} mine={mine} onSaved={onSaved} /> }] : []),
        { key: 'career', label: 'Career', render: () => <CoachCareer name={coach.name} stints={coach.stints} /> },
        ...(boss && person && role === 'Head coach' ? [{ key: 'keyplays', label: 'Key plays', render: () => <CoachKeyPlays coachId={coach.coach_id} /> }] : []),
        ...(mine ? [{ key: 'outfit', label: 'Outfit', render: () => <CoachOutfit coach={coach} team={team} onPreview={setPreview} onSaved={onSaved} /> }] : []),
      ]} />
    </Modal>
  );
}
