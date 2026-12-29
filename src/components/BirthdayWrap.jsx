import React, { useState } from 'react';
import PixelCake from './PixelCake.jsx';
import BirthdaySky from './BirthdaySky.jsx';
import BirthdayFive from './BirthdayFive.jsx';
import BirthdayPeople from './BirthdayPeople.jsx';
import HallClass from './HallClass.jsx';
import HallOpen from './HallOpen.jsx';
import useNextUp from './useNextUp.js';
import { playShow } from './BirthdayStart.jsx';
import { currentSeason, getTeam } from '../data/teams.js';
import { viewerTeam } from '../data/viewer.js';
import { useFarewell, useTributes } from '../data/farewell.js';
import { useHallClass } from '../data/hallOfFame.js';
import { links } from '../lib/router.js';
import { farewellNow } from '../data/farewellCeremony.js';

const OUT = [0, 0, 0, 0, 0];

// Birthday & Farewell once the ceremony is over: the morning after. A quiet banner (the candles are out, the sun is up) with
// what's next, the new Hall of Famers, the five best careers, then everyone who retired. Coaches also get a tab with just their own team's.
export default function BirthdayWrap({ canControl, onOpen }) {
  const season = currentSeason(), farewell = useFarewell(season), retired = farewell?.retired || [], top = useTributes(retired, season), next = useNextUp('birthday'), mine = viewerTeam(), n = retired.length, inn = useHallClass(season), [open, setOpen] = useState(null);
  const line = (p) => `${p.position} · Retired at ${p.retiredAge}`, ours = mine ? retired.filter((p) => p.lastTeamId === mine) : [];
  const tabs = [{ key: 'all', label: 'Everyone', list: retired, line, empty: farewell ? 'Nobody retired this year.' : 'Loading...' }, mine && { key: 'mine', label: getTeam(mine)?.nickname || 'My team', list: ours, line, empty: 'Nobody from your team retired.' }].filter(Boolean);
  return (
    <div className="bday wrap">
      <header className="bwr-hero">
        <BirthdaySky mood="day" />
        <PixelCake className="home" lit={OUT} />
        <div className="bwr-text">
          <span className="bfw-pill">✓ Ceremony complete</span>
          <h1>{n ? 'Thank you, legends' : 'Everyone\'s back'}</h1>
          <p>{farewell ? (n ? `${n} player${n === 1 ? '' : 's'} retired. The rest of the league is a year older, and Season ${season} is on.` : `Nobody retired, and everyone is a year older. Season ${season} is on.`) : ' '}</p>
          <div className="bwr-row">
            {next && <span className="bfw-pill" title={next.when}>Next: {next.label} <b>{next.text}</b></span>}
            {canControl && <button className="bwr-replay" onClick={playShow}>{farewellNow().finished ? '↺ Replay the show' : '▶ Play the show'}</button>}
          </div>
        </div>
      </header>
      {inn?.length > 0 && <div className="hall-strip"><HallClass season={season} title="New Hall of Famers" players={inn} onOpen={setOpen}><a href={links.hall}>Visit the Hall of Fame</a></HallClass><HallOpen player={open} onClose={() => setOpen(null)} /></div>}
      <BirthdayFive top={top} onOpen={onOpen} />
      <div className="bwr-list"><h2>The Season {season} retirement class</h2><BirthdayPeople tabs={tabs} onOpen={onOpen} wide /></div>
    </div>
  );
}
