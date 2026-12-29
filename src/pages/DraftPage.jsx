import React, { useEffect, useRef, useState } from 'react';
import DraftStage from '../components/DraftStage.jsx';
import DraftRoomHero from '../components/DraftRoomHero.jsx';
import DraftNextBar from '../components/DraftNextBar.jsx';
import DraftOffice from '../components/DraftOffice.jsx';
import DraftTurnBar from '../components/DraftTurnBar.jsx';
import DraftBoard from '../components/DraftBoard.jsx';
import DraftResults from '../components/DraftResults.jsx';
import DraftMine from '../components/DraftMine.jsx';
import DraftRecap from '../components/DraftRecap.jsx';
import DraftConfirm from '../components/DraftConfirm.jsx';
import ProspectModal from '../components/ProspectModal.jsx';
import Tabs from '../components/Tabs.jsx';
import { DraftBreakingPrivate, DraftBreakingStage } from '../components/DraftBreaking.jsx';
import TradeWire from '../components/TradeWire.jsx';
import CommishTrades from '../components/CommishTrades.jsx';
import { useTradeWire } from '../data/tradeWire.js';
import { useSchedule } from '../data/schedule.js';
import { useDraftClass } from '../data/draft.js';
import { useDraftRoom, useDraftLive } from '../data/draftRoom.js';
import { useDraftFlags } from '../data/draftFlags.js';
import { useCoachPresence } from '../data/presence.js';
import { useMyScouts } from '../data/scouting.js';
import { usePotentials } from '../data/potentials.js';
import { makePick } from '../data/draftActions.js';
import { currentSeason, getTeam } from '../data/teams.js';
import { useNow, readDraft, outYet } from '../lib/draftClock.js';
import useFullScreen from '../components/useFullScreen.js';

