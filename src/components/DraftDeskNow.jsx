import React, { useState } from 'react';
import ConfirmButton from './ConfirmButton.jsx';
import { AskPlayer, AskTeam } from './AskArt.jsx';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import GradeStamp from './GradeStamp.jsx';
import TeamBadge from './TeamBadge.jsx';
import { getTeam, currentPhase, offseasonStep, FA_WINDOW } from '../data/teams.js';
import { faRound, faRounds } from '../data/freeAgency.js';
import { whenText } from '../data/schedule.js';
import { inSandbox } from '../data/sandbox.js';
import { restartDraftTest, startDraft, decidePick, announcePick, undoPick, pauseDraft, autoPick, simDraft, addTime } from '../data/draftActions.js';

const who = (p) => [p?.position, p?.college].filter(Boolean).join(', ');

// The Commissioner Window's main panel: the one thing that needs him right now (start it, accept a pick, announce it, or a coach who ran out of time), then the
// controls that are always there. botIn: seconds until the bot on the clock picks. onChoose: open the "pick for them" search.
export default function DraftDeskNow({ season, info, draftAt, potentials, presence, coached, botIn, onChange, onChoose }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const run = (fn) => async (...a) => { setErr(''); await fn(...a); onChange(); }, quick = (fn) => async () => { setBusy(true); try { await run(fn)(); } catch (e) { setErr(e.message); } setBusy(false); };
  const slot = info.current, team = slot && getTeam(slot.team_id), p = info.pending, on = info.phase === 'live' || info.phase === 'paused', paused = info.phase === 'paused', human = slot && coached?.includes(slot.team_id), coach = presence?.[slot?.team_id];
  const faLeft = !inSandbox() && (currentPhase() !== 'offseason' || offseasonStep() !== FA_WINDOW ? 'The draft comes after free agency.' : faRound() < faRounds() ? `Finish free agency first. ${faRound()} of ${faRounds()} rounds are done.` : '');
  const shown = info.countdown > 0 || info.revealing ? info.last : null, face = (pl, t) => <Headshot player={pl} team={getTeam(t)} size={88} />;
  let art = team && <TeamBadge team={team} size="lg" />, kicker, title, text, acts, hot = false;
  if (info.phase === 'pre') {
    art = null; kicker = draftAt ? whenText(draftAt) : 'No draft night set'; title = 'Ready when you are'; text = faLeft || 'The first team goes on the clock 10 seconds after you start. Make sure everyone\'s on the call and you\'re sharing the show.'; hot = !faLeft;
    acts = <ConfirmButton className="ofc-main" label="Start Draft" disabled={!!faLeft} title={`Start the Season ${season} draft?`} yes="Start the draft" tone="go" text="The first team goes on the clock in 10 seconds and every coach sees it live." onConfirm={run(startDraft)} />;
  } else if (info.phase === 'done') {
    art = null; kicker = `${info.made} picks`; title = 'The draft is over'; text = 'Everyone who wasn\'t picked is a free agent now.';
    acts = inSandbox() && <ConfirmButton className="ofc-btn" label="Run it again (TEST)" title="Take the whole draft back and start over?" tone="bad" yes="Restart it" text="Every rookie goes back on the board and undrafted players come back from free agency." onConfirm={run(restartDraftTest)} />;
  } else if (p) {
    const ready = p.status === 'ready', pot = potentials[p.player?.id]; hot = true; art = face(p.player, p.team_id);
    kicker = ready ? `Pick ${p.pick_no} is ready` : `${getTeam(p.team_id)?.name} turned in a pick`; title = p.player?.name;
    text = <>{who(p.player)} <StarRating value={p.player?.stars} />{pot != null && <span className="ofc-pot">Potential <StarRating value={pot} elite={pot === 5} /></span>}</>;
    acts = ready ? <>{p.grade && <GradeStamp grade={p.grade} size="sm" />}<button type="button" className="ofc-main" disabled={busy} onClick={quick(announcePick)}>Announce it</button></>
      : <><ConfirmButton className="ofc-btn" label="Send it back" title={`Send back ${p.player?.name}?`} yes="Send it back" art={<AskPlayer player={p.player} team={getTeam(p.team_id)} />} text={`${getTeam(p.team_id)?.name} goes back on the clock with a fresh timer and has to pick again.`} onConfirm={run(() => decidePick(p.id, false))} /><button type="button" className="ofc-main" disabled={busy} onClick={quick(() => decidePick(p.id, true))}>Accept</button></>;
  } else if (shown) {
    art = face(shown.player, shown.team_id); kicker = info.countdown > 0 ? `On the show in ${info.countdown}` : 'On the show right now'; title = shown.player?.name; text = `Pick ${shown.pick_no}, ${getTeam(shown.team_id)?.name}. ${who(shown.player)}`;
  } else if (info.timeUp && human) {
    hot = true; kicker = "Time's up"; title = team?.name; text = `${coach?.username || 'The coach'} didn't pick in time. It's your call.`;
    acts = <><button type="button" className="ofc-btn" onClick={onChoose}>Choose for them</button><button type="button" className="ofc-main" disabled={busy} onClick={quick(autoPick)}>Auto pick</button></>;
  } else if (slot) {
    kicker = paused ? 'Paused' : 'On the clock'; title = team?.name; text = human ? `${coach?.username || 'Their coach'} is choosing. ${coach ? (coach.online ? 'He\'s online.' : 'He\'s offline right now.') : ''}` : botIn != null && !paused ? `The bot picks in about ${botIn} second${botIn === 1 ? '' : 's'}.` : 'A bot runs this team.';
    acts = <><button type="button" className="ofc-btn" onClick={onChoose}>Choose for them</button><ConfirmButton className="ofc-btn" label="Auto pick now" title={`Auto pick for the ${team?.name}?`} yes="Auto pick" art={<AskTeam team={team} line={`Pick ${slot.pick_no}`} />} text={human ? 'Takes the best player on their watch list, or a good fit if they have none.' : 'The bot makes its pick right now.'} onConfirm={run(autoPick)} /></>;
  }
  return (
    <>
      <div className={`ofc-now${hot ? ' hot' : ''}`} key={`${info.phase}${slot?.pick_no}${p?.status}${!!shown}`}>
        {art && <span className="ofc-art">{art}</span>}
        <div><p className="ofc-kick">{kicker}</p><h3>{title}</h3><p>{text}</p></div>
        {acts && <span className="ofc-acts">{acts}</span>}
      </div>
      {err && <p className="ofc-err">{err}</p>}
      {on && (
        <div className="ofc-row">
          <button type="button" className={paused ? 'lit' : ''} disabled={busy} onClick={quick(() => pauseDraft(!paused))}>{paused ? 'Resume' : 'Pause'}</button>
          <button type="button" disabled={busy || !!p || !slot} onClick={quick(() => addTime(30))}>Add 30 seconds</button>
          <ConfirmButton className="" label="Go back a pick" title="Go back a pick?" yes="Take it back" disabled={!info.made && !p}
            text={p ? 'The pick that just came in goes back, and that team is on the clock again.' : `Pick ${info.last?.pick_no} (${info.last?.player?.name}) is taken back: he returns to the board, his contract is torn up, and that team is on the clock again.`} onConfirm={run(undoPick)} />
          <ConfirmButton className="" label="Finish the draft" title="Finish the whole draft now?" tone="bad" yes="Finish it" text="Every pick left is made right away, with nothing on the show." onConfirm={run(simDraft)} />
        </div>
      )}
    </>
  );
}
