import { useEffect, useState } from 'react';

// Shortcuts to a spot inside one of the Desk's sections (sub: the tab in it). 'accounts' and 'schedule' are the names older notices link to.
const DESK = { deals: { tab: 'trades', sub: 'deals' }, requests: { tab: 'trades', sub: 'requests' }, dates: { tab: 'games', sub: 'dates' }, preseason: { tab: 'games', sub: 'preseason' }, playoffs: { tab: 'games', sub: 'playoffs' }, bowls: { tab: 'games', sub: 'bowls' }, accounts: { tab: 'coaches' }, schedule: { tab: 'games', sub: 'games' }, offseason: { tab: 'overview' }, draft: { tab: 'settings', sub: 'draft' }, test: { tab: 'settings', sub: 'test' } };

// Tiny hash router: '' = home, '#league', '#history' (League History), '#hall' (Hall of Fame), '#rulebook', '#team-<id>' = roster, '#game-<id>' = a game, '#coaching' = your coaching room, '#free-agents', '#login', '#control' (Commissioner's Desk, '#control-<section>' for its sections).
export function parseHash(hash) {
  const h = (hash || '').replace(/^#/, '');
  if (h === 'teams') return { page: 'team' };   // League → Teams: the team you looked at last
  if (h.startsWith('team-')) return { page: 'team', id: h.slice(5) };
  if (h === 'booth') return { page: 'gameBooth', stage: true };   // the booth for whatever game is on (to keep open in another browser)
  if (h.startsWith('game-booth-')) return { page: 'gameBooth', id: h.slice(11), stage: true };   // the commissioner's Broadcast Booth window
  if (h.startsWith('game-')) return { page: 'game', id: h.slice(5) };
  if (h === 'coaching') return { page: 'coaching' };
  if (h.startsWith('coaching-')) return { page: 'coaching', id: h.slice(9) };
  if (h === 'live') return { page: 'live' };
  if (h === 'login') return { page: 'login' };
  if (h === 'login-join') return { page: 'login', first: true };   // the same screen, opened on "First time here"
  if (h === 'control') return { page: 'control', tab: 'overview' };
  if (h.startsWith('control-')) return { page: 'control', ...DESK[h.slice(8)] || { tab: h.slice(8) } };   // a section of the Commissioner's Desk
  if (h === 'league') return { page: 'league', tab: 'overview' };
  if (h.startsWith('league-')) return { page: 'league', tab: h.slice(7) };   // League → Standings, Stats, Players, News
  if (h === 'history') return { page: 'history' };
  if (h === 'hall') return { page: 'hall' };
  if (h === 'rulebook') return { page: 'rulebook' };
  if (h === 'free-agents' || h === 'free-agents-coaches') return { page: 'freeAgents' };
  if (h === 'my-fa-coaches') return { page: 'home', tab: 'fa' };   // My Team → Free agents, on the coaches
  if (h === 'draft') return { page: 'draft' };
  if (h === 'trades') return { page: 'trades' };
  if (h === 'my-contracts' || h === 'my-locker') return { page: 'home', tab: 'overview' };   // My Team, at the contracts
  if (h === 'welcome') return { page: 'welcome' };   // Home the way a fan sees it (a coach's Home is My Team; the logo brings him here)
  if (h.startsWith('my-')) return { page: 'home', tab: h.slice(3) };
  if (h === 'inbox') return { page: 'inbox' };
  if (h === 'draft-stage') return { page: 'draft', stage: true };
  if (h === 'draft-desk') return { page: 'draftDesk', stage: true };
  return { page: 'home' };
}

export function useHashRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => { setRoute(parseHash(window.location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export const links = {
  home: '#home',
  welcome: '#welcome',
  league: '#league',
  leagueTab: (tab) => (tab === 'overview' ? '#league' : `#league-${tab}`),
  history: '#history',
  hall: '#hall',
  rulebook: '#rulebook',
  teams: '#teams',
  team: (id) => `#team-${id}`,
  game: (id) => `#game-${id}`,
  coaching: (id) => (id ? `#coaching-${id}` : '#coaching'),
  live: '#live',
  login: '#login',
  join: '#login-join',
  control: '#control',
  desk: (section) => `#control-${section}`,
  accounts: '#control-accounts',
  awards: '#control-awards',
  deals: '#control-deals',
  tradeDesk: '#control-trades',
  deskSchedule: '#control-schedule',
  contracts: '#my-contracts',
  freeAgents: '#free-agents',
  coachMarket: '#free-agents-coaches',
  draft: '#draft',
  trades: '#trades',
  myTab: (tab) => `#my-${tab}`,
  inbox: '#inbox',
  draftStage: '#draft-stage',
  draftDesk: '#draft-desk',
};

// Where someone lands after logging in.
export function homeFor(profile) {
  if (profile?.role === 'commissioner') return links.control;
  return links.home;
}
