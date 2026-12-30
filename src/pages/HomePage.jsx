// Home: the league for a fan. Plays looping behind the name of the league, where the league is right now, the latest news and all 16 teams. (A coach's Home is My Team.)
import React from 'react';
import HomeFilm from '../components/HomeFilm.jsx';
import HomeNow from '../components/HomeNow.jsx';
import BecomeCoach from '../components/BecomeCoach.jsx';
import NewsRow from '../components/NewsRow.jsx';
import { byNick } from '../components/TeamPicker.jsx';
import { useTimeline } from '../data/leagueTimeline.js';
import { useDraftLive } from '../data/draftRoom.js';
import { useOnAir } from '../data/onAir.js';
import { currentPhase, currentWeek, offseasonStep } from '../data/teams.js';
import { liveStage } from '../lib/liveStage.js';
import { nick } from '../lib/boothTips.js';
import { links } from '../lib/router.js';

export default function HomePage() {
  const stories = useTimeline(), draft = useDraftLive(0, 60000), air = useOnAir(), stage = liveStage({ phase: currentPhase(), step: offseasonStep(), draft, week: currentWeek() });
  const news = (stories || []).filter((s) => s.big).concat((stories || []).filter((s) => !s.big)).slice(0, 5);
  return (
    <div className="hm mt">
      <section className="hm-hero">
        <HomeFilm />
        <BecomeCoach />
        <div className="hm-say">
          <h1>Minecraft<br />Football League</h1>
          <p>16 teams, real coaches, and every game played out live.</p>
          <div className="hm-go"><a className="hm-league" href={links.league}>Go to the league</a>{air.on && <a className="hm-watch" href={air.game ? links.game(air.game) : links.live}><i />{air.game ? 'A game is on' : 'The draft is on'}</a>}</div>
        </div>
      </section>
      <HomeNow stage={stage} air={air.on} />
      <div className="hm-two">
        <section className="mt-sec">
          <header><h2>📰 Latest news</h2><a className="mt-link see" href={links.leagueTab('news')}>All the news</a></header>
          {news.length ? <ul className="nwss short">{news.map((s) => <NewsRow key={s.id} s={s} />)}</ul> : <p className="mt-none">{stories ? 'Quiet so far. Trades, signings and big moments show up here.' : 'Loading the news...'}</p>}
        </section>
        <section className="mt-sec">
          <header><h2>🛡️ The teams</h2></header>
          <nav className="hm-teams" aria-label="Teams">{byNick().map((t) => <a key={t.id} href={links.team(t.id)} title={t.name} style={{ '--c': t.color }}><img src={t.logo} alt="" /><b>{nick(t)}</b></a>)}</nav>
        </section>
      </div>
    </div>
  );
}
