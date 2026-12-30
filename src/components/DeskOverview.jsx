// The Commissioner's Desk → Overview: the league at a glance. The one button that moves the league, the league year, what needs him, this week's games (or the next
// dates), who's online, and the latest moves.
import React from 'react';
import { OfficePanel } from './OfficeKit.jsx';
import DeskYear from './DeskYear.jsx';
import OffseasonMove from './OffseasonMove.jsx';
import WeekMove from './WeekMove.jsx';
import TeamBadge from './TeamBadge.jsx';
import LeagueLog from './LeagueLog.jsx';
import { ago } from '../data/deskData.js';
import { SCHEDULE_EVENTS, whenText, untilText } from '../data/schedule.js';
import { useOnAir } from '../data/onAir.js';
import { currentPhase, currentWeek, getTeam, leagueEvents } from '../data/teams.js';
import { byNick } from './TeamPicker.jsx';
import { roundOfWeek } from '../lib/playoffRounds.js';
import { links } from '../lib/router.js';

const Side = ({ id, score, won }) => { const t = getTeam(id); return <span className={won ? 'won' : ''}>{t && <TeamBadge team={t} size="xs" />}<b>{t?.code}</b>{score != null && <em>{score}</em>}</span>; };

function WeekGames({ week }) {
  const { games: air } = useOnAir();
  const w = currentWeek(), done = week.filter((g) => g.status === 'final').length;
  return (
    <OfficePanel title={roundOfWeek(w)?.name || `Week ${week[0]?.week || w || 1}`} note={`${done} of ${week.length} played`}>
      <ul className="dk-games">{week.map((g) => {
        const f = g.status === 'final', on = !f && air.some((id) => String(id) === String(g.id)), h = g.home_score, a = g.away_score;
        return <li key={g.id}><a href={links.game(g.id)}><Side id={g.away} score={f ? a : null} won={f && a > h} /><i>at</i><Side id={g.home} score={f ? h : null} won={f && h > a} /><small className={on ? 'live' : ''}>{f ? 'Final' : on ? 'Live now' : g.starts_at ? whenText(g.starts_at) : 'No time yet'}</small></a></li>;
      })}</ul>
      <p className="dk-tip">Tap a game to start it, resume it or quick sim it.</p>
    </OfficePanel>
  );
}

function NextDates({ dates }) {
  const soon = (dates || []).filter((d) => Date.parse(d.at) > Date.now()).sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).slice(0, 6), name = Object.fromEntries(SCHEDULE_EVENTS.map(([k, l]) => [k, l]));
  return (
    <OfficePanel title="Coming up" tools={<a className="dk-link" href={links.desk('dates')}>Set dates</a>}>
      {soon.length ? <ul className="dk-dates">{soon.map((d) => <li key={d.kind}><b>{name[d.kind] || d.label}</b><span>{whenText(d.at)}</span><small>{untilText(Date.parse(d.at) - Date.now())}</small></li>)}</ul> : <p className="ofc-none">No dates set. Coaches see a countdown for every date you set.</p>}
    </OfficePanel>
  );
}

function Online({ coached, presence }) {
  const list = byNick().filter((t) => coached.includes(t.id)).sort((a, b) => !!presence[b.id]?.online - !!presence[a.id]?.online), on = list.filter((t) => presence[t.id]?.online).length;
  return (
    <OfficePanel title="Coaches" note={`${on} online`} tools={<a className="dk-link" href={links.desk('coaches')}>All coaches</a>}>
      {list.length ? <ul className="dk-on">{list.map((t) => { const p = presence[t.id]; return <li key={t.id} className={p?.online ? 'on' : ''}><TeamBadge team={t} size="xs" /><b>{p?.username || t.code}</b><small>{p?.online ? 'Online' : ago(p?.lastSeen) || 'Not on'}</small></li>; })}</ul> : <p className="ofc-none">No coaches have joined yet.</p>}
    </OfficePanel>
  );
}

export default function DeskOverview({ desk, canControl, reload }) {
  const season = currentPhase() === 'regular_season', { todo, week, dates, coached, presence } = desk;
  return (
    <div className="dk-over">
      <div className="ofc-panel dk-move"><div className="ofc-body">{season ? <WeekMove canControl={canControl} reload={reload} /> : <OffseasonMove canControl={canControl} reload={reload} />}<DeskYear week={currentWeek() <= 12 ? week[0]?.week : 0} /></div></div>
      <OfficePanel title="Needs you" note={todo.filter((t) => !t.calm).length ? '' : 'All caught up'}>
        {todo.length ? <ul className="dk-todo">{todo.map((t) => <li key={t.text} className={t.calm ? 'calm' : ''}><a href={t.to}><i>{t.icon}</i><span><b>{t.text}</b>{t.note && <small>{t.note}</small>}</span></a></li>)}</ul> : <p className="ofc-none">Nothing is waiting on you.</p>}
      </OfficePanel>
      {season && week.length ? <WeekGames week={week} /> : <NextDates dates={dates} />}
      <Online coached={coached} presence={presence} />
      <OfficePanel title="Latest moves" scroll><LeagueLog events={leagueEvents()} limit={24} /></OfficePanel>
    </div>
  );
}
