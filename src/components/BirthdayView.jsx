import React, { useState } from 'react';
import PlayerModal from './PlayerModal.jsx';
import TeamBadge from './TeamBadge.jsx';
import Headshot from './Headshot.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import PixelCake from './PixelCake.jsx';
import StarRating from './StarRating.jsx';
import BirthdaySky from './BirthdaySky.jsx';
import BirthdayFive from './BirthdayFive.jsx';
import useNextUp from './useNextUp.js';
import { getAllPlayers } from '../data/players.js';
import { getTeam, currentSeason } from '../data/teams.js';
import { useFarewell, useTributes } from '../data/farewell.js';
import { advanceOffseason } from '../data/leagueEngine.js';

// Birthday & Farewell on the Live tab: the cake over a sunrise (one season ends, the next begins) with the countdown and the
// commissioner's Start button or "Watch the show", then who said farewell and who could be next, one list at a time.
const STEP = 12, NOBODY = { name: 'Free agent', color: '#6b4a66', accent: '#ffffff' };   // NOBODY: he retired without a team
const WHAT = [['🎂', 'Everyone turns a year older', 'Every player in the league, all at once.'], ['⭐', '25 and under can grow', 'Up a star, as far as their potential goes. 25 year olds can slip instead, and 26 and 27 don\'t grow.'], ['👋', 'Some say goodbye', 'Every 27 year old retires, and a few 26 year olds retire early.']];

function People({ list, line, onOpen, empty }) {
  const [n, setN] = useState(STEP);
  if (!list.length) return <p className="bfw-none">{empty}</p>;
  return (
    <>
      <ul className="bfw-list">{list.slice(0, n).map((p, i) => {
        const t = getTeam(p.lastTeamId || p.teamId);
        return <li key={p.id} style={{ '--i': i % STEP }}><button onClick={() => onOpen(p)}><span className="bfw-face" style={{ '--tc': t?.color || '#6b4a66' }}><Headshot player={p} team={t} size={64} /></span><span className="bfw-who"><b>{p.name}</b><small>{line(p)}</small></span>{t && <TeamBadge team={t} size="sm" />}<StarRating value={p.stars} peak={p.peakStars} /></button></li>;
      })}</ul>
      {list.length > n && <button className="bfw-more" onClick={() => setN(n + STEP * 3)}>Show more <small>{list.length - n} left</small></button>}
    </>
  );
}

export default function BirthdayView({ done, canControl, reload }) {
  const [open, setOpen] = useState(null), [error, setError] = useState(''), [tab, setTab] = useState(null);
  const season = currentSeason(), farewell = useFarewell(season), retired = farewell?.retired || [], top = useTributes(done ? retired : [], season), next = useNextUp(done ? 'birthday' : 'birthday_soon');
  const active = getAllPlayers().filter((p) => p.teamId), watch = active.filter((p) => p.age >= 26).sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name));
  const last = watch.filter((p) => p.age >= 27), maybe = watch.filter((p) => p.age === 26), role = (p) => `${p.position}${p.number != null ? ` · #${p.number}` : ''} · Age ${p.age}`;
  const tabs = [done && ['farewell', 'Farewell', retired, null, (p) => `${p.position} · Retired at ${p.retiredAge}`, farewell ? 'Nobody retired this year.' : 'Loading...'],
    ['last', 'Final season', last, 'They\'re 27, so this is their last season. They retire at their next birthday.', role, 'Nobody is in his final season.'],
    ['maybe', 'Could retire early', maybe, 'They\'re 26. About a 1 in 5 chance each to retire at their next birthday: stars less often, role players more.', role, 'No 26 year olds this year.']].filter(Boolean);
  const on = tabs.find(([k]) => k === tab) || tabs[0];
  return (
    <div className="bday">
      <header className="bfw-hero">
        <BirthdaySky mood="dawn" />
        <div className="bfw-top"><span className="bfw-pill"><i className="live-pulse" />Season {season}</span>{next && <span className="bfw-pill" title={next.when}>{next.label} <b>{next.text}</b></span>}</div>
        <PixelCake className="home" />
        <div className="bfw-title">
          <h1>{done ? 'Happy birthday, MFL' : 'Birthday & Farewell'}</h1>
          <p>{done ? `Everyone is a year older, and Season ${season} starts here.` : 'The league turns a year older. Then it\'s on to a new season.'}</p>
          {done && <button className="bfw-cta" onClick={() => window.dispatchEvent(new Event('mfl-bday-replay'))}>▶ Watch the show</button>}
          {!done && canControl && <ConfirmButton className="bfw-cta" label="▶ Start Birthday & Farewell" title="Start Birthday & Farewell now?" yes="Start it"
            text="Every player turns a year older, young players go up a star, retirements happen, and the farewell show plays on this screen."
            onConfirm={async () => { setError(''); try { await advanceOffseason(); await reload?.(); } catch (e) { setError(e.message); } }} />}
          {!done && canControl && <p className="bfw-tip">📺 Share your screen before you press Start, so everyone watches together.</p>}
          {error && <p className="form-error">{error}</p>}
        </div>
      </header>

      {done
        ? <div className="bfw-stats">{[[active.length, 'a year older'], [retired.length, 'said farewell'], [last.length, 'in their final season']].map(([v, l]) => <span key={l}><b>{v.toLocaleString('en-US')}</b><small>{l}</small></span>)}</div>
        : <ul className="bfw-what">{WHAT.map(([icon, b, s]) => <li key={b}><i>{icon}</i><span><b>{b}</b><small>{s}</small></span></li>)}</ul>}
      {done && <BirthdayFive top={top} onOpen={setOpen} />}

      <section className="bfw-sec">
        <div className="bfw-tabs" role="tablist">{tabs.map(([k, label, list]) => <button key={k} role="tab" aria-selected={k === on[0]} className={k === on[0] ? 'on' : ''} onClick={() => setTab(k)}>{label}<small>{list.length}</small></button>)}</div>
        {on[3] && <p className="bfw-note">{on[3]}</p>}
        <People key={on[0]} list={on[2]} line={on[4]} empty={on[5]} onOpen={setOpen} />
      </section>
      {open && <PlayerModal player={open} team={getTeam(open.teamId || open.lastTeamId) || NOBODY} onClose={() => setOpen(null)} />}
    </div>
  );
}
