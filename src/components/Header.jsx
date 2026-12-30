// The top bar, for whoever is looking. Everybody gets League and Live (its dot goes red only while a game or the draft is on). A fan gets Home and Log in, a coach gets My Team
// in Home's place with his team's logo by his name (the MFL logo still takes him to Home), and the commissioner gets Home and his Desk. Phones: the tabs sit in their own row and always fit.
import React from 'react';
import { links } from '../lib/router.js';
import { currentSeason, phaseName, getTeam } from '../data/teams.js';
import { leagueLogo } from '../data/logos.js';
import { signOut } from '../data/session.js';
import { useInbox } from '../data/inbox.js';
import { useOnAir } from '../data/onAir.js';

const LEAGUE = ['league', 'history', 'hall', 'rulebook', 'team'], LIVE = ['live', 'draft', 'freeAgents', 'game', 'coaching'];

export default function Header({ page, session, ready, live }) {
  const p = ready ? session.profile : null, desk = p?.role === 'commissioner' || p?.site_owner, team = p?.role === 'coach' ? getTeam(p.team_id) : null, { unread } = useInbox(p?.user_id || null), air = useOnAir();
  const tabs = [team ? { to: links.home, label: 'My Team', on: ['home', 'trades'].includes(page) } : { to: links.home, label: 'Home', on: ['home', 'welcome'].includes(page) }, { to: links.league, label: 'League', on: LEAGUE.includes(page) },
    { to: links.live, label: 'Live', on: LIVE.includes(page), dot: true }, desk && { to: links.control, label: 'Commissioner\'s Desk', short: 'Desk', on: ['control', 'draftDesk', 'gameBooth'].includes(page) }].filter(Boolean);
  return (
    <header className="hd">
      <a className="hd-brand" href={team ? links.welcome : links.home} aria-label="Home"><img src={leagueLogo.light} alt="" /></a>
      <nav className="hd-nav" aria-label="Main">{tabs.map((t) => (
        <a key={t.label} href={t.to} className={t.on ? 'on' : ''} aria-current={t.on ? 'page' : undefined}>{t.dot && <i className={air.on ? 'air' : ''} />}{t.short ? <><b className="hd-long">{t.label}</b><b className="hd-short">{t.short}</b></> : <b>{t.label}</b>}</a>
      ))}</nav>
      <div className="hd-right">
        <span className="hd-when" title={live ? 'Live league data' : 'The league couldn\'t be reached, so this is a saved copy'}><b>Season {currentSeason()}</b><small>{phaseName()}{!live && <i>, saved copy</i>}</small></span>
        {p && <a className={`hd-bell${page === 'inbox' ? ' on' : ''}`} href={links.inbox} title="Inbox" aria-label={unread ? `Inbox, ${unread} new` : 'Inbox'}>🔔{unread > 0 && <em>{unread > 9 ? '9+' : unread}</em>}</a>}
        {session.status === 'in' ? (
          <span className="hd-me" title={p?.site_owner ? (p.test_commish ? 'Testing: seeing the site as the commissioner' : session.unlocked ? 'Test mode: full commissioner powers' : 'Site owner') : undefined}>{team && <img src={team.logo} alt="" />}<b>{session.profile?.username}</b><button type="button" onClick={signOut}>Log out</button></span>
        ) : <a className="hd-login" href={links.login}>Log in</a>}
      </div>
    </header>
  );
}
