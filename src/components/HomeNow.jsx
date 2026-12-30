// Home → Right now: what the league is doing at this moment in one card (with a countdown to what's next, if there's a date), and where that is in the league year.
import React from 'react';
import useNextUp from './useNextUp.js';
import { YEAR, yearNow } from '../lib/leagueYear.js';
import { STAGES } from '../lib/liveStage.js';
import { currentSeason, offseasonStep } from '../data/teams.js';
import { links } from '../lib/router.js';

const SAY = {
  history: 'The Craft Bowl is over and the season is going into the record books.', birthday_soon: 'Every player turns a year older, and a few of the oldest ones say goodbye to the game.',
  birthday: 'Every player just turned a year older, and the ones who are done have said goodbye.', resign: 'Teams are trying to keep the players whose deals ran out, before anyone else can call them.',
  fa: 'Players without a team are up for grabs. Teams bid, and every player picks where he goes.', draft: 'The best college players are finding out where they\'ll play, one pick at a time.',
  camp: 'Practice games while everybody gets ready for Week 1. Nothing counts yet.', season: 'Twelve weeks, and every win matters. The best teams make the playoffs.',
  awards: 'The season\'s best players are about to get their trophies.', playoffs: 'Win or go home, all the way to the Craft Bowl.',
};

export default function HomeNow({ stage, air }) {
  const s = STAGES[stage], next = useNextUp(stage), { at: real, week } = yearNow(), at = stage === 'draft' ? 3 : real === -1 && offseasonStep() === 0 ? 0 : real;   // birthdays are up: that's where the league is
  const title = stage === 'season' ? `Week ${week}` : stage === 'birthday_soon' ? 'Birthday & Farewell' : s.title, up = Math.floor(at) + 1;
  return (
    <section className="hm-now">
      <div className="hm-stage">
        <i aria-hidden="true">{s.icon}</i>
        <div><small>Season {currentSeason()}, right now</small><h2>{title}</h2><p>{SAY[stage]}</p></div>
        {next && next.left > 0 && <div className="hm-count"><small>{next.label} in</small><b>{next.text}</b><small>{next.when}</small></div>}
        <a className={`hm-live${air ? ' on' : ''}`} href={links.live}>{air ? 'Watch it live' : 'See it on Live'}</a>
      </div>
      <ol className="hm-year" aria-label="The league year">{YEAR.map((n, i) => <li key={n} className={i === at ? 'now' : i < at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}><i /><b>{n}</b>{(i === at || i === up) && <small>{i === at ? 'Now' : 'Next'}</small>}</li>)}</ol>
    </section>
  );
}
