// What's going on in the league, for the Commissioner's Desk: everything waiting on him (each with where to handle it), and every team's coach with whether he's on.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNegotiations } from './negotiations.js';
import { useTrades } from './trades.js';
import { useTradeRequests } from './morale.js';
import { useCoachedTeams } from './coached.js';
import { useCoachPresence } from './presence.js';
import { useSeasonGames } from './games.js';
import { useCeremony } from './ceremony.js';
import { useSchedule } from './schedule.js';
import { listAccounts, listInvites } from './accounts.js';
import { getTeam, currentPhase, currentSeason, currentWeek, offseasonStep } from './teams.js';
import { weekNow } from './liveSeason.js';
import { links } from '../lib/router.js';

const s = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Trades only he can answer: the team that was asked is reserved and has no coach yet.
export const tradesForHim = (trades, coached) => (trades || []).filter((t) => t.status === 'pending' && !coached.includes(t.to) && getTeam(t.to)?.reserved);

// Accounts and unused passcodes. reload after every change.
export function useAccounts() {
  const [data, setData] = useState({ accounts: null, invites: [], error: '' });
  const reload = useCallback(async () => {
    try { const [accounts, invites] = await Promise.all([listAccounts(), listInvites()]); setData({ accounts, invites, error: '' }); } catch (e) { setData((d) => ({ ...d, error: e.message })); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return { ...data, reload };
}

export function useDesk(viewerKey) {
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((v) => v + 1), 30000); return () => clearInterval(t); }, []);
  const deals = useNegotiations(viewerKey, tick).filter((n) => n.status === 'agreed'), trades = useTrades('commish', tick), coached = useCoachedTeams(), wantOut = useTradeRequests(tick) || [];
  const games = useSeasonGames(currentSeason(), tick), cer = useCeremony(currentSeason()), presence = useCoachPresence(true), dates = useSchedule(currentSeason(), tick);
  const his = tradesForHim(trades, coached), season = currentPhase() === 'regular_season', wk = weekNow(games), step = offseasonStep();
  const week = (games || []).filter((g) => (season && currentWeek() > 13 ? g.kind !== 'regular' && g.kind !== 'preseason' && g.week === currentWeek() : g.kind === 'regular' && g.week === wk));
  const made = (games || []).some((g) => g.kind === 'regular'), untimed = season ? week.filter((g) => g.status === 'scheduled' && !g.starts_at) : [];
  const todo = useMemo(() => [
    deals.length > 0 && { icon: '✍️', text: `${s(deals.length, 'signing')} to approve`, to: links.deals },
    his.length > 0 && { icon: '🔁', text: `${s(his.length, 'trade')} to answer`, note: 'For teams with no coach yet', to: links.tradeDesk },
    season && wk >= 12 && currentWeek() <= 13 && cer && !cer.locked && { icon: '🏅', text: 'Confirm the award finalists', note: 'Week 12 can\'t end without them', to: links.awards },
    untimed.length > 0 && { icon: '🕗', text: `${s(untimed.length, 'game')} this week with no kickoff time`, at: 'games', to: currentWeek() > 13 ? links.desk('playoffs') : links.deskSchedule },
    !season && step >= 4 && games && !made && { icon: '📅', text: 'Make the schedule', note: 'All 96 games in one click', at: 'games', to: links.deskSchedule },
    !season && step >= 4 && made && !dates?.some((d) => d.kind === 'season_start') && { icon: '📅', text: 'Put a date on Week 1', at: 'games', to: links.desk('dates') },
    wantOut.length > 0 && { icon: '📣', text: `${s(wantOut.length, 'player wants', 'players want')} a trade`, note: 'Nothing to do unless you want to step in', to: links.desk('requests'), calm: true },
  ].filter(Boolean), [deals.length, his.length, wantOut.length, untimed.length, made, season, step, wk, cer?.locked, dates]); // eslint-disable-line react-hooks/exhaustive-deps
  return { todo, week, games, dates, coached, presence, counts: { trades: deals.length + his.length, awards: todo.some((t) => t.to === links.awards) ? 1 : 0, games: todo.filter((t) => t.at === 'games').length } };
}

// "5 minutes ago", for a coach who isn't on right now.
export function ago(iso) {
  if (!iso) return null;
  const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 6e4));
  return m < 60 ? `${s(m, 'minute')} ago` : m < 1440 ? `${s(Math.round(m / 60), 'hour')} ago` : `${s(Math.round(m / 1440), 'day')} ago`;
}