// Draft night, two ways in one style. The commissioner gets the show for his shared screen: the pixel stage with every pick walking out (full screen hides
// everything else), and how to run it from the Commissioner Window. Coaches get their draft room: the clock, the board they pick from and their own picks, with
// no show and no grades until it's over. The commissioner can look at the coaches' version too.
export default function DraftPage({ viewer, canControl, stageRoute }) {
  const season = currentSeason(), myTeam = viewer?.role === 'coach' ? viewer.team_id : null;
  const [asCoach, setAsCoach] = useState(false), show = canControl && !asCoach;
  const [fs, goFs, leaveFs] = useFullScreen(), [full, setFull] = useState(!!stageRoute && canControl), was = useRef(false), tabs = useRef(null);
  const goFull = () => { setFull(true); goFs(); }, exitFull = () => { setFull(false); leaveFs(); };
  const [open, setOpen] = useState(null), [drafting, setDrafting] = useState(null), [version, setVersion] = useState(0), [liveV, setLiveV] = useState(0);
  const draft = useDraftRoom(season), now = useNow(draft.offset), info = readDraft(draft, now), live = useDraftLive(liveV, canControl ? 8000 : 0);
  const myPicks = (draft.picks || []).filter((p) => p.team_id === myTeam).length;
  const key = viewer ? `${viewer.user_id}-${viewer.team_id}-${viewer.role}-${version}-${myPicks}` : null;
  const all = useDraftClass(season), potentials = usePotentials(key), scouts = useMyScouts(myTeam ? key : null, version);
  const { flags, toggle } = useDraftFlags(myTeam), presence = useCoachPresence(canControl);
  const draftAt = useSchedule(season)?.find((r) => r.kind === 'draft')?.at || null, on = info.phase === 'live' || info.phase === 'paused';
  const wire = useTradeWire(season, canControl && on);
  useEffect(() => { if (stageRoute) document.title = 'Commissioner Window: Draft Stage'; }, [stageRoute]);
  useEffect(() => { if (was.current && !fs) setFull(!!stageRoute && canControl); was.current = fs; }, [fs]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.body.classList.toggle('stage-on', full); return () => document.body.classList.remove('stage-on'); }, [full]);

  if (!all || !draft.loaded) return <div className="mt"><p className="mt-none">Loading the draft...</p></div>;
  const taken = new Set([...(draft.picks || []).map((p) => p.player_id || p.player?.id), draft.pending?.player_id || draft.pending?.player?.id]);
  const prospects = all.filter((p) => !taken.has(p.id)), best = [...prospects].sort((a, b) => a.boardRank - b.boardRank).slice(0, 5), scouted = new Set(scouts?.scouted || []);
  const onClock = !!myTeam && info.current?.team_id === myTeam && info.pickState === 'clock' && !info.timeUp && info.phase === 'live', done = info.phase === 'done', busy = !!info.revealing || info.countdown > 0;
  const lockIn = async (p) => { await makePick(p.id); draft.refresh(); }, goPick = () => tabs.current?.scrollIntoView({ behavior: 'smooth' });
  const out = (draft.picks || []).filter((p) => outYet(p, now)), team = getTeam(myTeam), results = <DraftResults slots={draft.slots || []} picks={out} onPickNo={on ? info.current?.pick_no : null} myTeamId={myTeam} grades={show || done} />;
  const stage = show && (
    <DraftStage info={info} season={season} draftAt={draftAt} now={now} waiting={best} full={full}>
      {on && <DraftNextBar slots={info.upNext} presence={full ? null : presence} myTeamId={full ? null : myTeam} />}
      {full && <button type="button" className="dstage-x" onClick={exitFull}>Exit full screen</button>}
    </DraftStage>
  );
  if (full && show) return <div className="mt dfull">{stage}<DraftBreakingStage hold={busy} />{done ? <DraftRecap picks={draft.picks} /> : out.length > 0 && results}</div>;

  return (
    <div className="mt droom" style={team ? { '--tc': team.color, '--ta': team.accent } : undefined}>
      {stage || <DraftRoomHero info={info} season={season} draftAt={draftAt} now={now} myTeamId={myTeam} prospects={best} onOpen={setOpen} onPickNow={goPick} />}
      {show && <DraftOffice info={info} live={live} onLive={() => setLiveV((v) => v + 1)} onFull={goFull} />}
      {canControl && <p className="doff-note"><button type="button" className="mt-link" onClick={() => setAsCoach((v) => !v)}>{asCoach ? 'Back to the show' : 'See what coaches see'}</button></p>}
      {onClock && <DraftTurnBar left={info.left} full={info.full} slot={info.current} watching={prospects.filter((p) => flags.has(p.id)).length} />}
      {done && <DraftRecap picks={draft.picks} />}
      <section className="droom-tabs" ref={tabs}>
        <Tabs look="line" key={done ? 'done' : 'on'} tabs={[
          ...(done ? [] : [{ key: 'board', label: 'Big board', render: () => <DraftBoard prospects={prospects} potentials={potentials.map} flags={flags} scouted={scouted} canFlag={!!myTeam} onFlag={toggle} onClock={onClock} onDraft={setDrafting} onOpen={setOpen} /> }]),
          { key: 'results', label: 'All picks', render: () => results },
          ...(myTeam ? [{ key: 'mine', label: 'Your picks', render: () => <DraftMine slots={draft.slots || []} picks={out} teamId={myTeam} current={on ? info.current?.pick_no : null} /> }] : []),
          ...(show && !done ? [{ key: 'trades', label: 'Trade wire', count: wire.filter((w) => w.kind === 'offer').length, render: () => <><TradeWire wire={wire} isCoach={!!myTeam} /><div className="tw-commish"><h3>Trade offers to review</h3><CommishTrades canControl={canControl} compact /></div></> }] : []),
        ]} />
      </section>
      {show && <><DraftBreakingPrivate wire={wire} hold={busy} /><DraftBreakingStage hold={busy} /></>}
      {open && (
        <ProspectModal player={open} potential={potentials.map[open.id] ?? null} scouts={scouts} scouted={scouted.has(open.id)} onScouted={() => setVersion((v) => v + 1)} onClose={() => setOpen(null)}
          footer={myTeam && !taken.has(open.id) && (
            <>
              <button className={`btn ghost${flags.has(open.id) ? ' on' : ''}`} onClick={() => toggle(open.id)}>{flags.has(open.id) ? '👀 Watching' : '👀 Watch him'}</button>
              {onClock && <button className="btn" onClick={() => { setDrafting(open); setOpen(null); }}>Draft him</button>}
            </>
          )} />
      )}
      {drafting && info.current && <DraftConfirm player={drafting} slot={info.current} onConfirm={lockIn} onClose={() => setDrafting(null)} />}
    </div>
  );
}
