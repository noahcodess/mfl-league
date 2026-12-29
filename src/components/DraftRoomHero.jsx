import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import ClockRing from './ClockRing.jsx';
import DraftNextBar from './DraftNextBar.jsx';
import { getTeam } from '../data/teams.js';
import { drafteeUrl } from '../lib/drafteeSprite.js';
import { outYet } from '../lib/draftClock.js';
import { whenText, untilText } from '../data/schedule.js';

const nth = (s) => `Round ${s.round}, pick ${s.slot}`;

// The top of the coach's draft room: the countdown with the best prospects waiting in their suits, then who's on the clock and how long they have, and the player
// for a few seconds after each pick. The show itself (the walk, the grades) is only on the commissioner's shared screen.
export default function DraftRoomHero({ info, season, draftAt, now, myTeamId, prospects, onOpen, onPickNow }) {
  const next = info.countdown > 0 ? info.last : info.revealing, got = next && outYet(next, now) ? next : null, coming = next && !got, slot = next || info.current, live = info.phase === 'live' || info.phase === 'paused', team = live && slot ? getTeam(slot.team_id) || { name: slot.team_id } : getTeam(myTeamId), mine = live && slot?.team_id === myTeamId;
  const style = { '--tc': team?.color || '#2b3a78', '--ta': team?.accent || '#fff' }, via = live && slot && slot.original_team_id !== slot.team_id ? getTeam(slot.original_team_id) : null;
  if (!live) {
    const left = draftAt ? Date.parse(draftAt) - now : null, done = info.phase === 'done';
    return (
      <header className="drh" style={style}>
        <div className="drh-top">
          <div className="drh-say">
            <p>Season {season}</p><h1>{done ? 'The draft is over' : 'MFL Draft'}</h1>
            <p className="drh-line">{done ? `${info.made} players have a new home. Everyone else is a free agent.` : left == null ? "The date isn't set yet. Scout who you like and build your watch list." : left > 0 ? 'Get your board ready. When you\'re on the clock, you pick right here.' : 'Waiting for the commissioner to start it.'}</p>
            {!done && left > 0 && <p className="fclock" title={whenText(draftAt)}><b className={left < 900e3 ? 'soon' : ''}>{untilText(left)}</b><span>{whenText(draftAt)}</span></p>}
            {!done && left != null && <p className="drh-call"><b>Join the Discord call</b>The draft show is shared there. Your picks happen on this page.</p>}
          </div>
          {!done && <ul className="fline">{prospects.slice(0, 5).map((p, i) => <li key={p.id} style={{ '--i': i }}><button type="button" onClick={() => onOpen(p)}><span className="fline-tag none"><b>{p.boardRank}</b></span><img src={drafteeUrl(p, null, 'stand')} alt="" width="96" height="168" /><span className="fline-name"><b>{p.name.split(' ').slice(1).join(' ') || p.name}</b><small>{p.position}</small></span></button></li>)}</ul>}
        </div>
      </header>
    );
  }
  const wait = coming || info.pickState !== 'clock', p = got?.player;
  return (
    <header className={`drh live${mine ? ' mine' : ''}`} style={style} key={`${got ? 'g' : ''}${slot.pick_no}`}>
      <div className="drh-clock">
        <span className="drh-logo"><TeamBadge team={team} size="xl" /></span>
        <div className="drh-say">
          {got ? <><p>{mine ? 'You drafted' : `The ${team.name} drafted`}</p><h2>{p?.name}</h2><p>{p?.position}, {p?.college}. {nth(got)}</p></>
            : <><p>{info.phase === 'paused' ? 'Paused' : mine && !wait && !info.reveal ? 'Your turn' : wait ? 'The pick is in' : info.reveal ? 'Up next' : 'On the clock'}</p><h2>{mine && !wait ? "You're on the clock" : team.name}</h2><p>{nth(slot)}{via ? `, from the ${via.name}` : ''}</p>
              {mine && wait && <p className="drh-sent"><b>{!coming && info.pickState === 'in' ? 'Your pick is with the commissioner' : 'Accepted'}</b>{!coming && info.pickState === 'in' ? 'He has to accept it before it counts.' : 'Watch the call. He\'s about to be announced.'}</p>}
              {mine && !wait && !info.timeUp && <button type="button" className="mt-go" onClick={onPickNow}>Go to your board</button>}
              {mine && !wait && info.timeUp && <p className="drh-sent"><b>Your time ran out</b>The commissioner decides what happens with this pick.</p>}</>}
        </div>
        {got && p ? <img className="drh-pick" src={drafteeUrl(p, team, 'hold', { cap: true, number: p.number })} alt="" width="112" height="196" /> : !wait && <ClockRing left={info.left} full={info.full} paused={info.phase === 'paused'} size={148} />}
      </div>
      <DraftNextBar slots={info.upNext} myTeamId={myTeamId} />
    </header>
  );
}
