import React, { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import BirthdayShowGate from './components/BirthdayShowGate.jsx';
import Redirect from './components/Redirect.jsx';
import LeaguePage from './pages/LeaguePage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import HallPage from './pages/HallPage.jsx';
import RulebookPage from './pages/RulebookPage.jsx';
import TeamPage from './pages/TeamPage.jsx';
import LivePage from './pages/LivePage.jsx';
import GamePage from './pages/GamePage.jsx';
import CoachingRoomPage from './pages/CoachingRoomPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ChangePasswordPage from './pages/ChangePasswordPage.jsx';
import KeySetupPage from './pages/KeySetupPage.jsx';
import KeyUnlockPage from './pages/KeyUnlockPage.jsx';
import HomePage from './pages/HomePage.jsx';
import MyTeamPage from './pages/MyTeamPage.jsx';
import CommissionerDeskPage from './pages/CommissionerDeskPage.jsx';
import FreeAgentsPage from './pages/FreeAgentsPage.jsx';
import DraftPage from './pages/DraftPage.jsx';
import DraftDeskPage from './pages/DraftDeskPage.jsx';
import GameBoothPage from './pages/GameBoothPage.jsx';
import InboxPage from './pages/InboxPage.jsx';
import TradeLauncher from './components/TradeLauncher.jsx';
import PlayerCardHost from './components/PlayerCardHost.jsx';
import { setViewer } from './data/viewer.js';
import LoadingScreen from './components/LoadingScreen.jsx';
import SandboxBanner from './components/SandboxBanner.jsx';
import DraftAlert from './components/DraftAlert.jsx';
import KeyPlayWatch from './components/KeyPlayWatch.jsx';
import ScheduleNotice from './components/ScheduleNotice.jsx';
import { usePresenceHeartbeat } from './data/presence.js';
import { useLeagueTick } from './data/leagueTick.js';
import { inSandbox } from './data/sandbox.js';
import { useHashRoute, homeFor, links } from './lib/router.js';
import { brandColors } from './lib/color.js';
import { useSession, loginStep } from './data/session.js';
import { loadLeague } from './data/loadLeague.js';
import { getTeam } from './data/teams.js';

const FORCED = { changePassword: ChangePasswordPage, keySetup: KeySetupPage, keyUnlock: KeyUnlockPage };

// Picks the screen: unfinished login steps come first, then whatever the address asks for.
function Screen({ route, session, step, reload, keyState }) {
  const Forced = FORCED[step];
  if (Forced) return <Forced session={session} />;
  if (route.page === 'login') return step === 'ready' ? <Redirect to={homeFor(session.profile)} /> : step === 'login' ? <LoginPage key={route.first ? 'join' : 'in'} notice={session.error} first={route.first} /> : null;
  if (route.page === 'control') {
    if (step === 'login') return <LoginPage />;
    if (step !== 'ready') return null;
    const p = session.profile;
    if (p.role !== 'commissioner' && !p.site_owner) return <div className="notice bad">Commissioner only.</div>;
    return <CommissionerDeskPage canControl={p.role === 'commissioner' || session.unlocked} reload={reload} viewerKey={`${p.user_id}-${session.unlocked}`}
      accountsReadOnly={p.role !== 'commissioner' && !session.unlocked} testMode={p.site_owner && session.unlocked} section={route.tab} sub={route.sub} />;
  }
  if (route.page === 'welcome') return <HomePage />;
  if (route.page === 'home') {
    const p = step === 'ready' ? session.profile : null;
    return p?.role === 'coach' && p.team_id ? <MyTeamPage viewer={p} reload={reload} initialTab={route.tab} /> : <HomePage />;
  }
  if (route.page === 'team') return <TeamPage teamId={route.id} viewer={step === 'ready' ? session.profile : null} />;
  if (route.page === 'draft') {
    const p = step === 'ready' ? session.profile : null;
    return <DraftPage viewer={p} canControl={p?.role === 'commissioner' || !!p?.site_owner /* TEMPORARY: owner tests the desk */} stageRoute={route.stage} />;
  }
  if (route.page === 'trades' || route.page === 'inbox') {
    if (step === 'login') return <LoginPage />;
    if (step !== 'ready') return null;
    const p = session.profile;
    if (route.page === 'trades' && p.role === 'coach' && p.team_id) return <MyTeamPage viewer={p} reload={reload} initialTab="trades" />;
    if (route.page === 'trades') return <Redirect to={p.role === 'commissioner' || p.site_owner ? links.tradeDesk : links.league} />;   // coaches trade in My Team, the commissioner on his Desk
    return <InboxPage viewer={p} />;
  }
  if (route.page === 'draftDesk') {
    if (step === 'login') return <LoginPage />;
    if (step !== 'ready') return null;
    // TEMPORARY (testing): the site owner can open the desk too. The server still checks every action and every secret.
    return session.profile.role === 'commissioner' || session.profile.site_owner ? <DraftDeskPage viewer={session.profile} /> : <div className="notice bad">Commissioner only.</div>;
  }
  if (route.page === 'gameBooth') {
    if (step === 'login') return <LoginPage />;
    if (step !== 'ready') return null;
    return session.profile.role === 'commissioner' || session.profile.site_owner ? <GameBoothPage id={route.id} viewer={session.profile} /> : <div className="notice bad">Commissioner only.</div>;
  }
  if (route.page === 'history') return <HistoryPage />;
  if (route.page === 'hall') return <HallPage />;
  if (route.page === 'rulebook') return <RulebookPage />;
  if (route.page === 'freeAgents') {
    const p = step === 'ready' ? session.profile : null;
    return p?.role === 'coach' && p.team_id ? <Redirect to={links.myTab(window.location.hash.endsWith('-coaches') ? 'fa-coaches' : 'fa')} /> : <FreeAgentsPage viewer={p} />;   // a coach has it in My Team
  }
  if (route.page === 'game') {
    const p = step === 'ready' ? session.profile : null;
    return <GamePage id={route.id} teamId={p?.team_id} canControl={p?.role === 'commissioner' || !!p?.site_owner /* TEMPORARY: owner tests the desk */} />;
  }
  if (route.page === 'coaching') {
    const p = step === 'ready' ? session.profile : null;
    return <CoachingRoomPage id={route.id} keyState={keyState} teamId={p?.team_id} canControl={p?.role === 'commissioner' || !!p?.site_owner /* TEMPORARY: owner tests the desk */} />;
  }
  if (route.page === 'live') {
    const p = step === 'ready' ? session.profile : null;
    return <LivePage viewer={p} reload={reload} canControl={p?.role === 'commissioner' || !!p?.site_owner /* TEMPORARY: owner tests the desk */} />;
  }
  return <LeaguePage tab={route.tab} teamId={step === 'ready' ? session.profile?.team_id : null} />;
}

export default function App() {
  const route = useHashRoute();
  const session = useSession();
  const step = loginStep(session);
  const [live, setLive] = useState(false), [loaded, setLoaded] = useState(false);   // loaded: the league (or the copy that ships with the site, if the database can't be reached) is in
  const [version, setVersion] = useState(0);
  const [keyState, setKeyState] = useState({});   // the coach's key plays right now (KeyPlayWatch)
  const reload = async () => { setLive(await loadLeague()); setVersion((v) => v + 1); };
  useEffect(() => { const slow = setTimeout(() => setLoaded(true), 10000); loadLeague().then((ok) => { setLive(ok); setLoaded(true); clearTimeout(slow); }); return () => clearTimeout(slow); }, []);
  useEffect(() => { const on = () => loadLeague().then(setLive); window.addEventListener('mfl-week-changed', on); return () => window.removeEventListener('mfl-week-changed', on); }, []);   // simming moved the week
  const myTeam = step === 'ready' && session.profile?.role === 'coach' ? getTeam(session.profile.team_id) : null;
  setViewer(step === 'ready' ? session.profile : null);   // before any screen renders, so cards know who's looking
  usePresenceHeartbeat(step === 'ready');
  useLeagueTick(reload);
  useEffect(() => { window.addEventListener('mfl-league-changed', reload); return () => window.removeEventListener('mfl-league-changed', reload); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const boot = !loaded || step === 'loading', place = `${route.page}-${route.id || ''}`, screen = `${place}-${route.page === 'control' ? '' : route.tab || ''}-${step}`;
  if (boot) return <div className="app"><LoadingScreen key="ld" screen={screen} boot /></div>;   // nothing half-loaded ever shows
  return (
    <div className={`app${inSandbox() ? ' sandbox' : ''}`} style={inSandbox() ? undefined : brandColors(myTeam)}>
      {!route.stage && <Header page={route.page} session={session} ready={step === 'ready'} live={live} />}
      {!route.stage && <SandboxBanner />}
      {myTeam && !route.stage && <DraftAlert teamId={myTeam.id} page={route.page} />}
      {myTeam && !route.stage && <KeyPlayWatch team={myTeam} route={route} onState={(x) => setKeyState((s) => ({ ...s, ...x }))} />}
      {!route.stage && <ScheduleNotice />}
      <TradeLauncher myTeamId={myTeam?.id} />
      <PlayerCardHost viewer={step === 'ready' ? session.profile : null} />
      {step === 'ready' || session.status === 'out' ? <BirthdayShowGate version={version} reload={reload} /> : null}
      {!route.stage && <LoadingScreen key="ld" screen={screen} />}
      <main className="main"><div className="page" key={screen}><Screen route={route} session={session} step={step} reload={reload} keyState={keyState} /></div></main>
    </div>
  );
}
