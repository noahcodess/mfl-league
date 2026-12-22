import React, { useState } from 'react';
import PixelCake from './PixelCake.jsx';
import BirthdaySky from './BirthdaySky.jsx';
import BirthdayCountdown from './BirthdayCountdown.jsx';
import BirthdayStart from './BirthdayStart.jsx';
import BirthdayPeople from './BirthdayPeople.jsx';
import { getAllPlayers } from '../data/players.js';
import { currentSeason } from '../data/teams.js';
import { farewellNow, OPENS_EARLY } from '../data/farewellCeremony.js';

const WHAT = [['🎂', 'Everyone turns a year older', 'Every player in the league, all at once.'], ['⭐', '25 and under can grow', 'Up a star, as far as their potential goes. 25 year olds can slip instead, and 26 and 27 don\'t grow.'], ['👋', 'Some say goodbye', 'Every 27 year old retires, and a few 26 year olds retire early.']];

// Birthday & Farewell before anyone knows who retired: the cake at sunset with the countdown. The commissioner gets the
// Start button (BirthdayStart); coaches are told to join the Discord call, where he shares the show. ran: the show is on right now.
export default function BirthdaySoon({ ran, canControl, reload, onOpen }) {
  const { at } = farewellNow(), [left, setLeft] = useState(at ? Date.parse(at) - Date.now() : 0), soon = at && left <= OPENS_EARLY;
  const watch = getAllPlayers().filter((p) => p.teamId && p.age >= 26).sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name)), role = (p) => `${p.position}${p.number != null ? ` · #${p.number}` : ''} · Age ${p.age}`;
  const tabs = [{ key: 'last', label: 'Retiring', note: 'They\'re 27, so this is goodbye. All of them are honored at the ceremony.', list: watch.filter((p) => p.age >= 27), line: role, empty: 'Nobody is 27 this year.' },
    { key: 'maybe', label: 'Could retire', note: 'They\'re 26. About 1 in 5 of them retires early, and nobody knows who until the ceremony.', list: watch.filter((p) => p.age === 26), line: role, empty: 'Nobody is 26 this year.' }];
  const onAir = ran && !canControl;
  return (
    <div className={`bday${onAir ? ' on-air' : ''}`}>
      <header className="bfw-hero">
        <BirthdaySky mood="dusk" />
        <div className="bfw-top"><span className="bfw-pill">Season {currentSeason()}</span>{onAir && <span className="bfw-pill air"><i className="live-pulse" />Happening now</span>}</div>
        <PixelCake className="home" />
        <div className="bfw-title">
          <h1>{onAir ? 'The ceremony is on' : 'Birthday & Farewell'}</h1>
          <p>{ran ? (canControl ? 'Everyone is a year older. The show is ready when you are.' : 'The retirement class is being honored right now.') : 'The league turns a year older, and we say goodbye to the players who are done.'}</p>
          {!ran && (at ? <BirthdayCountdown at={at} onTick={setLeft} /> : !canControl && <p className="bfw-tip">The date is coming soon.</p>)}
          {canControl ? <BirthdayStart key={at || 'none'} at={at} left={left} ran={ran} reload={reload} />
            : (ran || at) && <p className="bfw-call"><b>📞 {ran || soon ? 'Join the Discord call now' : 'Join the Discord call'}</b><span>{ran ? 'Everyone who retired shows up here the moment it ends.' : soon ? 'It\'s about to start. The full ceremony is shown there.' : 'The full ceremony is shown there, live.'}</span></p>}
        </div>
      </header>
      {!ran && <ul className="bfw-what">{WHAT.map(([icon, b, s]) => <li key={b}><i>{icon}</i><span><b>{b}</b><small>{s}</small></span></li>)}</ul>}
      {!(ran && canControl) && <BirthdayPeople tabs={tabs} onOpen={onOpen} />}   {/* once it has run, the commissioner's lists would give it away on a shared screen */}
    </div>
  );
}
